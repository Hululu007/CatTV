using System;
using System.IO;
using System.Windows.Forms;
using System.Drawing;
using System.Text;
using System.Runtime.InteropServices;
using System.Globalization;
using System.Threading.Tasks;

sealed class NativeVideo : Panel {
 const string Dll="libmpv-2.dll";
 [DllImport(Dll)] static extern IntPtr mpv_create();
 [DllImport(Dll)] static extern int mpv_initialize(IntPtr c);
 [DllImport(Dll)] static extern int mpv_set_option_string(IntPtr c,string key,string value);
 [DllImport(Dll)] static extern int mpv_command_async(IntPtr c,ulong id,IntPtr[] args);
 [DllImport(Dll)] static extern int mpv_get_property(IntPtr c,string key,int format,out double value);
 [DllImport(Dll,EntryPoint="mpv_get_property")] static extern int GetFlag(IntPtr c,string key,int format,out int value);
 [DllImport(Dll)] static extern IntPtr mpv_wait_event(IntPtr c,double timeout);
 [DllImport(Dll)] static extern void mpv_terminate_destroy(IntPtr c);
 [StructLayout(LayoutKind.Sequential)]struct Ev { public int id,error; public ulong reply; public IntPtr data; }
 IntPtr core;
 readonly Panel screen=new Panel{Dock=DockStyle.Fill,BackColor=Color.Black};
 readonly Timer tick=new Timer{Interval=250};
 readonly TrackBar seek=new TrackBar{Dock=DockStyle.Top,Height=22,AutoSize=false,TickStyle=TickStyle.None,Maximum=10000};
 readonly Label clock=new Label{Width=112,Height=35,TextAlign=ContentAlignment.MiddleCenter,Text="正在缓冲…"};
 readonly Action<string,double,double> notify;
 readonly FlowLayoutPanel tools=new FlowLayoutPanel{Dock=DockStyle.Fill,WrapContents=false,Padding=new Padding(5)};
 readonly Form host;
 Button play,volume,speed;
 public string[] MenuRows=new string[0];
 readonly Panel drawer=new Panel{Dock=DockStyle.Right,Width=260,Visible=false,BackColor=Color.FromArgb(25,27,34)};
 bool small;
 Size prevMin;Rectangle prevRect;bool wasPinned;
 void Mini(){
 if(full)Fullscreen();
 if(!small){
 prevRect=host.Bounds;prevMin=host.MinimumSize;wasPinned=host.TopMost;
 var area=Screen.FromControl(host).WorkingArea;
 host.MinimumSize=new Size(410,255);host.Bounds=new Rectangle(area.Right-562,area.Bottom-348,542,328);host.TopMost=true;drawer.Hide();
 }else{host.MinimumSize=prevMin;host.Bounds=prevRect;host.TopMost=wasPinned;}
 small=!small;
 }
 void MenuPanel(){
 if(drawer.Visible){drawer.Hide();return;}
 if(drawer.Controls.Count==0){
 var list=new ListBox{Dock=DockStyle.Fill,IntegralHeight=false,BorderStyle=BorderStyle.None,ForeColor=Color.White,BackColor=drawer.BackColor};
 list.Items.AddRange(MenuRows);
 list.Click+=(o,e)=>{if(list.SelectedIndex>=0)End("pick-"+list.SelectedIndex);};
 drawer.Controls.Add(list);
 foreach(string name in new[]{"载入字幕","切换字幕","切换音轨","关闭面板"}){
 var b=new Button{Dock=DockStyle.Top,Text=name,Height=39,FlatStyle=FlatStyle.Flat,ForeColor=Color.White};
 b.FlatAppearance.BorderSize=0;b.Click+=(o,e)=>{
 if(name=="关闭面板")drawer.Hide();else if(name=="载入字幕")Subtitles();
 else Cmd("cycle",name=="切换字幕"?"sub":"audio");};
 drawer.Controls.Add(b);
 }
 }
 drawer.Show();Motion();
 }
 public int SkipIntro,SkipOutro;
 bool checkedIntro,ready,closed,full,visibleBar=true;
 double pos,length,rate,gain;
 int cycles;
 DateTime changed=DateTime.UtcNow,lastMotion=DateTime.UtcNow;
 Point cursor;
 FormWindowState previous;
 Rectangle oldBounds;
 readonly Panel bar=new Panel{Dock=DockStyle.Bottom,Height=73};
 static string Num(double v){return v.ToString("0.###",CultureInfo.InvariantCulture);}
 static string Time(double v){return TimeSpan.FromSeconds(Math.Min(359999,Math.Max(0,v))).ToString(@"hh\:mm\:ss");}
 Button Add(string label,Action action,int width){
 var b=new Button{Text=label,Width=width,Height=34,FlatStyle=FlatStyle.Flat,BackColor=Color.FromArgb(36,40,49),ForeColor=Color.White,TabStop=false};
 b.FlatAppearance.BorderSize=0;b.Click+=(o,e)=>{action();if(!closed&&host.WindowState!=FormWindowState.Minimized)Focus();};tools.Controls.Add(b);return b;
 }
 public NativeVideo(Form parent,string source,double start,double initialRate,double initialVolume,bool next,Action<string,double,double> callback){
 host=parent;notify=callback;Dock=DockStyle.Fill;BackColor=Color.FromArgb(16,19,24);ForeColor=Color.White;Font=new Font("Microsoft YaHei UI",9);
 SetStyle(ControlStyles.Selectable,true);
 Uri uri;
 if(!Uri.TryCreate(source,UriKind.Absolute,out uri))throw new ArgumentException();
 if(uri.IsFile){if(uri.IsUnc||!File.Exists(uri.LocalPath))throw new ArgumentException();source=uri.LocalPath;}
 else if(uri.Scheme!="http"&&uri.Scheme!="https")throw new ArgumentException();
 else source=uri.AbsoluteUri;
 pos=Math.Max(0,start);rate=Math.Min(3,Math.Max(.25,initialRate));gain=Math.Min(100,Math.Max(0,initialVolume));
 Controls.Add(screen);Controls.Add(drawer);Controls.Add(bar);bar.Controls.Add(tools);bar.Controls.Add(seek);
 Add("返回",()=>End("back"),55);
 Add("—",()=>host.WindowState=FormWindowState.Minimized,36).AccessibleName="最小化到任务栏";
 play=Add("暂停",Toggle,55);
 if(next)Add("下集",()=>End("next"),48);
 Add("小窗",Mini,50);Add("菜单",MenuPanel,50);
 tools.Controls.Add(clock);
 volume=Add(Num(gain)+"%",()=>Volume(gain==0?60:0),56);
 speed=Add(Num(rate)+"×",()=>{rate=rate>=2?.75:rate+.25;Cmd("set","speed",Num(rate));speed.Text=Num(rate)+"×";},53);
 Add("全屏",Fullscreen,52);
 var pin=Add("置顶",()=>host.TopMost=!host.TopMost,48);
 pin.Click+=(o,e)=>pin.Text=host.TopMost?"取消":"置顶";
 seek.Scroll+=(o,e)=>{if(length>0)Cmd("seek",Num(length*seek.Value/10000),"absolute");};
 MouseWheel+=(o,e)=>Volume(gain+Math.Sign(e.Delta)*5);
 parent.Controls.Add(this);BringToFront();CreateControl();
 try{
 core=mpv_create();if(core==IntPtr.Zero)throw new Exception();
 Opt("config","no");Opt("load-scripts","no");Opt("ytdl","no");Opt("osc","no");Opt("input-default-bindings","no");Opt("terminal","no");
 Opt("wid",screen.Handle.ToInt64().ToString());Opt("hwdec","auto-safe");Opt("vo","gpu-next,gpu");Opt("keep-open","no");Opt("audio-display","no");Opt("network-timeout","14");Opt("tls-verify","yes");
 Opt("volume",Num(gain));Opt("speed",Num(rate));if(pos>0)Opt("start",Num(pos));
 if(mpv_initialize(core)<0)throw new Exception();
 Cmd("loadfile",source,"replace");
 tick.Tick+=(o,e)=>Poll();tick.Start();host.KeyPreview=true;host.KeyDown+=Key;Focus();
 }catch{Release();throw;}
 }
 void Opt(string k,string v){mpv_set_option_string(core,k,v);}
 void Cmd(params string[] fields){
 if(core==IntPtr.Zero)return;
 var args=new IntPtr[fields.Length+1];
 try{
 for(int i=0;i<fields.Length;i++){var bytes=Encoding.UTF8.GetBytes(fields[i]+"\0");args[i]=Marshal.AllocHGlobal(bytes.Length);Marshal.Copy(bytes,0,args[i],bytes.Length);}
 mpv_command_async(core,0,args);
 }finally{foreach(var p in args)if(p!=IntPtr.Zero)Marshal.FreeHGlobal(p);}
 }
 void Subtitles(){using(var f=new OpenFileDialog{Filter="字幕|*.srt;*.vtt;*.ass;*.ssa;*.sup"}){if(f.ShowDialog(host)==DialogResult.OK)Cmd("sub-add",f.FileName,"select");}}
 void Volume(double n){gain=Math.Max(0,Math.Min(100,n));Cmd("set","volume",Num(gain));volume.Text=Num(gain)+"%";Motion();}
 void Toggle(){Cmd("cycle","pause");Motion();}
 void Motion(){lastMotion=DateTime.UtcNow;if(!visibleBar){bar.Visible=true;visibleBar=true;}}
 void Key(object o,KeyEventArgs e){
 switch(e.KeyCode){
 case Keys.Escape:if(drawer.Visible)drawer.Hide();else if(small)Mini();else if(full)Fullscreen();else End("back");break;
 case Keys.P:Mini();break;
 case Keys.F:Fullscreen();break;
 case Keys.Space:Toggle();break;
 case Keys.Left:Cmd("seek","-10");break;
 case Keys.Right:Cmd("seek","10");break;
 case Keys.Up:Volume(gain+5);break;
 case Keys.Down:Volume(gain-5);break;
 default:return;
 }
 e.SuppressKeyPress=true;Motion();
 }
 void Fullscreen(){
 if(!full){previous=host.WindowState;oldBounds=previous==FormWindowState.Normal?host.Bounds:host.RestoreBounds;var area=Screen.FromControl(host).Bounds;host.WindowState=FormWindowState.Normal;host.Bounds=area;full=true;}
 else{host.Bounds=oldBounds;host.WindowState=previous;full=false;}
 }
 double Get(string k,double old){double v;return mpv_get_property(core,k,5,out v)>=0&&!Double.IsNaN(v)&&!Double.IsInfinity(v)?v:old;}
 void Poll(){
 if(closed)return;
 for(int i=0;i<30;i++){
 var ptr=mpv_wait_event(core,0);if(ptr==IntPtr.Zero)break;
 var ev=(Ev)Marshal.PtrToStructure(ptr,typeof(Ev));if(ev.id==0)break;
 if(ev.id==8)ready=true;
 if(ev.id==7){bool done=ready&&ev.data!=IntPtr.Zero&&Marshal.ReadInt32(ev.data)==0;End(done?"end":"error");return;}
 }
 if(cursor!=Cursor.Position){cursor=Cursor.Position;Motion();}
 int flag;bool paused=GetFlag(core,"pause",3,out flag)>=0&&flag!=0;
 if(!drawer.Visible&&!paused&&ready&&visibleBar&&(DateTime.UtcNow-lastMotion).TotalSeconds>4){visibleBar=false;bar.Visible=false;}
 double time=Get("time-pos",pos);
 if(time!=pos||paused)changed=DateTime.UtcNow;
 if((DateTime.UtcNow-changed).TotalSeconds>23){End("error");return;}
 if(!ready)return;
 pos=Math.Max(0,time);length=Get("duration",length);
 if(length>SkipIntro+SkipOutro+60){
 if(!checkedIntro){checkedIntro=true;if(SkipIntro>0&&pos<2)Cmd("seek",Num(SkipIntro),"absolute");}
 if(SkipOutro>0&&!paused&&pos>=length-SkipOutro){End("end");return;}
 }
 play.Text=paused?"播放":"暂停";
 clock.Text=Time(pos)+" / "+Time(length);
 if(!seek.Capture&&length>0)seek.Value=(int)Math.Min(10000,pos*10000/length);
 if(cycles++%8==0)notify("time",pos,length);
 }
 public void End(string reason){if(closed)return;Release();notify(reason,pos,length);}
 void Release(){
 closed=true;tick.Stop();tick.Dispose();host.KeyDown-=Key;
 if(full)Fullscreen();if(small)Mini();host.TopMost=false;
 var ptr=core;core=IntPtr.Zero;
 if(ptr!=IntPtr.Zero)Task.Run(()=>mpv_terminate_destroy(ptr));
 host.Controls.Remove(this);Dispose();
 }
}
