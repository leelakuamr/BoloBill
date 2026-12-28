"use strict";
const {WebSocket,WebSocketServer}=require("ws");
const {socketConfig}=require("./ttsProfile.cjs");
const {randomBytes}=require("node:crypto");
const options=key=>({headers:{"Api-Subscription-Key":key},handshakeTimeout:8000,perMessageDeflate:false,maxPayload:2**20});
function attach(app,env,origins,authorize,limit,Dial=WebSocket){
 const tickets=new Map(),active=new Set();
 const wss=new WebSocketServer({noServer:true,perMessageDeflate:false,maxPayload:4096});
 app.post("/api/transcribe/ticket",limit(20,()=>"all"),authorize,limit(6,r=>r.voiceUser),(req,res)=>{
  const origin=req.get("origin");
  if(!origin||!origins.has(origin))return res.sendStatus(403);
  if(!env.SARVAM_API_KEY)return res.sendStatus(503);
  const token=randomBytes(24).toString("hex");
  tickets.set(token,{origin,user:req.voiceUser});
  setTimeout(()=>tickets.delete(token),15000).unref();
  res.json({token});
 });
 const listen=app.listen.bind(app);
 app.listen=(...args)=>{
  const server=listen(...args);
  server.on("upgrade",(req,socket,head)=>{
   const token=req.headers["sec-websocket-protocol"],t=tickets.get(token);
   if(req.url!=="/api/transcribe/live"||!t||t.origin!==req.headers.origin||active.has(t.user))return socket.destroy();
   tickets.delete(token);
   wss.handleUpgrade(req,socket,head,client=>{
    active.add(t.user);
    const uri="wss://api.sarvam.ai/speech-to-text-realtime/ws?model=saaras:v4&language_code=auto&mode=transcribe&encoding=linear16&sample_rate=16000&endpointing=vad&silence_duration_ms=650&prefix_padding_ms=300&min_speech_duration_ms=180";
    const stt=new Dial(uri,options(env.SARVAM_API_KEY));
    let ready=false,closed=false,bytes=0,seq=0;
    const start=Date.now();
    const timer=setTimeout(()=>close("Time limit"),180000);
    function close(reason){
     if(closed)return;
     closed=true;clearTimeout(timer);active.delete(t.user);
     if(client.readyState===1)client.close(1000,reason);
     if(stt.readyState===1){
      stt.send('{"event":"end"}');
      setTimeout(()=>stt.terminate(),1500).unref();
     }else if(stt.readyState===0)stt.terminate();
    }
    client.on("error",()=>close("Audio link failed")).on("close",()=>close("Stopped"));
    stt.on("error",()=>close("Sarvam connection failed")).on("close",()=>close("Speech session ended"));
    stt.on("message",raw=>{
     try{
      const {event,text}=JSON.parse(raw);
      if(event==="session.end"){stt.close();return close("Session ended")}
      if(closed)return;
      if(event==="error")return close("Check Sarvam configuration");
      if(event==="session.begin")ready=true;
      if(!["session.begin","transcript.partial","transcript.final","vad.speech_start","vad.speech_end"].includes(event))return;
      if(typeof text==="string"&&text.length>600)return close("Order too long");
      if(client.readyState===1)client.send(JSON.stringify({event,text,seq:++seq}));
     }catch{close("Bad speech response")}
    });
    client.on("message",(frame,binary)=>{
     bytes+=frame.length;
     if(!ready||!binary||frame.length!==1280||bytes>64000+34*(Date.now()-start)||stt.bufferedAmount>128000||stt.readyState!==1)return close("Audio interrupted");
     stt.send(frame,{binary:true});
    });
   });
  });
  return server;
 };
}
function speak(res,key,lang,speaker,text,Dial=WebSocket,env={}){
 const {model,config}=socketConfig(env,lang,speaker);
 const ws=new Dial("wss://api.sarvam.ai/text-to-speech/ws?model="+encodeURIComponent(model)+"&send_completion_event=true",options(key));
 let done=false,bytes=0;
 const timeout=setTimeout(()=>end(false),30000);
 function end(ok){
  if(done)return;
  done=true;clearTimeout(timeout);
  if(!res.destroyed){
   if(!ok&&!res.headersSent)res.sendStatus(502);
   else res.end(JSON.stringify({done:ok&&bytes>0})+"\n");
  }
  if(ws.readyState===1)ws.close();else if(ws.readyState===0)ws.terminate();
 }
 res.once("close",()=>end(false));
 ws.on("error",()=>end(false)).on("close",()=>end(false));
 ws.on("open",()=>{
  ws.send(JSON.stringify({type:"config",data:config}));
  ws.send(JSON.stringify({type:"text",data:{text}}));
  ws.send(JSON.stringify({type:"flush"}));
 });
 ws.on("message",raw=>{
  if(done)return;
  try{
   const {type,data}=JSON.parse(raw);
   if(type==="event"&&data?.event_type==="final")return end(true);
   if(type==="error")return end(false);
   if(type!=="audio")return;
   if(typeof data?.audio!=="string"||(bytes+=data.audio.length)>2300000)return end(false);
   if(!res.headersSent)res.set("Content-Type","application/x-ndjson").set("X-Accel-Buffering","no");
   res.write(JSON.stringify({audio:data.audio})+"\n");
  }catch{end(false)}
 });
}
module.exports={attach,speak};
