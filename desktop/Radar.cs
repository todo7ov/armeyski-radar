using System;
using System.Drawing;
using System.Windows.Forms;
using System.Net;
using System.Runtime.Serialization;
using System.Runtime.Serialization.Json;
using System.IO;
using System.Diagnostics;

[DataContract] public class RadarData {
 [DataMember] public MatchData match;
 [DataMember] public string forecast;
}
[DataContract] public class MatchData {
 [DataMember] public string home;
 [DataMember] public string away;
 [DataMember] public string comp;
 [DataMember] public string kick;
 [DataMember] public string venue;
 [DataMember] public string summary;
 [DataMember] public bool postponed;
}
public class RadarWindow : Form {
 const string SiteUrl="https://todo7ov.github.io/armeyski-radar/";
 Label match=new Label(), detail=new Label(), state=new Label();
 Button refresh=new Button();
 public RadarWindow(){
 Text="Армейски билетен радар"; Width=720; Height=430; MinimumSize=new Size(500,350);
 BackColor=Color.FromArgb(38,5,12); ForeColor=Color.White; StartPosition=FormStartPosition.CenterScreen;
 var layout=new TableLayoutPanel {Dock=DockStyle.Fill,Padding=new Padding(24),ColumnCount=1,RowCount=5};
 layout.RowStyles.Add(new RowStyle(SizeType.Absolute,42)); layout.RowStyles.Add(new RowStyle(SizeType.Absolute,65));
 layout.RowStyles.Add(new RowStyle(SizeType.Percent,100)); layout.RowStyles.Add(new RowStyle(SizeType.Absolute,36)); layout.RowStyles.Add(new RowStyle(SizeType.Absolute,48));
 Controls.Add(layout);
 var title=new Label {Text="АРМЕЙСКИ БИЛЕТЕН РАДАР",Font=new Font("Segoe UI",15,FontStyle.Bold),Dock=DockStyle.Fill,ForeColor=Color.Salmon};
 match.Font=new Font("Segoe UI",24,FontStyle.Bold); match.Dock=DockStyle.Fill;
 detail.Font=new Font("Segoe UI",13); detail.Dock=DockStyle.Fill;
 state.Font=new Font("Segoe UI",10); state.Dock=DockStyle.Fill;
 layout.Controls.Add(title); layout.Controls.Add(match); layout.Controls.Add(detail); layout.Controls.Add(state);
 var buttons=new FlowLayoutPanel {Dock=DockStyle.Fill};
 refresh.Text="Обнови"; refresh.AutoSize=true; refresh.Click+=async (s,e)=>await LoadData();
 var web=new Button {Text="Отвори сайта",AutoSize=true}; web.Click+=(s,e)=>Process.Start(new ProcessStartInfo(SiteUrl){UseShellExecute=true});
 buttons.Controls.Add(refresh); buttons.Controls.Add(web); layout.Controls.Add(buttons);
 Shown+=async (s,e)=>await LoadData();
 var timer=new System.Windows.Forms.Timer {Interval=60000}; timer.Tick+=async(s,e)=>await LoadData(); timer.Start();
 }
 async System.Threading.Tasks.Task LoadData(){
 refresh.Enabled=false; state.Text="Зареждане…";
 try {
 ServicePointManager.SecurityProtocol=SecurityProtocolType.Tls12;
 using(var client=new WebClient()){
 var bytes=await client.DownloadDataTaskAsync(new Uri(SiteUrl+"data.json?t="+DateTimeOffset.UtcNow.ToUnixTimeSeconds()));
 using(var stream=new MemoryStream(bytes)){
 var d=(RadarData)new DataContractJsonSerializer(typeof(RadarData)).ReadObject(stream);
 if(d.match==null) throw new InvalidDataException();
 match.Text=d.match.home+" – "+d.match.away;
 detail.Text=d.match.comp+"\n"+d.match.venue+"\n"+(d.match.postponed?"Отложен · дата предстои":(d.match.kick??"Дата предстои"))+"\n"+d.match.summary;
 state.Text="Обновено в "+DateTime.Now.ToString("HH:mm");
 }
 }
 } catch(Exception){state.Text="Няма връзка с данните. Опитай отново.";} finally{refresh.Enabled=true;}
 }
 [STAThread] public static void Main(){Application.EnableVisualStyles(); Application.SetCompatibleTextRenderingDefault(false); Application.Run(new RadarWindow());}
}