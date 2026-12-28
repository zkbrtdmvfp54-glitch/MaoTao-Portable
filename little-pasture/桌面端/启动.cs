using System;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Runtime.CompilerServices;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using System.Windows.Forms;

[assembly:AssemblyTitle("小牧场")]
[assembly:AssemblyDescription("小牧场 · 黑脸小绵羊动态鼠标指针")]
[assembly:AssemblyProduct("小牧场")]
[assembly:AssemblyVersion("0.4.0.0")]
[assembly:AssemblyFileVersion("0.4.0.0")]
namespace LambPasture {
  internal static class Program {
    [DllImport("kernel32.dll",CharSet=CharSet.Unicode,SetLastError=true)]
    static extern IntPtr LoadLibraryEx(string name,IntPtr file,uint flags);
    [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern uint RegisterWindowMessage(string msg);
    [DllImport("user32.dll")] static extern bool PostMessage(IntPtr h,uint msg,IntPtr w,IntPtr l);
    private static void RevealExisting(){PostMessage(new IntPtr(0xffff),RegisterWindowMessage("LittlePasture.Open.8A4775F9"),IntPtr.Zero,IntPtr.Zero);}
    internal static bool Probe;
    internal static string Folder,Lib;
    internal static int ExitCode;
    static readonly object Gate=new object();
    internal static byte[] Bytes(string name){
      using(Stream s=Assembly.GetExecutingAssembly().GetManifestResourceStream(name)){
        if(s==null)throw new FileNotFoundException("缺少内嵌资源 "+name);
        using(MemoryStream m=new MemoryStream()){s.CopyTo(m);return m.ToArray();}
      }
    }
    internal static string Text(string name){return Encoding.UTF8.GetString(Bytes(name)).TrimStart('\ufeff');}
    internal static void Log(string value){
      if(!Probe)return;
      lock(Gate)File.AppendAllText(Path.Combine(Folder,"verify.log"),DateTime.Now.ToString("HH:mm:ss.fff")+" "+value+Environment.NewLine,Encoding.UTF8);
    }
    static string Hash(byte[] b){
      using(SHA256 sha=SHA256.Create())return BitConverter.ToString(sha.ComputeHash(b)).Replace("-","").ToLowerInvariant();
    }
    static void LoadRuntime(){
      string name="WebView2Loader.dll";
      byte[] bytes=Bytes(name);
      string hash=Hash(bytes);
      Lib=Path.Combine(Folder,"runtime",hash.Substring(0,16));Directory.CreateDirectory(Lib);
      string dll=Path.Combine(Lib,name);
      if(File.Exists(dll)&&Hash(File.ReadAllBytes(dll))!=hash){
        Lib=Path.Combine(Folder,"runtime",Guid.NewGuid().ToString("N"));Directory.CreateDirectory(Lib);dll=Path.Combine(Lib,name);
      }
      if(!File.Exists(dll)){
        string temp=dll+"."+Process.GetCurrentProcess().Id+".tmp";
        File.WriteAllBytes(temp,bytes);
        try{File.Move(temp,dll);}catch(IOException){if(!File.Exists(dll))throw;}
      }
      if(Hash(File.ReadAllBytes(dll))!=hash||LoadLibraryEx(dll,IntPtr.Zero,0x900)==IntPtr.Zero)
        throw new InvalidOperationException("WebView2 启动文件加载失败。");
      AppDomain.CurrentDomain.AssemblyResolve+=delegate(object sender,ResolveEventArgs a){
        string lib=new AssemblyName(a.Name).Name;
        if(lib=="Microsoft.Web.WebView2.Core"||lib=="Microsoft.Web.WebView2.WinForms")return Assembly.Load(Bytes(lib+".dll"));
        return null;
      };
    }
    [STAThread]
    static int Main(string[] args){
      if(args.Length==3&&(args[0]=="--cursor-session"||args[0]=="--test-cursor"))return CursorGuard.Run(args);
      Probe=args.Length==1&&args[0]=="--selftest";
      Folder=Probe?Path.Combine(Path.GetTempPath(),"PastureTest-"+Process.GetCurrentProcess().Id):
        Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"LittlePasture");
      bool owner;
      using(Mutex mutex=new Mutex(true,@"Local\LittlePasture_8A4775F9"+(Probe?Process.GetCurrentProcess().Id.ToString():""),out owner)){
        if(!owner){RevealExisting();return 0;}
        try{
          Directory.CreateDirectory(Folder);
          Log("start x64="+Environment.Is64BitProcess);
          try{Win.SetProcessDpiAwarenessContext(new IntPtr(-4));}catch(EntryPointNotFoundException){Win.SetProcessDPIAware();}
          Application.EnableVisualStyles();Application.SetCompatibleTextRenderingDefault(false);
          LoadRuntime();
          Launch();
        }catch(Exception e){Fail(e);}
        finally{mutex.ReleaseMutex();}
      }
      return ExitCode;
    }
    internal static void Fail(Exception e){
      ExitCode=1;Log(e.ToString());
      if(!Probe)MessageBox.Show("小牧场暂时无法启动。请检查本机的 Microsoft Edge WebView2 运行时和本地数据目录。\n\n"+e.Message,
        "小牧场",MessageBoxButtons.OK,MessageBoxIcon.Error);
    }
    [MethodImpl(MethodImplOptions.NoInlining)]
    static void Launch(){
      Application.ThreadException+=delegate(object sender,ThreadExceptionEventArgs e){Fail(e.Exception);Application.Exit();};
      using(MainWindow f=new MainWindow())Application.Run(f);
    }
  }
}
