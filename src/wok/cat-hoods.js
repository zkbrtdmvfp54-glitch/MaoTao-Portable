/*!
 * cat-hoods.js — 毛桃桌面宠物新头套（2.5D 平涂 + 粗描边），自动挂到 7paws 猫模型头部。
 *
 * 用法：在 7paws.js 之后、业务脚本之前引入本文件。之后 createCat() 或
 * setOptions({ accessory }) 传入本文件注册的 id 时，猫会自动戴上对应头套；
 * 换成 7paws 自带配饰或 'none' 时头套自动摘下。7paws.js 本身不做任何修改。
 */
(function () {
  'use strict';

  var INK = '#1b1e26';
  var TAU = Math.PI * 2;
  var HOLE = { rx: 0.82, ry: 0.64, cy: 0 };      // 脸部开口（与 7paws 头套的开口尺寸一致）
  var RING_Z = 0.4, RING_DEPTH = 0.26;            // 圈形头套：前后位置与厚度

  // ---------- 几何与贴图 ----------
  // flip：有些曲面的三角形绕序是反的（几何法线朝内），描边壳的背面就会变成朝向镜头的外壁、
  // 把本体整个盖住——这种曲面传 flip = true 把绕序翻正
  function paramGeo(T, fn, segU, segV, flip) {
    var pos = [], uv = [], idx = [], i, j;
    for (j = 0; j <= segV; j++) {
      for (i = 0; i <= segU; i++) {
        var p = fn(i / segU, j / segV);
        pos.push(p[0], p[1], p[2]);
        uv.push(i / segU, j / segV);
      }
    }
    for (j = 0; j < segV; j++) {
      for (i = 0; i < segU; i++) {
        var a = j * (segU + 1) + i, b = a + 1, c = a + segU + 1, d = c + 1;
        if (flip) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
      }
    }
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    return g;
  }

  function canvasTex(T, w, h, draw) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    var tex = new T.CanvasTexture(c);
    tex.wrapS = T.RepeatWrapping;
    tex.wrapT = T.ClampToEdgeWrapping;
    tex.flipY = false;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return tex;
  }

  // ---------- 材质 ----------
  function flat(T, color) { return new T.MeshBasicMaterial({ color: color }); }
  function flatD(T, color) { return new T.MeshBasicMaterial({ color: color, side: T.DoubleSide }); }
  function inkBack(T) { return new T.MeshBasicMaterial({ color: INK, side: T.BackSide }); }
  // 把 #rrggbb 按比例压暗（内沿阴影用）
  function shade(hex, k) {
    var m = /^#?([0-9a-f]{6})$/i.exec(hex);
    if (!m) return hex;
    var n = parseInt(m[1], 16);
    var r = Math.round(((n >> 16) & 255) * k), g = Math.round(((n >> 8) & 255) * k), b = Math.round((n & 255) * k);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }
  // 按比例提亮（k > 0）或压暗（k < 0），染色后用来保住色阶
  function tone(hex, k) {
    var m = /^#?([0-9a-f]{6})$/i.exec(hex);
    if (!m) return hex;
    var n = parseInt(m[1], 16);
    var f = function (c) { return Math.max(0, Math.min(255, Math.round(k >= 0 ? c + (255 - c) * k : c * (1 + k)))); };
    return '#' + ((1 << 24) + (f((n >> 16) & 255) << 16) + (f((n >> 8) & 255) << 8) + f(n & 255)).toString(16).slice(1);
  }
  function lum(hex) {
    var m = /^#?([0-9a-f]{6})$/i.exec(hex);
    if (!m) return 1;
    var n = parseInt(m[1], 16);
    return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  }
  // 染色后的三个色阶：亮色往暗压、暗色往亮提，否则深色配饰会糊成一片
  function tones(hex) {
    return lum(hex) > 0.32 ? [tone(hex, -0.16), hex, tone(hex, -0.07)] : [tone(hex, 0.26), hex, tone(hex, 0.14)];
  }
  function texMat(T, tex) { return new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide }); }

  // ---------- 平面小件 ----------
  function shapeMesh(T, pts, color) {
    var s = new T.Shape(), i;
    s.moveTo(pts[0][0], pts[0][1]);
    for (i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]);
    s.closePath();
    return new T.Mesh(new T.ShapeGeometry(s), flatD(T, color));
  }
  // 沿法线等距外扩：比按质心放射外扩的描边粗细更均匀，转角处按夹角补足（限制尖角外扩）
  function growPts(pts, grow) {
    var n = pts.length, i, area = 0;
    for (i = 0; i < n; i++) { var p = pts[i], q = pts[(i + 1) % n]; area += p[0] * q[1] - q[0] * p[1]; }
    var sign = area >= 0 ? 1 : -1, out = [];
    for (i = 0; i < n; i++) {
      var p0 = pts[(i + n - 1) % n], p1 = pts[i], p2 = pts[(i + 1) % n];
      var e1 = [p1[0] - p0[0], p1[1] - p0[1]], e2 = [p2[0] - p1[0], p2[1] - p1[1]];
      var l1 = Math.hypot(e1[0], e1[1]) || 1, l2 = Math.hypot(e2[0], e2[1]) || 1;
      var n1 = [sign * e1[1] / l1, -sign * e1[0] / l1], n2 = [sign * e2[1] / l2, -sign * e2[0] / l2];
      var mx = n1[0] + n2[0], my = n1[1] + n2[1], ml = Math.hypot(mx, my);
      if (ml < 1e-6) { mx = n1[0]; my = n1[1]; ml = 1; }
      mx /= ml; my /= ml;
      var cs = Math.max(0.5, mx * n1[0] + my * n1[1]);
      out.push([p1[0] + mx * grow / cs, p1[1] + my * grow / cs]);
    }
    return out;
  }
  function inkedShape(T, pts, color, grow) {
    var g = new T.Group();
    var ink = shapeMesh(T, growPts(pts, grow === undefined ? 0.024 : grow), INK);
    var fill = shapeMesh(T, pts, color);
    fill.position.z = 0.006;
    ink.renderOrder = 9; fill.renderOrder = 10;
    g.add(ink, fill);
    return g;
  }
  function ellipsePts(rx, ry, n) {
    var pts = [], i;
    for (i = 0; i < (n || 48); i++) { var a = i / (n || 48) * TAU; pts.push([Math.cos(a) * rx, Math.sin(a) * ry]); }
    return pts;
  }
  function inkedDisc(T, rx, ry, color, grow) { return inkedShape(T, ellipsePts(rx, ry), color, grow); }
  // 实心小椭圆（鼻孔这类不需要描边的小件）
  function solidOval(T, rx, ry, color) {
    var m = shapeMesh(T, ellipsePts(rx, ry), color);
    m.renderOrder = 11;
    return m;
  }
  // 两头收圆的叶片（sin 的 0.62 次方让两端是圆头而不是尖头）
  function leafPts(len, wid) {
    var top = [], bot = [], pts = [], i, n = 16;
    for (i = 0; i <= n; i++) {
      var t = i / n, k = Math.pow(Math.max(0, Math.sin(t * Math.PI)), 0.62) * wid * 0.5 * (1 - 0.25 * t);
      top.push([t * len, k]); bot.push([t * len, -k]);
    }
    for (i = 0; i <= n; i++) pts.push(top[i]);
    for (i = n - 1; i >= 1; i--) pts.push(bot[i]);
    return pts;
  }
  function triPts(w, h) { return [[-w / 2, 0], [w / 2, 0], [0, -h]]; }
  // 把多边形的每个角用圆弧倒角（Q 版圆角），r 为圆角半径
  function roundPolyPts(pts, r, n) {
    var out = [], m = pts.length, i, j;
    n = n || 7;
    for (i = 0; i < m; i++) {
      var p0 = pts[(i + m - 1) % m], p1 = pts[i], p2 = pts[(i + 1) % m];
      var v1 = [p0[0] - p1[0], p0[1] - p1[1]], v2 = [p2[0] - p1[0], p2[1] - p1[1]];
      var l1 = Math.hypot(v1[0], v1[1]) || 1, l2 = Math.hypot(v2[0], v2[1]) || 1;
      var rr = Math.min(r, l1 * 0.46, l2 * 0.46);
      var a = [p1[0] + v1[0] / l1 * rr, p1[1] + v1[1] / l1 * rr];
      var b = [p1[0] + v2[0] / l2 * rr, p1[1] + v2[1] / l2 * rr];
      for (j = 0; j <= n; j++) {
        var t = j / n, u = 1 - t;
        out.push([u * u * a[0] + 2 * u * t * p1[0] + t * t * b[0], u * u * a[1] + 2 * u * t * p1[1] + t * t * b[1]]);
      }
    }
    return out;
  }
  // Q 版圆耳朵 / 圆鳍 / 圆叶：底边平、顶部收圆。tip 是「尖度」：0.1 很圆，0.25 适中，0.4 偏尖
  function earPts(w, h, tip) {
    var t = tip === undefined ? 0.15 : tip;
    var rr = Math.max(0.05, Math.min(0.5, 0.5 - t));
    return roundPolyPts([[-w / 2, 0], [w / 2, 0], [0, h]], rr * Math.min(w, h), 8);
  }
  // Q 版圆头牙：圆角三角（triPts 的圆润替代，尖端朝 -y）
  function fangPts(w, h) {
    return roundPolyPts([[-w / 2, 0], [w / 2, 0], [0, -h]], Math.min(w, h) * 0.34, 6);
  }
  // 圆角矩形
  function roundRectPts(w, h, r) {
    var pts = [], i, n = 14, hw = w / 2 - r, hh = h / 2 - r;
    [[hw, hh, 0], [-hw, hh, 1], [-hw, -hh, 2], [hw, -hh, 3]].forEach(function (c) {
      for (i = 0; i <= n; i++) {
        var a = (c[2] + i / n) * Math.PI / 2;
        pts.push([c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]);
      }
    });
    return pts;
  }

  // 脖子上的围巾 / 项圈：一条中间下垂的弧形带子（两端收圆）
  function bandPts(w, h, sag, n) {
    var top = [], bot = [], pts = [], i;
    n = n || 28;
    for (i = 0; i <= n; i++) {
      var t = i / n, x = (t - 0.5) * w, u = (t - 0.5) * 2, y = -sag * (1 - u * u);
      var k = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 6)), 0.5);
      top.push([x, y + h / 2 * k]); bot.push([x, y - h / 2 * k]);
    }
    for (i = 0; i <= n; i++) pts.push(top[i]);
    for (i = n - 1; i >= 1; i--) pts.push(bot[i]);
    return pts;
  }
  // 蓬松毛绒头套的外轮廓：一圈小波浪
  function fluffyShape(a) { return 1 + 0.024 * Math.sin(a * 16); }

  // ---------- 外轮廓（极坐标半径函数） ----------
  function ellipseR(ox, oyTop, oyBot) {
    return function (a) {
      var c = Math.cos(a), s = Math.sin(a), oy = s >= 0 ? oyTop : (oyBot === undefined ? oyTop : oyBot);
      var r = 1 / Math.sqrt((c / ox) * (c / ox) + (s / oy) * (s / oy));
      return [c * r, s * r];
    };
  }
  function superR(ox, oy, n) {
    return function (a) {
      var c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a));
      var r = 1 / Math.pow(Math.pow(c / ox, n) + Math.pow(s / oy, n), 1 / n);
      return [Math.cos(a) * r, Math.sin(a) * r];
    };
  }
  function triR(R, k) {
    return function (a) { var r = R * (1 + k * Math.cos(3 * (a - Math.PI / 2))); return [Math.cos(a) * r, Math.sin(a) * r]; };
  }
  function withNotch(fn, a0, width, depth) {
    return function (a) {
      var p = fn(a), d = a - a0;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      var r0 = Math.hypot(p[0], p[1]) || 1, r = r0 - depth * Math.exp(-(d * d) / (width * width));
      return [p[0] / r0 * r, p[1] / r0 * r];
    };
  }
  function withBump(fn, a0, width, height) {
    return function (a) {
      var p = fn(a), d = a - a0;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      var r0 = Math.hypot(p[0], p[1]) || 1, r = r0 + height * Math.exp(-(d * d) / (width * width));
      return [p[0] / r0 * r, p[1] / r0 * r];
    };
  }
  function withRipple(fn, n, amp) {
    return function (a) {
      var p = fn(a), r0 = Math.hypot(p[0], p[1]) || 1, r = r0 * (1 + amp * Math.sin(a * n));
      return [p[0] / r0 * r, p[1] / r0 * r];
    };
  }

  // ---------- 圈形头套 ----------
  function ringPoint(o, a, t, lift) {
    var hole = o.hole || HOLE;
    var z0 = o.z === undefined ? RING_Z : o.z, dz = o.depth === undefined ? RING_DEPTH : o.depth;
    var Po = o.outer(a), Pi = [Math.cos(a) * hole.rx, hole.cy + Math.sin(a) * hole.ry];
    var b = t * Math.PI, cb = Math.cos(b), sb = Math.sin(b);
    var mx = (Po[0] + Pi[0]) / 2, my = (Po[1] + Pi[1]) / 2, hx = (Po[0] - Pi[0]) / 2, hy = (Po[1] - Pi[1]) / 2;
    return [mx + cb * hx, my + cb * hy, z0 + sb * dz + (lift || 0)];
  }
  function ringPainter(c, W, H, o) {
    var hole = o.hole || HOLE, outer = o.outer;
    var inner = function (a) { return [Math.cos(a) * hole.rx, hole.cy + Math.sin(a) * hole.ry]; };
    var midR = function (a) { var Po = outer(a), Pi = inner(a); return Math.hypot((Po[0] + Pi[0]) / 2, (Po[1] + Pi[1]) / 2); };
    var bandW = function (a) { var Po = outer(a), Pi = inner(a); return Math.hypot(Po[0] - Pi[0], Po[1] - Pi[1]); };
    var X = function (a) { return a / TAU * W; };
    var Y = function (t) { return t * 0.5 * H; };
    var ua = function (a) { return W / (TAU * Math.max(0.25, midR(a))); };
    var ut = function (a) { return 0.5 * H / Math.max(0.05, bandW(a)); };
    var each = function (fn) { fn(0); fn(-TAU); fn(TAU); };
    return {
      fill: function (color) { c.fillStyle = color; c.fillRect(0, 0, W, H); },
      band: function (t0, t1, color, a0, a1) {
        c.fillStyle = color;
        var x0 = a0 === undefined ? 0 : X(a0), x1 = a1 === undefined ? W : X(a1);
        c.fillRect(x0, Y(t0), x1 - x0, Y(t1) - Y(t0));
      },
      wave: function (t0, t1, color, n, amp, a0, a1) {
        var from = a0 === undefined ? 0 : a0, to = a1 === undefined ? TAU : a1, N = 260, i;
        c.fillStyle = color; c.beginPath();
        for (i = 0; i <= N; i++) { var a = from + (to - from) * i / N; c.lineTo(X(a), Y(t0 + Math.sin(a * n) * amp)); }
        for (i = N; i >= 0; i--) { var b = from + (to - from) * i / N; c.lineTo(X(b), Y(t1 + Math.sin(b * n) * amp)); }
        c.closePath(); c.fill();
      },
      dot: function (a, t, r, color) {
        c.fillStyle = color;
        each(function (off) { c.beginPath(); c.ellipse(X(a + off), Y(t), r * ua(a), r * ut(a), 0, 0, TAU); c.fill(); });
      },
      circle: function (a, t, r, fill, stroke, sw) {
        each(function (off) {
          c.beginPath(); c.ellipse(X(a + off), Y(t), r * ua(a), r * ut(a), 0, 0, TAU);
          if (fill) { c.fillStyle = fill; c.fill(); }
          if (stroke) { c.strokeStyle = stroke; c.lineWidth = sw || 4; c.stroke(); }
        });
      },
      quad: function (a, t, w, h, rot, fill, stroke) {
        var ux = ua(a), uy = ut(a), cs = Math.cos(rot || 0), sn = Math.sin(rot || 0);
        each(function (off) {
          var pts = [[-w, -h], [w, -h], [w, h], [-w, h]].map(function (p) {
            var x = p[0] * cs - p[1] * sn, y = p[0] * sn + p[1] * cs;
            return [X(a + off) + x * ux, Y(t) + y * uy];
          });
          c.beginPath();
          pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); });
          c.closePath();
          if (fill) { c.fillStyle = fill; c.fill(); }
          if (stroke) { c.strokeStyle = stroke; c.lineWidth = 5; c.stroke(); }
        });
      },
      hline: function (a0, a1, t, w, color) {
        c.strokeStyle = color; c.lineCap = 'round'; c.lineWidth = w * ut((a0 + a1) / 2);
        c.beginPath(); c.moveTo(X(a0), Y(t)); c.lineTo(X(a1), Y(t)); c.stroke();
      },
      vline: function (a, t0, t1, w, color) {
        c.strokeStyle = color; c.lineCap = 'round'; c.lineWidth = w * ua(a);
        c.beginPath(); c.moveTo(X(a), Y(t0)); c.lineTo(X(a), Y(t1)); c.stroke();
      },
      line: function (a0, t0, a1, t1, w, color) {
        c.strokeStyle = color; c.lineCap = 'round';
        c.lineWidth = w * Math.sqrt(ua((a0 + a1) / 2) * ut((a0 + a1) / 2));
        c.beginPath(); c.moveTo(X(a0), Y(t0)); c.lineTo(X(a1), Y(t1)); c.stroke();
      }
    };
  }
  function ringDef(o) {
    var hole = o.hole || HOLE;
    return function (T) {
      var g = new T.Group();
      var z0 = o.z === undefined ? RING_Z : o.z, dz = o.depth === undefined ? RING_DEPTH : o.depth;
      var surf = function (u, v, kOut, kIn, kz) {
        var a = u * TAU, b = v * TAU;
        var Po = o.outer(a), Pi = [Math.cos(a) * hole.rx, hole.cy + Math.sin(a) * hole.ry];
        var mx = (Po[0] + Pi[0]) / 2, my = (Po[1] + Pi[1]) / 2, hx = (Po[0] - Pi[0]) / 2, hy = (Po[1] - Pi[1]) / 2;
        var cb = Math.cos(b), sb = Math.sin(b), k = cb >= 0 ? kOut : kIn;
        return [mx + cb * hx * k, my + cb * hy * k, z0 + sb * dz * kz];
      };
      var W = 2048, H = 1024;
      var tex = canvasTex(T, W, H, function (c) { o.paint(ringPainter(c, W, H, o)); });
      var main = new T.Mesh(paramGeo(T, function (u, v) { return surf(u, v, 1, 1, 1); }, 160, 40), texMat(T, tex));
      var ink = new T.Mesh(paramGeo(T, function (u, v) { return surf(u, v, 1.04, 0.96, 1.04); }, 160, 40), inkBack(T));
      main.renderOrder = 6; ink.renderOrder = 5;
      g.add(ink, main);
      if (o.extras) o.extras(T, g, { at: function (a, t, lift) { return ringPoint(o, a, t, lift); }, hole: hole });
      return g;
    };
  }

  // ---------- 穹顶头套 ----------
  function domePainter(c, W, H) {
    var X = function (a) { return a / TAU * W; };
    var Y = function (v) { return v * H; };
    return {
      fill: function (color) { c.fillStyle = color; c.fillRect(0, 0, W, H); },
      band: function (v0, v1, color, a0, a1) {
        c.fillStyle = color;
        var x0 = a0 === undefined ? 0 : X(a0), x1 = a1 === undefined ? W : X(a1);
        c.fillRect(x0, Y(v0), x1 - x0, Y(v1) - Y(v0));
      },
      stripe: function (a0, a1, color, v0, v1) {
        var from = v0 === undefined ? 0 : v0, to = v1 === undefined ? 1 : v1;
        c.fillStyle = color; c.fillRect(X(a0), Y(from), X(a1) - X(a0), Y(to) - Y(from));
      },
      wavyStripe: function (a0, a1, color, n, amp, v0, v1) {
        var N = 60, i, from = v0 === undefined ? 0 : v0, to = v1 === undefined ? 1 : v1;
        c.fillStyle = color; c.beginPath();
        for (i = 0; i <= N; i++) { var a = a0 + (a1 - a0) * i / N; c.lineTo(X(a), Y(from)); }
        for (i = N; i >= 0; i--) { var b = a0 + (a1 - a0) * i / N; c.lineTo(X(b), Y(to + Math.sin(b * n) * amp)); }
        c.closePath(); c.fill();
      },
      path: function (color, pts) {
        c.fillStyle = color; c.beginPath();
        for (var i = 0; i < pts.length; i++) c.lineTo(X(pts[i][0]), Y(pts[i][1]));
        c.closePath(); c.fill();
      },
      dash: function (a, v, da, dv, w, color) {
        c.strokeStyle = color; c.lineCap = 'round'; c.lineWidth = w;
        c.beginPath(); c.moveTo(X(a), Y(v)); c.lineTo(X(a + da), Y(v + dv)); c.stroke();
      },
      // 沿 (a,v) 折线画一条圆头笔触（褶皱、筋线）
      curve: function (pts, w, color) {
        c.strokeStyle = color; c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = w;
        c.beginPath();
        for (var i = 0; i < pts.length; i++) { if (i) c.lineTo(X(pts[i][0]), Y(pts[i][1])); else c.moveTo(X(pts[i][0]), Y(pts[i][1])); }
        c.stroke();
      }
    };
  }
  function plainDome(T, color, o) {
    var g = new T.Group();
    var surf = function (u, v, k) {
      var a = u * TAU, phi = v * o.phiMax, sp = Math.sin(phi), cp = Math.cos(phi);
      return [Math.cos(a) * sp * o.rx * k, Math.sin(a) * sp * o.ry * k + o.cy, -cp * o.rz * k];
    };
    var main = new T.Mesh(paramGeo(T, function (u, v) { return surf(u, v, 1); }, 96, 30), flatD(T, color));
    var ink = new T.Mesh(paramGeo(T, function (u, v) { return surf(u, v, 1.03); }, 96, 30), inkBack(T));
    main.renderOrder = 4; ink.renderOrder = 3;
    g.add(ink, main);
    return g;
  }
  function domeDef(o) {
    return function (T) {
      var g = new T.Group();
      var pm = function (a) {
        var s = Math.sin(a), w = Math.pow(Math.abs(s), o.topPow || 1.6);
        var pb = o.phiBottom === undefined ? o.phiSide : o.phiBottom;
        return o.phiSide + ((s >= 0 ? o.phiTop : pb) - o.phiSide) * w;
      };
      var surf = function (u, v, k) {
        var a = u * TAU, phi = v * pm(a), sp = Math.sin(phi), cp = Math.cos(phi);
        return [Math.cos(a) * sp * o.rx * k, Math.sin(a) * sp * o.ry * k + o.cy, -cp * o.rz * k];
      };
      var point = function (a, v, lift) {
        var phi = v * pm(a), sp = Math.sin(phi), cp = Math.cos(phi);
        var x = Math.cos(a) * sp * o.rx, y = Math.sin(a) * sp * o.ry + o.cy, z = -cp * o.rz;
        var nx = x / (o.rx * o.rx), ny = (y - o.cy) / (o.ry * o.ry), nz = z / (o.rz * o.rz);
        var n = Math.hypot(nx, ny, nz) || 1;
        nx /= n; ny /= n; nz /= n;
        return { p: new T.Vector3(x + nx * lift, y + ny * lift, z + nz * lift), n: new T.Vector3(nx, ny, nz) };
      };
      var W = 2048, H = 2048;
      var tex = canvasTex(T, W, H, function (c) { o.paint(domePainter(c, W, H)); });
      var main = new T.Mesh(paramGeo(T, function (u, v) { return surf(u, v, 1); }, 128, 40), texMat(T, tex));
      var ink = new T.Mesh(paramGeo(T, function (u, v) { return surf(u, v, 1.03); }, 128, 40), inkBack(T));
      main.renderOrder = 6; ink.renderOrder = 5;
      g.add(ink, main);
      var pts = [], i, N = 128;
      for (i = 0; i < N; i++) { var p = surf(i / N, 1, 1); pts.push(new T.Vector3(p[0], p[1], p[2])); }
      var curve = new T.CatmullRomCurve3(pts, true);
      var rimR = (o.rim && o.rim.r) || 0.045;
      var rimInk = new T.Mesh(new T.TubeGeometry(curve, 180, rimR + 0.012, 14, true), inkBack(T));
      var rim = new T.Mesh(new T.TubeGeometry(curve, 180, rimR, 14, true), flat(T, (o.rim && o.rim.color) || '#ffffff'));
      rimInk.renderOrder = 7; rim.renderOrder = 8;
      g.add(rimInk, rim);
      // 开口内沿：从开口边缘往里、往脸的方向收的厚边（毛绒头套的厚度）
      var LIP_W = o.lipW === undefined ? 0.1 : o.lipW;
      var lipPoint = function (a, s, lift) {
        var rp = surf(a / TAU, 1, 1);
        var rr = Math.hypot(rp[0], rp[1]) || 1, k = Math.max(0.12, rr - LIP_W) / rr;
        var zin = Math.max(0.05, rp[2] - 0.24);
        var b = Math.sin(s * Math.PI) * 0.03;
        return new T.Vector3(rp[0] * (1 + (k - 1) * s), rp[1] * (1 + (k - 1) * s), rp[2] + (zin - rp[2]) * s + b + (lift || 0));
      };
      var lipCol = (o.rim && o.rim.color) || '#ffffff';
      var lipGeo = function (s0, s1) {
        return paramGeo(T, function (u, v) { var p = lipPoint(u * TAU, s0 + (s1 - s0) * v, 0); return [p.x, p.y, p.z]; }, 160, 6);
      };
      var lip = new T.Mesh(lipGeo(0, 0.45), flatD(T, lipCol));
      var lipShade = new T.Mesh(lipGeo(0.45, 1), flatD(T, shade(lipCol, 0.84)));
      lip.renderOrder = 6; lipShade.renderOrder = 6;
      g.add(lip, lipShade);
      if (o.extras) {
        o.extras(T, g, {
          point: point,
          // 把小件贴到穹顶表面（位置落在曲面上、朝向沿法线），不会悬空
          onSurf: function (mesh, x, y, lift) {
            return surfPlace(T, { rx: o.rx, ry: o.ry, rz: o.rz, cy: o.cy }, mesh, x, y, lift === undefined ? 0.03 : lift);
          },
          lipPoint: lipPoint,
          place: function (mesh, a, v, lift) {
            var q = point(a, v, lift);
            mesh.position.copy(q.p);
            mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), q.n);
            return mesh;
          },
          rimPoint: function (a, lift) { var s = surf(a / TAU, 1, 1); return new T.Vector3(s[0], s[1], s[2] + (lift || 0)); },
          rimTop: (function () { var s = surf(0.25, 1, 1); return s[1]; })(),
          frontZ: (function () { var s = surf(0.25, 1, 1); return s[2]; })(),
          flat: function (mesh, x, y, lift) {
            mesh.position.set(x, y, (function () { var s = surf(0.25, 1, 1); return s[2]; })() + (lift === undefined ? 0.03 : lift));
            return mesh;
          },
          top: o.ry + o.cy,
          rx: o.rx, ry: o.ry, rz: o.rz, cy: o.cy
        });
      }
      return g;
    };
  }

  // ---------- 球形头套 ----------
  // 整颗球包住头，正面留一个椭圆开口（参考图里的毛绒头套都是这种形状）。
  // o.hole 是开口椭圆，o.shape(a) 微调外轮廓（苹果顶部凹坑、吐司圆角方形等）。
  function bumpAt(a, c, w) { var t = a - c; t = Math.atan2(Math.sin(t), Math.cos(t)); return Math.exp(-(t * t) / (w * w)); }
  function superShape(rx, ry, n) {
    return function (a) {
      var c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a));
      var rs = 1 / Math.pow(Math.pow(c / rx, n) + Math.pow(s / ry, n), 1 / n);
      var re = 1 / Math.sqrt((c / rx) * (c / rx) + (s / ry) * (s / ry));
      return rs / re;
    };
  }
  function ballDef(o) {
    return function (T) {
      var g = new T.Group();
      var hole = o.hole || HOLE;
      var shape = o.shape || function () { return 1; };
      var ballR = function (a) {
        var c = Math.cos(a), s = Math.sin(a);
        return shape(a) / Math.sqrt((c / o.rx) * (c / o.rx) + (s / o.ry) * (s / o.ry));
      };
      // 从球心沿角度 a 出发，与开口椭圆的交点半径
      var openR = function (a) {
        var c = Math.cos(a), s = Math.sin(a), d = o.cy - hole.cy;
        var A = c * c / (hole.rx * hole.rx) + s * s / (hole.ry * hole.ry);
        var B = 2 * d * s / (hole.ry * hole.ry);
        var C = d * d / (hole.ry * hole.ry) - 1;
        var disc = B * B - 4 * A * C;
        return disc > 0 ? (-B + Math.sqrt(disc)) / (2 * A) : ballR(a) * 0.9;
      };
      var pm = function (a) {
        var k = openR(a) / ballR(a);
        return Math.PI - Math.asin(Math.max(0.08, Math.min(0.985, k)));
      };
      var surf = function (u, v, k) {
        var a = u * TAU, phi = v * pm(a), sp = Math.sin(phi), cp = Math.cos(phi);
        var R = ballR(a) * k;
        return [Math.cos(a) * sp * R, Math.sin(a) * sp * R + o.cy, -cp * o.rz * k];
      };
      var point = function (a, v, lift) {
        var phi = v * pm(a), sp = Math.sin(phi), cp = Math.cos(phi), R = ballR(a);
        var x = Math.cos(a) * sp * R, y = Math.sin(a) * sp * R + o.cy, z = -cp * o.rz;
        var nx = x / (o.rx * o.rx), ny = (y - o.cy) / (o.ry * o.ry), nz = z / (o.rz * o.rz);
        var n = Math.hypot(nx, ny, nz) || 1;
        nx /= n; ny /= n; nz /= n;
        return { p: new T.Vector3(x + nx * lift, y + ny * lift, z + nz * lift), n: new T.Vector3(nx, ny, nz) };
      };
      var W = 2048, H = 2048;
      var tex = canvasTex(T, W, H, function (c) {
        var P = domePainter(c, W, H);
        var X = function (a) { return a / TAU * W; }, Y = function (v) { return v * H; };
        // 按正面视角的半径比例上色：f=1 是外轮廓，f 越小越靠近开口
        P.arc = function (color, f0, f1, a0, a1) {
          var from = a0 === undefined ? 0 : a0, to = a1 === undefined ? TAU : a1, N = 144, i;
          var vOf = function (a, f) { return Math.asin(Math.max(0, Math.min(0.999, f))) / pm(a); };
          c.fillStyle = color; c.beginPath();
          for (i = 0; i <= N; i++) { var a = from + (to - from) * i / N; c.lineTo(X(a), Y(vOf(a, f1))); }
          for (i = N; i >= 0; i--) { var b = from + (to - from) * i / N; c.lineTo(X(b), Y(vOf(b, f0))); }
          c.closePath(); c.fill();
        };
        o.paint(P);
      });
      var op = o.opacity === undefined ? 1 : o.opacity;
      var mainMat = texMat(T, tex);
      // 半透明塑料袋：只画朝外的一面，免得前后两层叠在一起深浅不均
      if (op < 1) { mainMat.transparent = true; mainMat.opacity = op; mainMat.side = T.FrontSide; }
      var main = new T.Mesh(paramGeo(T, function (u, v) { return surf(u, v, 1); }, 160, 48), mainMat);
      var ink = new T.Mesh(paramGeo(T, function (u, v) { return surf(u, v, 1.03); }, 160, 48), inkBack(T));
      main.renderOrder = 6; ink.renderOrder = 5;
      g.add(ink, main);
      var pts = [], i, N = 160;
      for (i = 0; i < N; i++) { var p = surf(i / N, 1, 1); pts.push(new T.Vector3(p[0], p[1], p[2])); }
      var curve = new T.CatmullRomCurve3(pts, true);
      var rimR = (o.rim && o.rim.r) || 0.045;
      var rimInk = new T.Mesh(new T.TubeGeometry(curve, 220, rimR + 0.014, 14, true), inkBack(T));
      var rim = new T.Mesh(new T.TubeGeometry(curve, 220, rimR, 14, true), flat(T, (o.rim && o.rim.color) || '#ffffff'));
      rimInk.renderOrder = 7; rim.renderOrder = 8;
      g.add(rimInk, rim);
      // 开口内沿：从开口边缘往里、往脸的方向收的厚边（毛绒头套的厚度），
      // 把边缘和猫脸之间的空隙填住，低头时不会从缝里看进去
      var LIP_W = o.lipW === undefined ? 0.1 : o.lipW;
      var lipPoint = function (a, s, lift) {
        var rp = surf(a / TAU, 1, 1);
        var rin = Math.max(0.12, openR(a) - LIP_W);
        var xin = Math.cos(a) * rin, yin = Math.sin(a) * rin + o.cy;
        var zin = Math.max(0.05, rp[2] - 0.24);
        var b = Math.sin(s * Math.PI) * 0.03;
        return new T.Vector3(rp[0] + (xin - rp[0]) * s, rp[1] + (yin - rp[1]) * s, rp[2] + (zin - rp[2]) * s + b + (lift || 0));
      };
      var lipCol = (o.rim && o.rim.color) || '#ffffff';
      var lipGeo = function (s0, s1) {
        return paramGeo(T, function (u, v) { var p = lipPoint(u * TAU, s0 + (s1 - s0) * v, 0); return [p.x, p.y, p.z]; }, 160, 6);
      };
      var lip = new T.Mesh(lipGeo(0, 0.45), flatD(T, lipCol));
      var lipShade = new T.Mesh(lipGeo(0.45, 1), flatD(T, o.lipShade === false ? lipCol : shade(lipCol, 0.84)));
      lip.renderOrder = 6; lipShade.renderOrder = 6;
      g.add(lip, lipShade);
      if (o.extras) {
        var topS = surf(0.25, 1, 1);
        o.extras(T, g, {
          point: point,
          place: function (mesh, a, v, lift) {
            var q = point(a, v, lift);
            mesh.position.copy(q.p);
            mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), q.n);
            return mesh;
          },
          rimPoint: function (a, lift) { var s = surf(a / TAU, 1, 1); return new T.Vector3(s[0], s[1], s[2] + (lift || 0)); },
          lipPoint: lipPoint,
          rimTop: hole.cy + hole.ry,
          rimBottom: hole.cy - hole.ry,
          frontZ: topS[2],
          flat: function (mesh, x, y, lift) { mesh.position.set(x, y, topS[2] + (lift === undefined ? 0.03 : lift)); return mesh; },
          top: o.ry * shape(Math.PI / 2) + o.cy,
          rx: o.rx, ry: o.ry, rz: o.rz, cy: o.cy, hole: hole, ballR: ballR, pm: pm
        });
      }
      return g;
    };
  }

  // 球形头套的通用尺寸：整颗球 + 正面椭圆开口（额头留出放动物五官的位置）
  var BALL = { rx: 1.12, ry: 1.06, rz: 0.94, cy: 0.04 };
  var FACE = { rx: 0.74, ry: 0.5, cy: -0.08 };
  function ballOpts(extra) {
    var o = { rx: BALL.rx, ry: BALL.ry, rz: BALL.rz, cy: BALL.cy, hole: { rx: FACE.rx, ry: FACE.ry, cy: FACE.cy } }, k;
    for (k in extra) o[k] = extra[k];
    return o;
  }
  // 把已经摆好朝向的小件贴到头套表面：外层 Group 负责贴面，内层保留自己的旋转
  function placed(T, H, mesh, x, y, lift) {
    var g = new T.Group();
    g.add(mesh);
    return surfPlace(T, H, g, x, y, lift);
  }
  // 一头粗一头细的圆头豆形（两个圆的外公切线连起来），用来画卡通高光
  function beanPts(len, r1, r2) {
    var pts = [], i, n = 20, phi = Math.asin(Math.max(-1, Math.min(1, (r1 - r2) / len)));
    for (i = 0; i <= n; i++) { var a = Math.PI / 2 + phi + (Math.PI - 2 * phi) * i / n; pts.push([Math.cos(a) * r1, Math.sin(a) * r1]); }
    for (i = 0; i <= n; i++) { var b = -(Math.PI / 2 + phi) + (Math.PI + 2 * phi) * i / n; pts.push([len + Math.cos(b) * r2, Math.sin(b) * r2]); }
    return pts;
  }
  // 左上角高光：一颗顺着头套弧度的圆头豆形 + 顺着弧线排下去的一颗小圆点（withDot=false 时只有豆形）
  function shine(T, H, x, y, len, rot, withDot) {
    var g = new T.Group();
    var bean = shapeMesh(T, beanPts(len * 1.5, len * 0.32, len * 0.15), '#ffffff');
    bean.position.set(-len * 0.75, 0, 0);
    bean.renderOrder = 11;
    g.add(bean);
    if (withDot !== false) {
      var d = shapeMesh(T, ellipsePts(len * 0.2, len * 0.2), '#ffffff');
      d.position.set(-len * 1.4, -len * 0.5, 0);
      d.renderOrder = 11;
      g.add(d);
    }
    g.rotation.z = rot === undefined ? 0.5 : rot;
    return placed(T, H, g, x, y, 0.03);
  }
  // 沿开口边缘等距排牙，尖端朝向开口中心；a0/a1 省略时排满一圈
  function rimTeeth(T, g, H, count, w, h, a0, a1) {
    var M = 240, pts = [], len = [0], i;
    var from = a0 === undefined ? 0 : a0, to = a1 === undefined ? TAU : a1;
    for (i = 0; i <= M; i++) pts.push(H.rimPoint(from + (to - from) * i / M, 0.035));
    for (i = 1; i <= M; i++) len.push(len[i - 1] + pts[i].distanceTo(pts[i - 1]));
    var step = len[M] / count;
    for (i = 0; i < count; i++) {
      var target = (i + 0.5) * step, k = 0;
      while (k < M - 1 && len[k + 1] < target) k++;
      var p0 = pts[k], p1 = pts[k + 1];
      var t = (target - len[k]) / Math.max(1e-6, len[k + 1] - len[k]);
      var pos = p0.clone().lerp(p1, t);
      var tooth = inkedShape(T, fangPts(w, h), '#fffdf9');
      tooth.position.copy(pos);
      tooth.rotation.z = Math.atan2(-pos.x, -(H.hole.cy - pos.y));
      g.add(tooth);
    }
  }

  // ---------- 头套清单 ----------
  var DEFS = {};
  var ORDER = [];
  function def(id, name, hideEars, build, earScale) {
    DEFS[id] = { id: id, name: name, hideEars: !!hideEars, build: build, earScale: earScale || 1 };
    ORDER.push(id);
  }

  // ---------- 小件 ----------
  function lemonMesh(T, r) {
    var tex = canvasTex(T, 128, 128, function (c) {
      c.fillStyle = '#f7e04a'; c.beginPath(); c.arc(64, 64, 62, 0, TAU); c.fill();
      c.fillStyle = '#fff6c2'; c.beginPath(); c.arc(64, 64, 50, 0, TAU); c.fill();
      c.strokeStyle = '#f0c93a'; c.lineWidth = 5;
      for (var i = 0; i < 6; i++) {
        var a = i / 6 * TAU;
        c.beginPath(); c.moveTo(64, 64); c.lineTo(64 + Math.cos(a) * 48, 64 + Math.sin(a) * 48); c.stroke();
      }
    });
    var g = new T.Group();
    var ink = new T.Mesh(new T.CircleGeometry(r + 0.024, 44), flat(T, INK));
    var m = new T.Mesh(new T.CircleGeometry(r, 44), new T.MeshBasicMaterial({ map: tex }));
    m.position.z = 0.006;   // 贴图盘要略高于描边盘，否则同深度会互相打架出黑点
    ink.renderOrder = 9; m.renderOrder = 10;
    g.add(ink, m);
    return g;
  }
  // 骨头：原点在两个圆头那一端，柄沿 -x 伸出去（方便把柄埋进头套里）。
  // 三块先整体铺一层描边、再整体铺一层填色，接缝处不会出现内部黑线（否则像一朵云）。
  function boneMesh(T, len, r) {
    var g = new T.Group(), i;
    var knob = ellipsePts(r * 0.86, r * 0.86, 36), off = r * 0.8;
    var parts = [
      [[-len, -r * 0.5], [0, -r * 0.5], [0, r * 0.5], [-len, r * 0.5]],
      knob.map(function (p) { return [p[0] + r * 0.22, p[1] + off]; }),
      knob.map(function (p) { return [p[0] + r * 0.22, p[1] - off]; })
    ];
    for (i = 0; i < parts.length; i++) {
      var ink = shapeMesh(T, growPts(parts[i], 0.024), INK);
      ink.renderOrder = 9;
      g.add(ink);
    }
    for (i = 0; i < parts.length; i++) {
      var fill = shapeMesh(T, parts[i], '#fffaf0');
      fill.position.z = 0.006 + i * 0.002;
      fill.renderOrder = 10;
      g.add(fill);
    }
    return g;
  }
  function stemMesh(T, h, w, color) {
    var g = new T.Group();
    var hh = h + w * 1.2;
    var m = inkedShape(T, roundRectPts(w * 2.2, hh, w * 0.95), color || '#7a4a22');
    m.position.y = h / 2;
    g.add(m);
    return g;
  }
  function calyxMesh(T, n, len, wid, color) {
    var g = new T.Group(), i;
    for (i = 0; i < n; i++) {
      var leaf = inkedShape(T, earPts(wid, len, 0.2), color || '#5aa845');
      leaf.rotation.z = (i / n) * TAU + 0.3;
      g.add(leaf);
    }
    return g;
  }

  // ---------- 圈形头套（圆圈处露出猫脸） ----------

  def('toastring', '吐司圈头套', true, ringDef({
    outer: withBump(withBump(superR(1.16, 1.06, 3.4), Math.PI / 2 - 0.72, 0.24, 0.1), Math.PI / 2 + 0.72, 0.24, 0.1),
    paint: function (P) {
      P.fill('#fbeecb');
      P.band(0.0, 0.2, '#c8874a');
      P.band(0.2, 0.3, '#e9b877');
      P.band(0.55, 1.0, '#fff6dd');
      // 面包气孔
      [[0.35, 0.5], [1.0, 0.66], [2.6, 0.45], [3.3, 0.62], [4.2, 0.5], [5.2, 0.66], [5.9, 0.45]].forEach(function (s) {
        P.dot(s[0], s[1], 0.045, '#ecd6a2');
      });
      // 煎蛋
      P.circle(0.85, 0.45, 0.22, '#fffdf6', INK, 5);
      P.dot(0.85, 0.45, 0.09, '#f7a928');
      P.hline(1.9, 2.2, 0.45, 0.03, '#ffffff');
    }
  }));



  // 炸鸡头套（按参考图）：一整颗金黄酥脆的炸鸡腿球——右上角伸出骨头、左上角压一片柠檬
  // 轮廓基本是正圆，只留一点点不规则的小起伏表示酥皮（起伏太大会像云朵）
  var chickenShape = function (a) { return 1 + 0.007 * Math.sin(a * 19) + 0.005 * Math.sin(a * 7 + 1.3); };
  def('chickenring', '炸鸡头套', true, ballDef(ballOpts({
    rx: 1.14, ry: 1.14, rz: 0.98,
    shape: chickenShape,
    rim: { color: '#f7b65c', r: 0.05 },
    paint: function (P) {
      P.fill('#e98b2e');
      P.arc('#d97a22', 0.86, 1, Math.PI * 1.05, Math.PI * 1.95);
      // 酥皮上的小疙瘩
      for (var i = 0; i < 22; i++) {
        var a = (i * 2.399) % TAU, v = 0.58 + ((i * 0.618) % 1) * 0.38;
        P.dash(a, v, 0.03, 0.01, 30, '#d97a22');
      }
    },
    extras: function (T, g, H) {
      // 骨头：柄埋进球里，两头圆骨露在外面
      var bone = boneMesh(T, 0.56, 0.15);
      bone.position.set(0.9, H.top + 0.05, 0.0);
      bone.rotation.z = 0.85;
      g.add(bone);
      // 柠檬片
      var lemon = lemonMesh(T, 0.3);
      lemon.position.set(-0.52, H.top - 0.06, 0.04);
      g.add(lemon);
    }
  })));

  // 苹果：整颗圆球，顶部有凹坑、果柄和一片叶子
  var appleShape = function (a) {
    return 1 - 0.085 * bumpAt(a, Math.PI / 2, 0.26) + 0.045 * bumpAt(a, Math.PI / 2, 0.8) - 0.04 * bumpAt(a, -Math.PI / 2, 0.4);
  };
  function appleDef(base, dark, light) {
    return ballDef(ballOpts({
      rx: 1.14, ry: 0.94, rz: 0.96, cy: -0.02,
      shape: appleShape,
      rim: { color: light, r: 0.045 },
      paint: function (P) {
        P.fill(base);
        P.arc(dark, 0.8, 1, Math.PI * 1.08, Math.PI * 1.92);
      },
      extras: function (T, g, H) {
        var stem = stemMesh(T, 0.26, 0.04);
        stem.position.set(0, H.top - 0.1, 0.06);
        stem.rotation.z = -0.1;
        g.add(stem);
        var leaf = inkedShape(T, leafPts(0.36, 0.2), '#5aa845');
        leaf.position.set(0.04, H.top - 0.06, 0.07);
        leaf.rotation.z = 0.45;
        g.add(leaf);
        g.add(shine(T, H, -0.72, 0.4, 0.2, 0.6));
      }
    }));
  }
  // 苹果和板栗、柿子一样：保持整颗球的造型，只把猫耳朵放大到从球顶露出来
  def('applegreen', '青苹果头套', false, appleDef('#a5d442', '#86b92e', '#c9ea7a'), 1.34);
  def('applered', '红苹果头套', false, appleDef('#d92b35', '#b01e28', '#f0656c'), 1.34);




  // 板栗：上尖下圆的栗子形，顶部一个小尖芒，底部一块浅色的脐，壳上几道竖筋
  var chestnutShape = function (a) {
    return 1
      + 0.2 * bumpAt(a, Math.PI / 2, 0.26)
      - 0.07 * bumpAt(a, Math.PI / 2 - 0.85, 0.42)
      - 0.07 * bumpAt(a, Math.PI / 2 + 0.85, 0.42)
      + 0.05 * bumpAt(a, -Math.PI / 2 + 0.95, 0.5)
      + 0.05 * bumpAt(a, -Math.PI / 2 - 0.95, 0.5)
      - 0.05 * bumpAt(a, -Math.PI / 2, 0.4);
  };
  def('chestnutring', '板栗头套', false, ballDef(ballOpts({
    rx: 1.14, ry: 1.0, rz: 0.94,
    shape: chestnutShape,
    rim: { color: '#f2d6ae', r: 0.045 },
    paint: function (P) {
      P.fill('#a3562a');
      // 顶部颜色更深
      P.arc('#7f3f1b', 0.74, 1, Math.PI * 1.02, Math.PI * 1.98);
      // 栗子底的浅色脐
      P.arc('#e9c99c', 0.5, 0.92, Math.PI * 1.12, Math.PI * 1.88);
      P.arc('#f7e5c6', 0.5, 0.8, Math.PI * 1.22, Math.PI * 1.78);
      // 壳上的竖筋
      [-0.5, -0.25, 0, 0.25, 0.5].forEach(function (da) {
        P.curve([[Math.PI / 2 + da, 0.6], [Math.PI / 2 + da * 0.92, 0.78], [Math.PI / 2 + da * 0.84, 0.96]], 7, '#7f3f1b');
      });
    },
    extras: function (T, g, H) {
      // 顶部的小尖芒
      var tip = inkedShape(T, earPts(0.3, 0.26, 0.06), '#7f3f1b');
      tip.position.set(0, H.top - 0.1, 0.04);
      g.add(tip);
    }
  })), 1.5);


  // 吐司头套（按参考图）：圆角方形的吐司片，棕色面包边、奶黄面包芯，额头上有一张小熊脸
  // 吐司狗头套：圆角方形的吐司片 + 额头上一张小狗脸（两只圆耳朵、白口鼻、棕鼻头、小舌头）
  def('toasthood', '吐司狗头套', true, ballDef(ballOpts({
    rx: 1.14, ry: 1.08, rz: 0.94,
    shape: superShape(1.14, 1.08, 4),
    rim: { color: '#f6dfae', r: 0.045 },
    paint: function (P) {
      P.fill('#fbeecb');
      P.arc('#c8874a', 0.84, 1);
      P.arc('#e9b877', 0.78, 0.84);
    },
    extras: function (T, g, H) {
      [-1, 1].forEach(function (s) {
        var ear = inkedShape(T, earPts(0.46, 0.4, 0.1), '#c8874a');
        ear.position.set(s * 0.62, H.top - 0.12, 0.0);
        ear.rotation.z = -s * 0.4;
        g.add(ear);
        var inner = shapeMesh(T, earPts(0.26, 0.24, 0.1), '#f6dfae');
        inner.position.set(s * 0.62, H.top - 0.08, 0.01);
        inner.rotation.z = -s * 0.4;
        inner.renderOrder = 11;
        g.add(inner);
        g.add(surfPlace(T, H, beadEye(T, 0.06), s * 0.22, 0.74, 0.03));
        g.add(surfPlace(T, H, dot(T, 0.06, '#f59aa8'), s * 0.4, 0.62, 0.03));
      });
      g.add(surfPlace(T, H, inkedShape(T, ellipsePts(0.2, 0.15), '#fffaf2'), 0, 0.62, 0.03));
      g.add(surfPlace(T, H, inkedShape(T, ellipsePts(0.07, 0.05), '#7a4a22'), 0, 0.67, 0.05));
      var mouth = new T.Group();
      mouth.add(smileMesh(T, 0.05, '#2b2320'));
      g.add(surfPlace(T, H, mouth, 0, 0.59, 0.05));
      g.add(surfPlace(T, H, inkedShape(T, ellipsePts(0.045, 0.06), '#f58fa5'), 0, 0.52, 0.05));
    }
  })));

  // ---------- 穹顶头套 ----------
  var DOME_SNUG = { rx: 1.0, ry: 0.86, rz: 0.84, cy: 0.03, phiSide: 0.655 * Math.PI, phiTop: 0.78 * Math.PI, phiBottom: 0.8 * Math.PI, topPow: 1.6 };
  var DOME_TALL = { rx: 1.06, ry: 1.0, rz: 0.86, cy: 0.03, phiSide: 0.655 * Math.PI, phiTop: 0.8 * Math.PI, phiBottom: 0.8 * Math.PI, topPow: 1.6 };
  function domeOpts(base, extra) {
    var o = {}, k;
    for (k in base) o[k] = base[k];
    for (k in extra) o[k] = extra[k];
    return o;
  }
  function dot(T, r, color) {
    var m = new T.Mesh(new T.CircleGeometry(r, 36), flat(T, color));
    m.renderOrder = 11;
    return m;
  }
  function inkedBall(T, sx, sy, sz, color) {
    var g = new T.Group();
    var ink = new T.Mesh(new T.SphereGeometry(1, 36, 24), inkBack(T));
    ink.scale.set(sx + 0.024, sy + 0.024, sz + 0.024);
    var m = new T.Mesh(new T.SphereGeometry(1, 36, 24), flat(T, color));
    m.scale.set(sx, sy, sz);
    ink.renderOrder = 7; m.renderOrder = 8;
    g.add(ink, m);
    return g;
  }
  function inkedCone(T, r, h, color) {
    var g = new T.Group();
    var ink = new T.Mesh(new T.ConeGeometry(r + 0.024, h + 0.05, 32), inkBack(T));
    ink.position.y = h / 2 + 0.01;
    var m = new T.Mesh(new T.ConeGeometry(r, h, 32), flat(T, color));
    m.position.y = h / 2;
    ink.renderOrder = 7; m.renderOrder = 8;
    g.add(ink, m);
    return g;
  }
  function smileMesh(T, r, color) {
    var m = new T.Mesh(new T.TorusGeometry(r, 0.016, 10, 32, Math.PI), flat(T, color));
    m.rotation.z = Math.PI;
    m.renderOrder = 11;
    return m;
  }
  function teethRow(T, g, H, center, count, step, w, h, flip) {
    var hc = H.hole ? H.hole.cy : 0;
    for (var i = 0; i < count; i++) {
      var a = center + (i - (count - 1) / 2) * step;
      var p = H.lipPoint(a, 0.28, 0.05);
      var tooth = inkedShape(T, fangPts(w, h), '#fffdf9');
      tooth.position.copy(p);
      // 牙尖朝向开口中心，并顺着猫脸的坡度往前倾，避免牙尖插进脸里
      var r = Math.hypot(p.x, p.y), zh = Math.sqrt(Math.max(0.05, 0.81 - r * r));
      tooth.rotation.order = 'ZXY';
      tooth.rotation.set(-Math.atan2(r, zh) * 0.8, 0, Math.atan2(-p.x, -(hc - p.y)));
      g.add(tooth);
    }
  }

  // 黄恐龙头套（按参考图）：黄色绒面穹顶、头顶两只眼睛（眼白 + 黑瞳孔 + 内侧粉色）、两个鼻孔、
  // 上下两排圆头白牙、头顶一根圆润小尖角
  def('dragonyellow', '黄恐龙头套', true, domeDef(domeOpts(DOME_TALL, {
    rim: { color: '#fde36a', r: 0.05 },
    paint: function (P) {
      P.fill('#f7c81e');
    },
    extras: function (T, g, H) {
      [-1, 1].forEach(function (s) {
        // 头顶两侧鼓起来的眼包
        var bump = inkedBall(T, 0.3, 0.3, 0.16, '#f7c81e');
        bump.position.set(s * 0.5, H.top - 0.12, -0.02);
        g.add(bump);
        var eye = new T.Group();
        eye.add(inkedDisc(T, 0.19, 0.19, '#ffffff'));
        var pupil = dot(T, 0.115, '#1b1e26');
        pupil.position.set(-s * 0.02, -0.02, 0.01);
        eye.add(pupil);
        var pink = dot(T, 0.06, '#f47c8e');
        pink.position.set(-s * 0.125, 0.03, 0.012);
        eye.add(pink);
        eye.position.set(s * 0.5, H.top - 0.08, 0.2);
        g.add(eye);
        // 鼻孔
        g.add(H.onSurf(solidOval(T, 0.055, 0.038, '#2b2110'), s * 0.17, H.rimTop + 0.2, 0.03));
      });
      // 头顶的圆角小尖角
      var horn = inkedShape(T, earPts(0.3, 0.28, 0.05), '#f7c81e');
      horn.position.set(0, H.top - 0.06, 0.02);
      g.add(horn);
      teethRow(T, g, H, Math.PI / 2, 8, 0.17, 0.16, 0.13, false);
      teethRow(T, g, H, -Math.PI / 2, 6, 0.2, 0.17, 0.12, true);
    }
  })));

  // 粉恐龙头套（按参考图）：粉色绒面穹顶、头顶两只大眼睛（眼白 + 蓝瞳孔）、两个鼻孔、
  // 上排圆头白牙、青绿色小尖角（头顶一根 + 两侧各两根）
  def('dragonpink', '粉恐龙头套', true, domeDef(domeOpts(DOME_TALL, {
    rim: { color: '#fbc3d6', r: 0.05 },
    paint: function (P) {
      P.fill('#f79ab9');
    },
    extras: function (T, g, H) {
      [-1, 1].forEach(function (s) {
        var bump = inkedBall(T, 0.3, 0.3, 0.16, '#f79ab9');
        bump.position.set(s * 0.5, H.top - 0.12, -0.02);
        g.add(bump);
        var eye = new T.Group();
        eye.add(inkedDisc(T, 0.19, 0.22, '#ffffff'));
        var pupil = inkedShape(T, ellipsePts(0.1, 0.13), '#4a90d9', 0.012);
        pupil.position.set(-s * 0.02, -0.02, 0.01);
        eye.add(pupil);
        eye.position.set(s * 0.5, H.top - 0.1, 0.15);
        g.add(eye);
        g.add(H.onSurf(solidOval(T, 0.055, 0.038, '#3a1a28'), s * 0.17, H.rimTop + 0.2, 0.03));
        // 两侧的青绿色小尖角
        var side = inkedShape(T, earPts(0.26, 0.2, 0.05), '#4fb3a5');
        side.position.set(s * 1.0, 0.44, -0.05);
        side.rotation.z = -s * 1.9;
        g.add(side);
        var side2 = inkedShape(T, earPts(0.22, 0.18, 0.05), '#4fb3a5');
        side2.position.set(s * 1.05, 0.1, -0.08);
        side2.rotation.z = -s * 2.1;
        g.add(side2);
      });
      var spike = inkedShape(T, earPts(0.3, 0.28, 0.05), '#4fb3a5');
      spike.position.set(0, H.top - 0.06, 0.02);
      g.add(spike);
      teethRow(T, g, H, Math.PI / 2, 8, 0.17, 0.16, 0.13, false);
    }
  })));

  // 小猪头套（按参考图）：粉色绒面穹顶、往前耷拉的两只圆耳朵、粉色猪鼻、两只小黑眼、底部一个圆扣
  // 小猪头套（按参考图）：蓬松的粉色绒毛、奶白色厚毛领、额头上一张猪脸（圆鼻头 + 小眼睛）、两只圆耳朵、底部黄边青底项圈
  // 小猪头套（按参考图）：圆润的粉色球、奶白色厚毛领、额头上一张猪脸（圆鼻头 + 小眼睛）、
  // 两只圆耳朵、底部黄边青底项圈
  def('pighood', '小猪头套', true, ballDef(ballOpts({
    rx: 1.16, ry: 1.08, rz: 0.94,
    rim: { color: '#fff4ee', r: 0.085 },
    lipW: 0.14,
    lipShade: false,
    paint: function (P) {
      P.fill('#f8b9cb');
      P.arc('#ee9db6', 0.86, 1, Math.PI * 1.05, Math.PI * 1.95);
    },
    extras: function (T, g, H) {
      [-1, 1].forEach(function (s) {
        var ear = inkedShape(T, earPts(0.7, 0.62, 0.04), '#f8b9cb');
        ear.position.set(s * 0.58, H.top - 0.22, 0.0);
        ear.rotation.z = -s * 0.28;
        g.add(ear);
        var inner = shapeMesh(T, earPts(0.42, 0.38, 0.04), '#ee86a4');
        inner.position.set(s * 0.58, H.top - 0.15, 0.01);
        inner.rotation.z = -s * 0.28;
        inner.renderOrder = 11;
        g.add(inner);
        g.add(surfPlace(T, H, beadEye(T, 0.062), s * 0.36, H.rimTop + 0.32, 0.03));
        g.add(surfPlace(T, H, dot(T, 0.075, '#f58fa5'), s * 0.6, H.rimTop + 0.14, 0.03));
      });
      // 猪鼻子
      var snout = new T.Group();
      snout.add(inkedDisc(T, 0.25, 0.19, '#f58fa5'));
      [-1, 1].forEach(function (s) {
        var n = dot(T, 0.046, '#c9506a');
        n.position.set(s * 0.09, 0, 0.01);
        snout.add(n);
      });
      g.add(surfPlace(T, H, snout, 0, H.rimTop + 0.25, 0.04));
      var mouth = new T.Group();
      mouth.add(smileMesh(T, 0.055, '#2b1b22'));
      g.add(surfPlace(T, H, mouth, 0, H.rimTop + 0.1, 0.05));
    }
  })));

  def('orangehood', '橙子头套', false, domeDef(domeOpts(DOME_SNUG, {
    rim: { color: '#ffd9a0', r: 0.045 },
    paint: function (P) {
      P.fill('#f58a1f');
      P.band(0.62, 0.74, '#fbb04a');
      P.band(0.9, 1.0, '#d96d12');
      for (var i = 0; i < 12; i++) P.stripe(i / 12 * TAU, i / 12 * TAU + 0.02, '#d96d12');
      P.dash(1.1, 0.82, 0.06, 0.03, 9, '#ffffff');
      P.dash(1.25, 0.86, 0.05, 0.025, 8, '#ffffff');
    },
    extras: function (T, g, H) {
      var leaves = [[0.55, 0.3], [-0.55, 0.3], [0, 0.34]];
      leaves.forEach(function (l) {
        var leaf = inkedShape(T, leafPts(0.32, 0.17), '#5aa845');
        leaf.position.set(0, H.top - 0.02, 0.08);
        leaf.rotation.z = Math.PI / 2 - l[0];
        g.add(leaf);
      });
      var stem = stemMesh(T, 0.08, 0.028, '#5a7a2e');
      stem.position.set(0, H.top - 0.02, 0.1);
      g.add(stem);
    }
  })));

  def('persimmonhood', '柿子头套', false, domeDef(domeOpts(DOME_SNUG, {
    rim: { color: '#ffd2b8', r: 0.05 },
    paint: function (P) {
      P.fill('#f2542d');
      P.band(0.62, 0.74, '#f9805a');
      P.band(0.9, 1.0, '#cf3a1c');
      for (var i = 0; i < 10; i++) P.dash(i / 10 * TAU + 0.3, 0.84, 0.04, 0.03, 8, '#e04525');
    },
    extras: function (T, g, H) {
      var calyx = calyxMesh(T, 4, 0.3, 0.16, '#5aa845');
      calyx.position.set(0, H.top - 0.02, 0.1);
      calyx.scale.set(1, 0.55, 1);
      g.add(calyx);
      var stem = stemMesh(T, 0.14, 0.035, '#6a8a3a');
      stem.position.set(0, H.top - 0.02, 0.12);
      g.add(stem);
      [-1, 1].forEach(function (s) {
        g.add(H.onSurf(dot(T, 0.045, '#2b1b22'), s * 0.17, H.rimTop + 0.24));
        g.add(H.onSurf(dot(T, 0.07, '#f59aa8'), s * 0.37, H.rimTop + 0.16));
      });
      g.add(H.onSurf(smileMesh(T, 0.07, '#2b1b22'), 0, H.rimTop + 0.2));
    }
  })), 1.12);

  // 垃圾袋头套（按参考图）：黑色亮面塑料袋、顶部打结
  // 垃圾袋头套（按参考图）：半透明的黑色塑料袋、顶部打结、袋身一道道褶皱
  def('trashbaghood', '垃圾袋头套', true, ballDef(ballOpts({
    rx: 1.16, ry: 0.96, rz: 0.96, cy: -0.02,
    opacity: 0.76,
    rim: { color: '#3a3d47', r: 0.05 },
    paint: function (P) {
      P.fill('#272930');
      P.arc('#1b1d23', 0.88, 1, Math.PI * 1.05, Math.PI * 1.95);
      // 从顶部打结处往下拉的一道道褶皱：一条深线 + 旁边一条浅线
      for (var i = -3; i <= 3; i++) {
        var pts = [], j;
        for (j = 0; j <= 14; j++) {
          var t = j / 14, e = t * t * (3 - 2 * t);
          pts.push([Math.PI / 2 + i * (0.1 + 0.42 * e), 0.56 + 0.42 * t]);
        }
        P.curve(pts, 10, '#14151a');
        P.curve(pts.map(function (p) { return [p[0] + 0.028, p[1]]; }), 6, '#4f5463');
      }
      // 袋口附近的横向小褶皱
      [[0.3, 0.9, 0.25], [1.1, 0.93, 0.3], [2.0, 0.9, 0.25], [2.8, 0.93, 0.3], [3.6, 0.9, 0.25], [4.5, 0.93, 0.3], [5.3, 0.9, 0.25]].forEach(function (c) {
        P.curve([[c[0], c[1]], [c[0] + c[2] * 0.5, c[1] + 0.025], [c[0] + c[2], c[1]]], 7, '#3d414c');
      });
      P.arc('#5a5f6b', 0.62, 0.72, Math.PI * 1.12, Math.PI * 1.32);
      P.arc('#9aa0ad', 0.66, 0.69, Math.PI * 1.16, Math.PI * 1.28);
      P.arc('#5a5f6b', 0.6, 0.68, Math.PI * 1.62, Math.PI * 1.74);
    },
    extras: function (T, g, H) {
      var knot = inkedDisc(T, 0.16, 0.11, '#2b2e36');
      knot.position.set(0, H.top + 0.02, 0.06);
      g.add(knot);
      [[-0.82, 0.4], [0.82, 0.4], [-0.3, 0.48], [0.32, 0.46]].forEach(function (f, i) {
        var flap = inkedShape(T, earPts(0.27, f[1], 0.1), i % 2 ? '#23252b' : '#2b2e36');
        flap.position.set(0, H.top + 0.02, 0.05 + i * 0.004);
        flap.rotation.z = f[0];
        g.add(flap);
      });
      g.add(shine(T, H, -0.64, 0.62, 0.2, 0.5));
      g.add(shine(T, H, 0.6, 0.64, 0.14, -0.5, false));
    }
  })));


  // 小鲨鱼头套（按参考图重做）：灰背 + 奶白腹部、开口一圈圆头牙、背鳍 / 胸鳍、鳃裂、眼睛
  def('shark', '小鲨鱼头套', true, domeDef(domeOpts(DOME_TALL, {
    rim: { color: '#f6f2e8', r: 0.05 },
    paint: function (P) {
      P.fill('#8b919b');
      P.band(0.0, 0.3, '#7a808a');
      var belly = [], i, N = 56;
      for (var pass = 0; pass < 2; pass++) {
        belly.length = 0;
        for (i = 0; i <= N; i++) {
          var a = Math.PI - 0.3 + (i / N) * (Math.PI + 0.6);
          belly.push([a - pass * TAU, 0.6 - 0.3 * Math.sin(a - Math.PI)]);
        }
        for (i = N; i >= 0; i--) belly.push([Math.PI - 0.3 + (i / N) * (Math.PI + 0.6) - pass * TAU, 1]);
        P.path('#f6f2e8', belly);
      }
      P.dash(1.2, 0.7, 0.07, 0.03, 9, '#ffffff');
      P.dash(1.36, 0.75, 0.05, 0.025, 8, '#ffffff');
    },
    extras: function (T, g, H) {
      // 贴在头套表面、但始终正对镜头的位置（抵消曲面压扁）
      var onSurf = function (mesh, x, y, lift) {
        var yy = y - H.cy;
        var k = 1 - (x / H.rx) * (x / H.rx) - (yy / H.ry) * (yy / H.ry);
        var z = k > 0 ? Math.sqrt(k) * H.rz : 0;
        var nx = x / (H.rx * H.rx), ny = yy / (H.ry * H.ry), nz = z / (H.rz * H.rz);
        var n = Math.hypot(nx, ny, nz) || 1;
        nx /= n; ny /= n; nz /= n;
        mesh.position.set(x + nx * lift, y + ny * lift, z + nz * lift);
        mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), new T.Vector3(nx, ny, nz));
        mesh.scale.set(1, 1 / Math.max(0.4, nz), 1);
        return mesh;
      };
      // 背鳍
      var fin = inkedShape(T, earPts(0.7, 0.44, 0.06), '#7a808a');
      fin.position.set(0.02, H.top - 0.14, -0.04);
      fin.rotation.z = 0.1;
      g.add(fin);
      [-1, 1].forEach(function (s) {
        // 胸鳍
        var pf = inkedShape(T, earPts(0.42, 0.4, 0.06), '#7a808a');
        pf.position.set(s * 0.98, -0.2, 0.15);
        pf.rotation.z = -s * 2.0;
        g.add(pf);
        // 眼睛
        var eye = new T.Group();
        eye.add(inkedDisc(T, 0.082, 0.082, '#1b1e26'));
        var hl = dot(T, 0.028, '#ffffff');
        hl.position.set(0.024, 0.028, 0.01);
        eye.add(hl);
        g.add(onSurf(eye, s * 0.5, H.rimTop + 0.19, 0.03));
        // 鳃裂
        for (var k = 0; k < 3; k++) {
          var bar = inkedShape(T, roundRectPts(0.03, 0.15, 0.014), '#5c626c', 0.014);
          bar.rotation.z = s * 0.22;
          g.add(onSurf(bar, s * (0.68 + k * 0.085), H.rimTop - 0.02 - k * 0.03, 0.03));
        }
      });
      // 一圈圆头牙：长在内沿上，牙尖朝向开口中心
      teethRow(T, g, H, 0, 16, TAU / 16, 0.17, 0.13);
    }
  })));

  // ---------- 通用小工具（动物头套共用） ----------
  // 把小件贴在头套表面：位置落在曲面上、朝向沿法线，并按法线的 z 分量反向拉伸，视觉上保持正圆
  function surfPlace(T, H, mesh, x, y, lift) {
    var yy = y - H.cy;
    var k = 1 - (x / H.rx) * (x / H.rx) - (yy / H.ry) * (yy / H.ry);
    var z = k > 0 ? Math.sqrt(k) * H.rz : 0;
    var nx = x / (H.rx * H.rx), ny = yy / (H.ry * H.ry), nz = z / (H.rz * H.rz);
    var n = Math.hypot(nx, ny, nz) || 1;
    nx /= n; ny /= n; nz /= n;
    mesh.position.set(x + nx * lift, y + ny * lift, z + nz * lift);
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), new T.Vector3(nx, ny, nz));
    mesh.scale.set(1, 1 / Math.max(0.4, nz), 1);
    return mesh;
  }
  // 把头套下半部分（下巴与脸颊一侧）涂成腹部色；贴图横向环绕，所以画两遍
  function bellyPath(P, color, v0, depth, spread) {
    var pts = [], i, N = 56, a;
    for (var pass = 0; pass < 2; pass++) {
      pts.length = 0;
      for (i = 0; i <= N; i++) {
        a = Math.PI - spread + (i / N) * (Math.PI + spread * 2);
        pts.push([a - pass * TAU, v0 - depth * Math.sin(a - Math.PI)]);
      }
      for (i = N; i >= 0; i--) {
        a = Math.PI - spread + (i / N) * (Math.PI + spread * 2);
        pts.push([a - pass * TAU, 1]);
      }
      P.path(color, pts);
    }
  }
  // 黑色小圆珠眼，带一点白色高光
  function beadEye(T, r) {
    var g = new T.Group();
    g.add(inkedDisc(T, r, r, '#2b2320'));
    var h = dot(T, r * 0.34, '#ffffff');
    h.position.set(r * 0.3, r * 0.34, 0.01);
    g.add(h);
    return g;
  }
  // 细长小条（用来拼 V 形 / W 形嘴）
  function barShape(T, w, h, color) {
    return inkedShape(T, roundRectPts(w, h, Math.min(w, h) * 0.45), color, 0.012);
  }

  // 小鸡头套（按参考图）：米色圆球、红色鸡冠、竖长方形眼睛、橙黄喙、红色肉垂、两侧小翅膀
  // 小鸡头套（按参考图）：米色圆球、圆润的红色鸡冠、竖长的圆角眼睛、橙黄喙、红色肉垂、两侧圆翅膀
  def('chick', '小鸡头套', true, ballDef(ballOpts({
    rim: { color: '#fff6e2', r: 0.045 },
    paint: function (P) {
      P.fill('#f6e3c4');
      P.arc('#ecd3a8', 0.78, 1, Math.PI * 1.1, Math.PI * 1.9);
    },
    extras: function (T, g, H) {
      [[-0.2, 0.15], [0, 0.19], [0.2, 0.15]].forEach(function (c) {
        var comb = inkedDisc(T, c[1], c[1], '#d9442f');
        comb.position.set(c[0], H.top - 0.04, 0.02);
        g.add(comb);
      });
      [-1, 1].forEach(function (s) {
        g.add(surfPlace(T, H, inkedShape(T, roundRectPts(0.12, 0.24, 0.04), '#5a2e22', 0.02), s * 0.28, 0.74, 0.03));
        var wing = inkedShape(T, earPts(0.38, 0.44, 0.1), '#ecd3a8');
        wing.position.set(s * 0.98, -0.02, 0.12);
        wing.rotation.z = -s * 2.36;
        g.add(wing);
      });
      g.add(surfPlace(T, H, inkedShape(T, roundPolyPts([[-0.21, 0.03], [0, 0.12], [0.21, 0.03], [0, -0.09]], 0.07), '#f6a723'), 0, 0.6, 0.035));
      g.add(surfPlace(T, H, inkedShape(T, ellipsePts(0.07, 0.1), '#d9442f'), 0, 0.47, 0.04));
    }
  })));

  // 小狗头套（柴犬配色）：橘色圆球、尖耳朵、白色口鼻、红棕鼻头、黑眼睛
  // 小狗头套（柴犬配色）：橘色圆球、圆耳朵、白色口鼻、红棕鼻头、黑眼睛、腮红
  // 小狗头套（按参考图）：蓬松的橘色绒毛、奶白色厚毛领、额头上一张小狗脸、两只大圆耳朵、底部一条红底白点围巾
  // 小狗头套（按参考图）：圆润的金黄色球、奶白色厚毛领、额头中间一道白毛上长着小狗的脸、
  // 深棕内耳的大圆耳朵、身上细密的斑点、底部一条红底菱形白点围巾
  def('puppy', '小狗头套', true, ballDef(ballOpts({
    rx: 1.16, ry: 1.1, rz: 0.94,
    rim: { color: '#fff6e4', r: 0.085 },
    lipW: 0.14,
    lipShade: false,
    paint: function (P) {
      P.fill('#eeb45a');
      P.arc('#e2a24a', 0.86, 1, Math.PI * 1.05, Math.PI * 1.95);
      // 身上细密的深色斑点
      for (var i = 0; i < 30; i++) {
        var a = (i * 2.399) % TAU, v = 0.56 + ((i * 0.618) % 1) * 0.4;
        P.dash(a, v, 0.02, 0.008, 24, '#d99545');
      }
    },
    extras: function (T, g, H) {
      // 额头中间的白毛：从两眼之间一直连到开口的毛领
      var blaze = shapeMesh(T, roundPolyPts([[-0.3, 0], [0.3, 0], [0.14, 0.46], [-0.14, 0.46]], 0.14), '#fffaf2');
      blaze.renderOrder = 10;
      g.add(surfPlace(T, H, blaze, 0, H.rimTop - 0.06, 0.02));
      [-1, 1].forEach(function (s) {
        // 大圆耳朵 + 深棕内耳
        var ear = inkedShape(T, earPts(0.76, 0.7, 0.04), '#eeb45a');
        ear.position.set(s * 0.54, H.top - 0.24, 0.0);
        ear.rotation.z = -s * 0.2;
        g.add(ear);
        var inner = shapeMesh(T, earPts(0.44, 0.42, 0.04), '#b9763a');
        inner.position.set(s * 0.54, H.top - 0.16, 0.01);
        inner.rotation.z = -s * 0.2;
        inner.renderOrder = 11;
        g.add(inner);
        // 眼睛、腮红
        g.add(surfPlace(T, H, beadEye(T, 0.078), s * 0.34, H.rimTop + 0.33, 0.03));
        g.add(surfPlace(T, H, dot(T, 0.07, '#f7a8b0'), s * 0.6, H.rimTop + 0.16, 0.03));
      });
      // 鼻子、张开的小嘴和粉色舌头（参考图里小狗吐着粉舌头）
      g.add(surfPlace(T, H, inkedShape(T, ellipsePts(0.09, 0.068), '#5a3320'), 0, H.rimTop + 0.28, 0.05));
      var mouth = new T.Group();
      mouth.add(inkedShape(T, ellipsePts(0.08, 0.055), '#3a2018', 0.012));
      var tongue = inkedShape(T, roundRectPts(0.09, 0.12, 0.042), '#f78fa0', 0.012);
      tongue.position.set(0, -0.06, 0.008);
      mouth.add(tongue);
      g.add(surfPlace(T, H, mouth, 0, H.rimTop + 0.19, 0.05));
    }
  })));

  // 青蛙头套（按参考图）：绿色圆球、头顶两只圆眼睛、浅色肚皮
  def('frog', '青蛙头套', true, ballDef(ballOpts({
    rim: { color: '#d8f0a8', r: 0.045 },
    paint: function (P) {
      P.fill('#7fc24a');
      P.arc('#c9e98e', 0, 1, Math.PI * 1.12, Math.PI * 1.88);
      P.arc('#63a83a', 0.84, 1, Math.PI * 1.12, Math.PI * 1.88);
    },
    extras: function (T, g, H) {
      [-1, 1].forEach(function (s) {
        var bump = inkedBall(T, 0.25, 0.25, 0.14, '#7fc24a');
        bump.position.set(s * 0.44, H.top - 0.06, 0.02);
        g.add(bump);
        var eye = new T.Group();
        eye.add(inkedDisc(T, 0.15, 0.15, '#ffffff'));
        var pupil = dot(T, 0.075, '#1b1e26');
        pupil.position.z = 0.01;
        eye.add(pupil);
        eye.position.set(s * 0.44, H.top - 0.03, 0.16);
        g.add(eye);
        g.add(surfPlace(T, H, dot(T, 0.035, '#3d6b22'), s * 0.1, 0.6, 0.03));
      });
    }
  })));

  // 熊猫头套（按参考图）：白色圆球、黑色圆耳、黑眼圈、黑鼻头
  // 熊猫头套（按参考图）：白色圆球、黑色圆耳朵、额头两块黑眼圈、头顶一片绿叶、粉色腮红
  def('panda', '熊猫头套', true, ballDef(ballOpts({
    rim: { color: '#ffffff', r: 0.045 },
    paint: function (P) {
      P.fill('#fbf8f2');
      P.arc('#e6e1d8', 0.8, 1, Math.PI * 1.1, Math.PI * 1.9);
    },
    extras: function (T, g, H) {
      [-1, 1].forEach(function (s) {
        var ear = inkedDisc(T, 0.27, 0.27, '#2b2b30');
        ear.position.set(s * 0.52, H.top - 0.1, 0.0);
        g.add(ear);
        var patch = inkedShape(T, ellipsePts(0.21, 0.14), '#2b2b30', 0.02);
        patch.rotation.z = s * 0.5;
        g.add(placed(T, H, patch, s * 0.3, 0.74, 0.03));
        g.add(surfPlace(T, H, dot(T, 0.04, '#ffffff'), s * 0.28, 0.77, 0.05));
        g.add(surfPlace(T, H, dot(T, 0.075, '#f7b6c4'), s * 0.6, 0.55, 0.03));
      });
      g.add(surfPlace(T, H, inkedShape(T, ellipsePts(0.06, 0.045), '#2b2b30'), 0, 0.62, 0.04));
      var leaf = inkedShape(T, earPts(0.24, 0.32, 0.15), '#8fc24a');
      leaf.position.set(0.02, H.top - 0.04, 0.06);
      leaf.rotation.z = -0.55;
      g.add(leaf);
    }
  })));

  // 小熊头套（按参考图）：棕色圆球、圆耳朵、白色口鼻、黑鼻头
  def('bear', '小熊头套', true, ballDef(ballOpts({
    rim: { color: '#f3e2cc', r: 0.045 },
    paint: function (P) {
      P.fill('#96603a');
      P.arc('#7c4c2b', 0.8, 1, Math.PI * 1.1, Math.PI * 1.9);
    },
    extras: function (T, g, H) {
      [-1, 1].forEach(function (s) {
        var ear = inkedDisc(T, 0.24, 0.24, '#96603a');
        ear.position.set(s * 0.52, H.top - 0.1, 0.0);
        g.add(ear);
        var inner = shapeMesh(T, ellipsePts(0.13, 0.13), '#e8b96a');
        inner.position.set(s * 0.52, H.top - 0.1, 0.01);
        inner.renderOrder = 11;
        g.add(inner);
        g.add(surfPlace(T, H, beadEye(T, 0.065), s * 0.38, 0.74, 0.03));
      });
      g.add(surfPlace(T, H, inkedShape(T, ellipsePts(0.26, 0.2), '#fffaf2'), 0, 0.62, 0.03));
      g.add(surfPlace(T, H, inkedShape(T, ellipsePts(0.08, 0.055), '#2b2320'), 0, 0.68, 0.05));
      var mouth = new T.Group();
      mouth.add(smileMesh(T, 0.06, '#2b2320'));
      g.add(surfPlace(T, H, mouth, 0, 0.59, 0.05));
    }
  })));

  // 兔子头套（按参考图）：奶白圆球、两只长耳朵（粉色内耳）、粉鼻头
  // 兔子头套（按参考图）：蓬松的粉色绒毛、奶白色厚毛领、两只粉色内耳的长耳朵、额头上一张小兔脸、底部青绿条纹围巾
  // 兔子头套（按参考图）：圆润的粉色球、奶白色厚毛领、两只粉色内耳的长耳朵、额头上一张小兔脸、
  // 底部青绿条纹围巾
  def('bunny', '兔子头套', true, ballDef(ballOpts({
    rx: 1.14, ry: 1.06, rz: 0.94,
    rim: { color: '#fff6ee', r: 0.085 },
    lipW: 0.14,
    lipShade: false,
    paint: function (P) {
      P.fill('#f9c6d2');
      P.arc('#f0aabc', 0.86, 1, Math.PI * 1.05, Math.PI * 1.95);
    },
    extras: function (T, g, H) {
      [-1, 1].forEach(function (s) {
        var ear = inkedShape(T, ellipsePts(0.21, 0.58), '#f9c6d2');
        ear.position.set(s * 0.36, H.top + 0.2, 0.0);
        ear.rotation.z = -s * 0.14;
        g.add(ear);
        var inner = shapeMesh(T, ellipsePts(0.11, 0.42), '#f08fa6');
        inner.position.set(s * 0.36, H.top + 0.18, 0.01);
        inner.rotation.z = -s * 0.14;
        inner.renderOrder = 11;
        g.add(inner);
        g.add(surfPlace(T, H, beadEye(T, 0.06), s * 0.3, H.rimTop + 0.28, 0.03));
        g.add(surfPlace(T, H, dot(T, 0.075, '#f7a8b8'), s * 0.56, H.rimTop + 0.14, 0.03));
      });
      g.add(surfPlace(T, H, inkedShape(T, ellipsePts(0.06, 0.045), '#e07a92'), 0, H.rimTop + 0.2, 0.04));
      var mouth = new T.Group();
      mouth.add(smileMesh(T, 0.055, '#2b1b22'));
      g.add(surfPlace(T, H, mouth, 0, H.rimTop + 0.11, 0.05));
    }
  })));

  // 咸鱼头套（按参考图）：蓝色鱼身、白色肚皮、开口是鱼嘴（上下两排牙）、背鳍 / 尾鳍 / 胸鳍
  // 咸鱼头套（按参考图）：蓝色鱼身、白色肚皮、圆润的背鳍 / 尾鳍 / 胸鳍、头顶一撮菜叶，开口是鱼嘴
  def('saltedfish', '咸鱼头套', true, ballDef(ballOpts({
    rim: { color: '#f4f1e8', r: 0.05 },
    paint: function (P) {
      P.fill('#3f6fa8');
      P.arc('#f4f1e8', 0, 1, Math.PI * 1.05, Math.PI * 1.95);
      P.arc('#2f5687', 0.84, 1, Math.PI * 0.05, Math.PI * 0.95);
    },
    extras: function (T, g, H) {
      var fin = inkedShape(T, earPts(0.62, 0.42, 0.14), '#2f5687');
      fin.position.set(0, H.top - 0.16, -0.04);
      g.add(fin);
      var tail = inkedShape(T, earPts(0.54, 0.58, 0.14), '#3f6fa8');
      tail.position.set(0.86, 0.42, -0.2);
      tail.rotation.z = -1.1;
      g.add(tail);
      [-1, 1].forEach(function (s) {
        var pf = inkedShape(T, earPts(0.4, 0.44, 0.14), '#2f5687');
        pf.position.set(s * 0.98, -0.12, 0.12);
        pf.rotation.z = -s * 2.2;
        g.add(pf);
        var eye = new T.Group();
        eye.add(inkedDisc(T, 0.15, 0.15, '#ffffff'));
        var pupil = dot(T, 0.075, '#1b1e26');
        pupil.position.z = 0.01;
        eye.add(pupil);
        g.add(surfPlace(T, H, eye, s * 0.42, 0.76, 0.03));
      });
      [[0.5, 0.34], [-0.1, 0.3]].forEach(function (l, i) {
        var leaf = inkedShape(T, earPts(0.24, l[1], 0.15), i ? '#4f9a3a' : '#5aa845');
        leaf.position.set(0.04, H.top - 0.02, 0.08 + i * 0.004);
        leaf.rotation.z = -l[0];
        g.add(leaf);
      });
    }
  })));

  // 胡萝卜头套（按参考图）：橙色圆球、头顶三片绿叶、额头两只大眼（白底蓝瞳孔）、两侧红腮红、开口是一张红橙色的大嘴
  // 胡萝卜头套（按参考图）：橙色圆球、头顶三片绿叶、额头两只大眼（白底蓝瞳孔）
  def('carrothood', '胡萝卜头套', true, ballDef(ballOpts({
    rx: 1.18, ry: 1.12, rz: 0.94,
    rim: { color: '#f98a1e', r: 0.06 },
    lipW: 0.12,
    lipShade: false,
    paint: function (P) {
      P.fill('#f98a1e');
      P.arc('#ee7a12', 0.86, 1, Math.PI * 1.05, Math.PI * 1.95);
    },
    extras: function (T, g, H) {
      // 头顶三片绿叶
      [[0, 0.66, 0.36], [-0.5, 0.54, 0.32], [0.5, 0.54, 0.32]].forEach(function (l, i) {
        var leaf = inkedShape(T, leafPts(l[1], l[2]), '#14a351');
        leaf.position.set(0, H.top - 0.08, 0.04 + i * 0.004);
        leaf.rotation.z = Math.PI / 2 + l[0];
        g.add(leaf);
        var vein = shapeMesh(T, leafPts(l[1] * 0.7, 0.035), '#0c7d3c');
        vein.position.set(l[1] * 0.1, 0, 0.012);
        vein.renderOrder = 11;
        leaf.add(vein);
      });
      // 两只大眼
      [-1, 1].forEach(function (s) {
        var eye = new T.Group();
        eye.add(inkedDisc(T, 0.25, 0.29, '#ffffff'));
        var pupil = inkedShape(T, ellipsePts(0.15, 0.19), '#1668c4', 0.012);
        pupil.position.set(-s * 0.02, -0.02, 0.01);
        eye.add(pupil);
        g.add(surfPlace(T, H, eye, s * 0.36, H.rimTop + 0.36, 0.03));
      });
    }
  })));

  // ---------- 颈饰 ----------
  var NECK_DEFS = {}, NECK_ORDER = [];
  // 可染色颈饰的配色与 7paws 自带颈饰保持一致（id → 主色）；auto / 未知 id 保持原色
  var NECK_TINTS = {
    crimson: '#d9483b', sage: '#6fa382', obsidian: '#232220', cream: '#f3ede0',
    caramel: '#eb8c34', mist: '#6d8fb3', sakura: '#e89bb0'
  };
  function neckTintHex(id) {
    if (!id || id === 'auto') return null;
    if (/^#[0-9a-f]{6}$/i.test(id)) return id.toLowerCase();
    return NECK_TINTS[id] || null;
  }
  function neckDef(id, name, build, tintable) { NECK_DEFS[id] = { id: id, name: name, build: build, tintable: !!tintable }; NECK_ORDER.push(id); }

  // 横着套在脖子上的一圈软垫（立体环形）：r0 内圈半径、r1 外圈半径、t 垫子厚度、
  // rise 外缘比内缘高多少（伊丽莎白圈是往上张开的圆锥）、n / petal 外缘花瓣
  function collarDef(o) {
    return function (T) {
      var g = new T.Group();
      var dr = o.r1 - o.r0, dy = o.rise || 0, len = Math.hypot(dr, dy) || 1;
      var nr = -dy / len, ny = dr / len, t = o.t || 0.4;
      var surf = function (u, v, k) {
        var a = u * TAU, b = v * TAU;
        var s = (1 + Math.cos(b)) / 2;
        var pet = 1 + (o.petal || 0) * Math.cos(a * (o.n || 8)) * s * s;
        var cr = o.r0 + dr * s, cy = t / 2 + dy * s;
        var off = Math.sin(b) * t / 2;
        var r = (cr + nr * off) * pet * k;
        return [Math.cos(a) * r, (cy + ny * off) * k, Math.sin(a) * r];
      };
      var W = 2048, H = 1024;
      var tex = canvasTex(T, W, H, function (c) { o.paint(domePainter(c, W, H)); });
      // 颈饰曲面的绕序是反的，必须翻正，否则描边壳会把本体盖成一圈黑
      var main = new T.Mesh(paramGeo(T, function (u, v) { return surf(u, v, 1); }, 160, 40, true), texMat(T, tex));
      var ink = new T.Mesh(paramGeo(T, function (u, v) { return surf(u, v, 1.04); }, 160, 40, true), inkBack(T));
      main.renderOrder = 6; ink.renderOrder = 5;
      g.add(ink, main);
      return g;
    };
  }

  // 伊丽莎白圈：往上张开的黄色花朵形圆锥，套在脖子上
  // 可染色：tint 为空时是白色圈身 + 正面中间一圈粉色，否则按主色重新生成三个色阶
  neckDef('cone', '伊丽莎白圈', function (T, tint) {
    var g = collarDef({
      r0: 0.52, r1: 1.12, t: 0.3, rise: 0.34, n: 9, petal: 0.085,
      paint: function (P) {
        if (tint) {
          var pal = tones(tint);
          P.fill(pal[0]);
          P.band(0.0, 0.12, pal[0]);
          P.band(0.12, 0.45, pal[1]);
          P.band(0.45, 0.58, pal[2]);
          return;
        }
        // 贴图 v 轴绕的是垫子的截面：0 = 外沿、0.25 = 正面中间、0.5 = 内沿、0.75 = 底面
        // 猫头会挡住靠内的一半，所以粉圈放在可见圈面的中间（s ≈ 0.5–0.88）
        P.fill('#dcd8e6');
        P.band(0.0, 0.06, '#eceaf3');
        P.band(0.06, 0.11, '#ffffff');
        P.band(0.11, 0.25, '#f8a9c6');
        P.band(0.25, 0.45, '#ffffff');
        P.band(0.45, 0.58, '#e6e3ee');
      }
    })(T);
    g.position.set(0, -0.95, 0.1);
    return g;
  }, true);

  // 甜甜圈颈圈：圆鼓鼓的立体甜甜圈，顶面焦糖色 + 粉白彩针，内圈和底面是奶白色
  neckDef('donut', '甜甜圈颈圈', function (T) {
    var g = collarDef({
      r0: 0.48, r1: 1.06, t: 0.44, rise: 0,
      paint: function (P) {
        P.fill('#f6f0e4');
        P.band(0.0, 0.12, '#a87a4a');
        P.band(0.12, 0.44, '#c89a6a');
        [[0.3, 0.2, '#e8457a'], [0.9, 0.32, '#ffffff'], [1.5, 0.18, '#e8457a'], [2.1, 0.32, '#ffffff'],
         [2.7, 0.2, '#e8457a'], [3.3, 0.32, '#ffffff'], [3.9, 0.18, '#e8457a'], [4.5, 0.32, '#ffffff'],
         [5.1, 0.2, '#e8457a'], [5.7, 0.32, '#ffffff']].forEach(function (s) {
          P.dash(s[0], s[1], 0.06, 0.02, 20, s[2]);
        });
      }
    })(T);
    g.position.set(0, -0.95, 0.1);
    return g;
  });

  // 圣诞星帽子（Wok / Pizza 端头套注册；露耳 + 更大号绿色圣诞帽底 + 圆润立体 Q 版金色五角星）
  def('xmas_star', '圣诞星帽子', false, function (T) {
    var g = new T.Group();
    g.position.set(0, 0.56, 0.04);
    var capTopMat = new T.MeshBasicMaterial({ color: '#287344', side: T.DoubleSide });
    var capBotMat = new T.MeshBasicMaterial({ color: '#1c5230', side: T.DoubleSide });
    var rimMat = new T.MeshBasicMaterial({ color: '#122d1b', side: T.BackSide });
    var seamMat = new T.MeshBasicMaterial({ color: '#122d1b' });
    var goldMat = new T.MeshBasicMaterial({ color: '#ffea45' });
    var tinselMat = new T.MeshBasicMaterial({ color: '#f4c443' });
    var goldRim = new T.MeshBasicMaterial({ color: '#7a590c', side: T.BackSide });
    var lightMat = new T.MeshBasicMaterial({ color: '#fff6c8' });
    var shineMat = new T.MeshBasicMaterial({ color: '#ffffff' });

    function makeHatTier(rTop, rBot, yTop, yBot, mat) {
      var geo = new T.ParametricGeometry(function (u, v, out) {
        var ang = u * Math.PI * 2;
        var scallop = Math.sin(u * Math.PI * 14) * 0.022 * v;
        var rad = rTop + (rBot - rTop) * v + scallop;
        out.set(Math.cos(ang) * rad * 1.06, yTop + (yBot - yTop) * v, Math.sin(ang) * rad * 0.94);
      }, 36, 8);
      geo.computeVertexNormals();
      var m = new T.Mesh(geo, mat);
      var r = new T.Mesh(geo, rimMat); r.scale.set(1.045, 1.03, 1.045);
      g.add(m, r);
    }
    // 两层分色树冠：上层亮松绿 (#287344) + 下层深松绿 (#1c5230) + 细描边分色衔接线
    makeHatTier(0.03, 0.40, 0.40, 0.16, capTopMat);
    makeHatTier(0.32, 0.57, 0.21, -0.02, capBotMat);

    var midSeamPts = [];
    for (var ms = 0; ms <= 36; ms++) {
      var mu = ms / 36, mang = mu * Math.PI * 2;
      var mrad = 0.40 + Math.sin(mu * Math.PI * 14) * 0.022;
      midSeamPts.push(new T.Vector3(Math.cos(mang) * mrad * 1.06, 0.16, Math.sin(mang) * mrad * 0.94));
    }
    var midSeam = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(midSeamPts, true), 40, 0.014, 6, true), seamMat);
    g.add(midSeam);

    var tinsel = new T.Mesh(new T.TorusGeometry(0.55, 0.038, 10, 32), tinselMat);
    tinsel.rotation.x = Math.PI * 0.5; tinsel.scale.set(1.06, 0.94, 1); tinsel.position.set(0, -0.02, 0);
    var tinselRim = new T.Mesh(new T.TorusGeometry(0.55, 0.052, 8, 32), goldRim);
    tinselRim.rotation.copy(tinsel.rotation); tinselRim.scale.copy(tinsel.scale); tinselRim.position.copy(tinsel.position);
    g.add(tinsel, tinselRim);
    for (var i = 0; i < 5; i++) {
      var a = (i / 5) * Math.PI * 1.15 - Math.PI * 0.08;
      var bulbR = i % 2 === 0 ? 0.41 : 0.56;
      var bulbY = i % 2 === 0 ? 0.16 : 0.00;
      var bulb = new T.Mesh(new T.SphereGeometry(0.038, 10, 8), lightMat);
      bulb.position.set(Math.cos(a) * bulbR * 1.06, bulbY, Math.sin(a) * bulbR * 0.94 + 0.03);
      var bulbRim = new T.Mesh(new T.SphereGeometry(0.050, 8, 8), goldRim);
      bulbRim.position.copy(bulb.position);
      g.add(bulb, bulbRim);
    }
    var pts = [];
    for (var j = 0; j < 10; j++) {
      var sa = (j / 10) * Math.PI * 2 + Math.PI / 2;
      var sr = j % 2 === 0 ? 0.28 : 0.16;
      pts.push([Math.cos(sa) * sr, Math.sin(sa) * sr]);
    }
    var mid = function (p1, p2) { return [(p1[0] + p2[0]) * 0.5, (p1[1] + p2[1]) * 0.5]; };
    var starShape = new T.Shape();
    var m0 = mid(pts[9], pts[0]);
    starShape.moveTo(m0[0], m0[1]);
    for (var k = 0; k < 10; k++) {
      var cur = pts[k], nxt = pts[(k + 1) % 10], m = mid(cur, nxt);
      starShape.quadraticCurveTo(cur[0], cur[1], m[0], m[1]);
    }
    starShape.closePath();
    var starGeo = new T.ExtrudeGeometry(starShape, {
      depth: 0.055, bevelEnabled: true, bevelThickness: 0.058, bevelSize: 0.036, bevelSegments: 5
    });
    starGeo.center();
    var starPivot = new T.Group();
    starPivot.position.set(0, 0.58, 0.03);
    var topStar = new T.Mesh(starGeo, goldMat); topStar.position.set(0, 0, 0);
    var topStarRim = new T.Mesh(starGeo, goldRim); topStarRim.position.set(0, 0, 0); topStarRim.scale.set(1.13, 1.13, 1.22);
    var shine = new T.Mesh(new T.SphereGeometry(0.038, 10, 8), shineMat);
    shine.scale.set(1.15, 0.85, 0.5); shine.position.set(-0.08, 0.08, 0.085);
    starPivot.add(topStar, topStarRim, shine);
    g.add(starPivot);
    g.userData.spinStar = starPivot;
    return g;
  });

  // 衣身、裙摆和灯带共用躯干截面。猫的背部比前胸深，不能绕世界原点画等腰圆锥。
  neckDef('xmas_tree', '圣诞树衣服', function (T, tint, bodySection) {
    var g = new T.Group();
    g.position.set(0, 1.72, 0);
    function section(dy) {
      if (bodySection) return bodySection(g.position.y + dy);
      var k = Math.min(1, Math.max(0, -dy));
      return { x:.80+.32*k, z:.66+.25*k, center:-.16-.20*k };
    }
    var green1 = new T.MeshBasicMaterial({ color: '#1c5230', side: T.DoubleSide });
    var green2 = new T.MeshBasicMaterial({ color: '#287344', side: T.DoubleSide });
    var rimMat = new T.MeshBasicMaterial({ color: '#122d1b', side: T.BackSide });
    var seamMat = new T.MeshBasicMaterial({ color: '#122d1b' });
    var goldMat = new T.MeshBasicMaterial({ color: '#ffea45' });
    var tinselMat = new T.MeshBasicMaterial({ color: '#f4c443' });
    var goldRim = new T.MeshBasicMaterial({ color: '#7a590c', side: T.BackSide });
    var redMat = new T.MeshBasicMaterial({ color: '#d9383a' });
    var redRim = new T.MeshBasicMaterial({ color: '#541216', side: T.BackSide });
    var lightMat = new T.MeshBasicMaterial({ color: '#fff6c8' });
    var shineMat = new T.MeshBasicMaterial({ color: '#ffffff' });

    // 上半身贴身背心（平滑包覆，静止时完全遮住手臂不穿模）
    var bodiceGeo = new T.ParametricGeometry(function (u, v, out) {
      var ang = u * Math.PI * 2;
      var y = .02 - v * .36;
      var ring = section(y);
      out.set(Math.cos(ang) * (ring.x + .052), y, ring.center + Math.sin(ang) * (ring.z + .058));
    }, 40, 8);
    bodiceGeo.computeVertexNormals();
    var bodice = new T.Mesh(bodiceGeo, green2); bodice.renderOrder = 4;
    var bodiceR = new T.Mesh(bodiceGeo, rimMat); bodiceR.scale.set(1.03, 1.02, 1.03); bodiceR.renderOrder = 3;
    g.add(bodice, bodiceR);

    // 绿色双层贴颈领口（细致描边衔接，无黄色颈圈）
    var neckEdge = new T.Mesh(new T.TorusGeometry(0.73, 0.036, 10, 34), green2);
    var collar = section(.02);
    neckEdge.rotation.x = Math.PI * .5;
    neckEdge.scale.set((collar.x + .054) / .73, (collar.z + .059) / .73, 1);
    neckEdge.position.set(0, .02, collar.center);
    neckEdge.renderOrder = 5;
    var neckEdgeR = new T.Mesh(new T.TorusGeometry(0.73, 0.050, 8, 34), rimMat);
    neckEdgeR.rotation.copy(neckEdge.rotation); neckEdgeR.scale.copy(neckEdge.scale); neckEdgeR.position.copy(neckEdge.position); neckEdgeR.renderOrder = 4;
    g.add(neckEdge, neckEdgeR);

    function tierPoint(rTop, rBot, height, yPos, u, v, extraR) {
      var ang = u * Math.PI * 2;
      var scallop = Math.sin(u * Math.PI * 16) * 0.034 * v;
      var y = yPos - v * height;
      var ring = section(y);
      var flare = .068 + (rBot - rTop) * .55 * v + scallop + (extraR || 0);
      var x = Math.cos(ang) * (ring.x + flare);
      var z = ring.center + Math.sin(ang) * (ring.z + .87 * flare);
      return [x, y, z];
    }

    // 两层荷叶边圣诞树裙摆：上层亮松绿 (#287344) + 下层深松绿 (#1c5230)
    function makeBodyTier(rTop, rBot, height, yPos, mat) {
      var geo = new T.ParametricGeometry(function (u, v, out) {
        var p = tierPoint(rTop, rBot, height, yPos, u, v, 0);
        out.set(p[0], p[1], p[2]);
      }, 48, 10);
      geo.computeVertexNormals();
      var m = new T.Mesh(geo, mat); m.renderOrder = 4;
      var r = new T.Mesh(geo, rimMat); r.scale.set(1.03, 1.02, 1.03); r.renderOrder = 3;
      g.add(m, r);
    }
    makeBodyTier(0.86, 1.12, 0.44, -0.26, green2);
    makeBodyTier(1.00, 1.24, 0.50, -0.60, green1);

    // 上下两层分色交界处加细致深绿描边线，让分色层次分明
    var tierSeamPts = [];
    for (var ts = 0; ts <= 48; ts++) {
      var tp = tierPoint(0.86, 1.12, 0.44, -0.26, ts / 48, 1, 0.008);
      tierSeamPts.push(new T.Vector3(tp[0], tp[1], tp[2]));
    }
    var tierSeam = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(tierSeamPts, true), 52, 0.015, 6, true), seamMat);
    tierSeam.renderOrder = 5;
    g.add(tierSeam);

    // 与头顶星星同风格：带深色描边的立体金色灯串彩带（错开分色缝隙，贴合各层中部）
    function garlandHeight(u, vAt) {
      return vAt + Math.sin(u * Math.PI * 10) * .018;
    }
    function addGarland(rTop, rBot, height, yPos, vAt) {
      var pts = [];
      for (var s = 0; s < 80; s++) {
        var u = s / 80;
        var p = tierPoint(rTop, rBot, height, yPos, u, garlandHeight(u, vAt), .050);
        pts.push(new T.Vector3(p[0], p[1], p[2]));
      }
      var curve = new T.CatmullRomCurve3(pts, true);
      var tube = new T.Mesh(new T.TubeGeometry(curve, 48, 0.023, 8, true), tinselMat); tube.renderOrder = 6;
      var tubeRim = new T.Mesh(new T.TubeGeometry(curve, 48, 0.035, 8, true), goldRim); tubeRim.renderOrder = 5;
      g.add(tube, tubeRim);
    }
    addGarland(0.86, 1.12, 0.44, -0.26, 0.62);
    addGarland(1.00, 1.24, 0.50, -0.60, 0.72);

    // 立体 Q 版圣诞挂球与闪烁彩色圣诞灯串（带深色描边 + 白色高光点 + 呼吸闪烁）
    var xmasLights = [];
    var bulbPalette = ['#ffe45c', '#ff4757', '#48dbfb', '#4ade80', '#fff8d6'];
    function addBauble(rTop, rBot, height, yPos, u, v, isGold, idx) {
      var p = tierPoint(rTop, rBot, height, yPos, u, garlandHeight(u, v), .084);
      var r = isGold ? 0.052 : 0.044;
      var colHex = bulbPalette[idx % bulbPalette.length];
      var bMat = new T.MeshBasicMaterial({ color: colHex });
      var m = new T.Mesh(new T.SphereGeometry(r, 12, 10), bMat);
      m.position.set(p[0], p[1], p[2]); m.renderOrder = 7;
      var mr = new T.Mesh(new T.SphereGeometry(r + 0.015, 10, 8), goldRim);
      mr.position.copy(m.position); mr.renderOrder = 6;
      g.add(m, mr);
      xmasLights.push({
        mesh: m,
        mat: bMat,
        brightColor: new T.Color(colHex).lerp(new T.Color('#ffffff'), 0.35),
        dimColor: new T.Color(colHex).multiplyScalar(0.42),
        phase: idx * 0.95
      });
      if (isGold) {
        var sh = new T.Mesh(new T.SphereGeometry(0.015, 8, 6), shineMat);
        var angle = Math.PI * 2 * u + .31;
        sh.position.set(p[0] + Math.cos(angle) * r * .86, p[1] + .021, p[2] + Math.sin(angle) * r * .86);
        sh.renderOrder = 8;
        g.add(sh);
      }
    }
    // Sample each closed loop once. Stagger the two rows, with no duplicated end bulb.
    for (var i = 0; i < 18; i++) {
      addBauble(.86, 1.12, .44, -.26, (i + .5) / 18, .62, i % 2 === 0, i);
    }
    for (var j = 0; j < 22; j++) {
      addBauble(1.00, 1.24, .50, -.60, j / 22, .72, j % 2 === 1, j + 18);
    }
    g.userData.xmasLights = xmasLights;

    // 胸前与下摆立体红蝴蝶结（立体双耳 + 下垂飘带 + 中心结 + 深色描边 + 高光）
    function addBow(bx, by, bz, sc) {
      var bg = new T.Group(); bg.position.set(bx, by, bz); bg.scale.setScalar(sc);
      for (var s = -1; s <= 1; s += 2) {
        var wing = new T.Mesh(new T.SphereGeometry(0.078, 12, 10), redMat);
        wing.position.set(s * 0.095, 0.015, 0.01); wing.scale.set(1.22, 0.76, 0.58); wing.rotation.z = -s * 0.24; wing.renderOrder = 7;
        var wingR = new T.Mesh(wing.geometry, redRim);
        wingR.position.copy(wing.position); wingR.scale.set(1.40, 0.94, 0.72); wingR.rotation.copy(wing.rotation); wingR.renderOrder = 6;
        var tail = new T.Mesh(new T.ConeGeometry(0.036, 0.13, 10), redMat);
        tail.position.set(s * 0.055, -0.075, 0); tail.rotation.z = s * 0.34; tail.scale.set(1, 1, 0.55); tail.renderOrder = 7;
        var tailR = new T.Mesh(new T.ConeGeometry(0.048, 0.148, 10), redRim);
        tailR.position.copy(tail.position); tailR.rotation.copy(tail.rotation); tailR.scale.copy(tail.scale); tailR.renderOrder = 6;
        bg.add(wing, wingR, tail, tailR);
      }
      var knot = new T.Mesh(new T.SphereGeometry(0.048, 10, 8), redMat);
      knot.position.set(0, 0.005, 0.025); knot.renderOrder = 8;
      var knotR = new T.Mesh(new T.SphereGeometry(0.062, 10, 8), redRim);
      knotR.position.copy(knot.position); knotR.renderOrder = 7;
      var sh = new T.Mesh(new T.SphereGeometry(0.014, 8, 6), shineMat);
      sh.position.set(-0.016, 0.022, 0.066); sh.renderOrder = 9;
      bg.add(knot, knotR, sh);
      g.add(bg);
    }
    var chest = section(-.18);
    addBow(0, -.18, chest.center + chest.z + .11, 1.06);
    var bowL = tierPoint(1.00, 1.24, 0.50, -0.60, 0.34, 0.56, 0.085);
    var bowR = tierPoint(1.00, 1.24, 0.50, -0.60, 0.16, 0.56, 0.085);
    addBow(bowL[0], bowL[1], bowL[2], 0.88);
    addBow(bowR[0], bowR[1], bowR[2], 0.88);
    return g;
  });
  NECK_DEFS.xmas_tree.onTorso = true;

  var RESERVED_7PAWS_HEADS = new Set(['shark', 'bunny', 'bear', 'egg', 'panda', 'chick', 'frog', 'saltedfish', 'xmas_star']);
  var DESKTOP_HEAD_IDS = ORDER.filter(function (id) {
    return !RESERVED_7PAWS_HEADS.has(id) || id === 'puppy';
  });

  /*__HOODS__*/

  // ---------- 挂载到 7paws ----------
  var states = typeof WeakMap === 'function' ? new WeakMap() : null;
  function stateOf(api) { return states ? states.get(api) : null; }

  // 耳朵组按结构识别：里面是耳朵的旋转体 / 参数曲面网格 + 几层绒毛外壳，并且偏离头部中线。
  // 不能靠位置匹配——7paws 会随时改动耳朵的位置和角度（抖动、飞机耳、低头），
  // 位置一旦偏离就再也认不出来，耳朵会从头套后面露出来。
  function isEarGroup(g) {
    if (!g || !g.isGroup || (g.name && g.name.indexOf('cat-hood:') === 0)) return false;
    var shader = 0, shaped = 0, meshes = 0;
    g.traverse(function (o) {
      if (!o.isMesh) return;
      meshes++;
      if (o.material && o.material.type === 'ShaderMaterial') shader++;
      var t = o.geometry && o.geometry.type;
      if (t === 'LatheGeometry' || t === 'ParametricGeometry') shaped++;
    });
    return shaped >= 2 && shader >= 2 && meshes >= 4 && g.position && Math.abs(g.position.x) > 0.15;
  }
  function earsOf(ctx) {
    var list = [], kids = ctx.head.children || [], i;
    for (i = 0; i < kids.length; i++) if (isEarGroup(kids[i])) list.push(kids[i]);
    if (list.length >= 2) return list;
    // 兜底：结构识别不到（比如换毛时耳朵还在重建）时，用宽松的位置范围补齐
    for (i = 0; i < kids.length; i++) {
      var g = kids[i], p = g.position;
      if (list.indexOf(g) >= 0 || !g.isGroup || !p) continue;
      if (g.name && g.name.indexOf('cat-hood:') === 0) continue;
      if (Math.abs(p.x) > 0.2 && Math.abs(p.x) < 0.8 && p.y > 0.05 && p.y < 0.7 && Math.abs(p.z) < 0.4) list.push(g);
    }
    return list;
  }
  function fluffOf(ctx, ears) {
    // 7paws 的头部绒毛是 maineHeadFluff（组）→ headFurStack.group（组）→ 14 层 ShaderMaterial 网格。
    // 注意：耳朵组里也有 8 层绒毛网格，所以必须排除耳朵组，并且只认位于头部原点的那一组。
    var kids = ctx.head.children || [], i;
    for (i = 0; i < kids.length; i++) {
      var g = kids[i], p = g.position;
      if (!g.isGroup || (g.name && g.name.indexOf('cat-hood:') === 0)) continue;
      if (ears && ears.indexOf(g) >= 0) continue;
      if (p && (Math.abs(p.x) > 0.05 || Math.abs(p.y) > 0.05 || Math.abs(p.z) > 0.05)) continue;
      var n = 0;
      g.traverse(function (o) {
        if (o.isMesh && o.material && o.material.type === 'ShaderMaterial') n++;
      });
      if (n >= 8) return g;
    }
    return null;
  }
  function enforce(ctx, st) {
    var def = st.id ? DEFS[st.id] : null;
    var ears = earsOf(ctx);
    st.ears = ears;
    // 绒毛组可能被我们摘下来过（不在 head.children 里），所以要缓存引用
    var f = st.fluff || fluffOf(ctx, ears);
    if (f) st.fluff = f;
    // 每次换头套都重启循环：旧循环还在按上一个头套的「藏不藏耳朵 / 耳朵大小」运行，
    // 不重启的话耳朵会一直停在上一个头套的状态（先戴过露耳的头套，后面所有头套都会露耳朵）
    if (st.raf) { cancelAnimationFrame(st.raf); st.raf = 0; }
    if (!def) {
      ears.forEach(function (g) {
        if (g.parent !== ctx.head) ctx.head.add(g);
        // 7paws 只在戴它自己的全包头套时隐藏耳朵，而那几个 id 都已经由我们接管，
        // 所以摘下我们的头套后一律把耳朵恢复显示，并把耳朵尺寸还原成 7paws 的值
        g.visible = true;
        if (g.userData.catHoodScale) {
          g.scale.copy(g.userData.catHoodScale);
          delete g.userData.catHoodScale;
        }
      });
      if (f && f.parent !== ctx.head) ctx.head.add(f);
      return;
    }
    var hide = !!def.hideEars, es = def.earScale || 1, tick = 0;
    var apply = function () {
      // 7paws 会随时移动甚至重建耳朵组，所以每 20 帧重新识别一次
      if ((tick++ % 20) === 0) st.ears = earsOf(ctx);
      ears = st.ears;
      ears.forEach(function (g) {
        if (g.visible === hide) g.visible = !hide;
        if (es === 1) {
          if (g.userData.catHoodScale) { g.scale.copy(g.userData.catHoodScale); delete g.userData.catHoodScale; }
          return;
        }
        if (!g.userData.catHoodScale) g.userData.catHoodScale = g.scale.clone();
        if (Math.abs(g.scale.x - es) > 1e-4) g.scale.setScalar(es);
      });
      // 7paws 每帧在渲染前重设绒毛可见性，改可见性抢不过它，直接从头上摘下来
      if (f && f.parent === ctx.head) ctx.head.remove(f);
    };
    apply();
    if (typeof requestAnimationFrame === 'function') {
      var loop = function () { apply(); st.raf = requestAnimationFrame(loop); };
      st.raf = requestAnimationFrame(loop);
    }
  }
  function disposeGroup(group) {
    group.traverse(function (o) {
      if (!o.isMesh) return;
      if (o.geometry && o.geometry.dispose) o.geometry.dispose();
      var mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach(function (m) {
        if (!m) return;
        if (m.map && m.map.dispose) m.map.dispose();
        if (m.dispose) m.dispose();
      });
    });
  }
  function syncNeck(ctx, st) {
    var want = NECK_DEFS[st.neckRequested] ? st.neckRequested : null;
    var def = want ? NECK_DEFS[want] : null;
    // 只有可染色的颈饰才吃配色；换色和换款式一样重建一次
    var tint = def && def.tintable ? neckTintHex(st.neckColorRequested) : null;
    var profile = def && def.onTorso ? ctx.bodyProfile : null;
    if (want === st.neckId && tint === st.neckTint && profile === st.neckProfile) return;
    st.neckProfile = profile;
    if (st.neckGroup) {
      if (ctx.torso && ctx.torso.userData.treeMantle === st.neckGroup) delete ctx.torso.userData.treeMantle;
      if (st.neckGroup.parent) st.neckGroup.parent.remove(st.neckGroup);
      disposeGroup(st.neckGroup);
      st.neckGroup = null;
    }
    st.neckId = null; st.neckTint = null;
    if (!want || !ctx.head) return;
    var g = def.build(ctx.THREE, tint, ctx.bodySection);
    g.name = 'cat-hood:neck:' + want;
    if (def.onTorso && (ctx.torso || ctx.cat)) {
      (ctx.torso || ctx.cat).add(g);
      if (ctx.torso && want === 'xmas_tree') ctx.torso.userData.treeMantle = g;
    } else {
      // 挂在头上，猫头怎么动颈饰就怎么动；头部是非等比缩放，这里反向抵消掉
      var hs = ctx.head.scale;
      if (hs && hs.x && hs.y && hs.z) g.scale.set(1 / hs.x, 1 / hs.y, 1 / hs.z);
      ctx.head.add(g);
    }
    st.neckGroup = g; st.neckId = want; st.neckTint = tint;
  }
  function sync(api) {
    var st = stateOf(api);
    if (!st) return false;
    var ctx = api.getWokContext ? api.getWokContext() : null;
    if (!ctx || !ctx.head || !ctx.THREE) return false;
    syncNeck(ctx, st);
    var want = headEnabled(st.requested) && DEFS[st.requested] ? st.requested : null;
    if (want !== st.id) {
      var hadCustom = !!st.id;
      if (st.group) {
        ctx.head.remove(st.group);
        disposeGroup(st.group);
        st.group = null;
      }
      st.id = null;
      if (hadCustom) enforce(ctx, st);
      // 7paws 自带配饰与我们的头套互斥：戴我们的头套时让它显示「不戴」
      st.reapplying = true;
      try { st.origSetOptions({ accessory: want ? 'none' : st.requested }); } finally { st.reapplying = false; }
      // 切回 7paws 原生头饰时，在清理自定义头套状态后再应用一次，恢复原生耳朵显隐规则。
      if (hadCustom && !want) {
        st.reapplying = true;
        try { st.origSetOptions({ accessory: st.requested }); } finally { st.reapplying = false; }
      }
      if (want) {
        var group = DEFS[want].build(ctx.THREE);
        group.name = 'cat-hood:' + want;
        ctx.head.add(group);
        st.group = group; st.id = want;
      }
    }
    // 仅自定义头套接管耳朵和绒毛；其它配饰继续使用 7paws 原生行为。
    if (st.id) enforce(ctx, st);
    return true;
  }
  // head 可设为 false、true 或指定 id 数组，便于只在桌面衣柜接入新头套。
  function headEnabled(id) {
    var c = window.CatHoodsConfig;
    if (!c || typeof c.head === 'undefined') return true;
    if (c.head === false) return false;
    if (Array.isArray(c.head)) return c.head.indexOf(id) >= 0;
    return !!c.head;
  }
  function install(api, initialAccessory, initialNeck, initialNeckColor) {
    if (!api || typeof api !== 'object' || stateOf(api)) return false;
    var st = { id: null, group: null, requested: initialAccessory || null, neckId: null, neckGroup: null, neckRequested: initialNeck || null, neckColorRequested: initialNeckColor || null, neckTint: null, reapplying: false, raf: 0, origSetOptions: api.setOptions };
    states.set(api, st);
    if (typeof api.setOptions === 'function') {
      api.setOptions = function (options) {
        var opts = options;
        if (options && typeof options === 'object') {
          var hood = Object.prototype.hasOwnProperty.call(options, 'accessory') && DEFS[options.accessory] && headEnabled(options.accessory);
          var neck = Object.prototype.hasOwnProperty.call(options, 'neckAccessory') && NECK_DEFS[options.neckAccessory];
          if (hood || neck) {
            opts = {};
            for (var k in options) opts[k] = options[k];
            if (hood) opts.accessory = 'none';
            if (neck) opts.neckAccessory = 'none';
          }
        }
        var res = st.origSetOptions.call(api, opts);
        if (options && Object.prototype.hasOwnProperty.call(options, 'accessory')) st.requested = options.accessory;
        if (options && Object.prototype.hasOwnProperty.call(options, 'neckAccessory')) st.neckRequested = options.neckAccessory;
        if (options && Object.prototype.hasOwnProperty.call(options, 'neckColor')) st.neckColorRequested = options.neckColor;
        if (!st.reapplying) sync(api);
        return res;
      };
    }
    var origSwitch = api.switchCoatWithHandover;
    if (typeof origSwitch === 'function') {
      api.switchCoatWithHandover = function (coat) {
        var res = origSwitch.call(api, coat);
        var ctx = api.getWokContext ? api.getWokContext() : null;
        if (st.id && ctx && ctx.head) enforce(ctx, st);
        return res;
      };
    }
    sync(api);
    return true;
  }
  function apply(api, id) {
    var st = stateOf(api);
    if (!st) { install(api, id); return stateOf(api) ? sync(api) : false; }
    st.requested = id;
    if ((!DEFS[id] || !headEnabled(id)) && typeof st.origSetOptions === 'function') {
      // 当前头套未交由自定义模型接管：直接交给 7paws。
      st.reapplying = true;
      try { st.origSetOptions({ accessory: id || 'none' }); } finally { st.reapplying = false; }
    }
    return sync(api);
  }
  function applyNeck(api, id) {
    var st = stateOf(api);
    if (!st) { install(api, null, id); return stateOf(api) ? sync(api) : false; }
    st.neckRequested = id;
    return sync(api);
  }

  window.CatHoods = {
    LIST: ORDER.map(function (id) { return { id: id, name: DEFS[id].name }; }),
    DESKTOP_HEAD_IDS: DESKTOP_HEAD_IDS.slice(),
    NECK: NECK_ORDER.map(function (id) { return { id: id, name: NECK_DEFS[id].name }; }),
    has: function (id) { return !!DEFS[id]; },
    // Some desktop hats override a 7paws mesh with the same ID.
    knitPattern: function (id, T) {
      if (!headEnabled(id) || !DEFS[id]) return null;
      var model = DEFS[id].build(T);
      return {model: model, tints: [], dispose: function () { disposeGroup(model); }};
    },
    name: function (id) { return DEFS[id] ? DEFS[id].name : ''; },
    hasNeck: function (id) { return !!NECK_DEFS[id]; },
    neckTintable: function (id) { return !!(NECK_DEFS[id] && NECK_DEFS[id].tintable); },
    neckName: function (id) { return NECK_DEFS[id] ? NECK_DEFS[id].name : ''; },
    install: install,
    apply: apply,
    applyNeck: applyNeck
  };

  var origCreate = window.createCat;
  if (typeof origCreate === 'function' && !origCreate.__catHoods) {
    var wrapped = function (host, options) {
      var api = origCreate.apply(this, arguments);
      if (api && typeof api === 'object') install(api, options && options.accessory, options && options.neckAccessory, options && options.neckColor);
      return api;
    };
    wrapped.__catHoods = true;
    window.createCat = wrapped;
  }
})();
