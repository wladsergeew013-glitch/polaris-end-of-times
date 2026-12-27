using System.Diagnostics;
using System.IO;
using System.Text.Json;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace LastBell;

internal static class Program
{
    [STAThread]
    static void Main(string[] args)
    {
        if(args.SequenceEqual(["--test-saves"]))
        {
            Saves.Test(Path.Combine(Path.GetTempPath(),"BellTest-"+Guid.NewGuid().ToString("N")));
            return;
        }
        bool studio=args.SequenceEqual(["--smoke-gallery"])||args.SequenceEqual(["--gallery"])||
            string.Equals(Path.GetFileNameWithoutExtension(Environment.ProcessPath),"Мастерская",StringComparison.OrdinalIgnoreCase);
        bool test=args.SequenceEqual(["--smoke-gallery"])||args.SequenceEqual(["--smoke"])||args.SequenceEqual(["--smoke-poses"])||
            args.SequenceEqual(["--smoke-exit"])||args.SequenceEqual(["--smoke-discard"]);
        using var mutex=new Mutex(true,"Local\\LastBell."+(studio?(test?"StudioTest":"Workshop"):(test?"Smoke":"Preview4")),out bool fresh);
        ApplicationConfiguration.Initialize();
        if(!fresh){ MessageBox.Show(studio?"Мастерская уже запущена. Переключитесь в её окно через Alt+Tab.":"Игра уже запущена. Переключитесь в её окно через Alt+Tab.","Полярис. Конец времён");return; }
        string data=test ? Path.Combine(Environment.CurrentDirectory,"playtest4") :
            Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"LastBell",studio?"Workshop":"Preview4");
        if(test&&studio)data=Path.Combine(data,"Workshop");
        Application.Run(new GameWindow(data,test,studio));
    }
}

internal sealed class GameWindow : Form
{
    readonly bool studio;
    readonly string Url;
    readonly Gallery gallery;
    readonly WebView2 web=new(){Dock=DockStyle.Fill};
    readonly Saves saves;
    readonly string data;
    readonly bool test;
    readonly bool exitTest=Environment.GetCommandLineArgs().Any(a=>a is "--smoke-exit" or "--smoke-discard");
    bool fullscreen,closing,ready;
    FormWindowState previous;
    Rectangle windowed;
    public GameWindow(string data,bool test,bool studio)
    {
        this.data=data;this.test=test;this.studio=studio;
        Url="https://polaris-desktop.local/"+(studio?"gallery.html":"index.html");
        gallery=new Gallery(Path.Combine(data,"Frames"));
        saves=new Saves(Path.Combine(data,"Saves"));
        Text=studio?"Мастерская  •  Полярис. Конец времён":"Полярис. Конец времён  •  Акт I. Тайна колокола";
        string icon=Path.Combine(AppContext.BaseDirectory,"LastBell.ico");
        if(File.Exists(icon))Icon=new Icon(icon);
        StartPosition=FormStartPosition.CenterScreen;
        BackColor=System.Drawing.Color.FromArgb(15,27,34);
        MinimumSize=new Size(850,540);
        var bounds=Screen.PrimaryScreen!.WorkingArea;
        ClientSize=new Size(Math.Min(1440,bounds.Width-64),Math.Min(900,bounds.Height-96));
        Controls.Add(web);
        Shown+=Open;
        FormClosing+=(_,e)=>{
            if (studio || !ready || closing || e.CloseReason!=CloseReason.UserClosing) return;
            e.Cancel=true;
            _=RequestClose();
        };
    }
    async Task RequestClose()
    {
        try {
            var result=await web.ExecuteScriptAsync("window.confirmExit?.()").WaitAsync(TimeSpan.FromSeconds(4));
            if(result=="true")return;
        }catch(Exception){ /* fallback if the renderer is unavailable */ }
        if(MessageBox.Show(this,"Игра не отвечает. Выйти без сохранения?",Text,MessageBoxButtons.YesNo,
            MessageBoxIcon.Warning,MessageBoxDefaultButton.Button2)==DialogResult.Yes){closing=true;Close();}
    }
    void Toggle()
    {
        if (!fullscreen)
        {
            previous=WindowState; WindowState=FormWindowState.Normal; windowed=Bounds;
            FormBorderStyle=FormBorderStyle.None; Bounds=Screen.FromControl(this).Bounds;
        }
        else {FormBorderStyle=FormBorderStyle.Sizable; Bounds=windowed; WindowState=previous;}
        fullscreen=!fullscreen;
    }
    async void Open(object? sender,EventArgs e)
    {
        try
        {
            var game=Path.Combine(AppContext.BaseDirectory,"game");
            if (!File.Exists(Path.Combine(game,studio?"gallery.html":"index.html"))) throw new FileNotFoundException("Рядом с программой нужна папка game.");
            var env=await CoreWebView2Environment.CreateAsync(null,Path.Combine(data,"WebView"));
            await web.EnsureCoreWebView2Async(env);
            var view=web.CoreWebView2;
            view.IsMuted=test;
            view.Settings.AreDevToolsEnabled=false;
            view.Settings.AreBrowserAcceleratorKeysEnabled=false;
            view.Settings.AreDefaultContextMenusEnabled=false;
            view.Settings.IsZoomControlEnabled=false;
            view.Settings.IsStatusBarEnabled=false;
            view.SetVirtualHostNameToFolderMapping("polaris-desktop.local",game,CoreWebView2HostResourceAccessKind.DenyCors);
            view.NavigationStarting+=(_,a)=>a.Cancel=a.Uri!=Url;
            view.NewWindowRequested+=(_,a)=>a.Handled=true;
            view.WebMessageReceived+=Message;
            view.Navigate(Url);
            web.Focus();
            if(test&&studio)await SmokeGallery();
            else if(test)await Smoke();
        }
        catch(Exception ex)
        {
            if(test) {Directory.CreateDirectory(data);File.WriteAllText(Path.Combine(data,"error.txt"),ex.ToString());Environment.ExitCode=1;}
            else MessageBox.Show("Не удалось открыть окно. Проверьте установку Microsoft Edge WebView2.\n"+ex.Message,Text);
            closing=true; Close();
        }
    }
    async Task SmokeGallery()
    {
        async Task Until(string js)
        {
            for(int i=0;i<100;i++){
                if(await web.ExecuteScriptAsync(js)=="true")return;
                await Task.Delay(150);
            }
            throw new Exception(js+" "+await web.ExecuteScriptAsync("document.body.innerText.slice(0,480)"));
        }
        async Task Shot(string name)
        {
            await Task.Delay(460);
            using var file=File.Create(Path.Combine(data,name+".png"));
            await web.CoreWebView2.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,file);
        }
        for(int i=0;i<160&&!ready;i++)await Task.Delay(150);
        if(!ready)throw new Exception("No studio handshake: "+await web.ExecuteScriptAsync("document.body.innerText.slice(0,480)"));
        await web.ExecuteScriptAsync("document.querySelector('#groups [data-key=hero]').click();document.querySelector('#rows [data-key=ren]').click()");
        await Until("!document.getElementById('capture').disabled");
        await Task.Delay(970);
        await Shot("gallery");
        await web.ExecuteScriptAsync("document.querySelector('#modes [data-key=face]').click();document.querySelector('#lights [data-key=day]').click()");
        await Task.Delay(440);
        await web.ExecuteScriptAsync("document.getElementById('capture').click();document.getElementById('memo').value='Проверка позы и освещения';");
        await Until("document.getElementById('save').open");
        await Shot("review");
        await web.ExecuteScriptAsync("document.getElementById('saveFrame').click()");
        await Until("!document.getElementById('save').open");
        var newest=gallery.Notes().First();
        if(newest.GetProperty("memo").GetString()!="Проверка позы и освещения"||newest.GetProperty("info").GetProperty("light").GetString()!="day"||
           newest.GetProperty("info").GetProperty("view").GetProperty("mode").GetString()!="face")throw new Exception("Wrong note");
        using var img=System.Drawing.Image.FromFile(Path.Combine(gallery.Folder,newest.GetProperty("file").GetString()!));
        if(img.Width<320||img.Height<200)throw new Exception("Frame too small");
        await web.ExecuteScriptAsync("document.querySelector('#groups [data-key=maps]').click();document.querySelector('#rows [data-key=map-foliage-4]').click()");
        await Until("!document.getElementById('capture').disabled");
        await Shot("atlas");
        await web.ExecuteScriptAsync("document.getElementById('journal').click();document.querySelector('#entries button').click()");
        await Until("document.querySelector('#modes [data-key=face]').classList.contains('active')&&!document.getElementById('capture').disabled");
        await Shot("restored");
        File.WriteAllText(Path.Combine(data,"ok.txt"),$"Gallery, atlas, note and pose restored, {img.Width} x {img.Height}");
        closing=true;Close();
    }
    async Task Smoke()
    {
        for(int i=0;i<100 && !ready;i++)await Task.Delay(200);
        if(!ready)throw new Exception("No handshake: "+await web.ExecuteScriptAsync("document.body.innerText"));
        await Task.Delay(1100);
        async Task Shot(string name)
        {
            using var file=File.Create(Path.Combine(data,name+".png"));
            await web.CoreWebView2.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,file);
        }
        async Task Key(string code)
        {
            await web.ExecuteScriptAsync("for(const kind of ['keydown','keyup'])document.dispatchEvent(new KeyboardEvent(kind,{code:'"+code+"'}))");
        }
        async Task Click(string key)
        {
            if(await web.ExecuteScriptAsync("!!document.querySelector('[data-do="+key+"]')")!="true")throw new Exception("Missing button "+key);
            await web.ExecuteScriptAsync("document.querySelector('[data-do="+key+"]').click()");
        }
        async Task Check(bool expected,string js,string message)
        {
            if(await web.ExecuteScriptAsync(js)!=(expected?"true":"false"))throw new Exception(message+": "+await web.ExecuteScriptAsync("document.body.innerText.slice(0,600)"));
        }
        async Task RecordScene(bool guard=false)
        {
            await web.ExecuteScriptAsync("""
              (() => {
                window.duelFrames=null;
                const c=document.getElementById('view');
                const stream=c.captureStream(30);
                const mime=['video/mp4;codecs=avc1.42002a','video/webm;codecs=vp8'].find(t=>MediaRecorder.isTypeSupported(t));
                if(!mime)return;
                const rec=window.duelRecorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:6500000});
                const pieces=[];
                rec.ondataavailable=e=>{if(e.data.size)pieces.push(e.data)};
                rec.onstop=()=>{
                  stream.getTracks().forEach(t=>t.stop());
                  const blob=new Blob(pieces,{type:mime});
                  const player=document.createElement('video');player.muted=true;
                  player.onloadeddata=()=>{
                    if(!player.videoWidth)return;
                    const reader=new FileReader();
                    reader.onload=()=>{window.duelFrames=reader.result;URL.revokeObjectURL(player.src)};
                    reader.readAsDataURL(blob);
                  };
                  player.src=URL.createObjectURL(blob);
                };
                rec.start(500);
              })()
              """);
            if(guard)await web.ExecuteScriptAsync("document.querySelector('#view').dispatchEvent(new MouseEvent('mousedown',{button:2}))");
        }
        async Task SaveRecording(string name)
        {
            await web.ExecuteScriptAsync("window.duelRecorder?.stop()");
            for(int i=0;i<36;i++){
                await Task.Delay(100);
                if(await web.ExecuteScriptAsync("!!window.duelFrames")!="true")continue;
                var url=JsonSerializer.Deserialize<string>(await web.ExecuteScriptAsync("window.duelFrames"))!;
                string file=name+(url.StartsWith("data:video/mp4")?".mp4":".webm");
                File.WriteAllBytes(Path.Combine(data,file),Convert.FromBase64String(url.Split(',')[1]));
                return;
            }
        }
        if(exitTest){
            int count=saves.List().Length;
            await Click("start");await Click("road");await Task.Delay(490);await Shot("road");
            await Key("KeyM");await Click("site-home");
            await Check(false,"!!document.querySelector('[data-do=jump-home]')","Road teleport");
            await web.ExecuteScriptAsync("(()=>{const c=document.querySelector('#map'),b=c.getBoundingClientRect();c.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:b.x+b.width*.2,clientY:b.y+b.height*.48}))})()");
            await Check(true,"!!document.querySelector('[data-do=unpin]')","No map pin");await Click("zoom-in");
            await Click("track-mill");
            await Check(true,"document.getElementById('map').viewport.zoom>1","Map selection reset zoom");
            await Click("close");await Key("KeyH");await Task.Delay(150);
            await Check(true,"document.querySelector('.inhand').innerText.includes('Убрано')","Sheath failed");
            Close();await Task.Delay(360);
            await Check(true,"!!document.querySelector('[data-do=saveExit]')","Window close not intercepted");
            await Click("close");await Task.Delay(240);
            await web.ExecuteScriptAsync("window.flushProgress?.()");
            await Task.Delay(240);
            if(saves.List().Length!=count)throw new Exception("Unwanted autosave");
            await Key("Escape");await Click("quit");await Task.Delay(230);
            await Check(true,"!!document.querySelector('[data-do=discard]')","No discard option");
            if(Environment.GetCommandLineArgs().Contains("--smoke-discard")){
                await Click("discard");return;
            }
            await Click("saveExit");return;
        }
        if(Environment.GetCommandLineArgs().Contains("--smoke-poses")){
            async Task Pose(string action,int frame,string file){
                if(action.Length>0)await Click("pose-"+action);
                await web.ExecuteScriptAsync("(()=>{const el=document.querySelector('#pose-time');el.value="+frame+";el.dispatchEvent(new Event('input',{bubbles:true}))})()");
                await Task.Delay(350);await Shot(file);
            }
            await Shot("rest");
            await Pose("left",222,"windup");await Pose("",386,"cross");await Pose("",540,"follow");
            await Pose("right",256,"reverse");await Pose("front",381,"point");
            await Pose("guard",900,"guard");await Pose("bow",900,"bow");
            await Click("pose-bow");await Click("left");await Click("left");await Task.Delay(300);await Shot("side");
            await Pose("front",400,"lunge");
            await Pose("bow",900,"draw");await Click("pose-bow");
            await Click("right");await Click("right");
            await web.ExecuteScriptAsync("document.querySelector('#view').dispatchEvent(new WheelEvent('wheel',{deltaY:-1240}))");
            await Task.Delay(490);await Shot("portrait");
            await web.ExecuteScriptAsync("document.querySelector('#view').dispatchEvent(new WheelEvent('wheel',{deltaY:1250}))");
            await Click("next-body");await Click("next-face");await Click("next-style");await Task.Delay(460);await Shot("alternate");
            await Click("prev-body");await Click("prev-face");await Click("prev-style");
            await Check(true,"!document.querySelector('[data-do=next-race]')","Only human heroes");
            await RecordScene();
            foreach(var move in new[]{"left","right","front","guard","bow"}){
                await Click("pose-"+move);await Task.Delay(2050);
            }
            await SaveRecording("actions");
            File.WriteAllText(Path.Combine(data,"poses-ok.txt"),"Editor, stance, sides, guard, lunge, bow, portrait, body, human");
            closing=true;Close();return;
        }
        await web.ExecuteScriptAsync("""
          (async()=>{
            const ctx=new OfflineAudioContext(1,48000,48000);
            const {decode}=await import('./local-audio.js');
            try{
              const v=await decode(ctx,'ru/rada');
              const m=await decode(ctx,'hearth');
              window.soundsDecoded=v.duration>100&&m.duration>54;
            }catch(e){window.audioError=e.message}
          })()
          """);
        for(int i=0;i<60;i++){
            if(await web.ExecuteScriptAsync("!!(window.soundsDecoded||window.audioError)")=="true")break;
            await Task.Delay(150);
        }
        await Check(true,"window.soundsDecoded","Local audio "+await web.ExecuteScriptAsync("window.audioError"));
        await Shot("editor");
        await web.ExecuteScriptAsync("document.querySelector('#start').click()");
        await Task.Delay(700);await Shot("prologue");
        await web.ExecuteScriptAsync("document.querySelector('[data-do=begin]')?.click()");
        await Task.Delay(2700);
        await Shot("world");
        await Check(true,"document.querySelectorAll('#actions .empty').length===8","Slots are not empty");
        await Key("KeyI");await Task.Delay(350);await Shot("satchel");await Key("Digit3");
        await Check(true,"document.querySelectorAll('[data-do=bind-2] svg').length===1","Assign blade");
        await Key("Digit3");await Click("close");
        await Key("Space");await Task.Delay(290);await Shot("roll");await Task.Delay(690);
        await web.ExecuteScriptAsync("document.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyM'}))");
        await Task.Delay(750);
        await Shot("atlas");
        var image=JsonSerializer.Deserialize<string>(await web.ExecuteScriptAsync("document.querySelector('#map').toDataURL()"));
        File.WriteAllBytes(Path.Combine(data,"map.png"),Convert.FromBase64String(image!.Split(',')[1]));
        await web.ExecuteScriptAsync("document.querySelector('[data-do=scale]').click()");
        await Task.Delay(400);
        image=JsonSerializer.Deserialize<string>(await web.ExecuteScriptAsync("document.querySelector('#map').toDataURL()"));
        File.WriteAllBytes(Path.Combine(data,"town.png"),Convert.FromBase64String(image!.Split(',')[1]));
        await Click("contacts");await Task.Delay(280);await Shot("contacts");
        await Check(true,"!!document.querySelector('[data-do^=pin-]')","Missing acquaintances");
        await web.ExecuteScriptAsync("document.querySelector('[data-do^=pin-]').click()");
        await Check(true,"!!document.querySelector('[data-do=followPin]')","Missing map pin");
        await Click("map");
        await web.ExecuteScriptAsync("(()=>{const c=document.getElementById('map'),b=c.getBoundingClientRect(),p=c.stones[0];c.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:b.x+b.width*p.x/c.width,clientY:b.y+b.height*p.y/c.height}))})()");
        await Check(true,"!!document.getElementById('map')&&!document.querySelector('[data-do=jump-home]')","Remote travel");
        await Click("zoom-in");
        await Check(true,"document.getElementById('map').viewport.zoom>1","Zoom failed");
        await Click("fit");await Click("close");
        await RequestClose();await Task.Delay(300);await Shot("confirm");
        await Check(true,"!!document.querySelector('[data-do=saveExit]')","Exit prompt missing");await Click("close");
        await Key("F5");
        await web.ExecuteScriptAsync("window.flushProgress?.()");
        await Task.Delay(500);
        if(saves.List().Length<2) throw new Exception("Missing autosave or manual save");
        await web.ExecuteScriptAsync("document.dispatchEvent(new KeyboardEvent('keydown',{code:'F9'}));document.querySelector('[data-do=load-0]').click()");
        await Task.Delay(400);
        if(await web.ExecuteScriptAsync("document.getElementById('hud').hidden")!="false") throw new Exception("Loading failed");
        string party=Path.Combine(data,"party.json");
        if(File.Exists(party)){
            var group=JsonSerializer.Deserialize<JsonElement>(File.ReadAllText(party));
            saves.Write(group.GetProperty("id").GetString()!,3,group);
            await web.ExecuteScriptAsync("document.dispatchEvent(new KeyboardEvent('keydown',{code:'F9'}))");
            await Task.Delay(450);
            await web.ExecuteScriptAsync("document.querySelector('[data-do=load-0]').click()");
            await Task.Delay(650);
            if(!(await web.ExecuteScriptAsync("document.getElementById('status').innerText.includes('Элен')")).Equals("true"))
                throw new Exception("Party not restored");
            await web.ExecuteScriptAsync("document.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}))");
            await Task.Delay(2200);
            await web.ExecuteScriptAsync("document.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}))");
            await Shot("party");
            await web.ExecuteScriptAsync("document.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyI'}))");
            await Task.Delay(400);
            if(await web.ExecuteScriptAsync("document.body.innerText.includes('Доспех Заводи')")!="true")
                throw new Exception("Equipment missing");
            await Shot("gear");
        }
        var tested="Local speech + music • WebView • editor • game • slots • roll • map • town • contacts • travel • quick save • load";
        foreach(var name in new[]{"signpost","room","cave","flour","cache","weaver","flock","archer","smith","inn","post","coming","ferry","boarders","clinic","ore","north","pass","wolves","fight","mill","burnt","tower","night","dream","choice"}){
            var sample=Path.Combine(data,name+".json");
            if(!File.Exists(sample))continue;
            var state=JsonSerializer.Deserialize<JsonElement>(File.ReadAllText(sample));
            saves.Write(state.GetProperty("id").GetString()!,3,state);
            await web.ExecuteScriptAsync("document.querySelector('[data-do=close]')?.click();document.dispatchEvent(new KeyboardEvent('keydown',{code:'F9'}))");
            await Task.Delay(650);
            await web.ExecuteScriptAsync("document.querySelector('[data-do=load-0]').click()");
            if(name=="fight")await RecordScene(true);
            if(name is "ferry" or "smith")await RecordScene();
            await Task.Delay(1300);
            if(await web.ExecuteScriptAsync("document.querySelector('#loading').hidden")!="true")
                throw new Exception(await web.ExecuteScriptAsync("document.body.innerText"));
            await Shot(name);
            if(name=="signpost"){
                await Key("KeyE");await Task.Delay(240);await Shot("travel");await Click("jump-home");await Task.Delay(415);
                await Check(true,"document.getElementById('status').innerText.includes('10:')","Travel time missing");
            }else if(name=="archer"){
                await web.ExecuteScriptAsync("document.querySelector('#view').dispatchEvent(new MouseEvent('mousedown',{button:2}))");
                await Task.Delay(1070);await Shot("aim");
                await Check(true,"!document.getElementById('reticle').hidden","Missing reticle");
                await web.ExecuteScriptAsync("document.querySelector('#view').dispatchEvent(new MouseEvent('mousedown',{button:0}));document.dispatchEvent(new MouseEvent('mouseup',{button:0}));document.dispatchEvent(new MouseEvent('mouseup',{button:2}))");
                await Task.Delay(500);await Check(true,"document.getElementById('reticle').hidden","Aim stuck");
            }else if(name=="smith"){
                await Task.Delay(980);await Shot("smith-lift");
                await Task.Delay(3940);await SaveRecording("smith");
            }else if(name=="post"){
                async Task WalkUntil(string code,string needle){
                    await web.ExecuteScriptAsync("document.dispatchEvent(new KeyboardEvent('keydown',{code:'"+code+"'}))");
                    var test="document.getElementById('interact').innerText.includes('"+needle+"')";
                    for(int i=0;i<130&&await web.ExecuteScriptAsync(test)!="true";i++)await Task.Delay(60);
                    await web.ExecuteScriptAsync("document.dispatchEvent(new KeyboardEvent('keyup',{code:'"+code+"'}))");
                    await Check(true,test,"Unreachable "+needle);
                }
                await Key("KeyE");await Task.Delay(330);await Shot("orders");
                await Check(true,"!!document.querySelector('[data-do=stand]')","Missing orders");
                await Key("KeyE");await Task.Delay(480);
                await RecordScene();
                await WalkUntil("KeyW","трубу");
                await Task.Delay(440);await Shot("spyglass");
                await Key("KeyE");await Task.Delay(2100);await Shot("passage");
                await Check(true,"document.querySelector('.sector.left')?.innerText.includes('Тёмные силуэты')","Wrong pass");
                await Key("KeyE");await Task.Delay(200);
                await WalkUntil("KeyA","Западная");
                await Task.Delay(540);await Shot("warning");await Key("KeyE");await Task.Delay(1040);
                await Shot("alarm");
                for(int i=0;i<60&&await web.ExecuteScriptAsync("!!document.querySelector('#modal [data-do=close]')")!="true";i++)await Task.Delay(130);
                await Check(true,"document.body.innerText.includes('Два свистка')","Missed signal");
                await SaveRecording("watch");await Shot("answer");await Key("KeyE");
                await Task.Delay(490);await Key("KeyE");await Task.Delay(390);
                await Check(true,"document.body.innerText.includes('Разделить вахту')","Missing final choice");
                await Shot("bell");await Click("answer-2");await Task.Delay(390);
                await Check(true,"document.body.innerText.includes('Час добровольцев')","Wrong ending");
                await Shot("ending");await Click("close");
            }else if(name=="ferry"||name=="boarders"){
                const string held="document.getElementById('interact').innerText.includes('Тянуть трос')";
                await Check(true,held,"Winch out of range");
                if(name=="ferry"){
                    await Check(true,"document.getElementById('labels').innerText.includes('Зажечь Искрой')","Prow target missing");
                    await web.ExecuteScriptAsync("document.querySelector('#view').dispatchEvent(new MouseEvent('mousedown',{button:0}));document.dispatchEvent(new MouseEvent('mouseup',{button:0}))");
                    await Task.Delay(580);
                }
                await web.ExecuteScriptAsync("document.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE'}))");
                await Task.Delay(1350);
                await Check(true,"!!document.querySelector('.rope')","Winch didn't turn");
                if(name=="ferry")await Shot("winch");
                const string done="!document.getElementById('quest').innerText.startsWith('Паром без рулевого')";
                for(int i=0;i<80&&await web.ExecuteScriptAsync(done)!="true";i++)await Task.Delay(110);
                await web.ExecuteScriptAsync("document.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyE'}))");
                await Task.Delay(940);
                var heading=name=="ferry"?"Чужой огонь":"Из-под воды";
                await Check(true,"document.getElementById('quest').innerText.includes('"+heading+"')","Ferry outcome missing");
                await Shot(name=="ferry"?"rescue":"drowned");
                if(name=="ferry"){
                    await Task.Delay(1600);
                    await SaveRecording("ferry");
                    await Key("KeyJ");await Task.Delay(280);await Shot("ferry-journal");
                    await Check(true,"document.body.innerText.includes('Рута ждёт')","Journal missing ferry");
                    await Click("close");
                }
            }else if(name=="fight"){
                await Check(true,"document.getElementById('interact').innerText.includes('Блок')","Block not active");
                await web.ExecuteScriptAsync("document.dispatchEvent(new MouseEvent('mouseup',{button:2}))");
                await Task.Delay(150);
                await Key("Tab");await Task.Delay(110);
                await Check(true,"document.getElementById('tip').innerText.includes('Снять захват')","Target missing");
                await Key("Tab");await Task.Delay(110);
                await Check(false,"document.getElementById('tip').innerText.includes('Снять захват')","Tab release failed");
                await Key("Tab");await Key("KeyX");await Task.Delay(110);
                await Check(false,"document.getElementById('tip').innerText.includes('Снять захват')","X release failed");
                await web.ExecuteScriptAsync("document.querySelector('#view').dispatchEvent(new MouseEvent('mousedown',{button:0}));document.dispatchEvent(new MouseEvent('mouseup',{button:0}))");
                await Task.Delay(306);await Shot("slash");await Task.Delay(570);
                await web.ExecuteScriptAsync("document.querySelector('#view').dispatchEvent(new MouseEvent('mousedown',{button:1}));document.dispatchEvent(new MouseEvent('mouseup',{button:1}))");
                await Task.Delay(226);await Shot("thrust");await Task.Delay(880);
                await Check(true,"document.getElementById('interact').innerText.includes('Обыскать')","Missing loot");
                await Shot("corpse");await Key("KeyE");await Task.Delay(180);await Shot("spoils");await Click("take-all");await Task.Delay(275);
                await Check(false,"document.getElementById('interact').innerText.includes('Обыскать')","Duplicate loot");
                await Key("Space");await Task.Delay(1200);
                await SaveRecording("combat");
            }else if(name=="mill"){
                await web.ExecuteScriptAsync("document.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyJ'}))");
                await Task.Delay(450);
                if(await web.ExecuteScriptAsync("document.body.innerText.includes('Лесопилка работает')")!="true")throw new Exception("Mill state missing");
                await Shot("journal");
            }else if(name=="choice"){
                await web.ExecuteScriptAsync("document.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE'}))");
                if(await web.ExecuteScriptAsync("!!document.querySelector('[data-do=signal-left]')")!="true")throw new Exception("No beacon in range");
                await web.ExecuteScriptAsync("document.querySelector('[data-do=signal-left]').click()");
                await Task.Delay(320);
                if(await web.ExecuteScriptAsync("document.querySelector('#modal').innerText.includes('Мира')")!="true")throw new Exception("No survivor on waking");
                await web.ExecuteScriptAsync("document.querySelector('[data-do=close]').click()");
                await Task.Delay(550);
                if(await web.ExecuteScriptAsync("document.querySelector('#hud').classList.contains('dream')")!="false")throw new Exception("Did not wake up");
                await Shot("awake");
            }else if(name=="dream"){
                if(await web.ExecuteScriptAsync("document.getElementById('hud').classList.contains('dream')")!="true")throw new Exception("Dream missing");
                await web.ExecuteScriptAsync("document.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}))");
                await Task.Delay(950);
                await web.ExecuteScriptAsync("document.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}))");
                await Shot("walk");
            }
            tested+=" • "+name;
        }
        File.WriteAllText(Path.Combine(data,"ok.txt"),tested);
        closing=true;Close();
    }
    void Message(object? sender,CoreWebView2WebMessageReceivedEventArgs args)
    {
        if(args.Source!=Url)return;
        void Reply(object obj)=>web.CoreWebView2.PostWebMessageAsJson(JsonSerializer.Serialize(obj));
        try
        {
            var msg=JsonSerializer.Deserialize<JsonElement>(args.WebMessageAsJson);
            var command=msg.GetProperty("cmd").GetString();
            if(studio){
                switch(command){
                    case "studio-ready":ready=true;Reply(new {cmd="studio-path",path=gallery.Folder,frames=gallery.Notes()});break;
                    case "studio-save":Reply(new {cmd="studio-saved",record=gallery.Save(msg)});break;
                    case "studio-folder" when !test:
                        Directory.CreateDirectory(gallery.Folder);
                        Process.Start(new ProcessStartInfo(gallery.Folder){UseShellExecute=true});break;
                    case "fullscreen":Toggle();break;
                }
                return;
            }
            switch(command)
            {
                case "gallery" when !test:
                    Process.Start(new ProcessStartInfo(Environment.ProcessPath!,"--gallery"){UseShellExecute=false,WorkingDirectory=AppContext.BaseDirectory});break;
                case "list":ready=true; Reply(new {cmd="list",entries=saves.List(),folder=saves.Folder,preview=false,manualOnly=!test||exitTest}); break;
                case "save":
                    int slot=msg.GetProperty("slot").GetInt32();
                    var state=msg.GetProperty("state");
                    saves.Write(state.GetProperty("id").GetString()!,slot,state);
                    if(msg.TryGetProperty("exit",out var exit)&&exit.GetBoolean()){
                        if(exitTest){
                            if(slot!=0||!state.GetProperty("sheathed").GetBoolean()||state.GetProperty("tracking").GetString()!="mill")
                                throw new Exception("Incomplete exit state");
                            File.WriteAllText(Path.Combine(data,"exit-ok.txt"),"No autosave, title bar cancel, menu quit, written and verified");
                        }
                        closing=true;Close();return;
                    }
                    Reply(new {cmd="saved",slot});
                    break;
                case "folder":
                    Directory.CreateDirectory(saves.Folder);
                    Process.Start(new ProcessStartInfo(saves.Folder){UseShellExecute=true});break;
                case "fullscreen":Toggle();break;
                case "quit":
                    if(exitTest)File.WriteAllText(Path.Combine(data,"discard-ok.txt"),"No autosave, title bar cancel, discard");
                    closing=true;Close();break;
            }
        }
        catch(Exception ex){Reply(new {cmd="error",error=ex.Message});}
    }
}
