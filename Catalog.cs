using System;
using System.IO;
using System.Diagnostics;
using System.Security.Cryptography;
using System.Text.RegularExpressions;
using System.Collections.Generic;
using System.Net;
using System.Net.Sockets;
using System.Windows.Forms;
class Catalog {
 class Host {public Process child; public int port;}
 readonly Dictionary<string,Host> running=new Dictionary<string,Host>();
 public int Online(string digest){
  if(!Regex.IsMatch(digest,"^[a-f0-9]{64}$"))throw new Exception("无效的猫源标识");
  Host h;
  if(running.TryGetValue(digest,out h)&&!h.child.HasExited)return h.port;
  var root=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"CatTV.Windows.Sources",digest);
  var file=Path.Combine(root,"index.js");
  using(var sha=SHA256.Create())
  using(var stream=File.OpenRead(file))
   if(BitConverter.ToString(sha.ComputeHash(stream)).Replace("-","").ToLowerInvariant()!=digest)throw new Exception("猫源文件已变化，请重新导入");
  var server=new TcpListener(IPAddress.Loopback,0);
  server.Start();int port=((IPEndPoint)server.LocalEndpoint).Port;server.Stop();
  var dir=Directory.CreateDirectory(Path.Combine(root,"data")).FullName;
  var info=new ProcessStartInfo(Path.Combine(Application.StartupPath,"node.exe"),"--permission --allow-fs-read=\""+file+"\" --allow-fs-read=. --allow-fs-write=. \""+file+"\"");
  info.WorkingDirectory=dir;info.UseShellExecute=false;info.CreateNoWindow=true;
  info.EnvironmentVariables.Clear();
  info.EnvironmentVariables["SystemRoot"]=Environment.GetEnvironmentVariable("SystemRoot");
  info.EnvironmentVariables["HOST"]="127.0.0.1";
  info.EnvironmentVariables["DEV_HTTP_PORT"]=port.ToString();
  running[digest]=new Host{child=Process.Start(info),port=port};
  return port;
 }
 public void Stop(string digest){
  Host h;
  if(!running.TryGetValue(digest,out h))return;
  running.Remove(digest);
  try{if(!h.child.HasExited)h.child.Kill();}catch(InvalidOperationException){}
  h.child.Dispose();
 }
 public void Close(){foreach(var key in new List<string>(running.Keys))Stop(key);}
}
