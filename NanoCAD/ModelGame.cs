using System.IO;
using System.Drawing;
using System.Text;
using System.Text.Json;
using System.Runtime.InteropServices;
using Microsoft.Web.WebView2.Core;
using HostMgd.ApplicationServices;
using Cad = HostMgd.ApplicationServices.Application;
using Timer = System.Windows.Forms.Timer;

namespace LastBell.NanoCAD;

// A windowed WebView2 controller is a direct child of the drawing view. No
// additional top-level game form, console, DWG entities or renderer hooks.
internal sealed class ModelGame : IDisposable
{
    const string Url="https://polaris-model-050.local/index.html";
    readonly Document doc;
    readonly Action released;
    readonly string folder,data;
    readonly string? launchLog;
    readonly Saves saves;
    readonly Speech speech=new();
    readonly IntPtr frame,view;
    readonly Timer timer=new(){Interval=110};
    readonly Mutex mutex;
    readonly bool test;
    readonly Control dispatcher=new();
    CoreWebView2Controller? controller;
    CoreWebView2? browser;
    bool closed,stopping,ready,active,playing;
    Rectangle last;
    int count;

    [StructLayout(LayoutKind.Sequential)] struct Rect {public int Left,Top,Right,Bottom;}
    [DllImport("user32.dll")] static extern bool GetClientRect(IntPtr h,out Rect r);
    [DllImport("user32.dll")] static extern bool IsWindow(IntPtr h);
    [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
    [DllImport("user32.dll")] static extern bool IsChild(IntPtr h,IntPtr child);
    [DllImport("user32.dll")] static extern IntPtr GetAncestor(IntPtr h,uint flag);
    [DllImport("user32.dll")] static extern IntPtr GetParent(IntPtr h);
    [DllImport("user32.dll")] static extern IntPtr SetFocus(IntPtr h);
    [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern int GetClassName(IntPtr h,StringBuilder name,int n);
    [DllImport("user32.dll")] static extern bool EnumChildWindows(IntPtr h,EachChild cb,IntPtr data);
    delegate bool EachChild(IntPtr hwnd,IntPtr data);
    static string ClassName(IntPtr h){var s=new StringBuilder(160);GetClassName(h,s,s.Capacity);return s.ToString();}
    static Rectangle Area(IntPtr handle)
    {
        if(!GetClientRect(handle,out var a))return Rectangle.Empty;
        return new Rectangle(0,0,a.Right-a.Left,a.Bottom-a.Top);
    }
    static IntPtr DrawingChild(IntPtr h)
    {
        var client=Area(h);
        IntPtr result=h;
        EnumChildWindows(h,(child,_)=>{
            var a=Area(child);
            if(a.Width>=client.Width*.8&&a.Height>=client.Height*.8&&IsWindowVisible(child)
               && (result==h||IsChild(result,child)))result=child;
            return true;
        },IntPtr.Zero);
        return result;
    }
    public ModelGame(Document document,string gameFolder,Action done)
    {
        doc=document;released=done;folder=gameFolder;
        var path=Environment.GetEnvironmentVariable("LASTBELL_TEST_DRAWING");
        test=!string.IsNullOrEmpty(path)&&Path.GetFileName(path).StartsWith("BellCheck-")
            &&string.Equals(Path.GetFullPath(path),Path.GetFullPath(doc.Name),StringComparison.OrdinalIgnoreCase);
        data=test?Path.Combine(Path.GetDirectoryName(path!)!,"playtest"):
            Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"LastBell","Preview4");
        var drawing=Path.GetFileNameWithoutExtension(doc.Name);
        if(!test&&System.Text.RegularExpressions.Regex.IsMatch(drawing,"^Zavod-[0-9a-f]{10}$")){
            var home=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"LastBell","Drawings",drawing);
            if(string.Equals(Path.GetFullPath(doc.Name),Path.Combine(home,drawing+".dwg"),StringComparison.OrdinalIgnoreCase)
                &&File.Exists(Path.Combine(home,"play.lsp")))launchLog=Path.Combine(home,"model.log");
        }
        saves=new Saves(Path.Combine(data,"Saves"));
        frame=doc.Window.Handle;
        view=DrawingChild(frame);
        if(!IsWindow(view))throw new InvalidOperationException("Не найдено окно модели.");
        if(!File.Exists(Path.Combine(folder,"game","index.html")))throw new FileNotFoundException("Рядом с плагином нужна папка game.");
        mutex=new Mutex(true,test?"Local\\LastBell.ModelTest":"Local\\LastBell.Preview4",out var fresh);
        if(!fresh){mutex.Dispose();throw new InvalidOperationException("Закройте другую копию игры перед запуском в модели.");}
    }
    public void Begin()
    {
        Directory.CreateDirectory(data);
        _=dispatcher.Handle;
        Cad.DocumentManager.DocumentToBeDestroyed+=OnDestroy;
        doc.BeginDocumentClose+=OnClosing;
        timer.Tick+=Tick;timer.Start();
        doc.Editor.WriteMessage("\nПолярис. Конец времён • запуск внутри модели. BELLSTOP вернёт чертёж.\n");
        Log("Host: "+Environment.ProcessId+" "+ClassName(frame)+" -> "+ClassName(view)+" "+Area(view));
        OnUI(Open);
    }
    void OnUI(Action action)
    {
        if(closed)return;
        var previous=SynchronizationContext.Current;
        try{
            if(previous is not WindowsFormsSynchronizationContext)
                SynchronizationContext.SetSynchronizationContext(new WindowsFormsSynchronizationContext());
            action();
        }finally{SynchronizationContext.SetSynchronizationContext(previous);}
    }
    void OnDestroy(object? sender,DocumentCollectionEventArgs e)
    {
        if(e.Document==doc)Dispose();
    }
    void OnClosing(object? sender,DocumentBeginCloseEventArgs e)
    {
        if(closed||!playing||!active||!ready||Cad.DocumentManager.MdiActiveDocument!=doc)return;
        e.Veto();
        dispatcher.BeginInvoke((Action)Stop);
    }
    void Log(string value)
    {
        string? path=test?Path.Combine(data,"host.log"):launchLog;
        if(path==null)return;
        try{File.AppendAllText(path,value+Environment.NewLine);}
        catch(IOException){}catch(UnauthorizedAccessException){}
    }
    async void Open()
    {
        try{
            var env=await CoreWebView2Environment.CreateAsync(null,Path.Combine(data,"CadWebView"));
            if(closed)return;
            Log("Environment ready");
            var child=await env.CreateCoreWebView2ControllerAsync(view);
            if(closed){child.Close();return;}
            controller=child;
            browser=child.CoreWebView2;
            child.Bounds=last=Area(view);
            child.IsVisible=active=true;
            browser.Settings.AreDevToolsEnabled=false;
            browser.Settings.AreBrowserAcceleratorKeysEnabled=false;
            browser.Settings.AreDefaultContextMenusEnabled=false;
            browser.Settings.IsStatusBarEnabled=false;
            browser.Settings.IsZoomControlEnabled=false;
            browser.SetVirtualHostNameToFolderMapping(new Uri(Url).Host,Path.Combine(folder,"game"),CoreWebView2HostResourceAccessKind.DenyCors);
            browser.NavigationStarting+=(_,a)=>a.Cancel=a.Uri!=Url;
            browser.NewWindowRequested+=(_,a)=>a.Handled=true;
            browser.WebMessageReceived+=Message;
            browser.NavigationCompleted+=(_,a)=>{
                Log(a.IsSuccess?"Navigation complete":"Navigation failed: "+a.WebErrorStatus);
                if(!a.IsSuccess&&!closed)dispatcher.BeginInvoke((Action)(()=>Fail(new Exception("Не удалось открыть игру: "+a.WebErrorStatus))));
            };
            // Only intercept a drawing close while a character is in the world.
            await browser.AddScriptToExecuteOnDocumentCreatedAsync(@"
                document.addEventListener('DOMContentLoaded',()=>{
                    const editor=document.getElementById('editor');
                    if(!editor)return;
                    new MutationObserver(()=>window.chrome.webview.postMessage({cmd:'playing',value:editor.hidden}))
                      .observe(editor,{attributes:true,attributeFilter:['hidden']});
                });");
            if(closed)return;
            browser.Navigate(Url);
            Log("Controller bounds "+last);
        }catch(Exception ex){Fail(ex);}
    }
    void Tick(object? sender,EventArgs args)
    {
        try{
            if(closed)return;
            if(!IsWindow(frame)||!IsWindow(view)){Dispose();return;}
            if(!ready&&++count>440){Fail(new TimeoutException("Время загрузки игры истекло."));return;}
            if(controller==null)return;
            bool show=Cad.DocumentManager.MdiActiveDocument==doc && (test||IsWindowVisible(view)) && Convert.ToInt32(Cad.GetSystemVariable("TILEMODE"))==1;
            if(active!=show){
                if(!show){
                    speech.Stop();
                    if(playing)_=browser?.ExecuteScriptAsync("window.dispatchEvent(new Event('blur'))");
                }
                controller.IsVisible=active=show;controller.NotifyParentWindowPositionChanged();
            }
            if(!active)return;
            Rectangle area=Area(view);
            if(last!=area&&!area.IsEmpty){
                controller.Bounds=last=area;
                controller.NotifyParentWindowPositionChanged();
            }
        }catch(Exception e){Fail(e);}
    }
    public void Focus()
    {
        if(controller!=null&&active&&GetForegroundWindow()==GetAncestor(view,2))
            controller.MoveFocus(CoreWebView2MoveFocusReason.Programmatic);
    }
    void Message(object? sender,CoreWebView2WebMessageReceivedEventArgs args)
    {
        if(args.Source!=Url||closed)return;
        void Reply(object obj)=>browser!.PostWebMessageAsJson(JsonSerializer.Serialize(obj));
        try{
            var msg=JsonSerializer.Deserialize<JsonElement>(args.WebMessageAsJson);
            switch(msg.GetProperty("cmd").GetString()){
                case "list":
                    Reply(new {cmd="list",entries=saves.List(),folder=saves.Folder,embedded=true,manualOnly=true,preview=false});
                    if(!ready){
                        ready=true;
                        Log("Game initialized");
                        if(test)OnUI(Verify);
                        else{
                            Focus();
                            if(launchLog!=null)OnUI(CheckEditor);
                        }
                    }
                    break;
                case "playing":playing=msg.GetProperty("value").GetBoolean();Log(playing?"In game":"Editor");break;
                case "voice":
                    if(!test&&!speech.Speak(msg.GetProperty("line").GetString()??"",
                            msg.GetProperty("low").GetBoolean(),msg.GetProperty("rate").GetInt32()))
                        Reply(new {cmd="silent"});
                    break;
                case "hush":speech.Stop();break;
                case "save":
                    int slot=msg.GetProperty("slot").GetInt32();
                    var state=msg.GetProperty("state");
                    saves.Write(state.GetProperty("id").GetString()!,slot,state);
                    if(msg.TryGetProperty("exit",out var exit)&&exit.GetBoolean()){
                        if(test&&slot==0&&state.GetProperty("sheathed").GetBoolean())exitSaved=true;
                        dispatcher.BeginInvoke((Action)Finish);
                        return;
                    }
                    Reply(new {cmd="saved",slot});
                    break;
                case "folder":
                    Directory.CreateDirectory(saves.Folder);
                    System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo(saves.Folder){UseShellExecute=true});break;
                case "fullscreen":Reply(new {cmd="model"});break;
                case "quit":dispatcher.BeginInvoke((Action)Finish);break;
            }
        }catch(Exception ex){Reply(new {cmd="error",error=ex.Message});}
    }
    public void Stop()
    {
        if(stopping||closed)return;
        if(browser==null||!ready){Dispose();return;}
        stopping=true;
        OnUI(async ()=>{
            try{
                if(await browser.ExecuteScriptAsync("window.confirmExit?.()").WaitAsync(TimeSpan.FromSeconds(4))!="true")
                    throw new Exception("Нет ответа от игры");
                if(!closed&&!test)Focus();
            }catch(Exception){
                if(!closed&&MessageBox.Show("Игра не отвечает. Вернуться к чертежу без сохранения?",
                    "Полярис", MessageBoxButtons.YesNo, MessageBoxIcon.Warning,MessageBoxDefaultButton.Button2)==DialogResult.Yes)
                    Dispose();
            }finally{stopping=false;}
        });
    }
    async void CheckEditor()
    {
        try{
            for(int i=0;i<24&&!closed;i++){
                await Task.Delay(350);
                if(closed||playing)return;
                var ok=await browser!.ExecuteScriptAsync(
                    "!!(document.querySelector('#start') && document.querySelector('#loading').hidden && !document.querySelector('#editor').hidden && document.querySelector('#view').width>200)");
                if(ok=="true"&&controller!.ParentWindow==view&&controller.IsVisible&&IsWindowVisible(view)&&IsChild(frame,view)){
                    Log($"Editor ready in model · {last.Width}x{last.Height} · PID {Environment.ProcessId}");
                    return;
                }
            }
        }catch(Exception ex){Log(ex.Message);}
    }
    void Fail(Exception ex)
    {
        if(closed)return;
        Log("Failed: "+ex.Message);
        if(test)File.WriteAllText(Path.Combine(data,"error.txt"),ex.ToString());
        try{doc.Editor.WriteMessage("\nПолярис. Конец времён • "+ex.GetBaseException().Message+"\n");}catch(Exception){}
        Dispose();
    }
    IntPtr testSurface;
    string? proof;
    bool exitSaved;
    void Finish()
    {
        if(closed)return;
        if(!test){Dispose();return;}
        try{
            if(!exitSaved||saves.List().Length!=2||proof==null)throw new Exception("Missing exit save or slot 1");
            Dispose();
            if(IsWindow(testSurface)&&IsChild(frame,testSurface))throw new Exception("Controller still attached");
            File.WriteAllText(Path.Combine(data,"ok.txt"),proof+" • manual save • load • cancel • save on exit • detached");
            CloseEmptyCheck();
        }catch(Exception ex){
            File.WriteAllText(Path.Combine(data,"error.txt"),ex.ToString());Dispose();
        }
    }
    // The test launcher may request cleanup of its own disposable, empty DWG.
    // Never close an ordinary launch, a second document or a drawing with content.
    void CloseEmptyCheck()
    {
        if(!test||Environment.GetEnvironmentVariable("LASTBELL_END_CHECK")!="1")return;
        var closeTimer=new Timer{Interval=750};
        closeTimer.Tick+=(_,_)=>{
            closeTimer.Stop();closeTimer.Dispose();
            try{
                string? expected=Environment.GetEnvironmentVariable("LASTBELL_TEST_DRAWING");
                var docs=Cad.DocumentManager;
                if(expected==null||docs.Count!=1||docs.MdiActiveDocument!=doc||
                    !string.Equals(expected,doc.Name,StringComparison.OrdinalIgnoreCase)||
                    !System.Text.RegularExpressions.Regex.IsMatch(Path.GetFileName(expected),"^BellCheck-[a-f0-9]{10}[.]dwg$")||
                    Convert.ToInt32(Cad.GetSystemVariable("CMDACTIVE"))!=0)return;
                var db=doc.Database;
                using(var tx=db.TransactionManager.StartOpenCloseTransaction()){
                    var table=(Teigha.DatabaseServices.BlockTable)tx.GetObject(db.BlockTableId,Teigha.DatabaseServices.OpenMode.ForRead);
                    foreach(var space in new[]{"*Model_Space","*Paper_Space"}){
                        var block=(Teigha.DatabaseServices.BlockTableRecord)tx.GetObject(table[space],Teigha.DatabaseServices.OpenMode.ForRead);
                        int count=0;foreach(var entity in block)count++;
                        if(count>(space=="*Model_Space"?0:1))return;
                    }
                }
                Log("Closing empty test DWG");
                doc.CloseAndDiscard();
                if(docs.Count==0)Cad.Quit();
            }catch(Exception ex){Log("Cleanup: "+ex.Message);}
        };
        closeTimer.Start();
    }
    async void Verify()
    {
        try{
            var web=browser!;
            async Task Until(string js)
            {
                for(int i=0;i<60&&!closed;i++){
                    if(await web.ExecuteScriptAsync("!!("+js+")")=="true")return;
                    await Task.Delay(150);
                }
                throw new Exception("Timeout: "+js+" • "+await web.ExecuteScriptAsync("document.body.innerText.slice(0,320)"));
            }
            async Task Click(string key)
            {
                string query="document.querySelector('[data-do="+key+"]')";
                await Until(query);await web.ExecuteScriptAsync(query+".click()");
            }
            Task Key(string code)=>web.ExecuteScriptAsync("document.dispatchEvent(new KeyboardEvent('keydown',{code:'"+code+"'}));document.dispatchEvent(new KeyboardEvent('keyup',{code:'"+code+"'}))");
            async Task Shot(string name)
            {
                using var file=File.Create(Path.Combine(data,name+".png"));
                await web.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,file);
            }
            await Task.Delay(1100);
            if(closed)return;
            EnumChildWindows(view,(h,_)=>{
                Log($"Child {ClassName(h)} {h} parent {GetParent(h)} bounds {Area(h)}");
                if(ClassName(h).StartsWith("Chrome_WidgetWin")&&Area(h).Width>last.Width*.7)testSurface=h;
                return true;
            },IntPtr.Zero);
            if(controller!.ParentWindow!=view||testSurface==IntPtr.Zero||!IsChild(frame,testSurface)||last.Width<240||last.Height<200)
                throw new Exception("No WebView child attached to the active model.");
            await Until("document.getElementById('loading').hidden && document.querySelector('#start')");
            await Shot("model-editor");
            await Click("start");await Click("road");
            await Task.Delay(1100);
            await Until("document.getElementById('modal').hidden && !document.getElementById('hud').hidden");
            if(!playing||saves.List().Length!=0)throw new Exception("Incorrect play state or unexpected automatic save");
            await Shot("model-game");
            await Key("KeyI");await Until("document.querySelector('[data-do=craft]')");
            await Task.Delay(350);await Shot("model-inventory");await Click("close");
            await Key("KeyH");await Until("document.querySelector('.inhand').innerText.includes('Убрано')");
            await Key("F5");
            for(int i=0;i<50&&saves.List().Length==0;i++)await Task.Delay(120);
            if(saves.List().Length!=1)throw new Exception("Expected manual slot 1 only");
            await Key("KeyH");await Until("!document.querySelector('.inhand').innerText.includes('Убрано')");
            await Key("F9");
            const string manual="Array.from(document.querySelectorAll('#modal [data-do^=load-]')).find(b=>b.parentElement.innerText.includes('Ячейка 1'))";
            await Until(manual);await web.ExecuteScriptAsync(manual+".click()");
            await Until("!document.getElementById('hud').hidden && document.querySelector('.inhand').innerText.includes('Убрано')");
            Log("Loaded manual slot 1");
            Stop();await Until("document.querySelector('[data-do=saveExit]')");
            await Shot("model-exit");await Click("close");
            await Until("!document.getElementById('hud').hidden");
            await Key("Escape");await Click("quit");
            proof=$"nanoCAD PID {Environment.ProcessId} document {frame} viewport {view} embedded {testSurface} size {last.Width}x{last.Height}";
            await Click("saveExit");
        }catch(Exception ex){if(!closed)Fail(ex);}
    }
    public void Dispose()
    {
        if(closed)return;
        Log("Returning to drawing");
        closed=true;timer.Stop();timer.Dispose();Cad.DocumentManager.DocumentToBeDestroyed-=OnDestroy;
        try{doc.BeginDocumentClose-=OnClosing;}catch(Exception ex){Log(ex.Message);}
        try{speech.Dispose();}catch(Exception ex){Log(ex.Message);}
        try{
            if(browser!=null)browser.WebMessageReceived-=Message;
            if(controller!=null)controller.Close();
            if(IsWindow(view)&&active)SetFocus(view);
        }catch(Exception ex){Log(ex.ToString());}
        finally{
            dispatcher.Dispose();mutex.ReleaseMutex();mutex.Dispose();released();
        }
    }
}
