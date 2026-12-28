export async function connectLive(x,request,partial,show,time,barge){
 const ctx=x.audio;
 if(!ctx.audioWorklet||ctx.sampleRate<16000)throw Error("Use Chrome via localhost or HTTPS.");
 const [r]=await Promise.all([request("transcribe/ticket","{}","application/json",AbortSignal.any([x.signal,AbortSignal.timeout(10000)])),ctx.audioWorklet.addModule(new URL("./liveMic.js",import.meta.url))]);
 const {token}=await r.json();
 if(x.signal.aborted)return;
 const url=new URL("/api/transcribe/live",r.url);url.protocol=url.protocol==="https:"?"wss:":"ws:";
 const ws=new WebSocket(url,token);
 const node=new AudioWorkletNode(ctx,"bolo-live",{channelCount:1,channelCountMode:"explicit"});
 const mic=ctx.createMediaStreamSource(x.stream);
 const track=x.stream.getAudioTracks()[0];
 let closed,ready=false,waiting,seq=0,playback,speaking=false,paused=false,ended=0,protectedPlayback=false;
 const queue=[];
 let began,failed;
 const connected=new Promise((resolve,reject)=>{began=resolve;failed=reject});
 const canTalk=barge&&track.getSettings().echoCancellation===true;
 const deadline=setTimeout(()=>fail("Voice connection timed out"),12000);
 let idle;
 function reset(){clearTimeout(idle);idle=setTimeout(()=>fail("Mic paused after inactivity"),45000)}
 function fail(message){
  if(closed)return;
  closed=Error(message);failed(closed);clearTimeout(deadline);clearTimeout(idle);
  playback?.abort();track.enabled=false;mic.disconnect();node.disconnect();ws.close();
  waiting?.reject(closed);waiting=null;
  x.choose?.("cancel");
 }
 x.signal.addEventListener("abort",()=>fail("Stopped"),{once:true});
 ws.onerror=()=>fail("Live connection unavailable. Check backend and voice access.");
 ws.onclose=e=>fail(e.reason||"Live connection ended");
 node.port.onmessage=({data})=>{
  if(closed||!ready||ws.readyState!==1)return;
  if(ws.bufferedAmount>96000)return fail("Network too slow. Check draft.");
  ws.send(track.enabled?data:new ArrayBuffer(1280));
 };
 const enable=()=>{track.enabled=ready&&!paused&&!closed&&(!playback||(canTalk&&!protectedPlayback))};
 ws.onmessage=e=>{
  const m=JSON.parse(e.data);
  if(closed||m.seq<=seq)return;
  seq=m.seq;
  if(m.event==="session.begin"&&!ready){
   clearTimeout(deadline);ready=true;began();enable();mic.connect(node);node.connect(ctx.destination);show("items");reset();return;
  }
  if(!ready||paused||!track.enabled)return;
  if(m.event==="vad.speech_start"||m.event==="transcript.partial"){
   reset();speaking=true;playback?.abort();show("items");
   if(m.text)partial(m.text);
  }
  if(m.event==="vad.speech_end"){ended=performance.now();speaking=false;}
  if(m.event!=="transcript.final")return;
  speaking=false;
  if(!m.text?.trim())return;
  reset();playback?.abort();
  const item={text:m.text.trim(),at:ended||performance.now()};ended=0;
  if(waiting){waiting.resolve(item);waiting=null}
  else if(queue.length<6)queue.push(item);
  else fail("Too many pending turns. Check draft.");
 };
 x.pauseLive=value=>{paused=value;enable()};
 x.cut=()=>playback?.abort();
 x.skipPending=()=>{
  if(!waiting||closed||paused||speaking)return;
  waiting.resolve({text:"skip",at:performance.now()});waiting=null;
 };
 x.next=async()=>{
  if(closed)throw closed;
  if(ready)show("items");
  const item=queue.shift()||await new Promise((resolve,reject)=>{waiting={resolve,reject}});
  x.sent=item.at;return item.text;
 };
 x.speak=async body=>{
  if(closed)throw closed;
  if(queue.length||speaking)return false;
  x.sent??=performance.now();
  protectedPlayback=!body.prompt||["reviewAI","repeatAdd"].includes(body.prompt)||["confirm","ask"].includes(body.menu?.kind);
  const controller=playback=new AbortController(),nodes=new Set();
  enable();
  const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(34000)]);
  let next=0,tail="",last,complete=false,carry="";
  const stop=()=>{for(const n of nodes){try{n.stop()}catch{}}};
  signal.addEventListener("abort",stop,{once:true});
  try{
   const response=await request("bill-speech",JSON.stringify({...body,live:true}),"application/json",signal);
   if(!response.headers.get("content-type")?.includes("ndjson"))throw Error("Update backend for Live Voice.");
   const stream=response.body.pipeThrough(new TextDecoderStream()).getReader();
   for(;;){
    const part=await stream.read();
    if(part.done||signal.aborted)break;
    const lines=(tail+part.value).split("\n");tail=lines.pop();
    for(const line of lines){
     if(!line)continue;
     const f=JSON.parse(line);
     if(f.done===true){complete=true;continue}
     if(!f.audio)throw Error("Incomplete audio response.");
     let raw=carry+atob(f.audio);carry=raw.length%2?raw.slice(-1):"";
     const size=raw.length>>1;if(!size)continue;
     const buffer=ctx.createBuffer(1,size,16000),samples=buffer.getChannelData(0);
     for(let i=0;i<size;i++)samples[i]=((raw.charCodeAt(i*2)|(raw.charCodeAt(i*2+1)<<8))<<16>>16)/32768;
     const n=ctx.createBufferSource();n.buffer=buffer;n.connect(ctx.destination);nodes.add(n);
     last=new Promise(resolve=>{n.onended=()=>{nodes.delete(n);resolve()}});
     if(!next){show("play");time(((performance.now()-x.sent)/1000).toFixed(2)+" s")}
     next=Math.max(ctx.currentTime+.02,next);n.start(next);next+=buffer.duration;
    }
   }
   if(signal.aborted)return false;
   if(!complete||carry||!last)throw Error("Voice interrupted. Check draft.");
   await last;
   return !signal.aborted;
  }catch(e){stop();if(!controller.signal.aborted)throw e;return false;}
  finally{signal.removeEventListener("abort",stop);playback=null;protectedPlayback=false;enable()}
 };
 await connected;
}
