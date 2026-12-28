using System;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;
using System.Runtime.InteropServices;
using System.Collections.Generic;
using System.Windows.Forms;


namespace LambPasture {
  // The cursor is always input-transparent. The optional pen is a different
  // instance and receives clicks only on its visible pixels.
  internal sealed class Surface : NativeWindow, IDisposable {
    [StructLayout(LayoutKind.Sequential,Pack=1)]
    struct Blend {public byte op,flags,alpha,format;}
    [DllImport("user32.dll",SetLastError=true)] static extern bool UpdateLayeredWindow(IntPtr h,IntPtr screen,ref Point dest,ref Size size,IntPtr dc,ref Point from,uint key,ref Blend blend,uint flags);
    [DllImport("user32.dll")] static extern bool SetWindowPos(IntPtr h,IntPtr after,int x,int y,int width,int height,uint flags);
    [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr h,int cmd);
    [DllImport("user32.dll")] static extern int SetWindowRgn(IntPtr h,IntPtr region,bool redraw);
    [DllImport("user32.dll")] static extern IntPtr GetDC(IntPtr h);
    [DllImport("user32.dll")] static extern int ReleaseDC(IntPtr h,IntPtr dc);
    [DllImport("gdi32.dll")] static extern IntPtr CreateCompatibleDC(IntPtr screen);
    [DllImport("gdi32.dll")] static extern bool DeleteDC(IntPtr dc);
    [DllImport("gdi32.dll")] static extern IntPtr SelectObject(IntPtr dc,IntPtr obj);
    [DllImport("gdi32.dll")] static extern bool DeleteObject(IntPtr obj);
    [DllImport("gdi32.dll")] static extern IntPtr CreateRectRgn(int left,int top,int right,int bottom);
    private static readonly IntPtr TopMost=new IntPtr(-1);
    private bool showing,hasImage,clipped;
    private Point last;
    private Size dimensions;
    private Rectangle previousClip;
    internal readonly bool Probe;
    internal bool Showing {get{return showing;}}
    internal Point Last {get{return last;}}
    internal Action<int> MouseMessage;
    readonly bool interactive;
    internal Surface(bool probe,bool pen=false) {
      interactive=pen;
      Probe=probe;
      CreateParams cp=new CreateParams();
      cp.Caption=pen?"小牧场 · 羊圈":"小牧场 · 指针绘制";
      cp.Style=unchecked((int)0x80000000); // WS_POPUP
      cp.ExStyle=0x00080000|(pen?0:0x00000020)|0x00000080|0x08000000|0x8;
      cp.X=-32000;cp.Y=-32000;cp.Width=1;cp.Height=1;
      CreateHandle(cp);
    }
    protected override void WndProc(ref Message m){
      if(m.Msg==0x84){m.Result=new IntPtr(interactive?1:-1);return;}
      if(interactive&&m.Msg==0x20){Cursor.Current=Cursors.Hand;m.Result=new IntPtr(1);return;}
      if(interactive&&MouseMessage!=null&&(m.Msg==0x200||m.Msg==0x201||m.Msg==0x202||m.Msg==0x205||m.Msg==0x215)){
        MouseMessage(m.Msg);m.Result=IntPtr.Zero;return;
      }
      if(m.Msg==0x21){m.Result=new IntPtr(3);return;} // MA_NOACTIVATE
      if(m.Msg==0x2e0){m.Result=IntPtr.Zero;return;} // physical pixels, host owns size
      base.WndProc(ref m);
    }
    internal void Hide(){
      if(showing&&!Probe)ShowWindow(Handle,0);
      showing=false;
    }
    private void SetClip(Point pos,Rectangle area,Size size) {
      Rectangle wanted=Rectangle.Intersect(new Rectangle(pos,size),area);
      wanted.Offset(-pos.X,-pos.Y);
      if(wanted.Width==size.Width&&wanted.Height==size.Height){
        if(clipped)SetWindowRgn(Handle,IntPtr.Zero,false);
        clipped=false;return;
      }
      if(clipped&&previousClip==wanted)return;
      IntPtr r=CreateRectRgn(wanted.Left,wanted.Top,wanted.Right,wanted.Bottom);
      if(r==IntPtr.Zero||SetWindowRgn(Handle,r,false)==0){
        if(r!=IntPtr.Zero)DeleteObject(r);
        throw new InvalidOperationException("不能限定任务栏以外的区域");
      }
      previousClip=wanted;clipped=true;
    }
    internal void ShowAt(Point center,Rectangle area,Bitmap bitmap=null){
      if(bitmap==null&&!hasImage)return;
      Size size=bitmap==null?dimensions:bitmap.Size;
      Point dest=new Point(center.X-size.Width/2,center.Y-size.Height/2);
      SetClip(dest,area,size);
      if(bitmap!=null){
        IntPtr screen=GetDC(IntPtr.Zero),dc=CreateCompatibleDC(screen),dib=IntPtr.Zero,old=IntPtr.Zero;
        try{
          dib=bitmap.GetHbitmap(Color.FromArgb(0));
          old=SelectObject(dc,dib);
          Blend b=new Blend();b.alpha=255;b.format=1;
          Point origin=Point.Empty;
          if(!UpdateLayeredWindow(Handle,screen,ref dest,ref size,dc,ref origin,0,ref b,2))
            throw new System.ComponentModel.Win32Exception(Marshal.GetLastWin32Error());
          dimensions=size;hasImage=true;
        }finally{
          if(old!=IntPtr.Zero)SelectObject(dc,old);
          if(dib!=IntPtr.Zero)DeleteObject(dib);
          DeleteDC(dc);ReleaseDC(IntPtr.Zero,screen);
        }
      }
      if(!showing||last!=dest&&bitmap==null){
        uint flags=0x1|0x10|0x200; // keep size and activation
        if(!Probe&&!showing)flags|=0x40;
        if(showing)flags|=0x4;
        if(!SetWindowPos(Handle,TopMost,dest.X,dest.Y,0,0,flags))
          throw new System.ComponentModel.Win32Exception(Marshal.GetLastWin32Error());
      }
      showing=true;last=dest;
    }
    // Reuse one top-down BGRA buffer for the life of this cursor size.
    // Ordinary input only changes the window position. A ready frame replaces
    // the old one atomically; no blank bitmap is ever shown between poses.
    [StructLayout(LayoutKind.Sequential)] struct DibHeader {
      internal int bytes,width,height;
      internal short planes,bits;
      internal int compression,image,xppm,yppm,used,important;
    }
    [DllImport("gdi32.dll",SetLastError=true)] static extern IntPtr CreateDIBSection(IntPtr dc,ref DibHeader info,uint usage,out IntPtr bits,IntPtr section,uint offset);
    IntPtr paintDC,paintDib,oldDib,pixels;
    Size storage;
    void FreeDib(){
      if(oldDib!=IntPtr.Zero)SelectObject(paintDC,oldDib);
      if(paintDib!=IntPtr.Zero)DeleteObject(paintDib);
      if(paintDC!=IntPtr.Zero)DeleteDC(paintDC);
      paintDC=paintDib=oldDib=pixels=IntPtr.Zero;storage=Size.Empty;
    }
    void Prepare(Size s){
      if(storage==s)return;
      FreeDib();
      DibHeader info=new DibHeader{bytes=40,width=s.Width,height=-s.Height,planes=1,bits=32};
      paintDC=CreateCompatibleDC(IntPtr.Zero);
      paintDib=CreateDIBSection(paintDC,ref info,0,out pixels,IntPtr.Zero,0);
      if(paintDC==IntPtr.Zero||paintDib==IntPtr.Zero||pixels==IntPtr.Zero)
        throw new System.ComponentModel.Win32Exception(Marshal.GetLastWin32Error());
      oldDib=SelectObject(paintDC,paintDib);
      if(oldDib==IntPtr.Zero)throw new System.ComponentModel.Win32Exception(Marshal.GetLastWin32Error());
      storage=s;
    }
    internal void PaintPixels(Point center,Rectangle area,int d,byte[] data){
      if(d<32||d>384||data.Length<d*d*4)throw new InvalidDataException("小羊画面大小无效");
      PaintPixels(center,area,new Size(d,d),data);
    }
    internal void PaintPixels(Point center,Rectangle area,Size size,byte[] data){
      if(size.Width<1||size.Width>1280||size.Height<1||size.Height>800||data.Length<size.Width*size.Height*4)
        throw new InvalidDataException("画面尺寸超出范围");
      Prepare(size);Marshal.Copy(data,0,pixels,size.Width*size.Height*4);
      Point dest=new Point(center.X-size.Width/2,center.Y-size.Height/2),origin=Point.Empty;
      SetClip(dest,area,size);
      Blend blend=new Blend{alpha=255,format=1};
      if(!UpdateLayeredWindow(Handle,IntPtr.Zero,ref dest,ref size,paintDC,ref origin,0,ref blend,2))
        throw new System.ComponentModel.Win32Exception(Marshal.GetLastWin32Error());
      dimensions=size;hasImage=true;last=dest;
      if(!showing)ShowAt(center,area);
    }
    internal Point Center{get{return new Point(last.X+dimensions.Width/2,last.Y+dimensions.Height/2);}}
    public void Dispose(){MouseMessage=null;Hide();FreeDib();if(Handle!=IntPtr.Zero)DestroyHandle();}
  }
}
