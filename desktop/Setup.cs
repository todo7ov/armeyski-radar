using System;
using System.Drawing;
using System.IO;
using System.Windows.Forms;
using System.Reflection;
using System.Diagnostics;

public class SetupWindow : Form {
 readonly Button install = new Button();
 readonly Label message = new Label();
 string destination;
 public SetupWindow() {
  Text="Армейски радар — инсталация";
  ClientSize=new Size(460,200); StartPosition=FormStartPosition.CenterScreen;
  FormBorderStyle=FormBorderStyle.FixedDialog; MaximizeBox=false;
  BackColor=Color.FromArgb(26,22,25); ForeColor=Color.White;
  var title=new Label {Text="Армейски радар",Font=new Font("Segoe UI",19,FontStyle.Bold),Location=new Point(24,18),AutoSize=true};
  message.Text="Инсталира приложението и джаджите за този потребител.";
  message.Location=new Point(26,67); message.Size=new Size(410,45);
  install.Text="Инсталирай"; install.Location=new Point(26,130); install.Size=new Size(150,40);
  install.Click+=Install;
  Controls.AddRange(new Control[]{title,message,install});
 }
 void Install(object sender,EventArgs e) {
  if(destination!=null) {Process.Start(destination); Close(); return;}
  try {
   string dir=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Programs","ArmyRadar");
   Directory.CreateDirectory(dir);
   string exe=Path.Combine(dir,"ArmyRadar.exe");
   using(Stream input=Assembly.GetExecutingAssembly().GetManifestResourceStream("ArmyRadar.exe"))
   using(Stream output=File.Create(exe)) {input.CopyTo(output);}
   string menu=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs),"Армейски радар");
   Directory.CreateDirectory(menu);
   Type shellType=Type.GetTypeFromProgID("WScript.Shell");
   dynamic shell=Activator.CreateInstance(shellType);
   foreach(string name in new string[]{"Армейски радар","Армейски джаджи"}) {
    dynamic shortcut=shell.CreateShortcut(Path.Combine(menu,name+".lnk"));
    shortcut.TargetPath=exe; shortcut.WorkingDirectory=dir;
    if(name=="Армейски джаджи") shortcut.Arguments="--widget";
    shortcut.Save();
   }
   destination=exe; message.Text="Готово. Джаджите са достъпни от менюто Старт.";
   install.Text="Отвори"; 
  } catch(Exception ex) {message.Text="Инсталацията не завърши: "+ex.Message;}
 }
 [STAThread] public static void Main() {Application.EnableVisualStyles(); Application.Run(new SetupWindow());}
}