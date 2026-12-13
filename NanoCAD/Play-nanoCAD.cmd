@echo off
setlocal
set "game=%~dp0"
if not exist "%game%LastBell.exe" set "game=%~dp0..\dist\Polaris-0.5.0\"
for %%F in (LastBell.exe LastBell.NanoCAD.dll WebView2Loader.dll Microsoft.Web.WebView2.Core.dll game\index.html) do (
    if not exist "%game%%%F" (
        echo Missing %%F. Run NanoCAD\build-model.ps1 first or extract the entire game folder.
        exit /b 1
    )
)
start "" /D "%game%." "%game%LastBell.exe" --cad
