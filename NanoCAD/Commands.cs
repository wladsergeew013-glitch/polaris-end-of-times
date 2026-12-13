using System.Diagnostics;
using System.IO;
using System.Runtime.InteropServices;
using System.Runtime.Loader;
using System.Runtime.CompilerServices;
using Teigha.Runtime;
using Cad = HostMgd.ApplicationServices.Application;

[assembly: CommandClass(typeof(LastBell.NanoCAD.Commands))]
namespace LastBell.NanoCAD;

public class Commands
{
    static ModelGame? session;
    static readonly string Folder = Path.GetDirectoryName(typeof(Commands).Assembly.Location)!;
    static IntPtr loader;

    [CommandMethod("BELLPLAY", CommandFlags.Modal)]
    public void Start()
    {
        var doc=Cad.DocumentManager.MdiActiveDocument;
        if(doc is null)return;
        try {
            if(session!=null){session.Focus();return;}
            if(Convert.ToInt32(Cad.GetSystemVariable("TILEMODE"))!=1){
                doc.Editor.WriteMessage("\nПереключитесь на вкладку Модель и введите BELLPLAY.\n");return;
            }
            if(loader==IntPtr.Zero){
                loader=NativeLibrary.Load(Path.Combine(Folder,"WebView2Loader.dll"));
                var context=AssemblyLoadContext.GetLoadContext(typeof(Commands).Assembly)!;
                if(!context.Assemblies.Any(a=>a.GetName().Name=="Microsoft.Web.WebView2.Core"))
                    context.LoadFromAssemblyPath(Path.Combine(Folder,"Microsoft.Web.WebView2.Core.dll"));
            }
            Embed(doc);
        }catch(System.Exception ex){
            session?.Dispose();session=null;
            doc.Editor.WriteMessage("\nПолярис. Конец времён • "+ex.GetBaseException().Message+"\n");
        }
    }

    [MethodImpl(MethodImplOptions.NoInlining)]
    static void Embed(HostMgd.ApplicationServices.Document doc)
    {
        var game=new ModelGame(doc,Folder,()=>session=null);
        session=game;
        game.Begin();
    }

    [CommandMethod("BELLSTOP",CommandFlags.Modal)]
    public void Stop()=>session?.Stop();

    [CommandMethod("BELLEXE",CommandFlags.Modal)]
    public void Window()
    {
        var editor=Cad.DocumentManager.MdiActiveDocument?.Editor;
        try
        {
            string folder = Path.GetDirectoryName(typeof(Commands).Assembly.Location)!;
            string exe = Path.Combine(folder, "LastBell.exe");
            if (!File.Exists(exe))
                throw new FileNotFoundException("Распакуйте сборку целиком. Рядом с DLL нужен LastBell.exe.");
            var start = new ProcessStartInfo(exe) { WorkingDirectory = folder, UseShellExecute = false };
            using var game = Process.Start(start);
            editor?.WriteMessage("\nПолярис. Конец времён • игра открывается в отдельном окне.\n");
        }
        catch (System.Exception ex) { editor?.WriteMessage("\nПолярис. Конец времён • " + ex.Message + "\n"); }
    }
}
