// Microphone capture shared by Kirana, Barber and Cafe voice billing.
import {gate} from "./counter.mjs";
import {voiceRequest} from "./voiceApi";

export function release(x){
 if(!x)return;
 x.choose?.("cancel");x.abort();clearInterval(x.watch);clearInterval(x.tick);clearTimeout(x.guard);
 if(x.rec?.state==="recording")x.rec.stop();
 x.stream?.getTracks().forEach(t=>t.stop());
 try{x.source?.stop();}catch{}
 x.audio?.close().catch(()=>{});
}
export async function capture(x,reply,show,request=voiceRequest){
 const mime=["audio/webm","audio/mp4","audio/ogg"].find(m=>MediaRecorder.isTypeSupported(m));
 if(!mime)throw Error("Unsupported audio format");
 const frames=new Float32Array(x.meter.fftSize);
 const chunks=[];
 const recording=new Promise((resolve,reject)=>{
   const rec=x.rec=new MediaRecorder(x.stream,{mimeType:mime});
   rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
   rec.onerror=()=>reject(Error("Recording failed"));
   const start=performance.now();
   let last=0,heard=0;const detect=gate(reply);
   rec.onstop=()=>{
     clearInterval(x.tick);x.finish=null;
     x.stream.getAudioTracks().forEach(t=>t.enabled=false);
     if(!heard||!chunks.length||x.signal.aborted)return reject(Error("No clear speech"));
     resolve(new Blob(chunks,{type:mime}));
   };
   rec.start();
   x.finish=()=>{if(rec.state==="recording"&&performance.now()-start>240){heard=1;rec.stop();}};
   x.stream.getAudioTracks().forEach(t=>t.enabled=true);
   show(reply?"answer":"items");
   x.tick=setInterval(()=>{
     if(rec.state!=="recording")return;
     const now=performance.now(),elapsed=now-start;
     x.meter.getFloatTimeDomainData(frames);
     let power=0;for(const sample of frames)power+=sample*sample;
     if(x.fast){
       const event=detect(Math.sqrt(power/frames.length),elapsed);
       if(event){heard=event==="send"?1:0;rec.stop();}
       return;
     }
     if(Math.sqrt(power/frames.length)>0.014){last=now;heard++;}
     if(heard>=2&&now-last>(reply?950:1750))rec.stop();
     else if(elapsed>(reply?5600:22000)||(!heard&&elapsed>7500)){
       // Don't submit truncated orders or replies when the room never goes quiet.
       heard=0;rec.stop();
     }
   },45);
 });
 const clip=await recording;
 x.sent=performance.now();
 show("checking");
 const res=await request("transcribe",clip,mime,AbortSignal.any([x.signal,AbortSignal.timeout(40000)]));
 const data=await res.json();
 if(typeof data.transcript!=="string"||!data.transcript.trim())throw Error("No clear speech");
 return data.transcript.trim();
}
