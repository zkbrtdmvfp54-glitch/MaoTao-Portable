using System;
using System.Drawing;

namespace LambPasture {
  // 镜像 造型/立体随行.js。输入永远是最新的物理坐标，小羊自己迈步。
  internal sealed class ChasePath {
    internal double Bearing,Activity,Energy,Phase;
    double t,lastMove,x,y,speed,asideX,asideY,rejoin,awake;
    bool ready,yielding,locked;
    Point prior;
    const double Tau=2*Math.PI;
    static double Fit(double n,double lo=0,double hi=1){return Math.Max(lo,Math.Min(n,hi));}
    static double Ease(double v){double n=Fit(v);return n*n*(3-2*n);}
    static double Blend(double dt,double k){return 1-Math.Exp(-dt*k);}
    static double Length(double u,double v){return Math.Sqrt(u*u+v*v);}
    internal ChasePath(){Reset();}
    internal void Reset(){
      Bearing=Activity=Energy=Phase=speed=0;ready=locked=yielding=false;awake=-10;
    }
    internal void Hold(){
      speed=Activity=Energy=0;yielding=false;locked=true;
    }
    internal void Release(Point p,double now){
      if(!locked)return;
      locked=false;awake=lastMove=t=now;prior=p;
      rejoin=Length(p.X-x,p.Y-y);
    }
    internal Point Center {get{return new Point((int)Math.Round(x),(int)Math.Round(y));}}
    internal Point Advance(Point p,int z,double now,Rectangle box,bool quiet){
      if(locked){t=now;prior=p;return Center;}
      double side=Math.Min(box.Width/2.0,.602*z+3),up=Math.Min(box.Height*.55,.741*z+4);
      double down=Math.Min(box.Height-up,.536*z+3);
      double left=box.Left+side,right=box.Right-side,ceiling=box.Top+up,floor=box.Bottom-down;
      double reach=6+.53*z;
      double dt=ready?Fit(now-t,0,.052):1.0/60;
      if(!ready){
        x=Fit(p.X,left,right);y=Fit(p.Y-reach>=ceiling?p.Y-reach:p.Y+.73*z+7,ceiling,floor);
        Bearing=Math.Atan2(p.X-x,p.Y-y);lastMove=now;
      }else if(prior!=p){lastMove=now;yielding=false;}
      t=now;prior=p;ready=true;
      x=Fit(x,left,right);y=Fit(y,ceiling,floor);
      double dx=p.X-x,dy=p.Y-y,d=Length(dx,dy);
      // A moving pointer is allowed to cross the lamb. Only a pointer
      // resting on its face for a moment prompts a small sideways step.
      if(!yielding&&now-lastMove>.37&&d<.42*z+3){
        int sign=x<=p.X?-1:1;
        asideX=Fit(p.X+sign*reach,left,right);
        if(Math.Abs(asideX-p.X)<reach-.5)asideX=Fit(p.X-sign*reach,left,right);
        asideY=Fit(p.Y,ceiling,floor);yielding=true;
      }
      if(yielding){
        dx=asideX-x;dy=asideY-y;d=Length(dx,dy);
        if(d<.25)yielding=false;
      }
      double gap=Math.Max(0,d-(yielding?0:reach));
      if(gap<(speed>1?.22:2.66))gap=0;
      double rate=yielding?11:24+19*Fit(gap/(2.8*z));
      double desire=dt>0?gap*Blend(dt,rate)/dt:0;
      speed+=((yielding?Math.Min(desire,3.6*z):desire)-speed)*Blend(dt,desire<speed?89:58);
      double take=gap>0?Math.Min(gap,speed*dt):0;
      double wake=now-awake;
      if(wake>=0&&wake<.82){
        double burst=Math.Max(9*z,1.52*rejoin/Fit(.18+rejoin/2600,.24,.76));
        take=Math.Min(take,dt*burst*Ease(wake/.125));
        if(gap<1&&wake>.16)awake=-10;
      }
      if(gap==0)speed=0;
      double x0=x,y0=y;
      if(take>0){
        x=Fit(x0+dx*(take/d),left,right);y=Fit(y0+dy*(take/d),ceiling,floor);
      }
      double vx=x-x0,vy=y-y0,walk=Length(vx,vy);
      if(walk>.0001)Bearing=Math.Atan2(vx,vy);
      double pace=dt>0?walk/(dt*z):0;
      double drive=quiet?0:Fit(pace/1.53);
      Activity+=(drive-Activity)*Blend(dt,drive>Activity?26:15);
      Energy+=(Fit(pace/10.5)-Energy)*Blend(dt,17);
      if(!quiet)Phase=(Phase+Math.Min(walk*5.25/z,dt*19.8))%Tau;
      return Center;
    }
  }
}
