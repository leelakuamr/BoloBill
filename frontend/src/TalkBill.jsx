import {freshTurn,turn,sumCart} from "./cartTurns.mjs";
import {useEffect,useRef,useState} from "react";
import {useTranslation} from "react-i18next";
import {AudioLines} from "lucide-react";
import {voiceRequest} from "./voiceApi";
import {reviewRows,voiceBillItems} from "./voiceItem";
import {voices,decision} from "./billLanguages.mjs";
import "./TalkBill.css";

const titles={
 en:"Start voice bill",te:"మాట్లాడి బిల్లు చేయండి",hi:"बोलकर बिल बनाएँ",ta:"பேசி பில் உருவாக்கவும்",
 kn:"ಮಾತನಾಡಿ ಬಿಲ್ ಮಾಡಿ",ml:"സംസാരിച്ച് ബിൽ തയ്യാറാക്കുക",mr:"बोलून बिल बनवा",bn:"বলে বিল তৈরি করুন",
 gu:"બોલીને બિલ બનાવો",pa:"ਬੋਲ ਕੇ ਬਿੱਲ ਬਣਾਓ",or:"କହି ବିଲ୍ କରନ୍ତୁ"
};

function release(x){
 if(!x)return;
 x.abort();clearInterval(x.tick);clearTimeout(x.guard);
 if(x.rec?.state==="recording")x.rec.stop();
 x.stream?.getTracks().forEach(t=>t.stop());
 try{x.source?.stop();}catch{}
 x.audio?.close().catch(()=>{});
}
async function capture(x,reply,show){
 const mime=["audio/webm","audio/mp4","audio/ogg"].find(m=>MediaRecorder.isTypeSupported(m));
 if(!mime)throw Error("Unsupported audio format");
 const frames=new Float32Array(x.meter.fftSize);
 const chunks=[];
 const recording=new Promise((resolve,reject)=>{
   const rec=x.rec=new MediaRecorder(x.stream,{mimeType:mime});
   rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
   rec.onerror=()=>reject(Error("Recording failed"));
   const start=performance.now();
   let last=0,heard=0;
   rec.onstop=()=>{
     clearInterval(x.tick);
     x.stream.getAudioTracks().forEach(t=>t.enabled=false);
     if(!heard||!chunks.length||x.signal.aborted)return reject(Error("No clear speech"));
     resolve(new Blob(chunks,{type:mime}));
   };
   rec.start();
   x.stream.getAudioTracks().forEach(t=>t.enabled=true);
   show(reply?"answer":"items");
   x.tick=setInterval(()=>{
     if(rec.state!=="recording")return;
     const now=performance.now(),elapsed=now-start;
     x.meter.getFloatTimeDomainData(frames);
     let power=0;for(const sample of frames)power+=sample*sample;
     if(Math.sqrt(power/frames.length)>0.014){last=now;heard++;}
     if(heard>=2&&now-last>(reply?950:1750))rec.stop();
     else if(elapsed>(reply?5600:22000)||(!heard&&elapsed>7500)){
       // Don't submit truncated orders or replies when the room never goes quiet.
       heard=0;rec.stop();
     }
   },45);
 });
 const clip=await recording;
 show("checking");
 const res=await voiceRequest("transcribe",clip,mime,AbortSignal.any([x.signal,AbortSignal.timeout(40000)]));
 const data=await res.json();
 if(typeof data.transcript!=="string"||!data.transcript.trim())throw Error("No clear speech");
 return data.transcript.trim();
}

export default function TalkBill({busy,blocked,cloud,priceType,payment,onReview,onSave,onDraft}){
 const {i18n}=useTranslation();
 const lang=Object.hasOwn(voices,i18n.resolvedLanguage)?i18n.resolvedLanguage:"en";
 const v=voices[lang],te=lang==="te";
 const [repair,setRepair]=useState(null);
 const [mode,setMode]=useState(false),[heard,setHeard]=useState(""),[question,setQuestion]=useState("items");
 const ref=useRef(null),dialog=useRef(null);
 const [phase,show]=useState("idle"),[summary,display]=useState([]),[error,warn]=useState("");
 function stop(){
   const x=ref.current;ref.current=null;release(x);dialog.current?.close();
 }
 useEffect(()=>{
   function hide(){if(document.visibilityState!=="visible")stop();}
   document.addEventListener("visibilitychange",hide);
   return ()=>{document.removeEventListener("visibilitychange",hide);stop();};
 },[lang]);
 async function start(conversation=false){
   if(ref.current||busy||blocked)return;
   const x=ref.current=new AbortController();
   const live=()=>ref.current===x && dialog.current?.open && document.visibilityState==="visible";
   let order="",state=freshTurn();
   setRepair(null);setMode(conversation);setHeard("");setQuestion("items");
   warn("");display([]);show("opening");dialog.current.showModal();
   try{
     x.audio=new AudioContext();
     await x.audio.resume();
     if(!live())return;
     x.stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
     if(!live()){x.stream.getTracks().forEach(t=>t.stop());return;}
     x.stream.getAudioTracks().forEach(t=>t.enabled=false);
     x.meter=x.audio.createAnalyser();x.meter.fftSize=2048;
     x.audio.createMediaStreamSource(x.stream).connect(x.meter);
     if(conversation){

       const play=async(kind)=>{
         const batch=state.cart;
         const full=kind==="final"||kind==="more";
         const body={lang,payment,count:batch.length||1,paise:sumCart(batch)*100};
         if(full)body.details=batch.map(({name,quantity,unit})=>({name,quantity,unit}));
         if(kind==="clarify"){
           body.position=state.pending.index+1;
           const q=state.pending.suggestion;
           body.count=1;
           if(q)body.details=[{name:q.name,quantity:q.quantity,unit:q.unit}];
         }
         setQuestion(kind);
         if(kind!=="final")body.prompt=kind;
         show("loading");
         const res=await voiceRequest("bill-speech",JSON.stringify(body),"application/json",AbortSignal.any([x.signal,AbortSignal.timeout(35000)]));
         if(kind!=="final"&&res.headers.get("X-Bolo-Turn")!=="1")throw Error("Update the Render backend first.");
         const audio=await x.audio.decodeAudioData(await res.arrayBuffer());
         if(!live())return;
         show("play");
         await new Promise((resolve,reject)=>{
           const node=x.source=x.audio.createBufferSource();
           node.buffer=audio;node.connect(x.audio.destination);node.onended=resolve;
           x.guard=setTimeout(()=>reject(Error("Playback timeout")),audio.duration*1000+4000);
           node.start();
         });
         clearTimeout(x.guard);
         await new Promise(resolve=>setTimeout(resolve,400));
       };
       for(let round=0;live()&&round<24;round++){
         setQuestion(state.prompt);
         let raw;
         try{raw=await capture(x,state.prompt==="final",show);}
         catch(e){
           if(!live())return;
           if(e.message!=="No clear speech"||state.prompt==="silent")throw e;
           if(state.pending)throw Error(te?"అసంపూర్ణ ఆర్డర్ సేవ్ కాలేదు.":"Unfinished order was not saved.");
           state={cart:state.cart,prompt:"silent",target:""};await play("silent");continue;
         }
         if(!live())return;
         setHeard(raw);
         state=turn(state,raw,cloud.products.filter(p=>!p.archived),priceType,lang);
         setRepair(state.pending||null);
         display(state.cart);
         if(state.prompt==="cancel"){stop();return;}
         if(state.prompt==="save"){
           stop();
           const ok=await onSave(state.cart,sumCart(state.cart));
           if(ok&&document.visibilityState==="visible"){
             let url;
             try{
               const r=await voiceRequest("bill-speech",JSON.stringify({lang,payment,count:1,paise:0,prompt:"saved"}),"application/json");
               if(r.headers.get("X-Bolo-Turn")!=="1"||document.visibilityState!=="visible")return;
               url=URL.createObjectURL(await r.blob());
               const player=new Audio(url);
               player.onended=player.onerror=()=>URL.revokeObjectURL(url);
               await player.play();
             }catch{if(url)URL.revokeObjectURL(url);}
           }
           return;
         }
         await play(state.prompt);
       }
       if(live())throw Error("Session limit reached. Review the draft.");
       return;
     }
     order=await capture(x,false,show);
     if(!live())return;
     const parse=()=>reviewRows(order,cloud.products.filter(p=>!p.archived),priceType,[]);
     const rows=parse();
     const valid=rows.length>0&&rows.length<=12&&rows.every(({draft:d,short})=>{
       if(!d?.product||short)return false;
       const price=priceType==="wholesale"&&Number(d.product.wholesalePrice)>0?d.product.wholesalePrice:d.product.retailPrice;
       return Number(d.rate)===Number(price);
     });
     const batch=valid?voiceBillItems(rows):[];
     if(!batch.length)throw Error(te?"పేరు, ధర లేదా స్టాక్ సరిచూడండి.":"Review product, price or stock.");
     const total=batch.reduce((s,i)=>s+i.amount,0);
     if(!(total>0))throw Error("Check total");
     display(batch);show("loading");
     const details=batch.map(({name,quantity,unit})=>({name,quantity,unit}));
     const res=await voiceRequest("bill-speech",JSON.stringify({lang,payment,count:batch.length,paise:Math.round(total*100),details}),"application/json",AbortSignal.any([x.signal,AbortSignal.timeout(35000)]));
     const audio=await x.audio.decodeAudioData(await res.arrayBuffer());
     if(!live())return;
     show("play");
     await new Promise((resolve,reject)=>{
       const node=x.source=x.audio.createBufferSource();
       node.buffer=audio;node.connect(x.audio.destination);
       node.onended=resolve;
       x.guard=setTimeout(()=>reject(Error("Playback timed out")),audio.duration*1000+4000);
       node.start();
     });
     clearTimeout(x.guard);
     await new Promise(resolve=>setTimeout(resolve,350));
     if(!live())return;
     const reply=await capture(x,true,show);
     if(!live())return;
     const action=decision(reply,lang);
     if(action==="cancel"){stop();return;}
     if(action==="edit"){stop();onReview(order);return;}
     if(action!=="save")throw Error(v.mismatch+" "+reply.slice(0,64));
     if(JSON.stringify(parse())!==JSON.stringify(rows))throw Error("Product or stock changed.");
     stop();onSave(batch,total);
   }catch(e){
     if(!live())return;
     const reason=e.name==="NotAllowedError"?v.permission:e.message;
     stop();
     if(conversation&&state.cart.length){onDraft(state.cart,reason);return;}
     if(order)onReview(order);
     warn((te?"బిల్లు సేవ్ కాలేదు. ":"Bill not saved. ")+reason);
   }
 }
 const label={opening:"…",items:te?"వింటున్నాను. వస్తువులు, పరిమాణం చెప్పండి":v.recording,
 checking:v.checking,loading:v.loading,play:te?"వినండి. మైక్ ఇంకా ఆఫ్‌లో ఉంది.":v.play,
 answer:te?"ఇప్పుడు చెప్పండి":v.recording}[phase];
 return <div className="talkbill">
   <button type="button" disabled={busy||blocked} onClick={()=>start(false)}><AudioLines size={21}/>{titles[lang]}</button>
   <small>{blocked?(te?"ఖాళీ బిల్లుతో ప్రారంభించండి":"Start with an empty bill"):te?"వస్తువులు చెప్పండి · మొత్తం వినండి · సరే అంటే సేవ్ అవుతుంది":"Say items · Hear total · OK saves the bill"}</small>
   {["te","en"].includes(lang)&&<>
     <button className="converse" type="button" disabled={busy||blocked} onClick={()=>start(true)}><AudioLines size={20}/>{te?"మాట్లాడుతూ బిల్లు చేయండి":"Start conversation"}</button>
     <small>{te?"వస్తువులు చెప్పండి · మొత్తం కోసం చాలు అనండి · తర్వాత సరే అంటే సేవ్":"Say items · Done reads the total · Then OK saves"}</small>
   </>}
   {error&&<p role="alert">{error}</p>}
   <dialog ref={dialog} onCancel={stop} aria-label={titles[lang]}>
     <strong>{mode?(te?"వాయిస్ సంభాషణ":"Conversation"):titles[lang]}</strong>
     {mode&&heard&&<p dir="auto" style={{overflowWrap:"anywhere"}}>“{heard.slice(0,140)}”</p>}
     {repair&&<div role="status" style={{border:"1px solid #d1ac54",padding:12,borderRadius:12,background:"#fff6df",color:"#644509",overflowWrap:"anywhere"}}>
       <b>{te?"మళ్లీ చెప్పండి":"Check item"} {repair.index+1} · {repair.heard}</b>
       {repair.suggestion?<p>{repair.suggestion.quantity} {repair.suggestion.unit} {repair.suggestion.name}? {te?"అవును / కాదు":"Yes / No"}</p>:<p>{te?"ఆ వస్తువు, పరిమాణం చెప్పండి లేదా స్కిప్ అనండి":"Repeat this item with quantity, or say skip."}</p>}
       {repair.draft.length>0&&<small>{te?"గుర్తించినవి · ఇంకా జోడించలేదు":"Recognized · pending"}<br/>{repair.draft.map(i=>i.quantity+" "+i.unit+" "+i.name).join(" · ")}</small>}
     </div>}
     {summary.map(i=><p key={i.id}>{i.name} · {i.quantity} {i.unit} · ₹{i.amount}</p>)}
     {!!summary.length&&<h2>₹{summary.reduce((s,i)=>s+i.amount,0)} · {v[payment]}</h2>}
     <h3 role="status" data-step={phase}>{mode&&phase==="play"&&question!=="final"?(te?"వినండి · ఇంకా మాట్లాడకండి":"Listen, then speak when the mic opens"):mode&&phase==="items"&&repair?(te?"ఇప్పుడు చెప్పండి":"Listening for correction"):mode&&phase==="items"?(question==="quantity"?(te?"పరిమాణం చెప్పండి":"Say quantity and unit"):(te?"వింటున్నాను · మొత్తం కోసం చాలు అనండి":"Listening · Say done for the total")):label}</h3>
     {phase==="answer"&&<><h2>{v.phrase}</h2><p>{v.commands.cancel[0]} / {v.commands.edit[0]}</p></>}
     <button type="button" onClick={stop}>{v.cancel}</button>
   </dialog>
 </div>;
}
