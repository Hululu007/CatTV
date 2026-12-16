# CatTV Windows 1.4.0

Windows x64 版源码，采用 AGPL-3.0。第三方组件的许可证见 app 目录。

## 构建

在 Windows x64 上使用 PowerShell 7、系统 .NET Framework 4.x 编译器及 WiX Toolset 3.14。将 candle.exe 和 light.exe 所在目录加入 PATH。

从本次发布下载 CatTV-Windows-1.4.0.zip，并核对 SHA-256。构建脚本从中取得 Python、Node.js、WebView2 和 libmpv 等运行依赖。脚本会在独立目录中覆盖应用源码并重新编译 CatTV.exe 和 MSI。

    ./build.ps1 -RuntimeZip ../CatTV-Windows-1.4.0.zip

使用说明见 app/使用说明.txt。
