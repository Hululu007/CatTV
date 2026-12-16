using System.Security.Cryptography;
using System.Text;

using System;
using System.IO;
using System.Linq;
using System.Drawing;
using System.Windows.Forms;
using Microsoft.Web.WebView2.WinForms;
using Microsoft.Web.WebView2.Core;
class CatTV:Form {
 [System.Runtime.InteropServices.DllImport("user32.dll")]
 static extern bool ReleaseCapture();
 [System.Runtime.InteropServices.DllImport("user32.dll")]
 static extern IntPtr SendMessage(IntPtr wnd,int msg,IntPtr hit,IntPtr point);
 bool cinemaMode;
 string[] videoMenu=new string[0];
 int introSeconds,outroSeconds;
 Rectangle beforeMini;
 Size beforeMinimum;
 bool compact,priorPin,resetAfterFull;
 FormWindowState beforeState;
 void CompactMode(){
 if(cinemaMode)return;
 if(!compact){
 beforeState=WindowState;
 if(WindowState!=FormWindowState.Normal)WindowState=FormWindowState.Normal;
 beforeMini=Bounds;beforeMinimum=MinimumSize;priorPin=TopMost;
 var area=Screen.FromControl(this).WorkingArea;
 MinimumSize=new Size(400,240);Bounds=new Rectangle(area.Right-536,area.Bottom-326,516,306);TopMost=true;
 }else{TopMost=priorPin;MinimumSize=beforeMinimum;Bounds=beforeMini;WindowState=beforeState;}
 compact=!compact;
 }

 void WindowAction(string action){
  if(action=="min"){WindowState=FormWindowState.Minimized;return;}
  if(cinemaMode)return;
  if(action=="close"){Close();return;}
  if(action=="max"){
   var screen=Screen.FromControl(this);
   MaximizedBounds=new Rectangle(Point.Empty,screen.WorkingArea.Size);
   WindowState=WindowState==FormWindowState.Maximized?FormWindowState.Normal:FormWindowState.Maximized;
   return;
  }
  int hit;
  if(!int.TryParse(action,out hit)||!(hit==2||hit>=10&&hit<=17))return;
  var pt=Cursor.Position;
  if(WindowState==FormWindowState.Maximized){
   if(hit!=2)return;
   double ratio=(double)(pt.X-Left)/Width;
   WindowState=FormWindowState.Normal;
   Location=new Point(pt.X-(int)(Width*ratio),pt.Y-22);
  }
  ReleaseCapture();
  SendMessage(Handle,0x00A1,(IntPtr)hit,(IntPtr)((pt.X&65535)|(pt.Y<<16)));
 }
 NativeVideo internalVideo;
 readonly System.Threading.SemaphoreSlim progressLock=new System.Threading.SemaphoreSlim(1,1);
 int pendingWrites;
 Catalog catalog=new Catalog();
 WebView2 view=new WebView2();
 [System.Runtime.InteropServices.DllImport("user32.dll")]static extern bool SetForegroundWindow(IntPtr h);
 [System.Runtime.InteropServices.DllImport("user32.dll")]static extern bool IsIconic(IntPtr h);
 [System.Runtime.InteropServices.DllImport("user32.dll")]static extern bool ShowWindowAsync(IntPtr h,int cmd);
 [STAThread] static void Main(){
 bool first;
 using(var instance=new System.Threading.Mutex(true,@"Local\CatTV.Windows.Desktop",out first)){
 if(!first){
 var self=System.Diagnostics.Process.GetCurrentProcess();
 foreach(var other in System.Diagnostics.Process.GetProcessesByName(self.ProcessName)){
 try{
 if(other.Id!=self.Id&&other.MainWindowHandle!=IntPtr.Zero&&other.MainModule.FileName==Application.ExecutablePath){
 if(IsIconic(other.MainWindowHandle))ShowWindowAsync(other.MainWindowHandle,9);
 SetForegroundWindow(other.MainWindowHandle);return;}
 }catch(Exception){}
 }
 return;
 }
 Application.EnableVisualStyles();Application.Run(new CatTV());
 }
 }
 CatTV(){
 FormBorderStyle=FormBorderStyle.None;BackColor=Color.FromArgb(12,16,22);view.DefaultBackgroundColor=BackColor;
 Text="CatTV";Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
 Size=new Size(1310,870);MinimumSize=new Size(780,560);StartPosition=FormStartPosition.CenterScreen;
 view.Dock=DockStyle.Fill;Controls.Add(view);Shown+=Init;FormClosed+=(o,a)=>catalog.Close();
 }
 async void Init(object sender,EventArgs e){
 try{
 var dir=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"CatTV.Windows");
 var env=await CoreWebView2Environment.CreateAsync(null,dir);
 await view.EnsureCoreWebView2Async(env);
 var web=view.CoreWebView2;
 Resize+=(o,a)=>{if(!IsDisposed&&WindowState!=FormWindowState.Minimized)web.PostWebMessageAsString(WindowState==FormWindowState.Maximized?"frame:max":"frame:normal");};
 var url=new Uri(Path.Combine(Application.StartupPath,"index.html")).AbsoluteUri;
 web.NavigationStarting+=(o,a)=>{a.Cancel=a.Uri!=url;};
 web.NewWindowRequested+=(o,a)=>a.Handled=true;
 web.ContainsFullScreenElementChanged+=(o,a)=>{
  cinemaMode=web.ContainsFullScreenElement;
  var screen=Screen.FromControl(this);
  if(cinemaMode){
   prior=WindowState;WindowState=FormWindowState.Normal;
   MaximizedBounds=new Rectangle(Point.Empty,screen.Bounds.Size);WindowState=FormWindowState.Maximized;
  }else{
   WindowState=FormWindowState.Normal;MaximizedBounds=new Rectangle(Point.Empty,screen.WorkingArea.Size);WindowState=prior;
   if(resetAfterFull){resetAfterFull=false;if(compact)CompactMode();TopMost=false;}
  }
 };
 var prefFile=Path.Combine(dir,"media-settings.dat");
 await web.AddScriptToExecuteOnDocumentCreatedAsync("if(window===top) window.catNativeSettings=true");

 web.WebMessageReceived+=async (o,a)=>{
 if(a.Source!=url)return;
 var msg=a.TryGetWebMessageAsString();
 if(msg.StartsWith("preferences:export:")){
 try{
 using(var file=new SaveFileDialog{Filter="CatTV 偏好|*.json",FileName="CatTV-preferences.json",DefaultExt="json"}){
 if(file.ShowDialog(this)==DialogResult.OK){
 File.WriteAllText(file.FileName,msg.Substring("preferences:export:".Length),new UTF8Encoding(false));
 web.PostWebMessageAsString("preferences:result:已导出偏好");}
 }
 }catch(Exception){web.PostWebMessageAsString("preferences:result:文件写入失败");}
 return;}
 if(msg.StartsWith("play:menu:")){
 videoMenu=msg.Substring(10).Split(new[]{'\n'},StringSplitOptions.RemoveEmptyEntries).Take(2000).ToArray();return;}
 if(msg=="play:mini"){CompactMode();return;}
 if(msg=="play:pin"){TopMost=!TopMost;return;}
 if(msg=="play:reset"){if(compact&&cinemaMode)resetAfterFull=true;else if(compact)CompactMode();TopMost=false;return;}
 if(msg.StartsWith("play:skip:")){
 var parts=msg.Split(':');int startSkip,endSkip;
 if(parts.Length==4&&int.TryParse(parts[2],out startSkip)&&int.TryParse(parts[3],out endSkip)){
 introSeconds=Math.Min(600,Math.Max(0,startSkip));outroSeconds=Math.Min(600,Math.Max(0,endSkip));}
 return;}
 if(msg.StartsWith("video:open:")){
 var f=msg.Split(new[]{':'},8);
 int seq;
 if(f.Length!=8||!int.TryParse(f[2],out seq))return;
 try{
 if(internalVideo!=null)internalVideo.End("back");
 var culture=System.Globalization.CultureInfo.InvariantCulture;
 internalVideo=new NativeVideo(this,f[7],double.Parse(f[4],culture),double.Parse(f[5],culture),double.Parse(f[6],culture),f[3]=="1",(reason,pos,duration)=>{
 if(reason!="time"){internalVideo=null;if(WindowState!=FormWindowState.Minimized&&ContainsFocus)view.Focus();}
 if(!IsDisposed)web.PostWebMessageAsString("video:"+seq+":"+reason+":"+pos.ToString(culture)+":"+duration.ToString(culture));
 });
 internalVideo.MenuRows=videoMenu;videoMenu=new string[0];
 internalVideo.SkipIntro=introSeconds;internalVideo.SkipOutro=outroSeconds;
 introSeconds=outroSeconds=0;
 }catch(Exception){web.PostWebMessageAsString("video:"+seq+":error:0:0");}
 return;}
 if(msg=="video:close"){if(internalVideo!=null)internalVideo.End("back");return;}

 if(msg=="backup:select:phone"||msg=="backup:select:tv"){
 bool phone=msg.EndsWith(":phone");
 using(var pick=new OpenFileDialog{Title=phone?"选择自动读取的手机备份":"选择自动读取的 TV 备份副本",Filter=phone?"手机备份|*.json":"TV 数据库副本|*.db;*.sqlite;*.bak|全部文件|*.*"}){
 if(pick.ShowDialog(this)==DialogResult.OK)web.PostWebMessageAsString("backup:selected:"+(phone?"phone:":"tv:")+pick.FileName);}
 return;}
 if(msg=="backup:import"){
 using(var pick=new OpenFileDialog{Title="选择 CatTV 手机或 TV 备份",Filter="CatTV 备份|*.json;*.db;*.sqlite;*.bak|全部文件|*.*"}){
 if(pick.ShowDialog(this)==DialogResult.OK)web.PostWebMessageAsString("backup:path:"+pick.FileName);}
 return;}
 if(msg=="update:show"){
 var root=Path.Combine(dir,"Updates");
 if(Directory.Exists(root))System.Diagnostics.Process.Start("explorer.exe","\""+root+"\"");
 return;}
 if(msg=="desktop:mpv"){
 using(var dialog=new OpenFileDialog{Title="选择已安装的 mpv.exe",Filter="MPV|mpv.exe"}){
 if(dialog.ShowDialog(this)==DialogResult.OK&&String.Equals(Path.GetFileName(dialog.FileName),"mpv.exe",StringComparison.OrdinalIgnoreCase)){
 File.WriteAllText(Path.Combine(dir,"mpv.path"),dialog.FileName);web.PostWebMessageAsString("desktop:mpv-ready");
 }}
 return;}
 if(msg.StartsWith("desktop:play:")){
 try{
 var fields=msg.Split(new[]{':'},4);
 var exe=File.ReadAllText(Path.Combine(dir,"mpv.path"));
 int position;Uri uri;
 if(!File.Exists(exe)||!String.Equals(Path.GetFileName(exe),"mpv.exe",StringComparison.OrdinalIgnoreCase)||!Int32.TryParse(fields[2],out position)||position<0||!Uri.TryCreate(fields[3],UriKind.Absolute,out uri))throw new Exception();
 var target=uri.AbsoluteUri;
 if(uri.IsFile){
 if(uri.IsUnc||!File.Exists(uri.LocalPath))throw new Exception();
 target=uri.LocalPath;
 }else if(uri.Scheme!="http"&&uri.Scheme!="https")throw new Exception();
 if(target.Contains("\"")||target.EndsWith("\\"))throw new Exception();
 System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo(exe,"--no-config --hwdec=auto-safe --start="+position+" -- \""+target+"\""){UseShellExecute=false,WorkingDirectory=Path.GetDirectoryName(exe)});
 }catch(Exception){web.PostWebMessageAsString("desktop:externalError");}
 return;}
 if(msg.StartsWith("relay:")){
 bool pending=msg.StartsWith("relay:save:");
 if(pending)pendingWrites++;
 await progressLock.WaitAsync();
 try{
 var config=Path.Combine(dir,"relay.path");
 var device=Path.Combine(dir,"relay.id");
 if(msg=="relay:off"){if(File.Exists(config))File.Delete(config);web.PostWebMessageAsString("relay:off");return;}
 if(msg=="relay:choose"){
 using(var picker=new FolderBrowserDialog{Description="选择专门用于 CatTV 观看进度的同步文件夹"}){
 if(picker.ShowDialog(this)!=DialogResult.OK)return;
 File.WriteAllText(config,picker.SelectedPath);
 }}
 if(!File.Exists(config)){web.PostWebMessageAsString("relay:off");return;}
 if(!File.Exists(device))File.WriteAllText(device,Guid.NewGuid().ToString("N"));
 var root=File.ReadAllText(config);
 string scope;
 using(var sha=SHA256.Create())scope=BitConverter.ToString(sha.ComputeHash(Encoding.UTF8.GetBytes(Path.GetFullPath(root).TrimEnd('\\').ToUpperInvariant()))).Replace("-","");
 if(!pending)web.PostWebMessageAsString("relay:scope:"+scope);
 var own=Path.Combine(root,"CatTV-progress-"+Guid.ParseExact(File.ReadAllText(device),"N").ToString("N")+".json");
 bool writing=pending;
 var prefix="relay:save:"+scope+":";
 if(writing&&!msg.StartsWith(prefix,StringComparison.Ordinal))return;
 string result=await System.Threading.Tasks.Task.Run(()=>{
 if(writing){
 var body=msg.Substring(prefix.Length);if(Encoding.UTF8.GetByteCount(body)>=400000)throw new Exception();
 string temp=own+"."+Guid.NewGuid().ToString("N");
 try{File.WriteAllText(temp,body);if(File.Exists(own))File.Replace(temp,own,null);else File.Move(temp,own);}
 finally{if(File.Exists(temp))File.Delete(temp);}
 return "relay:saved";
 }
 var records=new System.Collections.Generic.List<string>();
 foreach(var file in Directory.EnumerateFiles(root,"CatTV-progress-*.json").Where(f=>!String.Equals(f,own,StringComparison.OrdinalIgnoreCase)).Take(12)){
 try{
 var info=new FileInfo(file);
 if(info.Length<=0||info.Length>=400000||(info.Attributes&FileAttributes.ReparsePoint)!=0)continue;
 records.Add(Convert.ToBase64String(File.ReadAllBytes(file)));
 }catch(IOException){}catch(UnauthorizedAccessException){}
 }
 return "relay:data:"+String.Join(",",records);
 });
 if(!IsDisposed)web.PostWebMessageAsString(result);
 }catch(Exception){if(!IsDisposed)web.PostWebMessageAsString("relay:error");}
 finally{progressLock.Release();if(pending)pendingWrites--;}
 return;}

 if(msg=="prefs:get"||msg.StartsWith("prefs:set:")){
 try{
 if(msg=="prefs:get"){
 var buf=File.Exists(prefFile)?ProtectedData.Unprotect(File.ReadAllBytes(prefFile),null,DataProtectionScope.CurrentUser):null;
 web.PostWebMessageAsString("prefs:data:"+(buf==null?"null":Encoding.UTF8.GetString(buf)));
 }else{
 var body=msg.Substring(10);
 if(body.Length>65536)throw new Exception();
 var enc=ProtectedData.Protect(Encoding.UTF8.GetBytes(body),null,DataProtectionScope.CurrentUser);
 var tmp=prefFile+"."+Guid.NewGuid().ToString("N");
 try{
 File.WriteAllBytes(tmp,enc);
 if(File.Exists(prefFile))File.Replace(tmp,prefFile,null);else File.Move(tmp,prefFile);
 }finally{if(File.Exists(tmp))File.Delete(tmp);}
 web.PostWebMessageAsString("prefs:saved");
 }
 }catch(Exception){web.PostWebMessageAsString("prefs:error");}
 return;}

 if(msg.StartsWith("frame:")){WindowAction(msg.Substring(6));return;}
  if(msg.StartsWith("catalog:")){
 var parts=msg.Split(':');
 if(parts.Length!=3)return;
 if(parts[1]=="stop"){catalog.Stop(parts[2]);return;}
 int port=0;
 try{port=catalog.Online(parts[2]);}catch(Exception){}
 web.PostWebMessageAsString("catalog:"+parts[2]+":"+port);
 return;}
 if(msg.StartsWith("rpc:")){
 var parts=msg.Split(new[]{':'},3);
 int seq;
 if(parts.Length!=3||!int.TryParse(parts[1],out seq))return;
 string response;
 try{response=await RunWorker(parts[2]);}catch(Exception){response="{\"error\":\"接口超时或运行失败\"}";}
 if(!IsDisposed)web.PostWebMessageAsString("rpc:"+seq+":"+response);
 return;}
if(msg=="pick")BeginInvoke(new Action(()=>{using(var d=new OpenFileDialog{Multiselect=true,Filter="视频文件|*.mp4;*.webm;*.m4v;*.mov;*.mkv;*.ogv"})if(d.ShowDialog(this)==DialogResult.OK)web.PostWebMessageAsString(string.Join("\n",d.FileNames.Select(f=>new Uri(f).AbsoluteUri)));}));
 };
 bool flushed=false,closing=false;
 FormClosing+=async (o,a)=>{
 if(flushed||a.CloseReason!=CloseReason.UserClosing)return;
 a.Cancel=true;
 if(closing)return;
 closing=true;
 if(internalVideo!=null)internalVideo.End("back");
 try{await web.ExecuteScriptAsync("window.dispatchEvent(new Event('cattvflush'));typeof flushMeta==='function' && flushMeta()");}catch(Exception){}
 for(int i=0;i<30&&pendingWrites>0;i++)await System.Threading.Tasks.Task.Delay(50);
 flushed=true;
 if(!IsDisposed)BeginInvoke(new Action(Close));
 };
 web.Navigate(url);
 }catch(Exception ex){System.Diagnostics.Trace.WriteLine(ex.GetType().Name);Close();}
 }
 async System.Threading.Tasks.Task<string> RunWorker(string json){
 var start=new System.Diagnostics.ProcessStartInfo(Path.Combine(Application.StartupPath,@"python\python.exe"),"-B -X utf8 worker.py"){
 WorkingDirectory=Application.StartupPath,UseShellExecute=false,CreateNoWindow=true,RedirectStandardInput=true,RedirectStandardOutput=true,RedirectStandardError=true};
 using(var proc=System.Diagnostics.Process.Start(start)){
 var output=proc.StandardOutput.ReadToEndAsync();
 proc.BeginErrorReadLine();
 var bytes=System.Text.Encoding.UTF8.GetBytes(json);
 await proc.StandardInput.BaseStream.WriteAsync(bytes,0,bytes.Length);
 proc.StandardInput.Close();
 if(!await System.Threading.Tasks.Task.Run(()=>proc.WaitForExit(json.Contains("\"downloadUpdate\"")?600000:25000))){proc.Kill();throw new Exception("接口请求超时");}
 return (await output).Trim();
 }}
 FormWindowState prior;
}


