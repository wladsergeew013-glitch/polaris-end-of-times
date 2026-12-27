// Offline binary assets are embedded in ES modules so WebView2 can load
// them under the same policy as the game script, including without a server.
export function binary(base64){
  if(Uint8Array.fromBase64)return Uint8Array.fromBase64(base64);
  const bytes=atob(base64),data=new Uint8Array(bytes.length);
  for(let i=0;i<bytes.length;i++)data[i]=bytes.charCodeAt(i);
  return data;
}
