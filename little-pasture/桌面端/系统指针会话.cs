using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.Diagnostics;
using System.IO;
using System.Drawing;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text;

namespace LambPasture {
  // The helper alone owns the system slot. EOF on its anonymous pipe (including
  // an unexpected parent exit) runs the same restore branch as the menu.
  internal static class CursorNative {
    internal const uint Arrow=32512;
    [DllImport("user32.dll",CharSet=CharSet.Unicode,SetLastError=true)]
    internal static extern IntPtr LoadImage(IntPtr module,string path,uint type,int w,int h,uint flags);
    [DllImport("user32.dll",SetLastError=true)] internal static extern IntPtr CopyIcon(IntPtr c);
    [DllImport("user32.dll",SetLastError=true)] internal static extern bool DestroyCursor(IntPtr c);
    [DllImport("user32.dll",SetLastError=true)] internal static extern bool SetSystemCursor(IntPtr cursor,uint slot);
    [DllImport("user32.dll",SetLastError=true)] static extern bool GetIconInfo(IntPtr h,out ICONINFO info);
    [DllImport("gdi32.dll",EntryPoint="GetObjectW")] static extern int GetObject(IntPtr bitmap,int count,out BITMAP b);
    [DllImport("gdi32.dll")] static extern bool DeleteObject(IntPtr h);
    [DllImport("user32.dll",SetLastError=true)]
    internal static extern bool DrawIconEx(IntPtr dc,int x,int y,IntPtr icon,int w,int h,int index,IntPtr brush,uint flags);
    [StructLayout(LayoutKind.Sequential)] struct ICONINFO {public int icon,x,y;public IntPtr mask,color;}
    [StructLayout(LayoutKind.Sequential)] struct BITMAP {
      public int type,width,height,row;public short planes,bpp;public IntPtr bits;
    }
    internal static IntPtr Normal{get{return Win.LoadCursor(IntPtr.Zero,new IntPtr(Arrow));}}
    internal static string Stamp(IntPtr handle,int frame=0){
      ICONINFO info;
      if(handle==IntPtr.Zero||!GetIconInfo(handle,out info))throw new Win32Exception(Marshal.GetLastWin32Error());
      int w,h;
      try{
        BITMAP meta;
        if(GetObject(info.color==IntPtr.Zero?info.mask:info.color,Marshal.SizeOf(typeof(BITMAP)),out meta)==0)
          throw new Win32Exception(Marshal.GetLastWin32Error());
        w=meta.width;h=Math.Abs(meta.height)/(info.color==IntPtr.Zero?2:1);
      }finally{
        if(info.color!=IntPtr.Zero)DeleteObject(info.color);
        if(info.mask!=IntPtr.Zero)DeleteObject(info.mask);
      }
      if(w<1||h<1||w>1024||h>1024)throw new InvalidDataException("光标尺寸无效");
      // Draw on a solid background. DIB padding and numeric HCURSOR values are not ownership.
      using(Bitmap b=new Bitmap(w,h,PixelFormat.Format32bppArgb)){
        using(Graphics g=Graphics.FromImage(b)){
          g.Clear(Color.FromArgb(255,74,102,127));IntPtr dc=g.GetHdc();
          try{if(!DrawIconEx(dc,0,0,handle,w,h,frame,IntPtr.Zero,3))throw new Win32Exception(Marshal.GetLastWin32Error());}
          finally{g.ReleaseHdc(dc);}
        }
        var data=b.LockBits(new Rectangle(0,0,w,h),ImageLockMode.ReadOnly,PixelFormat.Format32bppArgb);
        byte[] pixels=new byte[w*4*h];
        try{Marshal.Copy(data.Scan0,pixels,0,pixels.Length);}finally{b.UnlockBits(data);}
        using(var sha=SHA256.Create())return w+"x"+h+"@"+info.x+","+info.y+"#"+Convert.ToBase64String(sha.ComputeHash(pixels));
      }
    }
  }
  internal sealed class ArrowLease:IDisposable {
    readonly bool trial;
    IntPtr saved,privateSlot;
    string original,owned;
    internal string CurrentStamp{get{return CursorNative.Stamp(Current);}}
    IntPtr Current {get{return trial?privateSlot:CursorNative.Normal;}}
    internal ArrowLease(bool dry){
      trial=dry;
      if(dry)privateSlot=CursorNative.CopyIcon(CursorNative.Normal);
      original=CurrentStamp;saved=CursorNative.CopyIcon(Current);
      if(saved==IntPtr.Zero||CursorNative.Stamp(saved)!=original)
        throw new InvalidOperationException("不能备份原指针，已保留现状。");
    }
    private void Put(ref IntPtr next){
      if(trial){
        if(privateSlot!=IntPtr.Zero)CursorNative.DestroyCursor(privateSlot);
        privateSlot=next;
      }else{
        if(!CursorNative.SetSystemCursor(next,CursorNative.Arrow))throw new Win32Exception(Marshal.GetLastWin32Error());
      }
      next=IntPtr.Zero;
    }
    internal bool StillOurs(){return CurrentStamp==(owned??original);}
    internal void Apply(string path,int size){
      IntPtr next=CursorNative.LoadImage(IntPtr.Zero,path,2,size,size,0x10);
      if(next==IntPtr.Zero)throw new Win32Exception(Marshal.GetLastWin32Error());
      try{
        string expect=CursorNative.Stamp(next);
        if(!StillOurs())throw new InvalidOperationException("系统指针已由其他程序改变，已停止应用。");
        Put(ref next);owned=expect;
        string actual=CurrentStamp;
        if(actual!=expect){
          // The system may have normalized the installed bitmap. Fail closed
          // if resolution, mask, or hotspot differs from the supplied slot.
          owned=actual;Restore();
          throw new InvalidOperationException("系统没有保留所选指针，请检查放大或高对比度设置。");
        }
      }finally{if(next!=IntPtr.Zero)CursorNative.DestroyCursor(next);}
    }
    internal string Restore(){
      if(owned==null)return "original";
      if(CurrentStamp!=owned){owned=null;return "external";}
      Put(ref saved);owned=null;
      return CurrentStamp==original?"restored":"different";
    }
    public void Dispose(){
      try{Restore();}finally{
        if(saved!=IntPtr.Zero)CursorNative.DestroyCursor(saved);
        if(privateSlot!=IntPtr.Zero)CursorNative.DestroyCursor(privateSlot);
        saved=privateSlot=IntPtr.Zero;
      }
    }
  }
  internal static class CursorGuard {
    // The executable never runs this entry point during normal startup.
    internal static int Run(string[] args){
      int pid;
      if(args.Length!=3||!int.TryParse(args[1],out pid)||pid==System.Diagnostics.Process.GetCurrentProcess().Id)return 4;
      bool trial=args[0]=="--test-cursor";
      var paths=new Dictionary<string,string>();
      string root=null;ArrowLease lease=null;
      using(var input=new StreamReader(Console.OpenStandardInput(),new UTF8Encoding(false)))
      using(var output=new StreamWriter(Console.OpenStandardOutput(),new UTF8Encoding(false))){
        output.AutoFlush=true;
        try{
          using(Process parent=Process.GetProcessById(pid)){
            if(!String.Equals(parent.MainModule.FileName,Process.GetCurrentProcess().MainModule.FileName,StringComparison.OrdinalIgnoreCase))return 5;
            Guid token;
            if(!Guid.TryParseExact(args[2],"N",out token)||token==Guid.Empty)return 6;
            if(input.ReadLine()!="open|"+args[2])return 7;
            try{Win.SetProcessDpiAwarenessContext(new IntPtr(-4));}catch(EntryPointNotFoundException){}
            root=Path.Combine(Path.GetTempPath(),"PastureCursors-"+Guid.NewGuid().ToString("N"));
            Directory.CreateDirectory(root);
            lease=new ArrowLease(trial);output.WriteLine("ok");
            while(!parent.HasExited){
              string line=input.ReadLine();if(line==null||line=="stop")break;
              if(line.Length>3500000)throw new InvalidDataException();
              string[] msg=line.Split('|');
              if(msg[0]=="check"){
                output.WriteLine(lease.StillOurs()?"ok":"external");continue;
              }
              if(msg.Length!=3)throw new InvalidDataException("指针动作无效");
              string key=msg[1];
              // Only a single stationary dot ever reaches the system arrow slot.
              if(key!="dot")throw new InvalidDataException("指针动作无效");
              if(msg[0]=="cache"){
                byte[] data=Convert.FromBase64String(msg[2]);
                if(data.Length<32)throw new InvalidDataException("指针内容为空");
                bool ani=Encoding.ASCII.GetString(data,0,4)=="RIFF"&&Encoding.ASCII.GetString(data,8,4)=="ACON";
                if(!ani&&BitConverter.ToInt32(data,0)!=0x00020000)throw new InvalidDataException("指针文件无效");
                string name=Path.Combine(root,msg[1]+(ani?".ani":".cur"));
                paths[msg[1]]=name;File.WriteAllBytes(name,data);
                output.WriteLine("ok");
              }else if(msg[0]=="use"){
                int size=int.Parse(msg[2]);
                if(size<16||size>384||!paths.ContainsKey(msg[1]))throw new InvalidDataException("指针参数无效");
                lease.Apply(paths[msg[1]],size);output.WriteLine("ok");
              }else throw new InvalidDataException();
            }
            string result=lease.Restore();
            output.WriteLine(result);return 0;
          }
        }catch(Exception e){
          try{if(lease!=null)lease.Restore();}catch{}
          try{output.WriteLine("error "+e.Message.Replace("\r"," ").Replace("\n"," "));}catch{}
          return 3;
        }finally{
          if(lease!=null)try{lease.Dispose();}catch{}
          foreach(string f in paths.Values)try{File.Delete(f);}catch{}
          if(root!=null)try{Directory.Delete(root,false);}catch{}
        }
      }
    }
  }

  internal sealed class CursorChannel:IDisposable {
    Process process;
    internal CursorChannel(){
      string token=Guid.NewGuid().ToString("N");
      string command=(Program.Probe?"--test-cursor ":"--cursor-session ")+Process.GetCurrentProcess().Id+" "+token;
      var p=new ProcessStartInfo(System.Windows.Forms.Application.ExecutablePath,command){
        UseShellExecute=false,CreateNoWindow=true,WindowStyle=ProcessWindowStyle.Hidden,
        RedirectStandardInput=true,RedirectStandardOutput=true,StandardOutputEncoding=new UTF8Encoding(false)};
      process=Process.Start(p);
      try{Send("open|"+token);}catch{Dispose();throw;}
    }
    internal void Send(string text){
      if(process==null||process.HasExited)throw new InvalidOperationException("指针会话已结束");
      process.StandardInput.WriteLine(text);process.StandardInput.Flush();
      var reply=process.StandardOutput.ReadLineAsync();
      if(!reply.Wait(3500))throw new TimeoutException("指针服务没有响应。");
      string value=reply.Result;
      if(value!="ok")throw new InvalidOperationException(value=="external"?"检测到其他指针方案，已保留新方案。":value??"指针会话已结束");
    }
    public void Dispose(){
      if(process==null)return;
      try{
        if(!process.HasExited){
          process.StandardInput.Close();
          if(process.WaitForExit(3200)){
            string status=process.StandardOutput.ReadLine();
            Program.Log("arrow release "+status);
            if(status!="restored"&&status!="original"&&status!="external")
              Program.Log("cursor helper did not confirm release");
          }
        }
        if(Program.Probe&&process.HasExited)Program.Log("cursor helper exit "+process.ExitCode);
      }catch(InvalidOperationException){}catch(IOException){}
      finally{process.Dispose();process=null;}
    }
  }
}
