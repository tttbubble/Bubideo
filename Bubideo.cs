using System;
using System.IO;
using System.Windows.Forms;
using System.Diagnostics;
using System.Drawing;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.Web.WebView2.WinForms;
using Microsoft.Web.WebView2.Core;
class Bubideo: Form {
 WebView2 web=new WebView2();
 Process server;
 string main,priv;
 bool test;
 string home=AppDomain.CurrentDomain.BaseDirectory;
 [System.Runtime.InteropServices.DllImport("user32.dll")] static extern bool SetProcessDPIAware();

 [System.Runtime.InteropServices.DllImport("dwmapi.dll")] static extern int DwmSetWindowAttribute(IntPtr hwnd,int attr,ref int value,int len);
 protected override void OnHandleCreated(EventArgs e){base.OnHandleCreated(e);int dark=1,color=0x1D110B,round=2;DwmSetWindowAttribute(Handle,20,ref dark,4);DwmSetWindowAttribute(Handle,35,ref color,4);DwmSetWindowAttribute(Handle,33,ref round,4);}
 // 交给 Windows Shell 解析完整路径，避免 /select, 在带空格、逗号的路径上出现歧义。
 [System.Runtime.InteropServices.DllImport("shell32.dll",CharSet=System.Runtime.InteropServices.CharSet.Unicode,ExactSpelling=true)]
 static extern int SHParseDisplayName(string name,IntPtr ctx,out IntPtr item,uint flags,IntPtr attrs);
 [System.Runtime.InteropServices.DllImport("shell32.dll",ExactSpelling=true)]
 static extern int SHOpenFolderAndSelectItems(IntPtr item,uint count,IntPtr children,uint flags);
 static int Locate(string file){
  if(!Path.IsPathRooted(file)||!File.Exists(file))return 2;
  Application.OleRequired();
  IntPtr item=IntPtr.Zero;
  try{
   if(SHParseDisplayName(file,IntPtr.Zero,out item,0,IntPtr.Zero)==0&&item!=IntPtr.Zero&&
      SHOpenFolderAndSelectItems(item,0,IntPtr.Zero,0)==0)return 0;
  }finally{if(item!=IntPtr.Zero)System.Runtime.InteropServices.Marshal.FreeCoTaskMem(item);}
  return 1;
 }
 [STAThread] static void Main(string[] args){
 if(args.Length==2&&args[0]=="--locate"){Environment.ExitCode=Locate(args[1]);return;}
 SetProcessDPIAware();Application.EnableVisualStyles();
 bool created;
 using(var guard=new Mutex(true,@"Local\BubideoApp20_"+AppDomain.CurrentDomain.BaseDirectory.ToLowerInvariant().GetHashCode(),out created)){
 if(!created){MessageBox.Show("Bubideo 已经打开，请切回原窗口。");return;}
 Application.Run(new Bubideo(args.Length==1&&args[0]=="--check"));
 }}
 public Bubideo(bool testing){
 test=testing;Text="Bubideo  "+ReleaseIdentity.Version;Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);BackColor=Color.FromArgb(12,18,24);Size=new Size(1380,900);MinimumSize=new Size(900,600);StartPosition=FormStartPosition.CenterScreen;
 web.Dock=DockStyle.Fill;web.DefaultBackgroundColor=BackColor;Controls.Add(web);Shown+=Start;
 FormClosed+=delegate{if(server!=null&&!server.HasExited)server.Kill();};
 }
 async void Start(object sender,EventArgs e){
 try{
 var info=new ProcessStartInfo(Path.Combine(home,@"resources\node.exe"),@"resources\start.mjs --test --desktop"){WorkingDirectory=home,UseShellExecute=false,CreateNoWindow=true,RedirectStandardOutput=true,RedirectStandardError=true};
 server=Process.Start(info);server.BeginErrorReadLine();
 // 启动协议固定读取两条本地地址。诊断信息只能写入 stderr，不能占用这两行。
 for(int i=0;i<2;i++){string line=await server.StandardOutput.ReadLineAsync();if(line==null)throw new Exception("本地服务启动失败，请确认程序完整解压，library 目录可写。");if(line.StartsWith("private:"))priv=line.Substring(8);else main=line;}
 var env=await CoreWebView2Environment.CreateAsync(null,Path.Combine(home,@"library\WebView"));
 await web.EnsureCoreWebView2Async(env);
 var core=web.CoreWebView2;core.Settings.AreDevToolsEnabled=false;core.Settings.AreDefaultContextMenusEnabled=false;
 core.NavigationStarting+=(o,a)=>{if(a.Uri!=main&&a.Uri!=priv)a.Cancel=true;};
 core.NewWindowRequested+=(o,a)=>{a.Handled=true;if(a.Uri=="https://www.themoviedb.org/settings/api")Process.Start(a.Uri);};
 core.WebMessageReceived+=(o,a)=>{if((a.Source==main||a.Source==priv)&&a.TryGetWebMessageAsString()=="upgrade"){BeginInvoke(new Action(Close));return;}if((a.Source==main||a.Source==priv)&&a.TryGetWebMessageAsString()=="folder"){
 using(var dlg=new FolderBrowserDialog()){dlg.Description="选择影片文件夹";dlg.ShowNewFolderButton=false;if(dlg.ShowDialog(this)==DialogResult.OK)core.PostWebMessageAsString(dlg.SelectedPath);}}};
 core.ContainsFullScreenElementChanged+=delegate{if(core.ContainsFullScreenElement){FormBorderStyle=FormBorderStyle.None;WindowState=FormWindowState.Maximized;}else{FormBorderStyle=FormBorderStyle.Sizable;WindowState=FormWindowState.Normal;}};
 core.Navigate(main);
 if(test){
 await Task.Delay(1800);
 string result=await core.ExecuteScriptAsync("document.querySelector('[data-a=add]').click()");await Task.Delay(350);result+=await core.ExecuteScriptAsync("!!document.querySelector('[data-a=pickdir]')");await core.ExecuteScriptAsync("document.querySelector('dialog').close()");result+=await core.ExecuteScriptAsync("document.querySelector('[data-k=private]').click();document.title");
 await Task.Delay(1300);result+=await core.ExecuteScriptAsync("document.querySelector('[data-a=add]').click();");await Task.Delay(300);result+=await core.ExecuteScriptAsync("[!!document.querySelector('[data-a=pickdir]'),document.querySelector('h1').textContent]");
 File.WriteAllText(Path.Combine(home,"test.txt"),result);Close();}
 }catch(Exception ex){if(test)File.WriteAllText(Path.Combine(home,"test.txt"),ex.ToString());else MessageBox.Show("请检查 Microsoft Edge WebView2 Runtime 和文件夹写入权限。\n"+ex.Message,"Bubideo");Close();}
 }
}




