/* Flat colour renderer: alpha stores part ownership for a single ink pass.
   Occlusion and contour changes come from real 3D visibility. No specular,
   environmental lighting, photographic reflections or shadow-map pass. */
(function(host){
'use strict';
const T=host.THREE;
function inkRender(renderer,width,height,worldUnits){
 const target=new T.WebGLRenderTarget(width,height,{minFilter:T.NearestFilter,magFilter:T.NearestFilter,format:T.RGBAFormat,generateMipmaps:false,depthBuffer:true});
 const stage=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const uniforms={art:{value:target.texture},texel:{value:new T.Vector2(1/width,1/height)},size:{value:width/worldUnits},lineInk:{value:new T.Color(0x211c22)}};
 const effect=new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,blending:T.NoBlending,
   vertexShader:'varying vec2 at; void main(){ at=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:`
    varying vec2 at;uniform sampler2D art;uniform vec2 texel;uniform float size;uniform vec3 lineInk;
    void main(){
     vec4 here=texture2D(art,at);
     float group=floor(here.a*255.+.5);
     bool outside=group<.5;
     float pixels=max(1.05,size*(group>96.?2.75:group>60.?5.05:4.05));
     float edge=0.;
     for(int i=0;i<12;i++){
       float angle=float(i)*.5235987756;
       vec2 delta=vec2(cos(angle),sin(angle))*texel;
       float farId=floor(255.*texture2D(art,at+delta*pixels).a+.5);
       if(abs(farId-group)>.5&&abs(group-47.)>.1&&abs(farId-47.)>.1){
         float nearId=floor(255.*texture2D(art,at+delta*max(.6,pixels-.91)).a+.5);
         float hard=step(.5,abs(nearId-group));
         float val=mix(.65,1.,hard);
         if(group>0.&&farId>0.&&min(group,farId)<60.)val*=.88;
         if(group>0.&&farId>0.&&max(group,farId)>96.)val*=.87;
         edge=max(edge,val);
       }
     }
     if(outside){gl_FragColor=vec4(lineInk*edge,edge);return;}
     gl_FragColor=vec4(mix(here.rgb,lineInk,edge),1.);
    }`
 });
 stage.add(new T.Mesh(new T.PlaneGeometry(2,2),effect));
 function prep(root,label=1){
   const cache=new Map();
   function apply(item,outline){
     const code=item.userData.outline||outline;
     if(item.isMesh&&item.material){
       const m=item.material;
       if(m.transparent){
         // Keep original soft facial tints while retaining the part beneath.
         if(m.opacity<1||m.map){
           m.blending=T.CustomBlending;m.blendSrc=T.SrcAlphaFactor;m.blendDst=T.OneMinusSrcAlphaFactor;
           m.blendSrcAlpha=T.ZeroFactor;m.blendDstAlpha=T.OneFactor;
           return;
         }
       }
       const key=m.uuid+'-'+code;
       if(!cache.has(key)){
         const flat=new T.MeshBasicMaterial({color:m.color,map:m.map||null,side:m.side,opacity:1,depthTest:m.depthTest,depthWrite:m.depthWrite,polygonOffset:m.polygonOffset,polygonOffsetUnits:m.polygonOffsetUnits,polygonOffsetFactor:m.polygonOffsetFactor,blending:T.NoBlending});
         flat.onBeforeCompile=shader=>{
            const shade=code>=60;
            shader.vertexShader='varying vec3 inkNormal; varying vec3 place; varying vec3 part;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n part=position;inkNormal=normalMatrix*normal;place=(modelMatrix*vec4(position,1.)).xyz;');
            const lighting=shade?`
             vec3 n=normalize(inkNormal);
             if(!gl_FrontFacing)n=-n;
             float light=dot(n,normalize(vec3(.48,.79,.365)));
             float sun=smoothstep(.52,.76,light);
             float sky=smoothstep(-.27,.15,light);
             vec3 base=gl_FragColor.rgb;
             vec3 occluded=base*vec3(.83,.74,.687);
             vec3 lightSide=mix(occluded,base,.17+.79*sky);
             lightSide=mix(lightSide,vec3(1.,.997,.946),.30*sun);
             float code=outlineId*255.;
             if(abs(code-66.)<.1||abs(code-68.)<.1){
               // Keep one continuous cream tone across the underside seam.
               lightSide=mix(base*vec3(.996,.989,.986),lightSide,smoothstep(219.,258.,place.y));
               float band=smoothstep(152.,192.,place.y+.0012*(place.x+265.)*(place.x+265.));
               lightSide=mix(lightSide,lightSide*vec3(.95,.88,.78),.79*(1.-band));
               if(place.x< -40.) {
                 float arch=place.y+.00175*(place.x+292.)*(place.x+292.);
                 lightSide=mix(lightSide,vec3(1.,.979,.864),.63*smoothstep(291.,326.,arch));
               }
             }
             if(abs(code-70.)<.1){
               // The softly lit ridge follows the formed lip in axle space.
               float radial=length(part.xy);
               float lip=1.-smoothstep(29.2,32.4,radial);
               float crown=smoothstep(33.8,39.8,radial);
               vec3 apricot=mix(vec3(.975,.545,.272),vec3(1.,.731,.465),crown);
               apricot=mix(apricot,vec3(.849,.362,.171),.66*lip);
               vec2 soft=vec2((part.x+9.)/15.,(radial-37.4)/1.86);
               float shine=(1.-smoothstep(.45,1.27,length(soft)))*smoothstep(5.,10.,part.z);
               lightSide=mix(mix(lightSide,apricot,.72),vec3(1.,.917,.69),.42*shine);
             }
             if(abs(code-82.)<.1){lightSide=mix(lightSide,vec3(1.,.972,.874),.7*smoothstep(581.,634.,place.y));}
             if(abs(code-74.)<.1)lightSide=mix(base,vec3(1.,1.,.84),.32+.5*sun);
             gl_FragColor.rgb=lightSide;
            `:'';
            shader.fragmentShader='varying vec3 inkNormal; varying vec3 place; varying vec3 part;\n'+shader.fragmentShader;
            shader.uniforms.outlineId={value:code/255};
            shader.fragmentShader='uniform float outlineId;\n'+shader.fragmentShader.replace(/}\s*$/,lighting+'gl_FragColor.a=outlineId; }');
         };
         flat.customProgramCacheKey=()=>code>=60?'maotao-ink-volume':'maotao-ink-face';
         cache.set(key,flat)
       }
       item.material=cache.get(key)
     }
     if(!item.userData.skipChildren)for(const child of item.children)if(child.visible)apply(child,code)
   }
   apply(root,label)
 }
 function draw(scene,cam){
    renderer.setRenderTarget(target);renderer.render(scene,cam);renderer.setRenderTarget(null);renderer.render(stage,ortho)
 }
 function resize(w,h){
    target.setSize(w,h);uniforms.texel.value.set(1/w,1/h);uniforms.size.value=w/worldUnits
 }
 return {prep,draw,resize}
}
host.inkRender=inkRender;
})(window);
