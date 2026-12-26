using System.IO;
using System.Text;
using System.Text.Encodings.Web;
using System.Text.Json;

namespace LastBell;

// Only the host chooses a path. A note travels with its full resolution frame
// and records enough of the camera to repeat the inspection on a revised mesh.
internal sealed class Gallery(string folder)
{
    internal string Folder { get; }=folder;
    static readonly JsonSerializerOptions Opt=new(){Encoder=JavaScriptEncoder.UnsafeRelaxedJsonEscaping,WriteIndented=true};
    internal object Save(JsonElement msg)
    {
        const string prefix="data:image/png;base64,";
        var value=msg.GetProperty("png").GetString();
        if(value is null||value.Length>48*1024*1024||!value.StartsWith(prefix,StringComparison.Ordinal))
            throw new InvalidDataException("Не удалось прочитать кадр.");
        var bytes=Convert.FromBase64String(value[prefix.Length..]);
        if(bytes.Length<32||!bytes.AsSpan(0,8).SequenceEqual(new byte[]{137,80,78,71,13,10,26,10}))
            throw new InvalidDataException("Неверный формат кадра.");
        var info=msg.GetProperty("info");
        string memo=msg.GetProperty("memo").GetString()??"";
        if(info.GetRawText().Length>6000||memo.Length>1800||info.GetProperty("id").GetString()?.Length is not (>=1 and <=64))
            throw new InvalidDataException("Слишком длинная заметка.");
        Directory.CreateDirectory(Folder);
        var id=$"{DateTime.Now:yyyy-MM-dd_HH-mm-ss-fff}_{Guid.NewGuid():N}"[..29];
        string file=id+".png";
        var note=new {info,memo,file};
        using (var stream=new FileStream(Path.Combine(Folder,file),FileMode.CreateNew,FileAccess.Write,FileShare.None))
            stream.Write(bytes);
        using var entry=new FileStream(Path.Combine(Folder,id+".json"),FileMode.CreateNew,FileAccess.Write,FileShare.None);
        JsonSerializer.Serialize(entry,note,Opt);
        return note;
    }
    internal JsonElement[] Notes()
    {
        if(!Directory.Exists(Folder))return [];
        var result=new List<JsonElement>();
        foreach(var file in Directory.EnumerateFiles(Folder,"*.json").OrderDescending().Take(250)){
            try{
                if(new FileInfo(file).Length>32768)continue;
                var entry=JsonSerializer.Deserialize<JsonElement>(File.ReadAllText(file));
                var info=entry.GetProperty("info");
                if(string.IsNullOrEmpty(info.GetProperty("id").GetString())||info.GetProperty("view").ValueKind!=JsonValueKind.Object||
                   !info.GetProperty("stamp").TryGetDateTime(out _)||info.GetProperty("label").ValueKind!=JsonValueKind.String)continue;
                result.Add(entry);
            }catch(Exception ex) when (ex is IOException or UnauthorizedAccessException or InvalidOperationException or JsonException or KeyNotFoundException){ }
        }
        return result.ToArray();
    }
}
