"""Original Maotao roadside toys. Blender 3.5+ headless, orthodox Y-up screen
coordinates mapped to Blender Z-up. All geometry, rigging and materials below
are authored in game units. No downloaded meshes, stickers, or image inputs.
"""
import argparse, bpy, sys, os, math
from math import pi, sin, cos, atan2, sqrt
from pathlib import Path
from mathutils import Vector

args=argparse.ArgumentParser()
args.add_argument('--out',required=True)
args.add_argument('--names',default='mochi')
args.add_argument('--frames',type=int,default=1)
args.add_argument('--samples',type=int,default=12)
args.add_argument('--scale',type=int,default=3)
args.add_argument('--turn',type=float,default=0)
args.add_argument('--pose',type=float,default=0)
args.add_argument('--save',action='store_true')
opt=args.parse_args(sys.argv[sys.argv.index('--')+1:])
OUT=Path(opt.out)
OUT.mkdir(parents=True,exist_ok=True)
tau=2*pi
def linear(x):return x/12.92 if x<.04045 else ((x+.055)/1.055)**2.4
def rgba(code):
    return [linear(int(code[i:i+2],16)/255) for i in (0,2,4)]+[1]
def mat(col,style='soft'):
    key=col+' '+style
    if key in materials:return materials[key]
    m=bpy.data.materials.new(key)
    m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    c=rgba(col)
    m.diffuse_color=c
    p.inputs['Base Color'].default_value=c
    rough,spec,metal,light={
        'soft':(.54,.18,0,.065),'velvet':(.85,.065,0,.10),
        'ceramic':(.34,.27,0,.06),'glaze':(.26,.39,.045,.04),
        'gold':(.24,.39,.41,.14),'eye':(.28,.06,.02,.19),
        'pearl':(.235,.46,.16,.11),'ink':(.58,.035,0,.075),
        'lit':(.4,.14,0,.54),'glint':(.44,.08,0,1.05)
    }[style]
    p.inputs['Roughness'].default_value=rough
    p.inputs['Metallic'].default_value=metal
    p.inputs['Specular'].default_value=spec
    p.inputs['Emission'].default_value=c
    p.inputs['Emission Strength'].default_value=light
    materials[key]=m
    return m

# Face the negative Y axis. X moves to the right, Y is depth, Z is height.
def put(obj,at,parent=None,angle=(0,0,0)):
    scene.collection.objects.link(obj)
    obj.parent=parent
    obj.location=at;obj.rotation_euler=angle
    return obj

def group(parent=None,at=(0,0,0),angle=(0,0,0),name='Joint'):
    return put(bpy.data.objects.new(name,None),at,parent,angle)

def mesh(parent,name,at,verts,faces,color,finish='soft',angle=(0,0,0),smooth=True):
    shell=bpy.data.meshes.new(name)
    shell.from_pydata(verts,[],faces);shell.update()
    for poly in shell.polygons:poly.use_smooth=smooth
    return solid(parent,name,at,shell,color,finish,angle)
def solid(parent,name,at,shell,color,finish,angle):
    if not shell.materials:shell.materials.append(mat(color,finish))
    obj=bpy.data.objects.new(name,shell)
    return put(obj,at,parent,angle)
def signpow(x,n):return math.copysign(abs(x)**n,x)
def sweep(parent,name,at,fn,color,finish='soft',angle=(0,0,0),n=48,rings=26):
    v=[];f=[]
    for j in range(rings+1):
        for i in range(n):
            a=tau*i/n
            v.append(fn(a,j/rings))
            if j>0:
                k=(j-1)*n+i;l=(j-1)*n+((i+1)%n)
                f.append((k,l,l+n,k+n))
    f.append(tuple(reversed(range(n))));f.append(tuple(range(n*rings,n*(rings+1))))
    return mesh(parent,name,at,v,f,color,finish,angle)
def bead(parent,name,xyz,r,col,style='soft',angle=(0,0,0),p=1):
    # Shared unit surfaces keep a rig with dozens of decorations lightweight.
    key=(col,style,p,min(r)<2)
    if key not in shapes:
        def surface(a,q):
            b=(q-.5)*pi
            d=signpow(cos(b),p)
            return (d*signpow(cos(a),p),d*signpow(sin(a),p),signpow(sin(b),p))
        small=key[-1]
        o=sweep(parent,name,xyz,surface,col,style,angle,28 if small else 52,16 if small else 30)
        shapes[key]=o.data
    else:o=solid(parent,name,xyz,shapes[key],col,style,angle)
    o.scale=r
    return o
def roundbox(parent,name,at,size,bevel,col,finish='soft',angle=(0,0,0)):
    x,y,z=[a/2 for a in size]
    verts=[(u*x,v*y,w*z) for w in (-1,1) for v in (-1,1) for u in (-1,1)]
    faces=[(0,2,3,1),(4,5,7,6),(0,1,5,4),(1,3,7,5),(3,2,6,7),(2,0,4,6)]
    b=mesh(parent,name,at,verts,faces,col,finish,angle)
    mod=b.modifiers.new('Soft edges','BEVEL');mod.width=bevel;mod.segments=6
    mod=b.modifiers.new('Normals','WEIGHTED_NORMAL');mod.keep_sharp=True
    return b
def cord(parent,name,points,r,color,style='soft',closed=False,caps=True):
    wire=bpy.data.curves.new(name,'CURVE');wire.dimensions='3D'
    wire.resolution_u=8;wire.bevel_resolution=3;wire.bevel_depth=r
    wire.use_fill_caps=True
    spline=wire.splines.new('BEZIER')
    spline.bezier_points.add(len(points)-1)
    for point,coord in zip(spline.bezier_points,points):
        point.co=coord[:3]
        point.handle_left_type='AUTO';point.handle_right_type='AUTO'
        if len(coord)>3:point.radius=coord[3]
    spline.use_cyclic_u=closed
    if not closed and caps:
        for xyz in (points[0],points[-1]):
            size=(xyz[3] if len(xyz)>3 else 1)*r
            if size>.06:bead(parent,name+' cap',xyz[:3],(size,)*3,color,style)
    return solid(parent,name,(0,0,0),wire,color,style,(0,0,0))
def ring(p,name,at,r,wire,col,style='gold',tilt=(0,0,0)):
    h=group(p,at,tilt,name)
    a,b=r
    return cord(h,name,[(a*cos(tau*i/16),b*sin(tau*i/16),0) for i in range(16)],wire,col,style,True)
def glint(p,at,r=1.7):
    return bead(p,'Lustre',at,(r,.29*r,1.04*r),'fffefd','glint')
def leaf(p,at,size,rot,col='7dcc49',vein='b4ef56'):
    h=group(p,at,(.12,rot,0),'Folded leaf')
    w,l=size
    def surface(a,q):
        rad=sin(pi*q)**.83
        return (w*cos(a)*rad, w*.24*sin(a)*rad+.22*w*abs(cos(a))*rad+.11*l*q*q,l*q)
    sweep(h,'Leaf blade',(0,0,0),surface,col,'soft')
    cord(h,'Midrib',[(0,-w*.015,0,.4),(0,-w*.248,.43*l,.9),(0,w*.032,.88*l,.06)],w*.093,vein,caps=False)
    return h
def star(p,at,r,col='ffbb23',rot=.12,points=5):
    h=group(p,at,(.08,rot,0),'Candy star')
    n=points*2
    # Inflated edge and a raised centre, with rounded points.
    verts=[(0,-.42*r,0)];faces=[]
    for radius,depth in [(.56,-.33),(.96,-.21),(1.08,0),(.94,.2)]:
        for i in range(n):
            a=i*tau/n;s=r*radius*(1.26 if i%2==0 else .56)
            verts.append((sin(a)*s,depth*r,cos(a)*s))
    verts.append((0,.28*r,0))
    for i in range(n):
        j=(i+1)%n
        faces.append((0,j+1,i+1))
        for k in range(3):
            a=1+i+k*n;b=1+j+k*n
            faces.append((a,b,b+n,a+n))
        faces.append((len(verts)-1,i+1+n*3,j+1+n*3))
    b=mesh(h,'Puffed star',(0,0,0),verts,faces,col,'glaze')
    b.modifiers.new('Rounded star','SUBSURF').render_levels=3
    glint(h,(-.19*r,-.39*r,.21*r),.101*r)
    return h

cream='fff5df';milk='fffbf5';rose='ff908e';choco='552338';black='14111f';gold='ffa823'
def addface(p,rx,ry,rz,iris='eb9a25',wide=1,smile=False,kind='cat',blush=rose,depth=0):
    # Fitted eye planes follow the ellipsoid, with large double catchlights
    # and an off-centre pupil, echoing the main desktop kitten.
    for side in (-1,1):
        x=side*rx*.397;z=1.8
        slope=atan2(x*ry,rx*rx*.93)
        eye=group(p,(x,-ry*.917-depth,z),(.06,0,slope),'Eye joint')
        if smile:
            cord(eye,'Lid',[(-5.1,-1.2,-1),(0,-1.26,2.36),(5.1,-1.22,-1)],1.4,choco,'ink')
        else:
            w=rx*.215*wide;h=rz*.362*wide
            bead(eye,'Iris',(0,-.48,0),(w,2.04,h),iris,'eye')
            bead(eye,'Pupil',(-w*.14,-1.92,.24),(w*.783,1.72,h*.833),black,'ink')
            glint(eye,(-.4*w,-3.51,h*.38),w*.279)
            glint(eye,(.137*w,-3.66,-.23*h),w*.12)
            bead(eye,'Iris reflection',(.31*w,-2.36,-.61*h),(.15*w,.23,.08*h),'ffdfb4','lit')
        if blush:
            b=group(p,(side*rx*.684,-ry*.697-depth,-rz*.206),(-.16,0,side*.64))
            bead(b,'Peach cheek',(0,-.41,.1),(rx*.156,1.09,rz*.101),blush,'velvet')
            for i in [-1,1]:bead(b,'Rouge stitch',(i*1.16,-1.51,.21),(.41,.18,1.11),'ffd0b2','lit',(0,.27,0))
    y=-ry-depth-1.02
    if kind=='bird':
        bead(p,'Beak',(0,y,-2.1),(5.3,4.4,3.1),'ff9413','ceramic')
        bead(p,'Chin',(0,y+.08,-4.66),(4,3.5,2.11),'e86a0b','ceramic')
    elif kind=='cat':
        bead(p,'Velvet nose',(0,y,-.82),(1.94,1.2,1.32),'ed7566','velvet')
        cord(p,'Happy mouth',[(-4.56,y,-3.14),(-2.48,y-.18,-4.16),(0,y-.34,-2.53),(2.47,y-.16,-4.16),(4.56,y,-3.14)],.82,choco,'ink')
    elif kind=='round':
        bead(p,'Little O',(0,y,-2.7),(2.48,.91,3),choco,'ink')
        bead(p,'Tongue',(0,y-.79,-4.12),(1.59,.55,1.04),'ff7864','velvet')
    elif kind=='smile':
        cord(p,'Smile',[(-3.88,y,-1.92),(0,y-.37,-4.3),(3.88,y,-1.92)],1,choco,'ink')

def setup(name,width,height,base):
    global scene,materials,shapes,rigs
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    materials={};shapes={};rigs=[]
    data=bpy.data.cameras.new('Guest portrait');data.type='ORTHO';data.ortho_scale=max(width,height)
    data.clip_start=.05;data.clip_end=3000
    target=Vector((0,0,height/2-base))
    camera=put(bpy.data.objects.new('3/4 orthographic',data),target+Vector((0,-610,82)))
    camera.rotation_euler=(target-camera.location).to_track_quat('-Z','Y').to_euler()
    scene.camera=camera
    scene.render.engine='CYCLES';scene.render.film_transparent=True
    scene.render.resolution_percentage=100
    scene.render.resolution_x=width*opt.scale
    scene.render.resolution_y=height*opt.scale
    scene.render.image_settings.file_format='PNG'
    scene.render.image_settings.color_mode='RGBA'
    scene.render.image_settings.compression=18
    scene.render.threads_mode='FIXED';scene.render.threads=10
    scene.render.use_persistent_data=True
    scene.cycles.samples=opt.samples;scene.cycles.use_adaptive_sampling=False
    scene.cycles.max_bounces=2;scene.cycles.diffuse_bounces=1;scene.cycles.glossy_bounces=1
    scene.cycles.use_denoising=True;scene.cycles.use_preview_denoising=False
    scene.cycles.seed=2781
    scene.cycles.sample_clamp_indirect=2.5
    scene.view_settings.view_transform='Standard'
    world=bpy.data.worlds.new('Lilac fill');world.use_nodes=True;scene.world=world
    bg=world.node_tree.nodes['Background'];bg.inputs[0].default_value=(.71,.76,1,1);bg.inputs[1].default_value=.44
    def lamp(key,at,col,power,r):
        li=bpy.data.lights.new(key,'AREA')
        li.shape='DISK';li.size=r;li.energy=power;li.color=col
        o=put(bpy.data.objects.new(key,li),at)
        o.rotation_euler=(target-o.location).to_track_quat('-Z','Y').to_euler()
    lamp('Apricot softbox',(-153,-184,283),(1,.894,.8),276000,148)
    lamp('Blue rim',(119,94,188),(.86,.93,1),313000,112)
    lamp('Studio front',(-68,-218,106),(1,.942,.89),98000,220)
    lamp('Warm bounce',(44,-125,-92),(1,.54,.38),17500,146)
    scene.render.filepath=str(OUT/(name+'.png'))

def mainbody(color,foot,rz=25,rx=35,ry=28,at=32,foot_size=(10,11,6.58),yaw=-.33,style='soft',p=1,walk=True):
    root=group(name='Stride')
    torso=group(root,(0,0,at),name='Pounce')
    bead(torso,'Body',(0,0,0),(rx,ry,rz),color,style,p=p)
    if walk:
        for s in [-1,1]:
            shoe=group(root,(s*16,-5,foot_size[2]+.5),name='Foot')
            bead(shoe,'Toe',(-1.39,-2,0),foot_size,foot,'soft',(0,-.07*s,-.12))
            bead(shoe,'Ankle',(0,1.3,3.2),(foot_size[0]*.68,foot_size[1]*.72,foot_size[2]*1.26),foot,'soft')
            def step(t,o=shoe,s=s):
                u=s*sin(t);v=max(0,s*cos(t))
                o.location.x=s*14+u*4.45
                o.location.y=-6-u*3.47
                o.location.z=foot_size[2]+.22+v*3.5
                o.rotation_euler.y=.34*u*v
            rigs.append(step)
    def gait(t):
        root.rotation_euler.z=yaw+opt.turn+.071*sin(t+.31)
        torso.rotation_euler.x=-.08+.02*sin(t)
        torso.rotation_euler.y=.044*sin(t+.47)
        torso.location.z=at+1.64*sin(t*2-.67)
        torso.scale=(1-.016*sin(2*t),1,1+.03*sin(2*t))
    rigs.append(gait)
    return root,torso

def hands(p,xyz,col,scale=(6,5,6.5)):
    x,y,z=xyz
    for s in [-1,1]:
        h=group(p,(s*x,y,z),name='Mittens')
        bead(h,'Paw',(0,-1.5,-1.4),scale,col,'velvet',(.26,-s*.21,0))
        def swing(t,h=h,s=s):
            h.location.z=z+1.63*sin(s*t+.6)
            h.rotation_euler.y=.33*s+.45*sin(t)
        rigs.append(swing)

def mochi():
    root,o=mainbody('fff3d9','f49849',rx=36,rz=26,at=34.4,p=.89)
    # A crown of fresh mandarin and a tiny turned leaf.
    cap=group(o,(0,-1,23.3),name='Mandarin')
    bead(cap,'Mandarin fruit',(0,0,6.5),(12.1,10.5,9.4),'ff8407','ceramic',p=.93)
    bead(cap,'Sepal',(0,-.4,15.8),(3.6,2.2,1.6),'628632')
    cord(cap,'Stem',[(0,-.64,15.1),(-2,-.31,19.7)],1.2,'784629')
    leaf(cap,(.2,-.41,16.1),(4.88,15),1.09)
    glint(cap,(-4,-8.4,11.7),1.26)
    rigs.append(lambda t:setattr(cap.rotation_euler,'y',.098*sin(t*2+.2)))
    # Soft dumpling ears, little outstretched arms.
    for s in (-1,1):
        ear=group(o,(s*22,1,14),(0,s*.55,0),'Dumpling ear')
        bead(ear,'Flour',(0,0,2.3),(9.4,8.64,9.5),'fff1d6','velvet')
        bead(ear,'Apricot',(0,-6.4,4.06),(5.8,2.6,5.8),'ffb586','velvet')
    addface(o,36,28,26,'f9ae1c',1.05,depth=.92)
    hands(o,(27,-15,-11.3),'fff5dc',(6.32,6.08,6.3))
    bead(o,'Puff tail',(29,15,-8),(8,8,8),'fda147','soft')

def ear(p,at,w,d,h,rake,col,inner):
    # Rounded, swept triangular ears. The inset follows the curved front.
    hng=group(p,at,(.04,rake,0),'Ear')
    def form(a,q):
        s=sin(pi*q)**.44*(1.21-.84*q)
        return (w*cos(a)*s,d*sin(a)*s,h*q)
    sweep(hng,'Velvet ear',(0,0,0),form,col)
    bead(hng,'Ear lining',(0,-d*.736,h*.442),(w*.54,d*.23,h*.287),inner,'velvet',(-.19,0,0))
    return hng

def taffy():
    root,o=mainbody('ff8ba9','d34472',rx=32.8,ry=27,rz=25.6,at=33.8,style='ceramic')
    # A plump strawberry chew. Foil wrappers stretch and spring back.
    for s in [-1,1]:
        tip=group(o,(s*28,2,0),(0,s*1.55,0),'Wrapped candy')
        bead(tip,'Knot',(0,0,3.3),(6.2,6.1,5),'ffd166','pearl')
        def form(a,q):
            rad=(3.8+q*8+cos(a*5)*q*2.83)*min(1,(1-q)*7)**.39
            return (cos(a)*rad, sin(a)*rad*1.24,3+q*15+sin(a*3)*q)
        sweep(tip,'Folded wrapper',(0,0,0),form,'ff5f8e','ceramic')
        for k in range(3):
            a=k*tau/3
            cord(tip,'Foil fold',[(0,-4,5,.55),(cos(a)*3,-6.9,9,.92),(cos(a)*6,-8.75,16.7,.4)],.95,'ffd9a8',caps=False)
        rigs.append(lambda t,o=tip,s=s:setattr(o.rotation_euler,'y',s*(1.5+.28*sin(2*t+s*.44))))
    bead(o,'Vanilla',(0,-4,-3),(28.1,24.6,19.8),'ffe5da','soft')
    addface(o,31,28,23,'aa77f4',1.04,kind='round',depth=.75)
    for s in [-1,1]:
        bun=group(o,(s*9,1,21),(0,.18+s*.24,0),'Marshmallow twist')
        bead(bun,'Flop',(0,0,6.6),(7,7,13.8),'ffa6b9','soft')
        bead(bun,'Strawberry lining',(0,-5.8,8.5),(3.76,1.6,8.7),'ec4c7a','velvet')
        rigs.append(lambda t,h=bun,s=s:setattr(h.rotation_euler,'y',s*.24+.26+.137*sin(t*2-.45)))
    star(o,(18,-16,18.7),9.3,'ffb819',.25)
    hands(o,(21,-15.5,-13.9),'ffcad2',(5.9,5.8,5.85))
    for x,z in [(-12,17),(2,19),(-21,13)]:
        bead(o,'Sprinkle',(x,-27.15*sqrt(1-(x/32.9)**2-(z/25.65)**2),z),(2.43,1.18,1.02),'fff4aa','lit',(0,.52+x*.13,0))

def acorn():
    root,o=mainbody('c97037','813b22',rz=26,rx=32.7,ry=28,at=32.9,yaw=-.416)
    tail=group(o,(25,10,-9),(0,.05,0),'Chipmunk curl')
    cord(tail,'Sable tail',[(0,0,0,.75),(16,1,6,.98),(21,1,21,1.12),(14,-1,27,1.04),(9,-2,21,.79)],7.6,'af4921')
    cord(tail,'Toffee streak',[(5,-4,1,.3),(15,-6,8,1.2),(18,-7,22,1),(12,-9,25,.4)],2.03,'ffbe67')
    rigs.append(lambda t:setattr(tail.rotation_euler,'y',.12*sin(t*2)))
    # The two pale cheeks meet at a narrow stripe above the nose.
    for s in (-1,1):
        bead(o,'Butter cheek',(s*10,-6,-4.2),(19.51,22.6,18),'ffe2aa','soft')
        bead(o,'Ear',(s*27,0,10),(7,6,7),'d18850')
        bead(o,'Inner ear',(s*28,-4,10),(4,2,4),'92432b')
    bead(o,'Bib',(0,-11.9,-8.6),(20,16.7,15.9),'ffe2aa')
    addface(o,30,28.35,24,'53b29f',1.01,kind='none',depth=1.25)
    bead(o,'Muzzle',(0,-25,-3),(11.51,5.44,7.6),'ffedc1')
    bead(o,'Nose',(0,-30.65,-.9),(3.73,1.78,2.37),'53283a','ink')
    bead(o,'Tooth',(0,-30.5,-7.5),(2.6,1.27,2.46),milk)
    cord(o,'Grin',[(-5.66,-30,-3.7),(0,-31.14,-5.33),(5.66,-30,-3.7)],1.21,'682f2a','ink')
    hat=group(o,(0,0,13),(-.078,.08,0),'Acorn cap')
    bead(hat,'Cap',(0,0,5.67),(32,26.8,13.25),'893f20','soft')
    ring(hat,'Brim',(0,0,3.4),(31.91,26.46),2.69,'64331d','ceramic')
    for i in range(2):
        z=7.6+5.9*i
        for j in range(15-i):
            a=j*tau/(15-i)+i*.21
            u=sqrt(1-((z-5.67)/13.25)**2)
            bead(hat,'Cap scale',(u*31*sin(a),-u*25.9*cos(a),z),(5.36,2.3,3.62),'aa5730' if i==0 else 'a4552d','soft',(-.2-.34*i,.11,a))
    cord(hat,'Stem',[(0,0,14,1.33),(-1.84,.4,23),(-5,1,25,.88)],2.87,'5f3220')
    leaf(hat,(0,-1.4,17.62),(6.1,20),1.03)
    hands(o,(22.2,-19.7,-12.22),'c5662c',(5.86,6.3,6.15))

def bolt():
    root,o=mainbody('49cddb','35334d',rx=36,ry=25,rz=24.6,at=33.7,p=.55,style='ceramic',yaw=-.43)
    for s in (-1,1):
        ear(o,(s*23,.6,14),11,8,22,s*.39,'20889e','ffb842')
        bead(o,'Headphones',(34*s,0,-.5),(6.7,12.7,12.1),'25708a','glaze')
        bead(o,'Brass hub',(39*s,0,-.5),(4,8,8),gold,'gold')
        bead(o,'Hub cap',(42.1*s,0,-.5),(1.65,4.16,4.16),'ffdc63','glaze')
        ring(o,'Boot rim',(s*14,-5,-22),(7,7),2.64,'eb8a18')
    visor=group(o,(0,-23,.2),name='Glazed faceplate')
    bead(visor,'Rubber gasket',(0,1,-1),(33,6.3,20.8),'1a7483','soft',p=.65)
    bead(visor,'Ivory inset',(0,-.3,-.87),(31.4,6.65,19.1),'edfffd','pearl',p=.7)
    bead(visor,'Visor',(0,-2.78,-1.34),(29.76,6.9,17.5),'1e1f40','ceramic',p=.68)
    for s in [-1,1]:
        bead(visor,'Light ring',(s*12.8,-9.21,.44),(6.2,1.77,8.15),'27f8f2','lit')
        bead(visor,'Sensor',(s*12.8-1.25,-10.51,.8),(4.13,1.56,6.1),'060d21','ink')
        glint(visor,(s*12.8-2.46,-12.22,3.14),1.84)
        glint(visor,(s*12.8+.21,-12.08,-1.71),.78)
        for j in range(2):bead(visor,'Indicator',(s*(18.43+3.2*j),-9.04,-6.47),(1.3,.65,.81),'ff8441','lit')
    cord(visor,'Smile',[(-4.55,-10.3,-4.82),(-2.79,-10.7,-5.86),(0,-10.8,-4.11),(2.64,-10.7,-5.91),(5.1,-10.3,-4.82)],1.09,'ffcc3c','lit')
    star(o,(0,-26.76,20.03),5.46,'ffc53b')
    key=group(o,(13,9,20),(0,.6,.1),'Wind-up key')
    cord(key,'Winder',[(0,0,-3),(0,0,16)],2.74,'fa9c20','gold')
    for s in [-1,1]:ring(key,'Brass wind',(s*6.36,0,15.3),(6.37,6.14),2.37,'ffb417','gold',(pi*.5,0,0))
    rigs.append(lambda t:setattr(key.rotation_euler,'z',t+.1))

def mint():
    root,o=mainbody('18c9ad','147984',rx=36.4,ry=29.4,rz=25.9,at=32.7,p=.92,style='glaze')
    bead(o,'Belly',(0,-9.4,-7.76),(28,20.8,16.88),'bafacd')
    addface(o,35.4,29.3,25,'4188e6',1.08,kind='smile',depth=.88)
    for s in (-1,1):
        leaf(o,(s*2.1,-1,24.23),(6.82,19.8),s*.94+.23,'47cb74','afff68')
        for j in range(2):
            bead(o,'Boba pearl',(s*(16+4*j),-20.1,15.82-j*3.86),(1.42-j*.41,)*3,'c1ffe5','lit')
    hands(o,(27,-15,-11),'34d5b6')
    star(o,(20,-18.9,17.04),7.43,'fbdf45')


def flyer(z=36,yaw=-.32,amp=3.6):
    p=group(None,(0,0,z),name='Hover')
    def fly(t):
        p.rotation_euler=(-.075+.07*sin(t),.04+.079*sin(t-.63),yaw+opt.turn+.066*sin(t+.64))
        p.location.z=z+amp*sin(t-.4)
    rigs.append(fly)
    return p

def feather(p,at,main='f8fbff',accent='8bcaff',factor=1):
    for s in (-1,1):
        wing=group(p,(s*at[0],at[1],at[2]),name='Flapping feather wing')
        wing.scale=(factor,factor,factor)
        for j in range(3):
            h=group(wing,(2*s,0,2-3*j),(0,s*(.85+j*.425),.10*s))
            bead(h,'Primary',(0,0,18-3.41*j),(7.2,5.91,19-j*1.7),accent,'soft')
            bead(h,'Feather',(0,-1.2,11.3-2.2*j),(7.9,6.28,13-j*1.91),main,'velvet')
        bead(wing,'Wrist',(5*s,0,0),(10,8,10),main)
        def flutter(t,o=wing,s=s):
            o.rotation_euler=(.12*sin(t),s*(.68*sin(t+.79)-.19),s*(.28+.21*cos(t-.2)))
        rigs.append(flutter)

def cravat(p,xyz,col,edge):
    scarf=group(p,xyz,name='Hand-tied bow')
    for s in (-1,1):
        bead(scarf,'Ribbon',(7.66*s,1,0),(6.61,3.7,5.4),col,'ceramic',(0,s*-.28,s*.17),p=.84)
        cord(scarf,'Fold',[(3.1*s,-2.56,0),(8*s,-2.84,.55)],.57,edge)
    bead(scarf,'Button',(0,-2.04,0),(4.3,3.2,4.12),edge,'glaze')
    glint(scarf,(-1,-5.2,1),.79)
    return scarf

def puff():
    p=flyer(37,-.36,3.76)
    bead(p,'Cloud',(0,0,0),(33,28,26.4),'fff9ed','velvet')
    for s in (-1,1):
        bead(p,'Cloud tuft',(s*14,2,19),(12.5,13,10.6),'fff9ed','velvet')
        bead(p,'Fluffy cheek',(s*23,-1,-5.9),(12.7,19,14),'fff9ed','velvet')
        toe=group(p,(s*11,-3,-23),name='Webbed feet')
        bead(toe,'Foot',(0,-3,-1.8),(7.6,8.94,4.11),'ffad28','ceramic')
        for dx in [-2.6,2.6]:
            bead(toe,'Toe',(dx,-8.7,-1.8),(3.88,4.88,3.62),'ffad28','ceramic')
        rigs.append(lambda t,h=toe,s=s:setattr(h.rotation_euler,'x',.33*sin(t+s*.72)))
    bead(p,'Crest',(0,0,23),(12,11,11.4),'fff9ed','velvet')
    plume=group(p,(-6,0,29))
    bead(plume,'Tuft',(0,0,2),(4.44,3.12,9.7),'67c1ff',angle=(0,-.53,0))
    bead(plume,'Tuft',(6.4,0,3.14),(4.08,3.37,7.19),'9edeff',angle=(0,.36,0))
    rigs.append(lambda t:setattr(plume.rotation_euler,'y',.15*sin(t+.44)))
    addface(p,33,28,26,'4698d5',1,kind='bird')
    feather(p,(29,2,-2),'fffdfb','63baff',1.06)
    cravat(p,(0,-20,-17.4),'438deb','ffe15a')

def lantern():
    p=flyer(42,-.24,3.4)
    def gourd(a,q):
        v=pi*(q-.5);r=cos(v)**.74
        pleat=1+.026*cos(a*12)
        return (math.cos(a)*r*31.2*pleat,math.sin(a)*r*27*pleat,24.3*signpow(sin(v),.92))
    sweep(p,'Vermilion lantern',(0,0,0),gourd,'ff482e','ceramic',n=120)
    for sign in [-1,1]:
        for j in range(3):
            z=(17.6+j*1.5)*sign
            v=math.asin(abs(z/24.3)**(1/.92));r=cos(v)**.74
            ring(p,'Gold braid',(0,0,z),(31.76*r,27.58*r),.7 if j!=2 else 1.14,'ffc337')
        bead(p,'Scalloped band',(0,0,23.4*sign),(15.41,15.41,3.7),'982237','glaze',p=.57)
        ring(p,'Gilt rim',(0,0,24.68*sign),(14.9,14.9),1.5,gold)
    for s in (-1,1):
        for j in range(2):
            a=s*(.997+j*.345)
            pts=[(31.78*sin(a)*cos(v)**.74,-27.87*cos(a)*cos(v)**.74,24.3*signpow(sin(v),.92)) for v in [-.84,-.48,0,.48,.84]]
            cord(p,'Reed',pts,.65,'ff9f22','gold')
    ring(p,'Loop',(0,0,28),(6.2,7.1),2.12,gold,tilt=(pi*.5,0,0))
    ties=group(p,(0,0,-24),name='Swinging tassel')
    bead(ties,'Citrine',(0,0,-3),(4.4,4.4,4.4),'ffcb26','glaze')
    for j in [-1,0,1]:
        bead(ties,'Tassel',(j*3,0,-9.2),(2.4,2.5,4.95),'ff9220','ceramic',angle=(0,-j*.28,0))
    rigs.append(lambda t:setattr(ties.rotation_euler,'y',-.27+.44*sin(t+.37)))
    feather(p,(26,0,2),'ffdf72','ff9b16',.82)
    addface(p,31.3,27,24.5,'ffdc47',1,kind='round',blush='ffad7c',depth=.91)
    star(p,(0,-25.31,13.51),5.37,'ffe058',-.13)

def nightwing(p):
    for s in (-1,1):
        wing=group(p,(s*24,1,0),name='Scalloped wing')
        # Four raised fingers stretch the curved membrane into scallops.
        def membrane(u,v):
            a=u*3;i=min(2,int(a));f=a-i
            p0=[(38,13),(31,-3),(21,-10),(7,-19)]
            outer_x=p0[i][0]*(1-f)+p0[i+1][0]*f-3.23*sin(pi*f)
            outer_z=p0[i][1]*(1-f)+p0[i+1][1]*f+3.61*sin(pi*f)
            return Vector((s*v*outer_x, 1.33+v*3.11*sin(pi*f), v*outer_z+(1-v)*1.1+12*(1-.76*u)*sin(pi*v)))
        nx=24;ny=16
        verts=[membrane(i/nx,j/ny) for i in range(nx+1) for j in range(ny+1)]
        faces=[]
        for i in range(nx):
            for j in range(ny):
                k=i*(ny+1)+j;faces.append((k,k+1,k+ny+2,k+ny+1))
        mem=mesh(wing,'Plum glider',(0,0,0),verts,faces,'9952c7')
        shell=mem.modifiers.new('Cushion','SOLIDIFY');shell.thickness=3.3;shell.offset=0
        bevel=mem.modifiers.new('Round seam','BEVEL');bevel.width=1.33;bevel.segments=3
        for i in range(4):
            pts=[tuple(membrane(i/3,q/8)+Vector((0,-1.18,0)))+(1.04-q*.056,) for q in range(9)]
            cord(wing,'Wing bone',pts,3.72 if i==0 else 2.21,'454583')
        cord(wing,'Velvet hem',[tuple(membrane(q/nx,1)) for q in range(nx+1)],1.26,'6055a0')
        rigs.append(lambda t,h=wing,s=s:setattr(h,'rotation_euler',(.08,s*(.69*sin(t+.76)-.14),s*(.29+.25*cos(t)))))
def bat():
    p=flyer(35,-.32,3.27)
    bead(p,'Bat',(0,0,0),(31.3,26,24.8),'4f4c93','velvet')
    for s in (-1,1):
        ear(p,(15*s,-.7,8.48),14,11,31,.39*s,'514f9a','f681aa')
        bead(p,'Toe',(11*s,0,-22),(6.7,6,5.76),'b179d6',angle=(0,s*.24,0))
        bead(p,'Fang',(3.05*s,-27.16,-5.17),(1.48,1.3,2.2),cream,angle=(0,-.12*s,0))
    addface(p,31,26,24.8,'ffcd43',1.08,kind='smile')
    star(p,(0,-20.3,16.5),7.81,'ffcb21',-.23)
    nightwing(p)

def comet():
    p=flyer(36,-.39,3.64)
    bead(p,'Ice fox',(0,0,0),(31.2,26.97,24.94),'36c9dd','ceramic')
    for s in [-1,1]:
        ear(p,(15.5*s,-.7,9.52),13.3,9.71,26.4,.55*s,'32bdd2','fff3bc')
        bead(p,'Cheek',(s*14,-16.72,-9.61),(15.3,7.62,9.23),'fff2d1')
        bead(p,'Sock',(s*13,-4,-20),(7.62,9,7.6),'416bce')
    for j,col in enumerate(['ffb927','f788c9','7379ff']):
        ribbon=group(p,(13,10,1+(1-j)*7.9),name='Comet tail')
        def streamer(a,q):
            w=sin(pi*q)**.37*(1.6-.93*q)
            return (54*q,w*6*cos(a),w*7.6*sin(a)+4.06*sin(q*1.67*pi+.1*j))
        sweep(ribbon,'Starlight pennant',(0,0,0),streamer,col,'ceramic')
        cord(ribbon,'Bright thread',[(54*q,-sin(pi*q)**.37*(1.6-.93*q)*6,4.06*sin(q*1.67*pi+.1*j),sin(pi*q)) for q in [.11,.31,.44,.64,.77,.89]],.77,cream,'lit',caps=False)
        if j!=1:star(ribbon,(49,-4.5,-4.18),5.41,'fff492',.31,4)
        rigs.append(lambda t,h=ribbon,j=j:setattr(h.rotation_euler,'y',.154*sin(t+j*.37)+(j-1)*.36))
    addface(p,31.2,27,25,'2957d0',1,kind='cat',depth=1.36,blush=None)
    star(p,(1,-11.7,25.83),14.91,'ffb515',.19)
    for s in [-1,1]:
        star(p,(s*19,-19,12.8),3.68,'fff3cb',s*.18,4)

def fairy():
    p=flyer()
    bead(p,'Dream pony',(0,0,0),(31.4,26.22,24.4),'d19eff')
    for s in (-1,1):
        ear(p,(17*s,0,11),9,8,20,.42*s,'c58eef','ffb8ce')
        bead(p,'Hoof',(s*11,-7,-22),(6.97,6.45,6.02),'7866d2')
    for j in range(5):
        bead(p,'Marshmallow mane',((j-2)*7.8,-11,21-abs(j-2)*1.65),(7.5,7.8,6.9),'ffbcdd')
    for j in range(4):
        bead(p,'Gilded spiral',(0,-8,25+j*4),(6.6-1.22*j,6.6-1.22*j,4.2),'ffbd33','glaze',angle=(0,-.24,0))
    addface(p,31.4,26,24.4,'419fef',1,kind='smile')
    feather(p,(27,2,-2),'fafffc','9fe1ff',1)
    cravat(p,(0,-17.78,-18),'ff5fa3','ffc84c')


def tower(z0,z1):
    root=group(name='Stack')
    lower=group(root,(0,0,z0),name='Base')
    top=group(root,(0,0,z1),name='Rider')
    def wave(t):
        root.rotation_euler.z=opt.turn-.257+.054*sin(t+.31)
        lower.scale.x=1-.019*sin(2*t)
        lower.scale.z=1+.025*sin(2*t)
        lower.location.z=lower.scale.z*z0
        top.location.x=3.37*sin(t)
        top.location.z=z1+1.59*sin(2*t)+1.16*sin(t+.41)
        top.rotation_euler.y=.129*sin(t+.59)
        top.rotation_euler.z=.17*sin(t-.6)
    rigs.append(wave)
    return lower,top

def stack():
    b,p=tower(42,112)
    bead(b,'Snowball',(0,0,0),(44,37,41.1),'e8f7ff','velvet',p=.93)
    for s in (-1,1):
        bead(b,'Snow paw',(s*18,-11,-33.6),(13,12,7),milk)
        bead(b,'Mitten',(s*36,-16,-2),(10.2,10,13.3),'3984db',angle=(0,s*.34,0))
        ring(b,'Cuff',(s*36,-16,-8),(9.7,9.7),2.7,cream,'velvet',tilt=(0,s*.34,0))
    addface(b,44,37,39,'397bf1',.98,kind='cat',depth=.79)
    # The scarf forms the neck connection, with the ends finished in wool.
    ring(b,'Blue scarf',(0,0,30),(31.5,25),7.96,'3b91df','velvet')
    ring(b,'Piping',(0,0,30.5),(39,32.9),1.13,cream)
    star(b,(10,-33.2,31.28),7.35,'ffd44b')
    bead(p,'Kitten snowball',(0,0,0),(35,30.2,33),'fffafa','velvet')
    for s in (-1,1):
        ear(p,(s*21,-1,13.4),10.3,10.01,23.1,.25*s,'fffbff','ff9aac')
    addface(p,35,30.2,33,'6183d5',.95,True,kind='round')
    cap=group(p,(-3,1,24),(.0,-.105,.21),'Pom cap')
    bead(cap,'Knit',(0,0,4),(28,26,19),'ee3146','velvet')
    ring(cap,'Headband',(0,0,0),(28,24),4.1,cream,'velvet')
    for j in range(34):
        a=j*tau/34
        bead(cap,'Cable',(28*cos(a),24*sin(a),0),(4.96,4.98,6.09),cream,'velvet')
    for s in [-1,0,1]:
        a=-pi/2+s*.49
        bead(cap,'Polka dot',(23.4*cos(a),22*sin(a),14.08),(2.75,2.45,2.49),cream,'soft')
    pom=group(cap,(0,0,22))
    bead(pom,'Puff',(0,0,5.26),(10,10,9.5),cream,'velvet')
    for j in range(8):
        bead(pom,'Fluff',(7*cos(tau*j/8),7*sin(tau*j/8),4.93+sin(2*j)*2),(4.8,4.9,4.72),cream,'velvet')
    rigs.append(lambda t:setattr(pom.rotation_euler,'y',.29*sin(t+.38)))

def berry(p,at,s=1):
    top=group(p,at,(.047,-.21,.1),'Berry')
    top.scale=(s,s,s)
    def form(a,q):
        d=sin(pi*q)**.61*(14.28-4.39*q)
        return (d*cos(a),d*sin(a),q*26)
    sweep(top,'Strawberry',(0,0,0),form,'ff3652','glaze')
    for j in range(5):
        a=j*tau/5
        bead(top,'Sepal',(7*cos(a),7*sin(a),2.42),(7.31,3.68,2.47),'54a63d',angle=(0,.144,a))
    for j in range(3):
        q=.35+j*.22
        for k in range(8):
            a=(k+j*.45)*tau/8
            bead(top,'Seed',form(a,q),(.64,1.13,1.41),'fff199','glaze',(0,0,a))

def flan(p,rx,ry,h,col,syrup):
    def taper(v):return max(0.,1-v**6)**.22*(1-.138*v)
    def custard(a,q):
        v=sin((q-.5)*pi)
        return rx*cos(a)*taper(v),ry*sin(a)*taper(v),h*v
    sweep(p,'Custard',(0,0,0),custard,col,'ceramic',rings=44)
    def top(a,q):
        drops=(.5+.5*cos(8*a+.27))**2.26*(.273+.118*cos(3*a))
        depth=.711-drops
        v=depth+(1-depth)*sin(q*.5*pi)
        w=taper(v)+.027-.066*math.exp(-q*32)
        return (rx*cos(a)*w,ry*sin(a)*w,(v+.035*q)*h)
    sweep(p,'Silky syrup',(0,0,0),top,syrup,'glaze',n=136,rings=38)
def dolls():
    b,p=tower(41,112.8)
    flan(b,44,36,41,'ffce61','bc4c21')
    addface(b,45,36,35.5,'924124',.96,kind='cat',depth=1.18)
    for s in [-1,1]:
        bead(b,'Cookie paw',(s*24,-30,-29.5),(9.6,9.37,7.7),'fff0ac')
        ear(b,(s*30.1,-3,18),13.76,14.82,34.8,.22*s,'e98934','ffbf65')
    for j in [-1,1]:
        for i in range(2):cord(b,'Caramel stripe',[(j*37.14,-20,-i*6+.13),(j*42.6,-11,-i*6+1.7)],1.64,'db7433')
    flan(p,36,31.5,32.6,'fff1c5','ff5576')
    addface(p,36,31,31,'6b60da',.96,True,kind='cat',depth=1.12)
    ring(p,'Cream',(0,0,31),(16.5,14.5),6.33,milk,'velvet')
    bead(p,'Meringue',(0,0,36),(18.7,17.3,7.21),milk)
    berry(p,(-1,-1,38),1.14)
    leaf(p,(4,3,37),(6.18,19.6),.98)


# Street props have the same lens, materials and outline as the cast.
def paw(p,x,y,z,size,shade=cream):
    g=group(p,(x,y,z),name='Paw badge');g.scale=(size,size,size)
    bead(g,'Bean',(0,0,-3.54),(6.82,1.7,5.44),shade,'ceramic')
    for s in (-1,1):
        bead(g,'Bean',(s*6.7,0,2.18),(2.39,1.6,3.1),shade,'ceramic',(0,s*.46,0))
        bead(g,'Bean',(s*2.61,0,6),(2.33,1.6,3.36),shade,'ceramic',(0,s*.14,0))
    return g
def arrow(p,x,y,z,width,down=False,shade=cream):
    v=-1 if down else 1
    for s in [-1,1]:
        cord(p,'Chevron',[(x+s*width*.5,y,z-.159*width*v),(x,y,z+.155*width*v)],width*.126,shade,'lit')

def cone():
    p=group(angle=(0,0,-.2))
    roundbox(p,'Sole',(0,0,6.86),(64,54,11),4.1,'a42829')
    roundbox(p,'Heel',(0,0,12),(64,55,8),3.7,'ff5220','glaze')
    for z,q,c in [(13,28,'ed3c15'),(28,40,cream),(40,52,'ff4a19'),(52,63,cream),(63,74,'ff5117')]:
        def form(a,v):
            h=z+(q-z)*v;radius=28-h*.27
            return (radius*cos(a),radius*sin(a),h)
        sweep(p,'Signal cone',(0,0,0),form,c,'glaze',rings=4)
    bead(p,'Top',(0,0,73.81),(8.1,8.1,3.1),'ff5b16','glaze')
    ring(p,'Ledge',(0,0,16.1),(24.64,24.64),2.1,'ff7b0a')
    star(p,(0,-25,23),7.3,'ffb226',-.19)

def boxes():
    p=group(angle=(0,0,-.19))
    for j in (0,1):
        b=group(p,(0,0,49+92*j),(0,.026*j,.056*j),'Parcel')
        roundbox(b,'Case',(0,0,0),(89,63,92),6.1,'a94419')
        for i in range(4):
            roundbox(b,'Plank',(0,-30.9,(i-1.5)*18),(76,7,17.3),1.8,'e47922' if i%2==0 else 'c86022')
        for s in [-1,1]:
            roundbox(b,'Rail',(0,0,s*39),(94,72,14),3.4,'ffa341')
            roundbox(b,'Strut',(s*38,-3,0),(13,66.2,75),2.65,'f28b28')
            for q in (-1,1):
                bead(b,'Rivet',(s*38,-36.45,q*38.1),(2.73,1.28,2.73),'7c3521','gold')
        roundbox(b,'Stamp',(0,-35.2,0),(54,6,52),3.7,'ffefbf')
        for k in (-1,1):arrow(b,0,-39.7,8.35*k,32,False,'ee4815')

def banner():
    p=group()
    for s in (-1,1):
        v=group(p,(s*52.8,0,122),(0,s*.19,0),'Balloon')
        bead(v,'Balloon',(0,0,0),(28.7,23,34.8),'ff4e64' if s==1 else 'ff9e0f','glaze')
        bead(v,'Knot',(0,0,-34.9),(5,4,4),'aa513e','glaze')
        glint(v,(-12,-18.4,13),3.57)
        paw(v,0,-23,0,1.33)
        cord(p,'Rope',[(s*46.1,0,89),(s*52,1,81),(s*58,0,69)],1.55,'612d35')
    roundbox(p,'Lower rim',(0,0,36),(155,22,67),9.64,'8b173a')
    for j in range(8):
        bead(p,'Fringe',((j-3.5)*18.97,-3,10),(9.6,8.4,9.25),cream if j%2==0 else 'ff5718',p=.69)
    roundbox(p,'Piping',(0,-2,41),(158,23.4,62),9.64,cream)
    roundbox(p,'Sign',(0,-12.98,41),(146,10,51),5.16,'f23926','ceramic')
    for i in [-1,0,1]:arrow(p,43*i,-19.1,42,29.48,True)
def rocket():
    p=group(None,angle=(0,0,-.035))
    for s in (-1,1):
        fin=group(p,(24,0,16*s),angle=(0,-s*.43,0))
        bead(fin,'Fin',(0,0,0),(20,5.46,10.19),'ff3948','glaze',p=.74)
    roundbox(p,'Exhaust',(40,0,0),(23,27,32),5,'2c4b70')
    roundbox(p,'Engine',(48,0,0),(12,34,38),4,'4c78a0')
    bead(p,'Fuselage',(-6,0,0),(49.44,22.6,23.87),'fff1d2','glaze')
    bead(p,'Nose',(-39,0,0),(19.2,17.94,18.31),'f42f37','glaze')
    ring(p,'Red trim',(22,0,0),(17.26,18.32),3.26,'e93545','glaze',(0,pi*.5,0))
    bead(p,'Emblem',(-6,-21,0),(16.11,4.06,16.13),'302b54','ceramic')
    bead(p,'Lens',(-6,-24,0),(13.92,3.76,13.94),'2da4f2','glaze')
    paw(p,-6,-28,0,.98)
    glint(p,(-44,-16,6),2.3)


def roller():
    p=group(None,(0,0,0),(.104,0,-.09),'Candy wheel')
    for i in range(12):
        a=i*tau/12
        roundbox(p,'Tyre',(39*sin(a),0,39*cos(a)),(13,16,12),4.55,'583055','soft',(0,a,0))
    bead(p,'Chassis',(0,0,0),(40,13,40),'613152')
    ring(p,'Brioche',(0,-2,0),(28.34,28.34),13.14,'e17820','ceramic',(pi*.5,0,0))
    def icing(a,q):
        u=2*pi*q
        r=11.45+1.66*cos(9*a+.6)
        return (sin(a)*(27.28+r*cos(u)),1+r*.63*sin(u),cos(a)*(27.28+r*cos(u)))
    sweep(p,'Glazed wheel',(0,-13.4,0),icing,'fc4083','glaze',n=108)
    for i in range(13):
        a=i*tau/13
        bead(p,'Sprinkles',(27.4*sin(a),-20.9,27.4*cos(a)),(4.3,1.51,1.83),[cream,'41e0d8','ffe141'][i%3],'ceramic',(0,a+.85*sin(6*a),0))
    bead(p,'Disc',(0,-12,0),(14,6,14),'563150')
    ring(p,'Hub',(0,-17,0),(13,13),2.2,'ffa940','gold',(pi*.5,0,0))
    paw(p,0,-17.7,0,1.05)

def plate():
    p=group()
    roundbox(p,'Base',(0,0,8),(116,47,14),5.84,'283656','ceramic')
    roundbox(p,'Buffer',(0,0,16),(110,47,8),3.1,'ff8d17')
    roundbox(p,'Pad',(0,-3,19),(86,39,9),3.28,'374771')
    for i in range(-3,4):roundbox(p,'Caution',(i*14,-24.17,9),(7,3,11),1.24,'ffca28','lit',(0,.33,0))
    for s in [-1,1]:
        bead(p,'Light',(s*48,0,21.6),(6.01,6,5.8),'ff3e25','glaze')

def spring():
    p=group(None,(0,0,49),(.021,0,-.185),'Pine shock')
    bead(p,'Body',(0,0,0),(41,31,35),'ff9613','ceramic')
    for j in range(9):
        a=(j-4)*.557
        h=group(p,(34*sin(a),2,28*cos(a)),(0,a,0))
        def form(a,q):
            d=sin(pi*q)**.46*(14-10*q)
            return (d*cos(a),d*sin(a),q*24)
        sweep(h,'Rubber barb',(0,0,0),form,'ed3945','glaze')
    bead(p,'Shield',(0,-21.78,-2.59),(36,12,24.6),'ffde62','ceramic')
    bead(p,'Display',(0,-24.75,-3.21),(33.45,12.4,21.2),'352545','glaze')
    for s in [-1,1]:
        arrow(p,s*13,-37.1,-1.27,15.4,False,'fff082')
        bead(p,'Bolt',(s*32,-22,-18),(3,3,3),'f45141','glaze')
    cord(p,'Lip',[(-3.7,-37,-10),(0,-37.52,-8.52),(3.7,-37,-10)],1.03,'ffb97b','lit')
    roundbox(p,'Ferrule',(0,0,-33),(53,23,8),4,'753852')
    roundbox(p,'Gold lip',(0,0,-37),(46,23,6),2.88,'ffa91b','gold')

def gate():
    p=group(angle=(0,0,-.032))
    roundbox(p,'Lift',(0,0,43),(174,26,76),10.43,'414171','ceramic')
    roundbox(p,'Lip',(0,-3.46,42),(177,28,65),10,'5d5dac','glaze')
    roundbox(p,'Lights',(0,-15.3,42),(146,14,54),6.88,'24dbc8','lit')
    roundbox(p,'Front',(0,-20.4,42),(139,9,47),4.42,'232653','ceramic')
    for j in [-1,0,1]:
        arrow(p,j*43,-25.44,42,27.41,True,'6cfff1')
    roundbox(p,'Rubber bumper',(0,0,7),(169,21,10),4,'2c2946','soft')
    for j in range(-5,6):
        roundbox(p,'Caution',(j*14,-11,7),(7.2,4.7,10),1.7,'ffb51a','ceramic',(0,-.37,0))
    for s in (-1,1):
        roundbox(p,'Trip',(s*79,1,75.1),(31,21,19.5),5.44,'363651')
        bead(p,'Trip lamp',(s*79,0,86.1),(11,9,7),'ff4e33','glaze')
        for j in [-1,0,1]:
            bead(p,'Diode',(s*80,-17,42+11*j),(2.71,2.31,2.81),'ffd43e','lit')
def amp():
    p=group(angle=(0,0,-.21))
    roundbox(p,'Speaker',(0,0,45),(89,57,84),8,'473359')
    roundbox(p,'Lilac rim',(0,-1,47),(90,61,78),7.2,'7943c3','ceramic')
    roundbox(p,'Enclosure',(0,-30.4,46),(81,14,70),5.8,'2d274f','ceramic')
    for s in (-1,1):
        roundbox(p,'Bracket',(s*35,0,85),(20,58,10.31),4,'ffc626','ceramic')
        roundbox(p,'Foot',(s*35,0,7),(20,58,10.31),4,'eb7d32','ceramic')
        for v in (-1,1):
            bead(p,'Rivet',(s*33,-37.77,46+v*24),(2.8,1.62,2.8),'f5d664','gold')
    bead(p,'Cone',(0,-38,46),(29.1,10,29.1),'9940a4','ceramic')
    ring(p,'Driver',(0,-43,46),(26.6,26.6),3.5,'ff478e','glaze',(pi*.5,0,0))
    bead(p,'Dust cap',(0,-44.76,46),(21.4,9.5,21.4),'48195d','ceramic')
    for j in [-1,1]:arrow(p,0,-54.04,46+6.84*j,23,False,'ffef5e')

book={
    'mochi':(mochi,124,102,9),
    'taffy':(taffy,124,102,9),
    'acorn':(acorn,136,102,9),
    'bolt':(bolt,124,102,9),
    'mint':(mint,124,102,9),
    'puff':(puff,160,112,13),
    'lantern':(lantern,160,112,13),
    'bat':(bat,160,112,13),
    'comet':(comet,180,128,26),
    'fairy':(fairy,160,112,13),
    'stack':(stack,124,212,9),
    'dolls':(dolls,124,212,9),
    'cone':(cone,92,96,11),
    'boxes':(boxes,126,220,13),
    'banner':(banner,208,188,11),
    'rocket':(rocket,140,92,46),
    'roller':(roller,112,112,56),
    'spring':(spring,128,132,10),
    'gate':(gate,220,116,12),
    'amp':(amp,126,118,12),
    'plate':(plate,144,48,12),
}

def render(name,fn,width,height,base):
    setup(name,width,height,base)
    fn()
    scene.frame_start=1;scene.frame_end=opt.frames
    for i in range(opt.frames+int(opt.save and opt.frames>1)):
        phase=tau*(i/opt.frames+opt.pose)
        scene.frame_set(i+1)
        for animate in rigs:animate(phase)
        if opt.save:
            for o in scene.objects:
                if o.type=='EMPTY':
                    for k in ('location','rotation_euler','scale'):o.keyframe_insert(data_path=k,frame=i+1)
        if i==opt.frames:break
        scene.render.filepath=str(OUT/(name+'-%02d.png'%i))
        bpy.ops.render.render(write_still=True)
    if opt.save:
        scene.frame_set(1)
        scene.render.fps=24
        for action in bpy.data.actions:
            for curve in action.fcurves:
                for point in curve.keyframe_points:point.interpolation='LINEAR'
                curve.modifiers.new('CYCLES')
        bpy.ops.wm.save_as_mainfile(filepath=str(OUT/(name+'.blend')))

for name in (list(book) if opt.names=='all' else opt.names.split(',')):
    render(name,*book[name])
