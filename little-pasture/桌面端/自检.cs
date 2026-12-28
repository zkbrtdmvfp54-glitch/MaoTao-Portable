using System;
using System.Drawing;
using System.IO;

namespace LambPasture {
  // Only --selftest runs the checks. It uses a separate profile, no visible
  // windows, no global input changes, and never touches the normal save.
  internal static class Check {
    internal static void That(bool ok,string what){if(!ok)throw new InvalidOperationException(what);}
    internal static void Geometry(){
      int passes=0;
      foreach(int scale in new[]{96,120,144,192}){
        foreach(int offset in new[]{-1920,0,1920}){
          Rectangle all=new Rectangle(offset,-160,1920,1080);
          foreach(Edge k in new[]{Edge.Top,Edge.Bottom,Edge.Left,Edge.Right}){
            bool vertical=k==Edge.Left||k==Edge.Right;
            int span=scale/2;
            Rectangle bar=vertical?new Rectangle(k==Edge.Left?all.Left:all.Right-span,all.Top,span,all.Height):
              new Rectangle(all.Left,k==Edge.Top?all.Top:all.Bottom-span,all.Width,span);
            MonitorArea a=new MonitorArea(all,all,bar,scale);
            That(a.Edge==k&&!a.Work.IntersectsWith(bar),"taskbar outside work area");
            Point p=new Point(bar.Left+bar.Width/2,bar.Top+bar.Height/2);
            foreach(int n in new[]{32,48,64,80,96}){
              int z=n*scale/96;
              That(a.Place(p,z,true,0,1,1).Hide,"hide");
              foreach(double t in new[]{0,.012,.3,3,23,63,103,10000}){
                var q=a.Place(p,z,false,vertical?p.Y:p.X,-1,t);
                That(q.Patrol&&a.Work.Contains(q.Center)&&!bar.IntersectsWith(q.Clip),"patrol "+k);passes++;
              }
              That(a.Place(new Point(a.Work.Left,a.Work.Top),z,false,0,1,1).Hide,"no desktop surface");

            }
          }
        }
      }
      MonitorArea monitor=Win.Read(Win.MonitorFromPoint(Point.Empty,2));
      That(monitor!=null,"live work area");
      Program.Log("geometry "+passes+" cases, primary screen "+monitor.Screen+" work "+monitor.Work+" taskbar "+monitor.Strip+" dpi "+monitor.Dpi);
      using(Surface test=new Surface(true)){
        using(Bitmap b=new Bitmap(96,96)){
          Rectangle clip=new Rectangle(-400,-200,1024,600);
          test.ShowAt(new Point(-350,-150),clip,b);
          Win.RECT r;
          for(int i=0;i<150;i++){
            Point marker=i%2==0?new Point(623,399):new Point(-399,-199);
            test.ShowAt(marker,clip);
            That(Win.GetWindowRect(test.Handle,out r)&&r.left==marker.X-b.Width/2&&r.top==marker.Y-b.Height/2,"same sample position");
          }
          test.Hide();That(!test.Showing,"hidden");
        }
      }
      Program.Log("150 direct window moves with region clipping");
    }
    internal static void CursorAsset(string name,int dim,string data){
      That(Program.Probe,"private tests only");
      byte[] raw=Convert.FromBase64String(data);
      bool ani=BitConverter.ToInt32(raw,0)==0x46464952;
      string file=Path.Combine(Program.Folder,name+(ani?".ani":".cur"));
      File.WriteAllBytes(file,raw);
      IntPtr handle=CursorNative.LoadImage(IntPtr.Zero,file,2,dim,dim,0x10);
      That(handle!=IntPtr.Zero,"native cursor load "+name);
      try{
        string stamp=CursorNative.Stamp(handle);
        int hotY=name=="dot"?16:name=="below"||name.StartsWith("low-")?7:dim-8;
        That(stamp.StartsWith(dim+"x"+dim+"@"+dim/2+","+hotY+"#"),"hotspot "+name+" "+stamp);
        if(ani){
          int n=BitConverter.ToInt32(raw,24);
          That(n>1&&n<64,"frame count "+name);
          That(stamp!=CursorNative.Stamp(handle,n/2)||stamp!=CursorNative.Stamp(handle,n/3),"unchanged animation "+name);
        }
      }finally{CursorNative.DestroyCursor(handle);}
      if(name=="dot"){
        using(ArrowLease lease=new ArrowLease(true)){
          string original=lease.CurrentStamp;
          lease.Apply(file,dim);
          That(lease.StillOurs()&&lease.Restore()=="restored"&&lease.CurrentStamp==original,"cursor restore");
        }
        Program.Log("private HCURSOR verified "+name+" "+dim+", valid hotspot, ownership and restore");
      }
    }
    internal static void Stores(){
      That(Save.Decode("{\"gold\":-2}")==null,"negative gold");
      That(Save.Decode("{\"gold\":9,\"equipped\":\"apple\"}")==null,"unowned");
      That(Save.Decode("{\"items\":[\"sprout\",\"sprout\"]}")==null,"duplicate");
      That(Save.Decode("{\"items\":[\"sprout\"],\"equipped\":\"sprout\",\"gold\":11}")!=null,"legacy wallet");
      That(Preferences.Parse("prefs|0|hide|45|0|dot|1|0".Split('|'))==null,"invalid size");
      That(Preferences.Parse("prefs|0|hide|48|0|dot|1|0".Split('|')).Dot,"dot mode");
      Program.Log("detected invalid wallet, duplicate item, unowned equip and restored legacy progress");
    }
  }
}
