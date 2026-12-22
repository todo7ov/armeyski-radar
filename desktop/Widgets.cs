using System;
using System.Collections.Generic;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using System.Diagnostics;

public class WidgetState {
 public string mode {get;set;} public int x {get;set;} public int y {get;set;}
 public int width {get;set;} public int height {get;set;} public bool top {get;set;}
}
public class WidgetHost : ApplicationContext {
 public static WidgetHost Current;
 readonly List<WidgetWindow> windows=new List<WidgetWindow>();
 RadarWindow main;
 static string SettingsFile {get{return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"ArmyRadar","widgets.json");}}
 public WidgetHost(string[] args){
  Current=this;
  List<WidgetState> saved=new List<WidgetState>();
  try {if(File.Exists(SettingsFile))saved=new JavaScriptSerializer().Deserialize<List<WidgetState>>(File.ReadAllText(SettingsFile))??saved;}catch(Exception){}
  foreach(var item in saved)Open(item,false);
  if(args.Contains("--widget")){if(windows.Count==0)Open("auto");}
  else {main=new RadarWindow();main.FormClosed+=(s,e)=>{main=null;FinishIfEmpty();};main.Show();}
 }
 public void Open(string mode){Open(new WidgetState {mode=mode,width=400,height=280,top=true},true);}
 void Open(WidgetState state,bool save){
  var w=new WidgetWindow(state);windows.Add(w);
  w.FormClosed+=(s,e)=>{windows.Remove(w);Save();FinishIfEmpty();};
  w.Show();if(save)Save();
 }
 public void Save(){
  try{
   var dir=Path.GetDirectoryName(SettingsFile);Directory.CreateDirectory(dir);
   File.WriteAllText(SettingsFile,new JavaScriptSerializer().Serialize(windows.Select(w=>w.State()).ToList()));
  }catch(Exception){}
 }
 void FinishIfEmpty(){if(main==null&&windows.Count==0)ExitThread();}
}

public class WidgetWindow : Form {
 const string Root="https://todo7ov.github.io/armeyski-radar/";
 static readonly HttpClient Http=new HttpClient {Timeout=TimeSpan.FromSeconds(15)};
 readonly JavaScriptSerializer json=new JavaScriptSerializer();
 readonly ComboBox mode=new ComboBox();
 readonly CheckBox top=new CheckBox();
 readonly Label body=new Label(),stamp=new Label();
 readonly PictureBox photo=new PictureBox();
 readonly Button link=new Button(),refresh=new Button();
 readonly System.Windows.Forms.Timer timer=new System.Windows.Forms.Timer();
 string sourceUrl;bool loading;int generation;
 static int Day(){return (int)(DateTime.UtcNow.Date-new DateTime(1970,1,1)).TotalDays;}
 public WidgetWindow(WidgetState state){
  Text="Армейски радар · джаджа";MinimumSize=new Size(350,245);Size=new Size(Math.Max(350,state.width),Math.Max(245,state.height));
  BackColor=Color.FromArgb(43,5,15);ForeColor=Color.White;TopMost=state.top;
  var bounds=new Rectangle(state.x,state.y,Width,Height);
  if((state.x!=0||state.y!=0)&&Screen.AllScreens.Any(s=>s.WorkingArea.IntersectsWith(bounds))){StartPosition=FormStartPosition.Manual;Location=bounds.Location;}
  else StartPosition=FormStartPosition.CenterScreen;
  var grid=new TableLayoutPanel {Dock=DockStyle.Fill,Padding=new Padding(12),ColumnCount=1,RowCount=4};
  grid.RowStyles.Add(new RowStyle(SizeType.Absolute,32));grid.RowStyles.Add(new RowStyle(SizeType.Percent,100));
  grid.RowStyles.Add(new RowStyle(SizeType.Absolute,25));grid.RowStyles.Add(new RowStyle(SizeType.Absolute,35));Controls.Add(grid);
  mode.DropDownStyle=ComboBoxStyle.DropDownList;mode.Dock=DockStyle.Fill;mode.Items.AddRange(new object[]{"Автоматично","Факт на деня","Снимка на деня"});
  mode.SelectedIndex=state.mode=="fact"?1:state.mode=="photo"?2:0;grid.Controls.Add(mode);
  var content=new Panel {Dock=DockStyle.Fill};grid.Controls.Add(content);
  body.Dock=DockStyle.Fill;body.Font=new Font("Segoe UI",13,FontStyle.Bold);body.Text="Зареждане…";body.TextAlign=ContentAlignment.MiddleLeft;content.Controls.Add(body);
  photo.Dock=DockStyle.Fill;photo.SizeMode=PictureBoxSizeMode.Zoom;photo.Visible=false;content.Controls.Add(photo);
  stamp.Dock=DockStyle.Fill;stamp.ForeColor=Color.Salmon;grid.Controls.Add(stamp);
  var row=new FlowLayoutPanel {Dock=DockStyle.Fill};grid.Controls.Add(row);
  refresh.Text="Обнови";refresh.AutoSize=true;row.Controls.Add(refresh);
  link.Text="Източник";link.AutoSize=true;link.Visible=false;row.Controls.Add(link);
  top.Text="Отгоре";top.Checked=state.top;top.AutoSize=true;top.ForeColor=Color.White;row.Controls.Add(top);
  top.CheckedChanged+=(s,e)=>{TopMost=top.Checked;WidgetHost.Current.Save();};
  mode.SelectedIndexChanged+=async(s,e)=>{generation++;WidgetHost.Current.Save();await UpdateWidget();};
  refresh.Click+=async(s,e)=>await UpdateWidget();
  link.Click+=(s,e)=>{if(!String.IsNullOrEmpty(sourceUrl))Process.Start(new ProcessStartInfo(sourceUrl){UseShellExecute=true});};
  Shown+=async(s,e)=>await UpdateWidget();ResizeEnd+=(s,e)=>WidgetHost.Current.Save();
  timer.Interval=900000;timer.Tick+=async(s,e)=>await UpdateWidget();timer.Start();
  FormClosed+=(s,e)=>{timer.Stop();timer.Dispose();if(photo.Image!=null)photo.Image.Dispose();};
 }
 public WidgetState State(){return new WidgetState {mode=mode.SelectedIndex==1?"fact":mode.SelectedIndex==2?"photo":"auto",x=Left,y=Top,width=Width,height=Height,top=TopMost};}
 async Task UpdateWidget(){
  if(loading)return;loading=true;int version=generation;int selected=mode.SelectedIndex;
  try{
   ServicePointManager.SecurityProtocol=SecurityProtocolType.Tls12;
   var feedTask=Http.GetStringAsync(Root+"widget-feed.json");
   Task<string> dataTask=selected==0?Http.GetStringAsync(Root+"data.json"):Task.FromResult("");
   var feed=await feedTask;string data="";try{data=await dataTask;}catch(Exception){}
   if(version!=generation)return;
   var f=json.Deserialize<Feed>(feed);if(f==null||f.facts.Count==0||f.gallery.Count==0)return;
   photo.Visible=false;body.Visible=true;link.Visible=false;sourceUrl=null;
   if(selected==2){
    var p=f.gallery[Day()%f.gallery.Count];var bytes=await Http.GetByteArrayAsync(Root+p.path);
    if(version!=generation)return;
    using(var ms=new MemoryStream(bytes))using(var img=Image.FromStream(ms)){var old=photo.Image;photo.Image=new Bitmap(img);if(old!=null)old.Dispose();}
    body.Text=p.title;body.Visible=false;photo.Visible=true;stamp.Text="Снимка на деня · "+p.title;
   }else{
    RadarData d=String.IsNullOrEmpty(data)?null:json.Deserialize<RadarData>(data);var m=d==null?null:d.match;
    DateTimeOffset kick;bool home=selected==0&&m!=null&&!m.postponed&&DateTimeOffset.TryParse(m.kick,out kick)&&kick>DateTimeOffset.Now&&(m.home??"").Contains("ЦСКА")&&(m.venue??"").Contains("Българска армия");
    if(home){
     int cap=((m.comp??"").Contains("Лига на конференциите")||(m.comp??"").Contains("Лига Европа")||(m.comp??"").Contains("Шампионска лига"))?f.capacity.uefa:f.capacity.league;
     body.Text=m.home+" – "+m.away+"\n"+(d.estSold>0?"Оценка билети: "+Math.Min(100,(int)Math.Round(d.estSold*100.0/cap))+"%":"Няма обявена бройка билети");
     stamp.Text="Домакинство · "+DateTime.Now.ToString("HH:mm");
    }else{
     var fact=f.facts[Day()%f.facts.Count];body.Text=fact.text;sourceUrl=fact.source;link.Visible=true;
     stamp.Text="Факт на деня · "+DateTime.Now.ToString("HH:mm");
    }
   }
  }catch(Exception){stamp.Text="Няма връзка с актуалните данни";}
  finally{loading=false;}
  if(version!=generation&&!IsDisposed)await UpdateWidget();
 }
}
