using System.IO;
using System.Diagnostics;
using System.Text;
namespace LastBell;

internal static class CadLaunch
{
    internal static void Start(bool check=false)
    {
        var install=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles),"Nanosoft AS","nanoCAD x64 26.0");
        var exe=Path.Combine(install,"nCad.exe");
        var template=Path.Combine(install,"UserDataCache","Templates","Default.dwt");
        var plugin=Path.Combine(AppContext.BaseDirectory,"LastBell.NanoCAD.dll");
        if(!File.Exists(exe)||!File.Exists(template))
            throw new FileNotFoundException("Не найдена стандартная установка nanoCAD 26. В модели выполните NETLOAD, загрузите LastBell.NanoCAD.dll и введите BELLPLAY.");
        if(!File.Exists(plugin)||plugin.Any(c=>c>127))
            throw new FileNotFoundException("Для автозапуска нужна DLL рядом с игрой в папке с латинским путём. Для ручного запуска используйте NETLOAD и BELLPLAY.");
        string name=(check?"BellCheck-":"Zavod-")+Guid.NewGuid().ToString("N")[..10];
        string parent=check?Path.Combine(Environment.CurrentDirectory,"playtest"):
            Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"LastBell","Drawings");
        string folder=Path.Combine(parent,name);
        Directory.CreateDirectory(folder);
        string dwg=Path.Combine(folder,name+".dwg"),lsp=Path.Combine(folder,"play.lsp");
        File.Copy(template,dwg);
        var code="""
            (defun c:openbell ( / )
             (if (= (strcase (getvar "DWGNAME")) "@DWG@")
               (progn
                (command "_.NETLOAD" "@DLL@")
                (command "BELLPLAY")))
             (princ))
            (vl-load-com)
            (if (= (strcase (getvar "DWGNAME")) "@DWG@")
              (vla-sendcommand (vla-get-activedocument (vlax-get-acad-object)) "openbell\n"))
            (princ)
            """;
        File.WriteAllText(lsp,code.Replace("@DWG@",name.ToUpperInvariant()+".DWG").Replace("@DLL@",plugin.Replace("\\","\\\\")),Encoding.ASCII);
        var start=new ProcessStartInfo(exe){UseShellExecute=false,WorkingDirectory=install};
        start.ArgumentList.Add(dwg);start.ArgumentList.Add("-g");start.ArgumentList.Add(lsp);
        if(check){start.WindowStyle=ProcessWindowStyle.Hidden;start.Environment["LASTBELL_TEST_DRAWING"]=dwg;}
        using var instance=Process.Start(start)??throw new InvalidOperationException("nanoCAD не запущен.");
        if(check)File.WriteAllText(Path.Combine(folder,"process.txt"),instance.Id.ToString());
    }
}
