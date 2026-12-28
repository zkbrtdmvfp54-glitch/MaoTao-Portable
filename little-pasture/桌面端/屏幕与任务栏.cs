// Window positions use signed physical pixels throughout. No pointer hook or
// registration is needed to locate the taskbar on each monitor.
using System;
using System.Drawing;
using System.Runtime.InteropServices;
using System.Text;

namespace LambPasture {
  internal enum Edge { None, Bottom, Top, Left, Right }
  internal struct Placement {
    public Point Center;
    public Rectangle Clip;
    public bool Hide, Patrol;
    public int Direction;
    public Placement(Point p, Rectangle clip, bool hide, bool patrol, int sign) {
      Center=p; Clip=clip; Hide=hide; Patrol=patrol; Direction=sign;
    }
  }
  internal sealed class MonitorArea {
    internal Rectangle Screen, Work, Strip;
    internal Edge Edge;
    internal int Dpi;
    internal IntPtr Handle;
    internal MonitorArea(Rectangle screen, Rectangle work, Rectangle bar, int dpi) {
      Dpi=dpi; Screen=screen; Work=Rectangle.Intersect(work,screen);
      if(Work.IsEmpty||Work.Width<16||Work.Height<16) Work=screen;
      Strip=Rectangle.Intersect(bar,screen);
      // The visible part of a retracted bar may be a one-pixel reveal target.
      // Never infer a bar just from a smaller work area (other app bars exist).
      if(Strip.Width<=0||Strip.Height<=0){Strip=Rectangle.Empty;Edge=Edge.None;return;}
      if(Strip.Width>=Strip.Height){
        if(Strip.Top-screen.Top<screen.Bottom-Strip.Bottom){
          Edge=Edge.Top; Work=Rectangle.FromLTRB(Work.Left,Math.Max(Work.Top,Strip.Bottom),Work.Right,Work.Bottom);
        }else{
          Edge=Edge.Bottom; Work=Rectangle.FromLTRB(Work.Left,Work.Top,Work.Right,Math.Min(Work.Bottom,Strip.Top));
        }
      }else if(Strip.Left-screen.Left<screen.Right-Strip.Right){
        Edge=Edge.Left;Work=Rectangle.FromLTRB(Math.Max(Work.Left,Strip.Right),Work.Top,Work.Right,Work.Bottom);
      }else{
        Edge=Edge.Right;Work=Rectangle.FromLTRB(Work.Left,Work.Top,Math.Min(Work.Right,Strip.Left),Work.Bottom);
      }
    }
    internal static int Fit(int x,int min,int max) {return max<min?(min+max)/2:Math.Max(min,Math.Min(max,x));}
    internal bool Vertical {get{return Edge==Edge.Left||Edge==Edge.Right;}}
    internal Placement Place(Point pointer,int size,bool fold,int origin,int direction,double seconds) {
      bool unsafeSize=Work.Width<1.3*size+8||Work.Height<1.4*size+8;
      bool inBar=Edge!=Edge.None&&Strip.Contains(pointer);
      if(unsafeSize||!inBar||fold)return new Placement(Point.Empty,Work,true,false,0);
      int margin=(int)Math.Ceiling((Vertical?.755:.645)*size)+5;
      int low=(Vertical?Work.Top:Work.Left)+margin,high=(Vertical?Work.Bottom:Work.Right)-margin;
      int limit=Math.Max(1,high-low);
      double d=Fit(origin,low,high)-low+seconds*(size*1.52+32*Dpi/96.0)*direction;
      double u=((d%(2*limit))+(2*limit))%(2*limit);
      int travel=low+(int)Math.Round(u<=limit?u:2*limit-u);
      int sign=direction*(u<=limit?1:-1);
      int x=travel,y=travel;
      if(Vertical){
        int m=(int)Math.Ceiling(size*.602)+5;
        x=Edge==Edge.Left?Work.Left+m:Work.Right-m;
      }else{
        y=Edge==Edge.Bottom?Work.Bottom-(int)Math.Ceiling(size*.463)-5:Work.Top+(int)Math.Ceiling(size*.737)+5;
      }
      return new Placement(new Point(x,y),Work,false,true,sign);
    }
  }

  internal static class Win {
    [StructLayout(LayoutKind.Sequential)]
    internal struct RECT {
      public int left,top,right,bottom;
      public Rectangle Bounds {get{return Rectangle.FromLTRB(left,top,right,bottom);}}
    }
    [StructLayout(LayoutKind.Sequential)] internal struct MONITORINFO {
      public int size;
      public RECT screen,work;
      public uint flags;
    }
    [StructLayout(LayoutKind.Sequential)] internal struct CURSORINFO {
      public int cbSize,flags;
      public IntPtr hCursor;
      public Point ptScreenPos;
    }
    [DllImport("user32.dll")] internal static extern IntPtr MonitorFromPoint(Point pt,int flag);
    [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern bool GetMonitorInfo(IntPtr monitor,ref MONITORINFO info);
    [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern IntPtr FindWindowEx(IntPtr parent,IntPtr child,string cls,string name);
    [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
    [DllImport("user32.dll")] internal static extern bool GetWindowRect(IntPtr h,out RECT r);
    [DllImport("user32.dll")] internal static extern bool GetCursorInfo(ref CURSORINFO c);
    [DllImport("user32.dll")] internal static extern bool GetCursorPos(out Point p);
    [DllImport("user32.dll")] internal static extern IntPtr LoadCursor(IntPtr instance,IntPtr name);
    [DllImport("user32.dll")] internal static extern short GetAsyncKeyState(int vk);
    [DllImport("user32.dll")] internal static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] internal static extern IntPtr WindowFromPoint(Point p);
    [DllImport("user32.dll")] internal static extern IntPtr GetAncestor(IntPtr h,uint flag);
    [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern int GetClassName(IntPtr h,StringBuilder b,int count);
    [DllImport("shcore.dll")] static extern int GetDpiForMonitor(IntPtr monitor,int type,out uint x,out uint y);
    [DllImport("user32.dll")] internal static extern bool SetProcessDpiAwarenessContext(IntPtr ctx);
    [DllImport("user32.dll")] internal static extern bool SetProcessDPIAware();
    internal static string ClassName(IntPtr h) {
      StringBuilder b=new StringBuilder(160);GetClassName(h,b,b.Capacity);return b.ToString();
    }
    internal static bool IsPopup(string name) {
      return name=="#32768"||name=="XamlExplorerHostIslandWindow"
        ||name=="NotifyIconOverflowWindow"||name=="TopLevelWindowForOverflowXamlIsland"
        ||name=="TaskListThumbnailWnd"||name=="ControlCenterWindow";
    }
    internal static bool ShellBusy(Point p,IntPtr own,MonitorArea monitor) {
      CURSORINFO ci=new CURSORINFO();ci.cbSize=Marshal.SizeOf(typeof(CURSORINFO));
      if(!GetCursorInfo(ref ci)||(ci.flags&1)==0)return true;
      IntPtr h=GetAncestor(WindowFromPoint(p),2);
      if(h==own)return true;
      string name=ClassName(h);
      if(IsPopup(name))return true;
      IntPtr fg=GetForegroundWindow();
      if(fg==IntPtr.Zero||fg==own)return false;
      string fc=ClassName(fg);
      if(fc=="Progman"||fc=="WorkerW"||fc=="Shell_TrayWnd"||fc=="Shell_SecondaryTrayWnd")return false;
      if(IsPopup(fc))return true;
      RECT r;
      return GetWindowRect(fg,out r)&&r.Bounds==monitor.Screen&&!monitor.Strip.Contains(p);
    }
    internal static MonitorArea Read(IntPtr h) {
      MONITORINFO mi=new MONITORINFO();mi.size=Marshal.SizeOf(typeof(MONITORINFO));
      if(!GetMonitorInfo(h,ref mi))return null;
      uint x=96,y=96;
      try{if(GetDpiForMonitor(h,0,out x,out y)!=0)x=96;}catch(EntryPointNotFoundException){x=96;}catch(DllNotFoundException){x=96;}
      Rectangle screen=mi.screen.Bounds,bar=Rectangle.Empty;
      foreach(string cls in new string[]{"Shell_TrayWnd","Shell_SecondaryTrayWnd"}){
        IntPtr tray=IntPtr.Zero;
        for(int i=0;i<48;i++){
          tray=FindWindowEx(IntPtr.Zero,tray,cls,null);
          if(tray==IntPtr.Zero)break;
          RECT r;
          if(!IsWindowVisible(tray)||!GetWindowRect(tray,out r))continue;
          Rectangle overlap=Rectangle.Intersect(screen,r.Bounds);
          if(overlap.Width<=0||overlap.Height<=0||overlap.Width<screen.Width/3&&overlap.Height<screen.Height/3)continue;
          // Avoid a sliver belonging to a neighbouring monitor.
          Point mid=new Point(r.left+(r.right-r.left)/2,r.top+(r.bottom-r.top)/2);
          if(!screen.Contains(mid)&&Math.Min(overlap.Width,overlap.Height)>4)continue;
          if(overlap.Width*overlap.Height>bar.Width*bar.Height)bar=overlap;
        }
      }
      MonitorArea area=new MonitorArea(screen,mi.work.Bounds,bar,(int)Math.Max(72,Math.Min(384,x)));
      area.Handle=h;return area;
    }
  }
}
