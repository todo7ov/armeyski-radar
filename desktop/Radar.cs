using System;
using System.Drawing;
using System.Windows.Forms;
using System.Net;
using System.Net.Http;
using System.Web.Script.Serialization;
using System.IO;
using System.Linq;
using System.Threading.Tasks;
using System.Diagnostics;
using System.Collections.Generic;

public class MatchInfo {
 public string home {get;set;} public string away {get;set;} public string comp {get;set;}
 public string venue {get;set;} public string kick {get;set;} public string summary {get;set;}
 public bool postponed {get;set;}
}
public class Fixture {
 public string d {get;set;} public string ha {get;set;} public string opp {get;set;}
 public string venue {get;set;} public int? attendance {get;set;}
}
public class RadarData {
 public MatchInfo match {get;set;} public int estSold {get;set;}
 public List<Fixture> fixtures {get;set;}
}
public class Fact {public string text {get;set;} public string source {get;set;}}
public class Photo {public string path {get;set;} public string title {get;set;}}
public class Capacity {public int league {get;set;} public int uefa {get;set;}}
public class Feed {public List<Fact> facts {get;set;} public List<Photo> gallery {get;set;} public Capacity capacity {get;set;}}
public class RadarWindow : Form {
 const string RootUrl="https://todo7ov.github.io/armeyski-radar/";
 static readonly HttpClient Http=new HttpClient {Timeout=TimeSpan.FromSeconds(20)};
 readonly JavaScriptSerializer json=new JavaScriptSerializer();
 readonly Label matchTitle=new Label(), matchDetail=new Label(), occupancy=new Label(), factText=new Label(), photoTitle=new Label(), status=new Label();
 readonly ProgressBar bar=new ProgressBar();
 readonly PictureBox picture=new PictureBox();
 readonly Button refresh=new Button(), prev=new Button(), next=new Button(), source=new Button();
 readonly System.Windows.Forms.Timer timer=new System.Windows.Forms.Timer();
 RadarData data; Feed feed; int photoIndex, factIndex; bool loading;
 public RadarWindow(){
 Text="Армейски билетен радар"; Width=850; Height=580; MinimumSize=new Size(570,420);
 BackColor=Color.FromArgb(37,6,14); ForeColor=Color.White; StartPosition=FormStartPosition.CenterScreen;
 var root=new TableLayoutPanel {Dock=DockStyle.Fill,Padding=new Padding(18),ColumnCount=1,RowCount=3};
 root.RowStyles.Add(new RowStyle(SizeType.Absolute,48));root.RowStyles.Add(new RowStyle(SizeType.Percent,100));root.RowStyles.Add(new RowStyle(SizeType.Absolute,40)); Controls.Add(root);
 root.Controls.Add(new Label {Text="АРМЕЙСКИ РАДАР",Font=new Font("Segoe UI",18,FontStyle.Bold),ForeColor=Color.Salmon,Dock=DockStyle.Fill});
 var tabs=new TabControl {Dock=DockStyle.Fill};root.Controls.Add(tabs);
 var matchPage=Page(tabs,"Мач"); var matchBox=Stack(matchPage);
 Configure(matchTitle,23,FontStyle.Bold);Configure(matchDetail,14,FontStyle.Regular);Configure(occupancy,15,FontStyle.Bold);
 matchBox.Controls.Add(matchTitle);matchBox.Controls.Add(matchDetail);matchBox.Controls.Add(occupancy);
 bar.Width=420;bar.Height=18;matchBox.Controls.Add(bar);
 var factPage=Page(tabs,"Факт на деня");var factBox=Stack(factPage);Configure(factText,18,FontStyle.Bold);factBox.Controls.Add(factText);
 source.Text="Прочети източника";source.AutoSize=true;source.Click+=(s,e)=>{if(feed!=null&&feed.facts.Count>0)Process.Start(new ProcessStartInfo(feed.facts[factIndex].source){UseShellExecute=true});};factBox.Controls.Add(source);
 var galleryPage=Page(tabs,"Галерия");var gallery=new TableLayoutPanel {Dock=DockStyle.Fill,ColumnCount=1,RowCount=2,Padding=new Padding(8)};
 gallery.RowStyles.Add(new RowStyle(SizeType.Percent,100));gallery.RowStyles.Add(new RowStyle(SizeType.Absolute,42));galleryPage.Controls.Add(gallery);
 picture.Dock=DockStyle.Fill;picture.SizeMode=PictureBoxSizeMode.Zoom;picture.BackColor=Color.FromArgb(28,4,10);gallery.Controls.Add(picture);
 var controls=new FlowLayoutPanel {Dock=DockStyle.Fill};prev.Text="‹";next.Text="›";photoTitle.AutoSize=true;photoTitle.Padding=new Padding(8);controls.Controls.Add(prev);controls.Controls.Add(photoTitle);controls.Controls.Add(next);gallery.Controls.Add(controls);
 prev.Click+=async(s,e)=>await ShowPhoto(-1);next.Click+=async(s,e)=>await ShowPhoto(1);
 var bottom=new FlowLayoutPanel {Dock=DockStyle.Fill};refresh.Text="Обнови";refresh.AutoSize=true;refresh.Click+=async(s,e)=>await LoadData();status.AutoSize=true;status.Padding=new Padding(8);bottom.Controls.Add(refresh);var widget=new Button {Text="Отвори джаджа",AutoSize=true};widget.Click+=(s,e)=>WidgetHost.Current.Open("auto");bottom.Controls.Add(widget);bottom.Controls.Add(status);root.Controls.Add(bottom);
 Shown+=async(s,e)=>await LoadData();timer.Interval=900000;timer.Tick+=async(s,e)=>await LoadData();timer.Start();
 }
 static TabPage Page(TabControl tabs,string name){var p=new TabPage(name){BackColor=Color.FromArgb(55,10,20),ForeColor=Color.White};tabs.TabPages.Add(p);return p;}
 static FlowLayoutPanel Stack(TabPage p){var b=new FlowLayoutPanel {Dock=DockStyle.Fill,FlowDirection=FlowDirection.TopDown,WrapContents=false,AutoScroll=true,Padding=new Padding(20)};p.Controls.Add(b);return b;}
 static void Configure(Label l,int size,FontStyle style){l.Font=new Font("Segoe UI",size,style);l.AutoSize=true;l.MaximumSize=new Size(650,0);l.Margin=new Padding(0,8,0,14);}
 static int Day(){return (int)(DateTime.UtcNow.Date-new DateTime(1970,1,1)).TotalDays;}
 async Task LoadData(){
 if(loading)return;loading=true;refresh.Enabled=false;status.Text="Зареждане…";
 try {
 ServicePointManager.SecurityProtocol=SecurityProtocolType.Tls12;
 var d=Http.GetStringAsync(RootUrl+"data.json?t="+DateTimeOffset.UtcNow.ToUnixTimeSeconds());
 var f=Http.GetStringAsync(RootUrl+"widget-feed.json?t="+DateTimeOffset.UtcNow.ToUnixTimeSeconds());
 await Task.WhenAll(d,f);data=json.Deserialize<RadarData>(d.Result);feed=json.Deserialize<Feed>(f.Result);
 var m=data.match;matchTitle.Text=m.home+" – "+m.away;
 matchDetail.Text=m.comp+"\n"+m.venue+"\n"+(m.postponed?"Отложен · дата предстои":(m.kick??"Дата предстои"))+"\n"+m.summary;
 DateTimeOffset kick; bool home=!m.postponed && DateTimeOffset.TryParse(m.kick,out kick) && kick>DateTimeOffset.Now && m.home.Contains("ЦСКА") && (m.venue??"").Contains("Българска армия");
 int cap=((m.comp??"").Contains("Лига на конференциите")||(m.comp??"").Contains("Лига Европа")||(m.comp??"").Contains("Шампионска лига"))?feed.capacity.uefa:feed.capacity.league;
 int sold=home?Math.Max(0,data.estSold):0;
 bar.Visible=home&&sold>0;bar.Value=0;if(sold>0)bar.Value=Math.Min(100,(int)Math.Round(sold*100.0/cap));
 occupancy.Text=home?(sold>0?"Оценка продадени билети · "+bar.Value+"% ("+sold+" / "+cap+")":"Домакинство · няма бройка билети"):"Няма домакинство с данни за запълване.";
 factIndex=Day()%feed.facts.Count;factText.Text=feed.facts[factIndex].text;
 photoIndex=Day()%feed.gallery.Count;await ShowPhoto(0);
 status.Text="Обновено "+DateTime.Now.ToString("HH:mm");
 }catch(Exception){status.Text="Няма връзка с данните.";}finally{loading=false;refresh.Enabled=true;}
 }
 async Task ShowPhoto(int step){
 if(feed==null||feed.gallery.Count==0)return;
 photoIndex=(photoIndex+step+feed.gallery.Count)%feed.gallery.Count;
 int requested=photoIndex;var p=feed.gallery[requested];photoTitle.Text=p.title;
 try{var bytes=await Http.GetByteArrayAsync(RootUrl+p.path);
 if(requested!=photoIndex)return;
 using(var stream=new MemoryStream(bytes))using(var img=Image.FromStream(stream)){
 var old=picture.Image;picture.Image=new Bitmap(img);if(old!=null)old.Dispose();
 }}catch(Exception){photoTitle.Text=p.title+" · не се зареди";}
 }
 [STAThread] public static void Main(string[] args){Application.EnableVisualStyles();Application.SetCompatibleTextRenderingDefault(false);Application.Run(new WidgetHost(args));}
}
