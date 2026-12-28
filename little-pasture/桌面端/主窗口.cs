using System;
using System.Collections.Generic;
using System.Drawing;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace LambPasture {
  internal sealed class MainWindow:Form {
    [DllImport("user32.dll",CharSet=CharSet.Unicode)]
    static extern uint RegisterWindowMessage(string msg);
    static readonly uint RevealMessage=RegisterWindowMessage("LittlePasture.Open.8A4775F9");
    readonly WebView2 web=new WebView2();
    readonly Save state=new Save();
    readonly Timer guard=new Timer();
    [DllImport("user32.dll")] static extern bool ReleaseCapture();
    [DllImport("user32.dll")] static extern IntPtr SendMessage(IntPtr hwnd,uint msg,IntPtr wp,IntPtr lp);
    [DllImport("dwmapi.dll")] static extern int DwmSetWindowAttribute(IntPtr hwnd,int attribute,ref int option,int len);
    CursorEngine engine;
    [DllImport("shell32.dll",EntryPoint="ExtractIconExW",CharSet=CharSet.Unicode)]
    static extern uint ExtractIconEx(string path,int index,IntPtr large,out IntPtr small,uint count);
    [DllImport("user32.dll")] static extern bool DestroyIcon(IntPtr icon);
    // Request Explorer's small resource separately. Reusing the title bar's
    // large icon would make the shell shrink it a second time at 125% DPI.
    static Icon LoadSmallIcon(){
      IntPtr h;
      if(ExtractIconEx(Application.ExecutablePath,0,IntPtr.Zero,out h,1)!=1||h==IntPtr.Zero)
        return Icon.ExtractAssociatedIcon(Application.ExecutablePath);
      try{return (Icon)Icon.FromHandle(h).Clone();}
      finally{DestroyIcon(h);}
    }
    readonly Icon smallIcon=LoadSmallIcon();
    NotifyIcon tray;
    ContextMenuStrip menu;
    ToolStripMenuItem power,walk,fold,feed;
    bool ending,starting=true,recovering,testing,saving,dragging,closing,flushed;
    string injected;
    int logicalHeight=537;
    CoreWebView2 Browser{get{return web.CoreWebView2;}}
    internal MainWindow(){
      Text="小牧场";Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
      AutoScaleMode=AutoScaleMode.None;StartPosition=FormStartPosition.Manual;
      FormBorderStyle=FormBorderStyle.None;ShowInTaskbar=false;TopMost=!Program.Probe;
      BackColor=Color.FromArgb(244,245,248);web.Dock=DockStyle.Fill;
      web.DefaultBackgroundColor=BackColor;Controls.Add(web);
      if(Program.Probe)Opacity=0;
      else BuildMenu();
      LayoutPanel(true);
      guard.Interval=Program.Probe?75000:23000;
      guard.Tick+=delegate{
        guard.Stop();Program.Fail(new TimeoutException("小牧场初始化或检查超时。"));Close();
      };
      Shown+=async delegate{
        try{
          int round=2;DwmSetWindowAttribute(Handle,33,ref round,4);
          guard.Start();await StartAsync();
        }catch(Exception e){Program.Fail(e);Close();}
      };
      Deactivate+=delegate{
        if(!Program.Probe&&!saving&&!starting&&!dragging&&!ending)Dismiss();
      };
      ResizeEnd+=delegate{if(!ending)LayoutPanel(false);};
    }
    protected override bool ShowWithoutActivation {get{return Program.Probe;}}
    protected override CreateParams CreateParams{
      get{var cp=base.CreateParams;cp.ClassStyle|=0x20000;cp.ExStyle|=0x80;return cp;}
    }
    protected override void WndProc(ref Message m){
      if(m.Msg==RevealMessage&&!Program.Probe){Reveal("home");return;}
      base.WndProc(ref m);
      if(m.Msg==0x00FF&&engine!=null&&!ending&&!closing)engine.MouseUpdate();
      if(m.Msg==0x2e0&&!starting&&!ending)BeginInvoke((Action)delegate{LayoutPanel(false);});
    }
    void LayoutPanel(bool dock){
      if(ending)return;
      Point p=Program.Probe?Point.Empty:dock?Cursor.Position:new Point(Left+Width/2,Top+Height/2);
      var area=Win.Read(Win.MonitorFromPoint(p,2));if(area==null)return;
      double d=area.Dpi/96.0;
      int margin=(int)Math.Round(12*d);
      Rectangle r=area.Work;r.Inflate(-margin,-margin);
      int w=Math.Min((int)Math.Ceiling(376*d),Math.Max(300,r.Width));
      int h=Math.Min((int)Math.Ceiling(logicalHeight*d),Math.Max(280,r.Height));
      int x=dock?r.Right-w:MonitorArea.Fit(Left,r.Left,r.Right-w);
      int y=dock?r.Bottom-h:MonitorArea.Fit(Bottom-h,r.Top,r.Bottom-h);
      if(dock&&area.Edge==Edge.Left)x=r.Left;
      if(dock&&area.Edge==Edge.Top)y=r.Top;
      Bounds=new Rectangle(Program.Probe?-20000:x,Program.Probe?-20000:y,w,h);
    }
    void Post(string s){
      if(ending||web.IsDisposed||Browser==null)return;
      if(s.StartsWith("reward|"))Program.Log(s);
      Browser.PostWebMessageAsString(s);
    }
    void Reveal(string page){
      if(ending||closing)return;
      LayoutPanel(!Visible);
      if(!Visible)Show();
      if(!Program.Probe){Activate();BringToFront();web.Focus();}
      if(!starting)Post("menu|"+page);
    }
    void Dismiss(){
      if(ending||!Visible)return;
      Post("hide");Hide();
    }
    void BuildMenu(){
      menu=new ContextMenuStrip();menu.Font=new Font("Microsoft YaHei UI",10);
      menu.Items.Add("小牧场设置",null,delegate{Reveal("home");});
      power=new ToolStripMenuItem("启用指针",null,delegate{Post("toggle");});
      feed=new ToolStripMenuItem("喂青草",null,delegate{Post("action|graze");});
      walk=new ToolStripMenuItem("在任务栏上方跑动",null,delegate{Post("bar|walk");});
      fold=new ToolStripMenuItem("移入任务栏时收起",null,delegate{Post("bar|hide");});
      menu.Items.Add(power);menu.Items.Add(new ToolStripSeparator());menu.Items.Add(feed);
      menu.Items.Add("打卡日历",null,delegate{Reveal("calendar");});
      menu.Items.Add("徽章册",null,delegate{Reveal("book");});
      menu.Items.Add("3D 衣橱",null,delegate{Reveal("closet");});
      menu.Items.Add(new ToolStripSeparator());menu.Items.Add(walk);menu.Items.Add(fold);
      menu.Items.Add(new ToolStripSeparator());menu.Items.Add("退出并还原指针",null,delegate{Close();});
      menu.Opening+=delegate{if(engine!=null)engine.Suppress=true;};
      menu.Closed+=delegate{if(engine!=null)engine.Suppress=false;};
      tray=new NotifyIcon{Icon=smallIcon,ContextMenuStrip=menu,Text="小牧场",Visible=true};
      tray.MouseClick+=delegate(object sender,MouseEventArgs e){if(e.Button==MouseButtons.Left)Reveal("home");};
      MenuState();
    }
    void MenuState(){
      if(tray==null)return;
      Preferences p=state.Current;
      power.Text=p.On?(p.KeepSystem?"停止小羊跟随":"恢复原指针"):p.Dot?"启用彩色圆点":"启用小羊指针";
      power.Enabled=!starting;feed.Enabled=!starting&&!p.Dot&&p.On;
      walk.Checked=!p.Fold;fold.Checked=p.Fold;walk.Enabled=fold.Enabled=!starting&&!p.Dot;
      tray.Text=p.On?(p.Dot?"小牧场 · 纯色圆点":"小牧场 · 动态小羊"):"小牧场 · 指针未启用";
    }
    void Stop(bool flush){
      CursorEngine old=engine;engine=null;
      if(old==null)return;
      try{if(flush)old.FlushSeconds();}finally{old.Dispose();}
    }
    void Apply(Preferences p){
      if(p==null||closing)return;
      if(!p.On)Stop(true);
      else if(engine==null)engine=new CursorEngine(Handle,p,Post,CursorFailed,Browser);
      else engine.Config=p;
      if(state.Current.Message!=p.Message){
        try{state.WritePreferences(p);}catch(Exception){state.Current=p;SaveWarning();}
      }
      MenuState();
    }
    void CursorFailed(Exception e){
      Program.Log("cursor failure "+e);
      Stop(false);
      state.Current.On=false;MenuState();
      if(!Visible&&!Program.Probe)Reveal("home");
      Post("off|"+e.Message.Replace("|"," "));
    }
    void SaveWarning(){Post("notice|本地存档暂时无法写入，请检查数据目录。");}
    async Task StartAsync(){
      Program.Log("loading runtime "+CoreWebView2Environment.GetAvailableBrowserVersionString());
      var options=new CoreWebView2EnvironmentOptions();
      options.Language="zh-CN";
      var env=await CoreWebView2Environment.CreateAsync(null,Path.Combine(Program.Folder,"WebView2"),options);
      await web.EnsureCoreWebView2Async(env);
      if(ending)return;
      var cfg=Browser.Settings;
      cfg.AreDefaultContextMenusEnabled=false;cfg.AreDevToolsEnabled=false;
      cfg.AreBrowserAcceleratorKeysEnabled=false;cfg.IsStatusBarEnabled=false;
      cfg.IsZoomControlEnabled=false;cfg.IsPinchZoomEnabled=false;
      cfg.IsGeneralAutofillEnabled=false;cfg.IsPasswordAutosaveEnabled=false;
      cfg.AreHostObjectsAllowed=false;
      Browser.NavigationStarting+=delegate(object sender,CoreWebView2NavigationStartingEventArgs a){
        if(a.Uri!="about:blank"&&!a.Uri.StartsWith("data:text/html",StringComparison.OrdinalIgnoreCase))
          a.Cancel=true;
      };
      Browser.NewWindowRequested+=delegate(object sender,CoreWebView2NewWindowRequestedEventArgs a){a.Handled=true;};
      Browser.PermissionRequested+=delegate(object sender,CoreWebView2PermissionRequestedEventArgs a){a.State=CoreWebView2PermissionState.Deny;};
      Browser.DownloadStarting+=delegate(object sender,CoreWebView2DownloadStartingEventArgs a){a.Cancel=true;};
      Browser.WebMessageReceived+=MessageFromView;
      Browser.ProcessFailed+=async delegate(object sender,CoreWebView2ProcessFailedEventArgs a){
        if(ending||recovering)return;
        if(a.ProcessFailedKind!=CoreWebView2ProcessFailedKind.RenderProcessExited&&a.ProcessFailedKind!=CoreWebView2ProcessFailedKind.BrowserProcessExited)return;
        recovering=true;
        try{
          Stop(false);state.Current.On=false;MenuState();
          if(a.ProcessFailedKind==CoreWebView2ProcessFailedKind.RenderProcessExited){
            starting=true;guard.Start();await OpenPage();
          }else{Program.Fail(new Exception("预览引擎已关闭，请重新打开小牧场。"));Close();}
        }catch(Exception e){Program.Fail(e);Close();}
        recovering=false;
      };
      await OpenPage();
    }
    async Task OpenPage(){
      if(injected!=null)Browser.RemoveScriptToExecuteOnDocumentCreated(injected);
      injected=await Browser.AddScriptToExecuteOnDocumentCreatedAsync(state.Injection);
      Browser.NavigateToString(Program.Text("meadow"));
    }
    void Export(string file,string data){
      if(ending||saving||Program.Probe)return;
      string ext=Path.GetExtension(file).ToLowerInvariant();
      if((ext!=".ani"&&ext!=".cur")||Path.GetFileName(file)!=file||file.Length>120)return;
      saving=true;
      try{
        byte[] raw=Convert.FromBase64String(data);
        if(raw.Length<32||raw.Length>2600000)throw new InvalidDataException();
        if(ext==".ani"?(Encoding.ASCII.GetString(raw,0,4)!="RIFF"||Encoding.ASCII.GetString(raw,8,4)!="ACON"):BitConverter.ToInt32(raw,0)!=0x00020000)throw new InvalidDataException();
        using(SaveFileDialog picker=new SaveFileDialog()){
          picker.Filter=ext==".ani"?"Windows 动态指针|*.ani":"Windows 静态指针|*.cur";
          picker.Title="导出指针";picker.DefaultExt=ext.Substring(1);picker.AddExtension=true;
          picker.FileName=file;picker.OverwritePrompt=true;
          if(picker.ShowDialog(this)==DialogResult.OK){
            if(!ext.Equals(Path.GetExtension(picker.FileName),StringComparison.OrdinalIgnoreCase)){
              Post("notice|请保留 "+ext+" 扩展名。");return;
            }
            File.WriteAllBytes(picker.FileName,raw);Post("notice|指针文件已保存。");
          }
        }
      }catch(Exception ex){Program.Log(ex.ToString());Post("notice|无法保存，请检查路径和写入权限。");}
      finally{saving=false;}
    }
    void MessageFromView(object sender,CoreWebView2WebMessageReceivedEventArgs a){
      if(ending||a.Source!="about:blank")return;
      string raw;
      try{raw=a.TryGetWebMessageAsString();}catch(ArgumentException){return;}
      if(raw==null||raw.Length>3500000)return;
      string[] f=raw.Split('|');
      int n;
      try{
        if(f[0]=="ready"){
          starting=false;MenuState();if(!Program.Probe)guard.Stop();
          if(Program.Probe&&!testing){testing=true;RunChecks();}
        }else if(f[0]=="prefs")Apply(Preferences.Parse(f));
        else if(f[0]=="wallet"&&f.Length==2){
          try{state.WriteWallet(Save.Decode(f[1]));}catch(Exception ex){Program.Log(ex.Message);SaveWarning();}
        }else if(f[0]=="flushed"){flushed=true;}
        else if(f[0]=="size"&&f.Length==2&&int.TryParse(f[1],out n)){
          logicalHeight=Math.Max(280,Math.Min(800,n));LayoutPanel(false);
        }else if(f[0]=="drag"&&!Program.Probe&&!saving&&Visible){
          BeginInvoke((Action)delegate{
            if(ending||!Visible)return;
            dragging=true;
            try{ReleaseCapture();SendMessage(Handle,0xa1,new IntPtr(2),IntPtr.Zero);}
            finally{dragging=false;LayoutPanel(false);}
          });
        }else if(f[0]=="hide")Dismiss();
        else if(f[0]=="exit")BeginInvoke((Action)Close);
        else if(f[0]=="export"&&f.Length==3)BeginInvoke((Action)delegate{Export(f[1],f[2]);});
        else if(engine!=null&&!closing){
          if(f[0]=="theme"&&f.Length==3&&int.TryParse(f[1],out n))engine.Reset(n,f[2]);
          else if(f[0]=="frame"&&f.Length==6)engine.Frame(int.Parse(f[1]),int.Parse(f[2]),int.Parse(f[3]),f[4],f[5]);
          else if(f[0]=="drawerror"&&f.Length==2&&f[1]==engine.Serial.ToString())throw new InvalidOperationException("小羊绘制失败，已恢复指针。");
          else if(f[0]=="asset"&&f.Length==6)engine.Accept(int.Parse(f[1]),f[2],int.Parse(f[3]),int.Parse(f[4]),f[5]);
          else if(f[0]=="bonus"&&f.Length==2&&int.TryParse(f[1],out n))engine.Bonus(n);
          else if(f[0]=="action"&&f.Length==2){Dismiss();engine.Play(f[1]);}
        }
      }catch(Exception e){CursorFailed(e);}
    }
    async Task CaptureTest(string name){
      if(!Program.Probe)return;
      using(FileStream image=File.Create(Path.Combine(Program.Folder,name+".png"))){
        await Browser.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,image);
      }
    }
    async Task Until(Func<bool> condition,string why,int limit=5000){
      for(int t=0;t<limit&&!condition();t+=50)await Task.Delay(50);
      Check.That(condition(),why);
    }
    async Task CheckPin(string title){
      for(int i=0;i<85;i++){
        if(await Browser.ExecuteScriptAsync("!document.getElementById('jewel').hidden&&document.getElementById('pinName').textContent==='"+title+"'&&document.getElementById('pinCanvas').dataset.ready==='true'")=="true")return;
        await Task.Delay(65);
      }
      throw new Exception("3D pin unavailable: "+title);
    }
    async void RunChecks(){
      try{
        await Task.Delay(480);
        string original=CursorNative.Stamp(CursorNative.Normal);
        Program.Log("menu "+await Browser.ExecuteScriptAsync("[document.title,document.body.className,innerWidth,innerHeight,document.querySelectorAll('#moves button').length]"));
        Check.That(await Browser.ExecuteScriptAsync("document.querySelectorAll('#moves button').length")=="8","missing actions");
        Check.That(await Browser.ExecuteScriptAsync("document.querySelectorAll('#rack button').length")=="9","missing items");
        Check.That(engine==null&&!state.Current.On&&state.Wallet.gold==0,"default off");
        Check.That(smallIcon!=null&&smallIcon.Width>=16&&Icon!=null,"missing desktop or tray icon");
        Check.That(await Browser.ExecuteScriptAsync("document.querySelector('img.emblem').naturalWidth")=="128","menu icon");
        Program.Log("desktop "+Icon.Width+" px, tray "+smallIcon.Width+" px, brand 128 px");
        await CaptureTest("menu");
        Check.Geometry();Check.Stores();
        await Browser.ExecuteScriptAsync("document.getElementById('balance').click()");
        await Task.Delay(290);
        Check.That(await Browser.ExecuteScriptAsync("document.getElementById('calendar').hidden")=="false","missing check-in view");
        await CaptureTest("calendar");
        await Browser.ExecuteScriptAsync("document.getElementById('stampToday').click();document.getElementById('stampToday').click()");
        await Until(delegate{return state.Wallet.stamps.Length==1&&state.Wallet.gold==1;},"check-in credit");
        await CheckPin("初见小羊");await Task.Delay(1060);
        Check.That(await Browser.ExecuteScriptAsync("document.querySelectorAll('#dayStrip button').length>=2")=="true","day pins");
        await CaptureTest("pin");
        await Browser.ExecuteScriptAsync("document.getElementById('pinFlip').click()");
        await Task.Delay(780);await CaptureTest("pin-back");
        Check.That(await Browser.ExecuteScriptAsync("document.querySelector('#pinFlip span').textContent==='看正面'")=="true","reverse view");
        await Browser.ExecuteScriptAsync("document.getElementById('back').click()");
        await Task.Delay(270);await CaptureTest("stamp");
        await Browser.ExecuteScriptAsync("document.getElementById('openBook').click()");
        await Task.Delay(300);await CaptureTest("book");
        Check.That(await Browser.ExecuteScriptAsync("document.querySelectorAll('#pinGrid button').length===9&&document.querySelector('[data-badge=first]').classList.contains('won')")=="true","achievement album");
        await Browser.ExecuteScriptAsync("document.querySelector('#bookTabs [data-choice=weekly]').click()");
        await Task.Delay(320);await CaptureTest("daily");
        Check.That(await Browser.ExecuteScriptAsync("document.querySelectorAll('#pinGrid button').length===7&&document.querySelectorAll('#pinGrid .won').length===1")=="true","weekly album");
        var todayWallet=new Save().Wallet;
        Check.That(todayWallet.gold==1&&todayWallet.stamps.Length==1&&todayWallet.daily.paid==1,"check-in saved");
        await OpenPage();await Task.Delay(640);Reveal("calendar");await Task.Delay(275);
        Check.That(await Browser.ExecuteScriptAsync("document.getElementById('stampToday').disabled&&document.querySelectorAll('.day.marked').length==1")=="true","duplicate or lost stamp");
        await Browser.ExecuteScriptAsync("document.querySelector('.day.marked').click()");
        await CheckPin("初见小羊");
        Check.That(state.Wallet.gold==1&&state.Wallet.stamps.Length==1,"replay credited");
        Program.Log("calendar opened from balance, one stamp +1, reloaded, no repeat");
        Program.Log("3D pin, reverse, 9 achievements, 7 daily designs, history restored");
        // Clean test data before the independent, zero-balance purchase case.
        state.WriteWallet(new Pocket());await OpenPage();await Task.Delay(640);
        await Browser.ExecuteScriptAsync("document.getElementById('power').click()");
        await Until(delegate{return engine!=null&&engine.Active&&engine.Has("dot");},"activation");
        await Until(delegate{return engine.Visible&&engine.Frames>2;},"first real-time frame");
        Check.That(state.Current.KeepSystem&&!engine.OwnsDot&&engine.ArrowWrites==0,"original marker touched system");
        Program.Log("original pointer untouched, live frames "+engine.Frames+" shared "+engine.SharedFrames);
        await Task.Delay(240);await CaptureTest("active");
        await Browser.ExecuteScriptAsync("document.getElementById('feed').click()");
        await Until(delegate{return !Visible&&engine!=null&&engine.Shape=="graze";},"feed while hidden");
        Check.That(state.Wallet.gold==0,"premature credit");
        await Until(delegate{return state.Wallet.gold==3;},"manual reward",6400);
        Program.Log("desktop feed with menu hidden, earned 3 coins after completed animation");
        Reveal("wallet");await Task.Delay(430);await CaptureTest("wallet");
        Reveal("closet");await Task.Delay(420);await CaptureTest("lion");
        int v=engine.Serial;
        await Browser.ExecuteScriptAsync("document.querySelector('[data-item=sprout]').click();document.getElementById('buy').click()");
        await Until(delegate{return engine!=null&&engine.Serial>v&&engine.Has("dot")&&engine.Shape!=null;},"rebuild after purchase");
        await Task.Delay(250);await CaptureTest("owned");
        var saved=new Save();
        Check.That(saved.Wallet.gold==0&&saved.Wallet.equipped=="sprout"&&!saved.Current.On,"saved purchase or off");
        Check.That(saved.Wallet.daily.tried.Length==1,"lost settled action");
        Program.Log("reloaded 0 gold and owned sprout, no automatic activation");
        Dismiss();
        if(!state.Current.Quiet){
          int visibleFrames=engine.Frames;
          var headings=new System.Collections.Generic.HashSet<int>();
          for(int i=0;i<68;i++){
            double a=i*Math.PI/32;
            engine.ProbePoint=new Point(800+(int)(210*Math.Sin(a)),450+(int)(210*Math.Cos(a)));
            await Task.Delay(20);
            Check.That(engine.Visible,"follow disappeared");
            headings.Add((int)Math.Round(engine.Bearing*24/Math.PI));
          }
          Program.Log("hidden renderer "+(engine.Frames-visibleFrames)+" frames; continuous headings "+headings.Count+" shared "+engine.SharedFrames);
          Check.That(headings.Count>25&&engine.Frames-visibleFrames>16,"continuous direction frames");
          Check.That(engine.ArrowWrites==0&&!engine.OwnsDot,"run changed original arrow");
          engine.ProbeStep(new Point(600,250),.35);
          for(int i=0;i<=24;i++)engine.ProbeStep(new Point(540+i*19,250+(i%2)*45),.022);
          Check.That(engine.Shape!="dizzy","non-circular movement triggered tumble");
          for(int dir=1;dir>=-1;dir-=2){
            int cy=dir>0?340:42;
            int r=dir>0?67:33;
            engine.ProbeStep(new Point(730+r,cy),.23);
            for(int i=1;i<=24;i++){
              double a=dir*i*Math.PI/12;
              engine.ProbeStep(new Point(730+(int)Math.Round(r*Math.Cos(a)),cy+(int)Math.Round(r*Math.Sin(a))),.023);
            }
            string shape="dizzy";
            Check.That(engine.Shape==shape,"missing "+shape);
            var fixedAt=engine.BarPoint;
            for(int i=0;i<24;i++){
              var livePoint=i%3==0?new Point(1240,875):new Point(i%2==0?1470:55,cy+2+i*11);
              engine.ProbeStep(livePoint,.109);
              Check.That(engine.Shape==shape&&engine.BarPoint==fixedAt,"dizzy anchor moved at "+i);
            }
            engine.ProbeStep(new Point(1370,650),.47);
            Check.That(engine.Shape==shape&&engine.BarPoint==fixedAt,"dizzy lock lost before recovery");
            for(int i=0;i<9;i++)engine.ProbeStep(engine.ProbePoint,.05);
            Check.That(engine.Shape!=shape,"tumble not restored");
            engine.ProbeStep(engine.ProbePoint,1.12);
            Check.That(state.Wallet.gold==0,"tumble paid out");
          }
          Program.Log("circle both directions, four hooves up, 50 locked positions including taskbar, recover and chase, no reward");
          engine.ProbePoint=new Point(460,6);
          await Until(delegate{return engine!=null&&engine.Visible&&engine.BarPoint.Y>28&&engine.BarPoint.Y<112;},"top edge inversion");
          engine.Play("graze");
          await Until(delegate{return engine!=null&&engine.Shape=="graze";},"top edge interaction");
          Program.Log("live graze, visible under top-edge hotspot");
        }
        Reveal("home");await Task.Delay(215);
        await Browser.ExecuteScriptAsync("document.querySelector('#marker [data-choice=pin]').click()");
        await Until(delegate{return engine!=null&&engine.OwnsDot&&engine.ArrowWrites==1;},"apply dot once");
        await Task.Delay(240);await CaptureTest("pin");Dismiss();
        int hidden=engine.HideCount;
        for(int i=0;i<180;i++){
          engine.ProbeStep(new Point(710+(int)(310*Math.Sin(.16*i)),400+(int)(195*Math.Sin(.137*i))),.012);
          Check.That(engine.Visible&&engine.HideCount==hidden,"unexpected hidden scene");
        }
        Check.That(engine.ArrowWrites==1,"turn rewrote arrow");
        Program.Log("180 rapid direction changes, zero hidden frames, one dot install");
        engine.ProbePoint=new Point(1200,875);
        await Until(delegate{return engine!=null&&engine.Patrolling&&engine.Shape=="dot";},"taskbar play");
        int start=engine.BarPoint.X;
        await Task.Delay(375);
        Check.That(state.Current.Quiet||Math.Abs(engine.BarPoint.X-start)>8,"patrol did not travel");
        Program.Log("bar patrol "+start+" to "+engine.BarPoint.X+" top "+engine.BarPoint.Y);
        Post("bar|hide");await Task.Delay(200);
        Check.That(!engine.Patrolling&&engine.Shape=="dot"&&new Save().Current.Fold,"taskbar fold");
        await Task.Delay(1550);
        engine.ProbePoint=new Point(1250,340);
        await Until(delegate{return engine!=null&&!engine.Patrolling&&engine.Shape!="dot"&&state.Wallet.gold==1;},"bar return");
        Program.Log("taskbar hide, return and 1 coin");
        if(!state.Current.Quiet){
          await Until(delegate{return engine!=null&&engine.IdlePlaying;},"automatic interaction",6400);
          engine.ProbePoint=new Point(820,303);
          await Task.Delay(350);
          Check.That(state.Wallet.gold==1&&!engine.IdlePlaying,"interrupted action credit");
          Program.Log("cancelled an automatic action by moving, no payout");
          await Until(delegate{return state.Wallet.gold==2;},"completed automatic reward",10000);
          Program.Log("hidden automatic action completed, 1 coin");
        }
        Reveal("home");await Task.Delay(220);
        await Browser.ExecuteScriptAsync("document.querySelector('#marker [data-choice=system]').click()");
        await Until(delegate{return engine!=null&&engine.Visible&&!engine.OwnsDot&&state.Current.KeepSystem;},"switch back to original");
        Check.That(new Save().Current.KeepSystem,"marker not saved");
        await Browser.ExecuteScriptAsync("document.querySelector('#skin [data-choice=dot]').click()");
        await Until(delegate{return engine!=null&&state.Current.Dot&&engine.Shape=="dot";},"switch to dot");
        await Browser.ExecuteScriptAsync("document.getElementById('power').click()");
        await Until(delegate{return engine==null&&!state.Current.On;},"release arrow");
        await Task.Delay(250);await CaptureTest("dot");
        var backup=state.Wallet;
        var ledger=new Pocket{gold=59};
        state.WriteWallet(ledger);
        await OpenPage();await Task.Delay(550);Reveal("closet");await Task.Delay(420);
        string price=await Browser.ExecuteScriptAsync("document.querySelector('[data-item=shishi] .price').textContent");
        Check.That(price=="\"60\"","incorrect lion price");
        await Browser.ExecuteScriptAsync("document.getElementById('buy').click()");
        await Task.Delay(175);
        Check.That(state.Wallet.gold==59&&state.Wallet.items.Length==0,"insufficient balance charged");
        Post("reward|idle|graze");await Task.Delay(200);
        Reveal("closet");await Task.Delay(200);
        await Browser.ExecuteScriptAsync("document.getElementById('buy').click()");
        await Until(delegate{return state.Wallet.equipped=="shishi";},"lion equip");
        Check.That(state.Wallet.gold==0,"price mismatch");
        await Browser.ExecuteScriptAsync("document.querySelector('[data-index=\"3\"]').click()");
        await Task.Delay(320);
        Check.That(state.Wallet.tone==3&&state.Wallet.gold==0&&state.Wallet.items.Length==1,"repeated charge for color");
        state.WriteWallet(backup);
        Program.Log("menu checked 59 insufficient, 60 charged once, lion palette free");
        var prefs=new Save().Current;
        Check.That(prefs.Fold&&prefs.Dot&&!prefs.On,"preferences");
        Check.That(CursorNative.Stamp(CursorNative.Normal)==original,"live arrow modified");
        Program.Log("PASS native cursors with private handles, taskbar, wallet persistence, hidden interactions, live arrow intact");
      }catch(Exception e){Program.Fail(e);}
      finally{Close();}
    }
    async void FinishClose(){
      try{
        closing=true;
        Stop(true);
        Post("flush");
        for(int i=0;i<26&&!flushed;i++)await Task.Delay(25);
      }catch(Exception e){Program.Log(e.Message);}
      finally{flushed=true;if(!IsDisposed&&!ending)Close();}
    }
    protected override void OnFormClosing(FormClosingEventArgs e){
      if(!flushed&&e.CloseReason==CloseReason.UserClosing&&engine!=null&&!starting&&!Program.Probe){
        e.Cancel=true;
        if(!closing)BeginInvoke((Action)FinishClose);
        return;
      }
      ending=true;guard.Stop();
      if(tray!=null)tray.Visible=false;
      Stop(false);
      base.OnFormClosing(e);
    }
    protected override void Dispose(bool disposing){
      if(disposing){
        if(tray!=null){tray.Visible=false;tray.Dispose();tray=null;}
        if(menu!=null){menu.Dispose();menu=null;}
        if(smallIcon!=null)smallIcon.Dispose();
        Stop(false);guard.Dispose();
      }
      base.Dispose(disposing);
    }
  }
}
