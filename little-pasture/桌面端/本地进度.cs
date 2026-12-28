using System;
using System.Collections.Generic;
using System.IO;
using System.Text;
using System.Web.Script.Serialization;

namespace LambPasture {
  internal sealed class Preferences {
    internal bool On,Fold,Quiet,Dot,Auto=true,Original=true,FoldSound=true;
    internal bool KeepSystem {get{return Original&&!Dot;}}
    internal int Size=48,Color;
    internal string Message{get{return "prefs|"+(On?"1":"0")+"|"+(Fold?"hide":"walk")+"|"+Size+"|"+Color+"|"+(Dot?"dot":"sheep")+"|"+(Auto?"1":"0")+"|"+(Quiet?"1":"0")+"|"+(Original?"system":"pin")+"|"+(FoldSound?"1":"0");}}
    internal Preferences With(bool on,bool fold){
      return new Preferences{On=on,Fold=fold,Quiet=Quiet,Size=Size,Color=Color,Auto=Auto,Dot=Dot,Original=Original,FoldSound=FoldSound};
    }
    internal static Preferences Parse(string[] p){
      int size,ink;
      if(p.Length<8||p.Length>10||p.Length==10&&(p[9]!="0"&&p[9]!="1")||p.Length>=9&&(p[8]!="system"&&p[8]!="pin")||(p[5]!="dot"&&p[5]!="sheep")||!Int32.TryParse(p[3],out size)||!Int32.TryParse(p[4],out ink))return null;
      if(size<32||size>96||size%16!=0||ink<0||ink>5)return null;
      return new Preferences{On=p[1]=="1",Fold=p[2]=="hide",Size=size,Color=ink,Quiet=p[7]=="1",Dot=p[5]=="dot",Auto=p[6]=="1",Original=p.Length>8&&p[8]=="system",FoldSound=p.Length<10||p[9]=="1"};
    }
  }

  internal sealed class Daily {
    public string day{get;set;}
    public int seconds{get;set;}
    public string[] tried{get;set;}
    public int idle{get;set;}
    public int bar{get;set;}
    public int claimed{get;set;}
    public int? paid{get;set;}
    public bool Valid(){
      DateTime date;
      if(!DateTime.TryParseExact(day,"yyyy-MM-dd",System.Globalization.CultureInfo.InvariantCulture,System.Globalization.DateTimeStyles.None,out date)||seconds<0||seconds>86400||idle<0||idle>2||bar<0||bar>1||claimed<0||claimed>4||paid<0||paid>14||tried==null||tried.Length>8)return false;
      var seen=new HashSet<string>();
      foreach(string id in tried)if(!seen.Add(id)||Array.IndexOf(new[]{"graze","fluff","cuddle","chase","stretch","jump","baa","nap"},id)<0)return false;
      return true;
    }
  }
  internal sealed class Pocket {
    public Daily daily{get;set;}
    public string[] stamps{get;set;}
    public int gold{get;set;}
    public string[] items{get;set;}
    public string equipped{get;set;}
    public int tone{get;set;}
    public Pocket(){items=new string[0];equipped="none";stamps=new string[0];}
    private static readonly string[] Catalog={"shishi","apple","coffee","sprout","ingot","plum","lantern","rotor","tangyuan"};
    internal bool Valid(){
      if(gold<0||gold>99999999||tone<0||tone>4||items==null||items.Length>Catalog.Length)return false;
      if(stamps==null||stamps.Length>36600)return false;
      string previous=null;
      foreach(string key in stamps){
        DateTime date;
        if(!DateTime.TryParseExact(key,"yyyy-MM-dd",System.Globalization.CultureInfo.InvariantCulture,System.Globalization.DateTimeStyles.None,out date)||String.CompareOrdinal(previous,key)>=0)return false;
        previous=key;
      }
      HashSet<string> ids=new HashSet<string>();
      foreach(string id in items)if(Array.IndexOf(Catalog,id)<0||!ids.Add(id))return false;
      return (equipped=="none"||ids.Contains(equipped))&&(daily==null||daily.Valid());
    }
  }
  internal sealed class Save {
    internal Preferences Current=new Preferences();
    internal Pocket Wallet=new Pocket();
    static readonly JavaScriptSerializer JSON=new JavaScriptSerializer();
    static string Name(string file){return Path.Combine(Program.Folder,file);}
    internal string Injection {get{return "window.__pastureSave="+JSON.Serialize(Wallet)+";window.__pasturePrefs="+JSON.Serialize(Current.Message)+";";}}
    internal static Pocket Decode(string data){
      if(data.Length>524288)return null;
      Pocket w=JSON.Deserialize<Pocket>(data);
      return w!=null&&w.Valid()?w:null;
    }
    internal Save(){
      foreach(string suffix in new string[]{"",".bak"}){
        try{
          string f=Name("garden.json"+suffix);if(!File.Exists(f)||new FileInfo(f).Length>524288)continue;
          Pocket w=JSON.Deserialize<Pocket>(File.ReadAllText(f,Encoding.UTF8));
          if(w!=null&&w.Valid()){Wallet=w;break;}
        }catch(Exception e){Program.Log("skip invalid pocket "+e.GetType().Name);}
      }
      try{
        string f=Name("pointer.txt");
        if(File.Exists(f)){
          string[] parts=File.ReadAllText(f).Split('|');
          // v0.1 stored the worn item and colorway in fields 5 and 6.
          if(parts.Length==8&&parts[5]!="sheep"&&parts[5]!="dot"){parts[5]="sheep";parts[6]="1";}
          Preferences preferences=Preferences.Parse(parts);
          if(preferences!=null)Current=preferences.With(false,preferences.Fold);
        }
      }catch(IOException){}
    }
    internal void WriteWallet(Pocket v){
      if(v==null)return;
      string data=JSON.Serialize(v);
      if(data!=JSON.Serialize(Wallet))Write("garden.json",data);
      Wallet=v;
    }
    internal void WritePreferences(Preferences p){
      string s=p.With(false,p.Fold).Message;
      Write("pointer.txt",s);Current=p;
    }
    static void Write(string file,string value){
      string path=Name(file),temp=path+".tmp";
      File.WriteAllText(temp,value,new UTF8Encoding(false));
      if(File.Exists(path))File.Replace(temp,path,path+".bak",true);
      else File.Move(temp,path);
    }
  }
}
