using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;

namespace LambPasture {
  internal sealed class CursorEngine:IDisposable {
    static readonly string[] actions={"graze","fluff","stretch","chase","jump","nap","cuddle","baa"};
    static readonly string[] idleList={"graze","stretch","fluff","chase","graze","nap","jump"};
    readonly IntPtr host;
    readonly Timer timer=new Timer();
    readonly Stopwatch watch=Stopwatch.StartNew();
    readonly Action<string> post;
    readonly Action<Exception> fail;
    readonly Dictionary<string,int> ticks=new Dictionary<string,int>();
    readonly CircleGesture circles=new CircleGesture();
    readonly ChasePath path=new ChasePath();
    readonly FramePresenter display;
    readonly bool raw;
    CursorChannel channel;
    MonitorArea area;
    Point prior,fallSpot;
    Rectangle fallWork;
    int fallSize;
    bool first=true,button,overBar,manual,stepping,stopping;
    int serial,automaticIndex,origin,sign,installedScale;
    string dot,installed,playing,pending,prize;
    double loadingSince,lastInput,lastTick,lastCheck,lastRead,patrolSince,requestTime,until,started;
    double clickUntil,prizeExpiry,nextRest,activity,blockedSince=-1;
    internal Preferences Config;
    internal bool Suppress;
    internal bool Active{get;private set;}
    internal int Serial{get{return serial;}}
    internal string Shape{get;private set;}
    internal bool Patrolling{get{return overBar&&display.Showing&&!Config.Fold&&!Config.Dot;}}
    internal Point BarPoint{get{return display.Center;}}
    internal Point ProbePoint=new Point(730,480);
    internal bool ProbeBusy=false;
    internal int ArrowWrites{get;private set;}
    internal int Frames{get{return display.Frames;}}
    internal int SharedFrames{get{return display.SharedFrames;}}
    internal int HideCount{get{return display.Hidden;}}
    internal bool Visible{get{return display.Showing;}}
    internal bool OwnsDot{get{return channel!=null;}}
    internal double Bearing{get{return path.Bearing;}}
    double testOffset;
    internal bool Has(string id){return id=="dot"?dot!=null:ticks.ContainsKey(id);}
    internal bool IdlePlaying{get{return playing!=null&&!manual&&Array.IndexOf(actions,playing)>=0;}}
    double Now{get{return watch.Elapsed.TotalSeconds+(Program.Probe?testOffset:0);}}
    internal CursorEngine(IntPtr owner,Preferences cfg,Action<string> send,Action<Exception> onFailure,CoreWebView2 browser){
      host=owner;Config=cfg;post=send;fail=onFailure;
      display=new FramePresenter(browser,send);
      // WM_INPUT is a wake-up only. A timer also covers touch pads, synthetic
      // pointer moves and systems without raw mouse notification support.
      raw=!Program.Probe&&MouseWake.Set(host);
      timer.Interval=15;timer.Tick+=delegate{Tick();};
    }
    internal void MouseUpdate(){
      if(raw&&Active&&Now-lastTick>=.0045)Tick();
    }
    void Tick(){
      if(stopping||stepping)return;
      stepping=true;
      try{Step();}catch(Exception e){timer.Stop();fail(e);}
      finally{stepping=false;}
    }
    internal void ProbeStep(Point p,double elapsed){
      if(!Program.Probe)throw new InvalidOperationException();
      ProbePoint=p;testOffset+=elapsed;Step();
    }
    internal void Reset(int version,string timing){
      serial=version;loadingSince=Now;
      ticks.Clear();
      foreach(string slot in timing.Split(',')){
        string[] pair=slot.Split(':');int n;
        if(pair.Length!=2||pair[0].Length>12||!Int32.TryParse(pair[1],out n)||n<1||n>480)
          throw new InvalidDataException("动作时序无效");
        ticks[pair[0]]=n;
      }
      foreach(string id in actions)if(!ticks.ContainsKey(id))throw new InvalidDataException("动作未就绪");
      if(playing!="dizzy"||Config.Dot||Config.Quiet)Cancel();
      pending=prize=dot=null;clickUntil=0;
      overBar=false;first=true;circles.Clear();
      lastTick=lastInput=Now;nextRest=lastInput+3.6;blockedSince=-1;
      display.Reset(version);
      if(Config.KeepSystem)ReleaseDot();
      if(Config.Dot)display.Hide();
      timer.Start();
    }
    internal void Accept(int version,string id,int size,int duration,string bytes){
      if(stopping||version!=serial||dot!=null)return;
      if(id!="dot"||size!=32||duration!=1||bytes.Length>10000)throw new InvalidDataException("点击圆点无效");
      if(Program.Probe)Check.CursorAsset(id,size,bytes);
      dot=bytes;Tick();
    }
    internal void Frame(int v,int seq,int d,string token,string bytes){
      if(!stopping)display.Accept(v,seq,d,token,bytes);
    }
    void ReleaseDot(){
      if(channel!=null){channel.Dispose();channel=null;}
      installed=null;installedScale=0;
    }
    void ApplyMarker(double now){
      if(Config.KeepSystem){
        if(channel!=null)ReleaseDot();
      }else{
        int scale=Math.Min(384,(int)Math.Round(32*area.Dpi/96.0));
        if(channel==null)channel=new CursorChannel();
        if(installed!=dot||installedScale!=scale){
          if(installed!=dot)channel.Send("cache|dot|"+dot);
          channel.Send("use|dot|"+scale);
          installed=dot;installedScale=scale;lastCheck=now;
          ArrowWrites++;
        }else if(now-lastCheck>=1.6){channel.Send("check");lastCheck=now;}
      }
      if(!Active){Active=true;post("active|1");}
    }
    internal void Play(string id){
      if(Config.Dot||Array.IndexOf(actions,id)<0)return;
      if(playing!="dizzy")Cancel();
      circles.Clear();pending=id;requestTime=Now;prize=null;
    }
    internal void Bonus(int value){
      if(value<1||value>5||Config.Quiet||Config.Dot||!Active)return;
      prize="plus"+value;prizeExpiry=Now+3;
    }
    void Cancel(){
      if(playing=="baa")post("silence");
      if(playing=="dizzy")path.Release(prior,Now);
      playing=null;manual=false;
    }
    void Begin(string id,bool user,double now){
      playing=id;manual=user;started=now;until=now+ticks[id]/60.0;
      if(id=="baa")post("sound");
    }
    void Complete(double now){
      if(Array.IndexOf(actions,playing)>=0){
        post("reward|"+(manual?"manual":"idle")+"|"+playing);
        nextRest=now+13;
      }else if(playing=="dizzy"){path.Release(prior,now);lastInput=now;nextRest=now+3.6;}
      playing=null;manual=false;
    }
    internal void FlushSeconds(){
      int n=Math.Min(60,(int)Math.Floor(activity));
      if(n>0){activity-=n;post("reward|use|"+n);}
    }
    bool Sample(double now,out Point p,out bool down){
      if(Program.Probe){
        p=ProbePoint;down=false;
        if(area==null)area=new MonitorArea(new Rectangle(0,0,1600,900),new Rectangle(0,0,1600,852),new Rectangle(0,852,1600,48),96);
        return ProbeBusy;
      }
      down=(Win.GetAsyncKeyState(1)&0x8000)!=0;
      if(!Win.GetCursorPos(out p)){area=null;return true;}
      IntPtr h=Win.MonitorFromPoint(p,2);
      if(area==null||area.Handle!=h||now-lastRead>.18){
        if(area!=null&&area.Handle!=h){overBar=false;if(playing!="dizzy")path.Reset();circles.Clear();}
        area=Win.Read(h);lastRead=now;
      }
      return area==null||Win.ShellBusy(p,host,area);
    }
    void Step(){
      if(stopping)return;
      double now=Now,dt=now-lastTick;lastTick=now;
      if(dot==null){
        if(now-loadingSince>18&&serial!=0)throw new TimeoutException("生成小羊指针超时，请重新启用。");
        return;
      }
      Point p;bool down;
      bool busy=Sample(now,out p,out down)||Suppress;
      if(area==null){display.Hide();Cancel();first=true;circles.Clear();path.Reset();return;}
      ApplyMarker(now);
      bool moved=!first&&p!=prior,press=down&&!button;
      prior=p;button=down;
      if(first||moved||press){
        lastInput=now;
        if(first||now>=nextRest-3.6)nextRest=now+3.6;
      }
      if(!first&&Active&&dt>0&&dt<.75&&now-lastInput<=12){
        activity+=dt;
        if(activity>=15)FlushSeconds();
      }
      first=false;
      // Freeze the ground contact in its original display's pixel space.
      // Mouse moves, DPI changes, taskbar transitions and clicks still belong
      // to Windows. Only the skeleton is updated until it has stood up.
      if(playing=="dizzy"){
        circles.Clear();
        if(now<until){
          display.Move(fallSpot,fallWork);
          display.Draw(now,fallSize,"dizzy",now-started,path.Bearing,0,0,path.Phase);
          return;
        }
        Complete(now);blockedSince=-1;
      }else if(dt>1.4){Cancel();overBar=false;nextRest=now+3.6;path.Reset();}
      if(pending!=null&&now-requestTime>15){pending=null;post("notice|请移到菜单外的桌面区域再试。");}
      bool strip=area.Edge!=Edge.None&&area.Strip.Contains(p);
      int z=Math.Min(192,Math.Max(16,(int)Math.Round(Config.Size*area.Dpi/96.0)));
      if(strip){
        circles.Clear();
        if(!overBar){
          origin=area.Vertical?p.Y:p.X;
          sign=origin>(area.Vertical?area.Work.Top+area.Work.Height/2:area.Work.Left+area.Work.Width/2)?-1:1;
          patrolSince=now;overBar=true;
        }
        Cancel();Shape=Config.KeepSystem?"system":"dot";
        if(Config.Fold||Config.Dot||busy){display.Hide();return;}
        double elapsed=Config.Quiet?0:now-patrolSince;
        var spot=area.Place(p,z,false,origin,sign,elapsed);
        if(spot.Hide){display.Hide();return;}
        display.Move(spot.Center,spot.Clip);
        display.Draw(now,z,Config.Quiet?"still":"patrol",elapsed,spot.Direction*Math.PI/2,1,.66,elapsed*13.46);
        return;
      }
      if(overBar){
        if(now-patrolSince>=2)post("reward|bar|1");
        overBar=false;nextRest=now+3.6;path.Reset();
      }
      if(Config.Dot){
        Cancel();Shape="dot";display.Hide();path.Reset();circles.Clear();return;
      }
      // A change of cursor type (text/link/resize) is not a reason to hide.
      // Ignore transient Windows cursor refreshes at application boundaries.
      if(busy){
        if(blockedSince<0)blockedSince=now;
        circles.Clear();
        if(Suppress||now-blockedSince>.095){
          Cancel();nextRest=now+3.6;display.Hide();path.Reset();Shape="hidden";return;
        }
      }else blockedSince=-1;
      Point center=path.Advance(p,z,now,area.Work,Config.Quiet);
      display.Move(center,area.Work);
      bool held=down||(!Program.Probe&&((Win.GetAsyncKeyState(2)|Win.GetAsyncKeyState(4))&0x8000)!=0);
      if(Config.Quiet||busy||held||manual||pending!=null||dt>.18){
        circles.Clear();
      }else if(moved&&playing!="dizzy"&&circles.Move(p.X,p.Y,area.Dpi,now)){
        Cancel();fallSpot=center;fallWork=area.Work;fallSize=z;
        path.Hold();circles.Clear();clickUntil=0;
        Begin("dizzy",false,now);
      }
      if(playing!=null){
        if(playing!="dizzy"&&!manual&&(moved||press||!Config.Auto&&IdlePlaying))Cancel();
        else if(now>=until)Complete(now);
      }
      if(!busy&&pending!=null&&Has(pending)){
        string id=pending;pending=null;Begin(id,true,now);
      }
      if(prize!=null&&now>prizeExpiry)prize=null;
      if(playing==null&&prize!=null&&!moved&&!down&&now-lastInput>.12){
        string id=prize;prize=null;Begin(id,false,now);
      }
      if(!Config.Quiet&&press)clickUntil=now+ticks["click"]/60.0;
      if(!busy&&Config.Auto&&!Config.Quiet&&pending==null&&!down&&playing==null&&now-lastInput>=3.58&&now-lastInput<120&&now>=nextRest){
        Begin(idleList[automaticIndex++%idleList.Length],false,now);
      }
      string kind=playing??(Config.Quiet?"still":now<clickUntil?"click":path.Activity>.025?"run":"idle");
      double age=playing!=null?now-started:kind=="click"?now-clickUntil+ticks["click"]/60.0:now-lastInput;
      Shape=kind;
      display.Draw(now,z,kind,age,path.Bearing,path.Activity,path.Energy,path.Phase);
    }
    public void Dispose(){
      if(stopping)return;
      stopping=true;timer.Stop();timer.Dispose();
      if(raw)MouseWake.Set(IntPtr.Zero);
      try{Cancel();display.Dispose();}
      finally{Active=false;ReleaseDot();}
    }
  }
}
