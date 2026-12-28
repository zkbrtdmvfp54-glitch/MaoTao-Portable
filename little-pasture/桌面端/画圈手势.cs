using System;
using System.Collections.Generic;

namespace LambPasture {
  // Use the same short, DPI-independent path and thresholds as 造型/画圈与晕倒.js.
  // Sampled in memory only, with no additional mouse hook or persisted coordinates.
  internal sealed class CircleGesture {
    struct Mark {
      internal double X,Y,T;
      internal Mark(double x,double y,double t){X=x;Y=y;T=t;}
    }
    readonly List<Mark> points=new List<Mark>(40);
    double until;
    int dpi;
    internal void Clear(){points.Clear();}
    internal bool Move(int px,int py,int scale,double now){
      if(now<until)return false;
      if(scale!=dpi){Clear();dpi=scale;}
      double x=px*96.0/dpi,y=py*96.0/dpi;
      if(points.Count>0){
        Mark last=points[points.Count-1];
        double dt=now-last.T;
        if(dt<.007)return false;
        if(dt>.18)Clear();
        else if((x-last.X)*(x-last.X)+(y-last.Y)*(y-last.Y)<6.25)return false;
      }
      while(points.Count!=0&&now-points[0].T>.94)points.RemoveAt(0);
      points.Add(new Mark(x,y,now));
      double left=x,right=x,top=y,bottom=y;
      for(int i=points.Count-2;i>=0;i--){
        Mark p=points[i];
        left=Math.Min(left,p.X);right=Math.Max(right,p.X);
        top=Math.Min(top,p.Y);bottom=Math.Max(bottom,p.Y);
        double w=right-left,h=bottom-top;
        if(points.Count-i<8||Math.Min(w,h)<38||Math.Min(w,h)<Math.Max(w,h)*.42)continue;
        double dx=(x-p.X)/w,dy=(y-p.Y)/h;
        if(dx*dx+dy*dy>.37*.37)continue;
        double sweep=0,travel=0,u=0,q=0;
        for(int j=i;j<points.Count;j++){
          Mark s=points[j];
          double a=(2*s.X-left-right)/w,b=(2*s.Y-top-bottom)/h;
          double r2=a*a+b*b;
          if(r2<.17||r2>1.94){sweep=0;break;}
          if(j>i){
            double d=Math.Atan2(u*b-q*a,u*a+q*b);
            if(Math.Abs(d)>1.68){sweep=0;break;}
            travel+=Math.Abs(d);sweep+=d;
          }
          u=a;q=b;
        }
        if(Math.Abs(sweep)>=1.79*Math.PI&&Math.Abs(sweep)>=.83*travel){
          Clear();until=now+3.4+1.05;
          return true;
        }
      }
      return false;
    }
  }
}
