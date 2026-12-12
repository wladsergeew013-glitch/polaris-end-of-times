using System.Runtime.InteropServices;
namespace LastBell;

// SAPI uses installed local voices. Never pass user-facing dialogue as SSML.
internal sealed class Speech : IDisposable
{
    dynamic? output,female,male;
    bool attempted;
    internal bool Speak(string line,bool low,int rate,bool quiet=false)
    {
        try{
            if(!attempted){
                attempted=true;
                var cat=Activator.CreateInstance(Type.GetTypeFromProgID("SAPI.SpObjectTokenCategory",true)!)!;
                dynamic category=cat;
                category.SetId(@"HKEY_LOCAL_MACHINE\SOFTWARE\Microsoft\Speech_OneCore\Voices",false);
                dynamic voices=category.EnumerateTokens("","");
                for(int i=0;i<voices.Count;i++){
                    dynamic token=voices.Item(i);
                    if(!((string)token.Id).Contains("ruRU",StringComparison.OrdinalIgnoreCase))continue;
                    if(((string)token.GetAttribute("Gender")).Equals("Male",StringComparison.OrdinalIgnoreCase))male=token;
                    else female=token;
                }
                if(male!=null||female!=null)output=Activator.CreateInstance(Type.GetTypeFromProgID("SAPI.SpVoice",true)!);
            }
            if(output==null)return false;
            Stop();
            output.Voice=low?(male??female):(female??male);
            output.Rate=Math.Clamp(rate,-3,3);
            output.Volume=85;
            if(quiet){
                dynamic sink=Activator.CreateInstance(Type.GetTypeFromProgID("SAPI.SpMemoryStream",true)!)!;
                output.AudioOutputStream=sink;
                output.Speak(line,16);
                return ((Array)sink.GetData()).Length>1000;
            }
            output.Speak(line[..Math.Min(line.Length,1300)],19);
            return true;
        }catch(Exception e){System.Diagnostics.Debug.WriteLine(e.Message);return false;}
    }
    internal void Stop(){try{if(output!=null)output.Speak("",3);}catch(COMException){}}
    public void Dispose(){Stop();if(output!=null)Marshal.FinalReleaseComObject(output);}
}
