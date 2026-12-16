from pathlib import Path
import sys,uuid,hashlib,xml.etree.ElementTree as x
src=Path(sys.argv[1]).resolve()
ns='http://schemas.microsoft.com/wix/2006/wi'
root=x.Element('Wix',xmlns=ns)
sub=x.SubElement
prod=sub(root,'Product',Id='*',UpgradeCode='B21D3149-9494-4A89-BA2C-B5B85D88F860',Name='CatTV Windows',Language='2052',Codepage='936',Version='1.4.0',Manufacturer='CatTV')
sub(prod,'Package',InstallerVersion='500',Compressed='yes',InstallScope='perUser',InstallPrivileges='limited',Platform='x64',SummaryCodepage='936')
sub(prod,'MajorUpgrade',DowngradeErrorMessage='已经安装了更新版本的 CatTV。')
sub(prod,'MediaTemplate',EmbedCab='yes',CompressionLevel='medium')
sub(prod,'Property',Id='ARPNOMODIFY',Value='1')
sub(prod,'Property',Id='LIMITUI',Value='1')
sub(prod,'Icon',Id='Cat.ico',SourceFile=str(Path('cat.ico').resolve()))
sub(prod,'Property',Id='ARPPRODUCTICON',Value='Cat.ico')
top=sub(prod,'Directory',Id='TARGETDIR',Name='SourceDir')
local=sub(top,'Directory',Id='LocalAppDataFolder')
app=sub(local,'Directory',Id='INSTALLDIR',Name='CatTV Desktop')
feature=sub(prod,'Feature',Id='Complete',Title='CatTV',Level='1')
def comp(node,key):
 ident='C'+hashlib.sha256(key.encode()).hexdigest()[:24]
 c=sub(node,'Component',Id=ident,Guid=str(uuid.uuid5(uuid.NAMESPACE_URL,'cattv:desktop/'+key)),Win64='yes')
 sub(c,'RegistryValue',Root='HKCU',Key=r'Software\CatTV\Windows\Components',Name=ident,Value='1',Type='integer',KeyPath='yes')
 sub(feature,'ComponentRef',Id=ident)
 return c
def folder(path,node):
 key=path.relative_to(src).as_posix()
 c=comp(node,key)
 sub(c,'RemoveFolder',Id='R'+c.get('Id'),On='uninstall')
 for f in sorted(path.iterdir()):
  i=hashlib.md5(f.relative_to(src).as_posix().encode()).hexdigest()
  if f.is_dir():folder(f,sub(node,'Directory',Id='D'+i,Name=f.name))
  else:sub(c,'File',Id='F'+i,Source=str(f),Name=f.name)
folder(src,app)
for key in ['DesktopFolder','ProgramMenuFolder']:
 node=sub(top,'Directory',Id=key)
 c=comp(node,'shortcut'+key)
 sub(c,'Shortcut',Id='S'+key,Name='CatTV',Target='[INSTALLDIR]CatTV.exe',WorkingDirectory='INSTALLDIR',Icon='Cat.ico')
x.ElementTree(root).write('installer140.wxs',encoding='utf-8',xml_declaration=True)
