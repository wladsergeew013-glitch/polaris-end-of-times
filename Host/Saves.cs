using System.Security.Cryptography;
using System.IO;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;

namespace LastBell;

// File names are constructed here. The renderer can only select a hero and one of four slots.
internal sealed class Saves(string directory)
{
    internal string Folder { get; } = directory;
    private static readonly Regex Id = new(@"\A[a-f0-9]{16}\z", RegexOptions.CultureInvariant);
    private string PathOf(string id, int slot)
    {
        if (!Id.IsMatch(id) || slot is < 0 or > 3) throw new InvalidDataException("Неверная ячейка");
        return Path.Combine(Folder, $"{id}-{slot}.json");
    }
    static string Hash(string data) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(data)));
    static void Check(JsonElement game, string id)
    {
        if (game.GetProperty("version").GetInt32()!=1 || game.GetProperty("id").GetString()!=id ||
            game.GetProperty("hero").GetProperty("name").GetString()?.Length is not (>=1 and <=24) ||
            game.GetProperty("seconds").GetDouble()<0 ||
            game.GetProperty("skills").ValueKind!=JsonValueKind.Object ||
            game.GetProperty("flags").ValueKind!=JsonValueKind.Object ||
            game.GetProperty("foes").ValueKind!=JsonValueKind.Array)
            throw new InvalidDataException("Неизвестный формат сохранения");
    }
    static JsonElement Read(string file, string id)
    {
        if (new FileInfo(file).Length>1024*1024) throw new InvalidDataException("Слишком большой файл");
        var root=JsonSerializer.Deserialize<JsonElement>(File.ReadAllText(file));
        var state=root.GetProperty("state");
        if (Hash(state.GetRawText())!=root.GetProperty("hash").GetString())
            throw new InvalidDataException("Не совпадает контрольная сумма");
        Check(state,id);
        return state;
    }
    static JsonElement? TryRead(string file, string id)
    {
        try { return Read(file,id); }
        catch(Exception ex) when (ex is IOException or InvalidOperationException or JsonException or
              KeyNotFoundException or FormatException or InvalidDataException) { return null; }
    }
    public void Write(string id, int slot, JsonElement game)
    {
        string file=PathOf(id,slot);
        Check(game,id);
        Directory.CreateDirectory(Folder);
        string data=JsonSerializer.Serialize(game);
        if (data.Length>500000) throw new InvalidDataException("Слишком большой файл");
        string temp=file+".tmp";
        using(var stream=new FileStream(temp,FileMode.Create,FileAccess.Write,FileShare.None))
        {
            stream.Write(Encoding.UTF8.GetBytes("{\"hash\":\""+Hash(data)+"\",\"state\":"+data+"}"));
            stream.Flush(true);
        }
        _=Read(temp,id);
        if (File.Exists(file) && TryRead(file,id)!=null) File.Replace(temp,file,file+".bak");
        else File.Move(temp,file,true);
    }
    public object[] List()
    {
        Directory.CreateDirectory(Folder);
        var results = new List<object>();
        var names = Directory.EnumerateFiles(Folder,"*.json*")
            .Select(x=>Path.GetFileName(x)).Where(x=>Regex.IsMatch(x,@"\A[a-f0-9]{16}-[0-3]\.json(\.bak)?\z"))
            .Select(x=>x[..18]).Distinct();
        foreach (var name in names)
        {
            string id=name[..16];
            int slot=name[17]-'0';
            string file=PathOf(id,slot);
            var state=TryRead(file,id);
            bool backup=state==null;
            if(backup){file+=".bak"; state=TryRead(file,id);}
            if(state!=null) results.Add(new {id,slot,state,backup, date=new DateTimeOffset(File.GetLastWriteTimeUtc(file)).ToUnixTimeMilliseconds()});
            else results.Add(new {id,slot,broken=true});
        }
        return results.ToArray();
    }
    internal static void Test(string folder)
    {
        var store=new Saves(folder);
        const string id="1234567890abcdef";
        var sample=JsonSerializer.SerializeToElement(new {version=1,id,hero=new {name="Лис"},seconds=1,skills=new{},flags=new{},foes=Array.Empty<int>()});
        store.Write(id,1,sample);
        store.Write(id,1,sample);
        store.Write(id,0,sample);
        File.WriteAllText(store.PathOf(id,1),"broken");
        if(store.List().Length!=2 || !JsonSerializer.Serialize(store.List()).Contains("\"backup\":true")) throw new Exception("Recovery");
        store.Write(id,1,sample);
        if(!File.Exists(store.PathOf(id,1)+".bak") || JsonSerializer.Serialize(store.List()).Contains("\"backup\":true")) throw new Exception("Repair");
        try { store.Write("../escape",0,sample); throw new Exception("Traversal"); } catch (InvalidDataException){}
    }
}
