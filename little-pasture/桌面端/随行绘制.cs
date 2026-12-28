using System;
using System.IO;
using System.Drawing;
using System.Globalization;
using System.Runtime.InteropServices;
using Microsoft.Web.WebView2.Core;

namespace LambPasture {
  // The compositor repositions the last complete frame between pose updates.
  // Only one draw can be in flight. Intermediate requests are not enqueued.
  internal sealed class FramePresenter:IDisposable {
    const int Capacity=384*384*4;
    static readonly CultureInfo Inv=CultureInfo.InvariantCulture;
    readonly Action<string> post;
    readonly string key=Guid.NewGuid().ToString("N");
    readonly byte[] bytes=new byte[Capacity];
    readonly Surface window;
    CoreWebView2SharedBuffer shared;
    IntPtr input;
    int waiting,version,sequence,requested;
    bool visible;
    Point center;
    Rectangle clip;
    string lastKind;
    double sent;
    internal int Frames{get;private set;}
    internal int SharedFrames{get;private set;}
    internal int Hidden{get;private set;}
    internal bool Showing{get{return window.Showing;}}
    internal Point Center{get{return window.Center;}}
    internal int Size{get;private set;}
    internal FramePresenter(CoreWebView2 browser,Action<string> send){
      post=send;window=new Surface(Program.Probe);
      try{
        shared=browser.Environment.CreateSharedBuffer(Capacity);
        input=shared.Buffer;
        if(input==IntPtr.Zero||shared.Size<Capacity)throw new NotSupportedException();
        browser.PostSharedBufferToScript(shared,CoreWebView2SharedBufferAccess.ReadWrite,
          "{\"mode\":\"sheep\",\"token\":\""+key+"\"}");
      }catch(Exception ex){
        FreeBuffer();Program.Log("browser pixel copy fallback "+ex.GetType().Name);
      }
    }
    void FreeBuffer(){
      input=IntPtr.Zero;
      if(shared!=null){shared.Dispose();shared=null;}
    }
    internal void Reset(int revision){
      version=revision;waiting=0;lastKind=null;
    }
    internal void Hide(){
      if(visible)Hidden++;
      window.Hide();visible=false;lastKind=null;
    }
    internal void Move(Point p,Rectangle bounds){
      visible=true;center=p;clip=bounds;
      if(window.Showing&&window.Center!=p)window.ShowAt(p,bounds);
    }
    static string Num(double f){return f.ToString("0.#####",Inv);}
    internal void Draw(double now,int z,string kind,double age,double bearing,double drive,double speed,double phase){
      if(!visible)return;
      if(waiting!=0&&now-sent<.65)return;
      z=Math.Max(16,Math.Min(192,z));
      int d=Math.Min(384,2*(int)Math.Ceiling(z*.99+6));
      if(kind==lastKind&&d==requested){
        if(kind=="still"&&window.Showing)return;
        double gap=kind=="idle"&&age>1.2?1.0/19:1.0/78;
        if(now-sent<gap)return;
      }
      lastKind=kind;sent=now;requested=d;waiting=++sequence;
      post("draw|"+version+"|"+waiting+"|"+d+"|"+z+"|"+Num(now)+"|"+kind+"|"+
        Num(age)+"|"+Num(bearing)+"|"+Num(drive)+"|"+Num(speed)+"|"+Num(phase)+"|"+key);
    }
    internal void Accept(int revision,int seq,int d,string token,string content){
      if(revision!=version||seq!=waiting||d!=requested||d<32||d>384)return;
      waiting=0;
      if(!visible)return;
      int n=d*d*4;
      byte[] source=bytes;
      if(token==key&&input!=IntPtr.Zero){
        Marshal.Copy(input,bytes,0,n);
        SharedFrames++;
      }else if(token=="raw"){
        source=Convert.FromBase64String(content);
        if(source.Length!=n)throw new InvalidDataException("画面长度不符");
      }else return;
      if(Program.Probe){
        int ink=0;
        for(int i=3;i<n;i+=4)if(source[i]>=200)ink++;
        Check.That(ink>n/150,"empty sheep frame");
      }
      window.PaintPixels(center,clip,d,source);Frames++;Size=d;
    }
    public void Dispose(){Hide();window.Dispose();FreeBuffer();}
  }

  // Receive only mouse wake-ups for this window. We don't read or suppress
  // device packets. The operating system owns position, acceleration and clicks.
  internal static class MouseWake {
    [StructLayout(LayoutKind.Sequential)]
    struct Device {public ushort page,usage;public uint flags;public IntPtr target;}
    [DllImport("user32.dll",SetLastError=true)]
    static extern bool RegisterRawInputDevices([In] Device[] devices,uint count,uint bytes);
    internal static bool Set(IntPtr handle){
      Device mouse=new Device{page=1,usage=2,flags=handle==IntPtr.Zero?1u:0x100u,target=handle};
      return RegisterRawInputDevices(new[]{mouse},1,(uint)Marshal.SizeOf(typeof(Device)));
    }
  }
}
