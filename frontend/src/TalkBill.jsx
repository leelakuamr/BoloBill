import {languages} from "./shopSpeech.mjs";
import {connectLive} from "./liveClient.mjs";
import {agent} from "./assistant.mjs";
import {conversationalText,monetaryMetric} from "./shopAgent.mjs";
import {gate} from "./counter.mjs";
import {intentRequest,groundedIntent,additionSignature,shouldClarifyRepeat,needsSemanticAssist} from "./intentAgent.mjs";
import {freshTurn,sumCart} from "./cartTurns.mjs";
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
 x.choose?.("cancel");x.abort();clearInterval(x.watch);clearInterval(x.tick);clearTimeout(x.guard);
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
 const res=await voiceRequest("transcribe",clip,mime,AbortSignal.any([x.signal,AbortSignal.timeout(40000)]));
 const data=await res.json();
 if(typeof data.transcript!=="string"||!data.transcript.trim())throw Error("No clear speech");
 return data.transcript.trim();
}

export default function TalkBill({busy,blocked,cloud,priceType,payment,onReview,onSave,onDraft,onNavigate}){
 const {i18n}=useTranslation();
 const lang=Object.hasOwn(voices,i18n.resolvedLanguage)?i18n.resolvedLanguage:"en";
 const v=voices[lang],te=lang==="te",local=languages[lang];
 const [timing,time]=useState(""),interrupt=false;
 const [waiting,setWait]=useState(null),[info,setInfo]=useState("");
 const [repair,setRepair]=useState(null),[aiStatus,setAiStatus]=useState("");
 const [streaming,setStreaming]=useState(false);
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
 async function start(conversation=false,realtime=false){
   if(ref.current||busy||blocked)return;
   const x=ref.current=new AbortController();
   const live=()=>ref.current===x && dialog.current?.open && document.visibilityState==="visible";
   let order="",state=freshTurn();
   setWait(null);setInfo("");setRepair(null);setAiStatus("");setMode(conversation);setStreaming(realtime);setHeard("");setQuestion("items");
   time("");warn("");display([]);show("opening");dialog.current.showModal();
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

       if(realtime){
         await connectLive(x,voiceRequest,setHeard,show,time,interrupt);
         if(!live())return;
       }
       x.fast=true;
       x.cache=new Map();
       function choose(kind,rows=[]){
         return new Promise(resolve=>{
           x.pauseLive?.(true);x.choose=value=>{x.pauseLive?.(false);x.choose=null;setWait(null);resolve(value);};
           setWait({kind,rows});show("paused");
         });
       }
       async function assist(text,products,recent,local){
         if(text.length>420||/\d{7}/.test(text))return null;
         try{
           const {body,candidates}=intentRequest(text,state,products,recent);
           const r=await voiceRequest("transcribe/assist",JSON.stringify(body),"application/json",AbortSignal.any([x.signal,AbortSignal.timeout(17000)]));
           setAiStatus("");
           return groundedIntent(await r.json(),state,candidates,products,priceType,lang,cloud,text,local);
         }catch(e){if(live())setAiStatus(te?"AI అర్థం చేసుకునే service ప్రస్తుతం అందుబాటులో లేదు. Backend log చూడండి.":"AI interpretation service unavailable. Check backend log.");return groundedIntent(null,state,products,products,priceType,lang,cloud,text,local);}
       }
       const play=async(kind,delta=[])=>{
         const batch=state.cart;
         const body={lang,payment,count:1,paise:0};
         if(kind==="final"||kind==="billList"){
           body.count=batch.length;body.paise=sumCart(batch)*100;
           body.details=batch.map(({name,quantity,unit})=>({name,quantity,unit}));
           if(kind==="billList")body.prompt="billList";
         }else body.prompt=kind;
         if(delta.length){
           body.details=delta.map(({name,quantity,unit})=>({name,quantity,unit}));
           body.count=delta.length;
           if(kind==="ack"||kind==="updated"||kind==="reviewAI"||kind==="repeatAdd")body.paise=Math.round(sumCart(delta)*100);
         }
         if(kind==="unitIssue")body.details=[state.pending.unitIssue];
         if(kind==="clarify"){
           body.position=state.pending.index+1;
           const q=state.pending.suggestion;
           if(q)body.details=[{name:q.name,quantity:q.quantity,unit:q.unit}];
         }
         if(kind==="rate"||kind==="repeatLast"){
           const {name,quantity,unit}=state.info;body.details=[{name,quantity,unit}];
         }
         if(kind==="rate"||kind==="subtotal")body.paise=Math.round(state.value*100);
         setQuestion(kind);show("loading");
         if(kind==="inventory")body.report=state.report;
         if(kind==="help")body.topic=state.topic;
         if(kind==="clarifyIntent")body.reason=state.reason;
         if(kind==="ack"&&state.allStock)body.stockTotal=state.allStock;
         if(kind==="metric"){body.metric=state.metric.metric;if(state.metric.name!==undefined)body.metricName=state.metric.name;body.paise=Math.round(state.metric.value*(monetaryMetric(state.metric.metric)?100:1));}
         if(realtime)return x.speak(body);
         const key=JSON.stringify(body);
         let audio=x.cache.get(key);
         if(!audio){
           const res=await voiceRequest("bill-speech",key,"application/json",AbortSignal.any([x.signal,AbortSignal.timeout(16000)]));
           if(kind!=="final"&&res.headers.get("X-Bolo-Turn")!=="1")throw Error("Update Render first.");
           audio=await x.audio.decodeAudioData(await res.arrayBuffer());
           if(kind!=="final"&&x.cache.size<24)x.cache.set(key,audio);
         }
         if(!live())return;
         show("play");
         await new Promise((resolve,reject)=>{
           const node=x.source=x.audio.createBufferSource();
           node.buffer=audio;node.connect(x.audio.destination);node.onended=resolve;
           x.guard=setTimeout(()=>reject(Error("Playback timeout")),audio.duration*1000+4000);
           node.start();
           if(x.sent)time(((performance.now()-x.sent)/1000).toFixed(2)+" s");
           if(interrupt&&["ack","updated","subtotal","repeatLast","rate"].includes(kind)){
             const track=x.stream.getAudioTracks()[0];
             if(track.getSettings().echoCancellation===true){
               track.enabled=true;
               const data=new Float32Array(x.meter.fftSize);
               let hot=0;
               x.watch=setInterval(()=>{
                 x.meter.getFloatTimeDomainData(data);
                 const rms=Math.sqrt(data.reduce((a,b)=>a+b*b,0)/data.length);
                 hot=rms>.055?hot+1:0;
                 if(hot>=3){clearInterval(x.watch);node.stop();}
               },35);
             }
           }
         });
         clearInterval(x.watch);
         x.stream.getAudioTracks().forEach(t=>t.enabled=false);
         clearTimeout(x.guard);x.source=null;
         await new Promise(resolve=>setTimeout(resolve,140));
         return true;
       };
       let silentTurns=0,previousAddition=null,carryRaw=null;
       const recent=[];
       await play("hello");
       for(let round=0;live()&&round<60;round++){
         setQuestion(state.prompt);
         let raw;
         try{raw=carryRaw??(realtime?await x.next():await capture(x,state.prompt==="final",show));carryRaw=null;}
         catch(e){
           if(!live())return;
           if(e.message!=="No clear speech")throw e;
           if(state.prompt==="final")state={cart:state.cart,prompt:"items",target:""};
           if(++silentTurns>=3){stop();if(state.cart.length)onDraft(state.cart,"No clear speech");return;}
           await play("silent");continue;
         }
         if(!live())return;
         silentTurns=0;
         const products=cloud.products.filter(p=>!p.archived);
         setHeard(raw);setInfo("");
         let next=agent(state,raw,products,priceType,lang,cloud);
         // The semantic model is the primary interpreter for natural conversation.
         // Only explicit checkout, cancellation and pending-item confirmations
         // take the deterministic safety path. The model never approves a sale.
         const directReply=decision(conversationalText(raw),lang);
         const protectedTurn=next.prompt==="save"||next.prompt==="cancel"||
           (state.pending&&directReply!=="retry")||
           (directReply!=="retry"&&["listen","items","final","edit"].includes(next.prompt));
         if(!protectedTurn&&needsSemanticAssist(next)){
           show("checking");
           const interpreted=await assist(raw,products,recent,next);
           if(!live())return;
           if(interpreted&&interpreted.prompt!=="save")next=interpreted;
         }
         recent.push(raw);if(recent.length>3)recent.shift();
         if(shouldClarifyRepeat(state,next,previousAddition,raw,performance.now())){
           const delta=next.cart.slice(state.cart.length);
           await play("repeatAdd",delta);
           if(!live())return;
           let reply;
           try{reply=realtime?await x.next():await capture(x,true,show);}catch{continue;}
           if(!live())return;
           setHeard(reply);
           const chosen=decision(conversationalText(reply),lang);
           if(chosen!=="save"){
             // Non-confirmation never adds another item. Treat a fresh command
             // as the next turn rather than forcing the speaker to repeat it.
             if(chosen!=="cancel")carryRaw=reply;
             continue;
           }
         }
         const signature=additionSignature(state,next);
         if(signature)previousAddition={signature,at:performance.now()};
         const before=state;
         state=next;
         setRepair(state.pending||null);display(state.cart);
         if(state.metric&&state.metric.value!=null)setInfo((state.metric.name||state.metric.metric)+" · "+(monetaryMetric(state.metric.metric)?"₹":"")+state.metric.value);
         if(state.report)setInfo((state.report.name||"Stock")+" · "+state.report.rows.map(r=>r.quantity+" "+r.unit).join(" · "));
         if(state.info)setInfo(state.info.name+" · "+state.info.quantity+" "+state.info.unit+(state.prompt==="rate"?" · ₹"+state.value:""));
         if(state.prompt==="cancel"){stop();return;}
         if(state.prompt==="navigate"){
           if(onNavigate){await play("navigate");stop();onNavigate(state.page);return;}
           await play("unavailable");continue;
         }
         if(state.prompt==="save"){
           // Live speech has a separate explicit checkout command; a generic
           // acknowledgement is not sufficient to submit a financial record.
           if(realtime&&!/^(?:save|save bill|save the bill|save chey|save cheyyi|save cheyandi|సేవ్ చేయి|సేవ్ చెయ్|సేవ్ చెయ్యి|సేవ్ చేయండి|బిల్లు సేవ్ చేయి|బిల్లు సేవ్ చేయండి|సరే సేవ్ చేయి|సరే సేవ్ చెయ్)$/u.test(raw.normalize("NFC").toLowerCase().trim().replace(/[.!?।]+$/u,"").trim())){
             state={...state,prompt:"final"};
             if(await play("final")===false)state={...state,prompt:"items"};
             continue;
           }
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
         if(state.prompt==="listen")continue;
         const say=state.prompt==="more"?(state.cart.length>before.cart.length?"ack":"updated"):
           state.prompt==="quantity"?"askqty":state.prompt==="unknown"?"again":state.prompt;
         const delta=state.cart.filter(i=>!before.cart.some(b=>b.id===i.id&&b.quantity===i.quantity&&b.unit===i.unit));
         const played=await play(state.prompt==="clarify"&&state.pending?.unitIssue?"unitIssue":say,delta);
         // A queued/interrupted final reply must never arm voice checkout.
         if(state.prompt==="final"&&played===false)state={...state,prompt:"items"};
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
   <button type="button" disabled={busy||blocked} onClick={()=>start(true,false)}><AudioLines size={21}/>{te?"వాయిస్ బిల్లింగ్":"Voice Billing"}</button>
   <small>{blocked?(te?"ఖాళీ బిల్లుతో ప్రారంభించండి":"Start with an empty bill"):(te?"సహజంగా మాట్లాడండి. ఆడియో, అవసరమైన వస్తువుల పేర్లు Sarvam AIకి పంపబడతాయి.":"Talk naturally. Audio and relevant catalogue names are processed by Sarvam AI.")}</small>
   {error&&<p role="alert">{error}</p>}
   <dialog ref={dialog} onCancel={stop} aria-label={titles[lang]}>
     <strong>{streaming?"Live Voice":mode?(te?"వాయిస్ సంభాషణ":"Conversation"):titles[lang]}</strong>
     {mode&&heard&&<p dir="auto" style={{overflowWrap:"anywhere"}}>“{heard.slice(0,140)}”</p>}
     {repair&&<div role="status" style={{border:"1px solid #d1ac54",padding:12,borderRadius:12,background:"#fff6df",color:"#644509",overflowWrap:"anywhere"}}>
       <b>{te?"వస్తువు":"Check item"} {repair.index+1} · {repair.heard}</b>
       {repair.unitIssue?<p>{repair.unitIssue.name} · {repair.unitIssue.unit} · {local[11]}</p>:repair.suggestion?<p>{repair.suggestion.quantity} {repair.suggestion.unit} {repair.suggestion.name}? {te?"అవును / కాదు":"Yes / No"}</p>:<p>{te?"ఆ వస్తువు, పరిమాణం చెప్పండి లేదా స్కిప్ అనండి":"Repeat this item with quantity, or say skip."}</p>}
       {repair.draft.length>0&&<small>{te?"గుర్తించినవి · ఇంకా జోడించలేదు":"Recognized · pending"}<br/>{repair.draft.map(i=>i.quantity+" "+i.unit+" "+i.name).join(" · ")}</small>}
     </div>}
     {mode&&timing&&<small>{streaming?"Speech end event → audio":te?"ఆడియో పంపినప్పటి నుంచి సమాధానం వరకు":"Clip to reply"} · {timing}</small>}
     {aiStatus&&<small role="status" style={{color:"#9b4b00"}}>{aiStatus}</small>}
     {info&&<h3>{info}</h3>}
     {waiting&&<div role="status" style={{padding:12,background:"#fff6df",borderRadius:12}}>
       {waiting.kind==="ai"?<>
         <b>{te?"ఇవి జోడించాలా?":"Add these suggestions?"}</b>
         {waiting.rows.map(i=><p key={i.id}>{i.name} · {i.quantity} {i.unit} · ₹{i.amount}</p>)}
         <button type="button" onClick={()=>ref.current?.choose?.("add")}>{te?"చూశాను, జోడించు":"Confirm items"}</button>
       </>:<><b>{waiting.kind==="noise"?(te?"మాటలు స్పష్టంగా లేవు. మైక్ ఆపాను.":"Could not isolate speech. Mic paused."):(te?"మైక్ ఆపాను. బిల్లు సవరించవచ్చు.":"Mic paused. You can edit the draft.")}</b>
       {!!summary.length&&!repair&&question!=="quantity"&&<button type="button" onClick={()=>ref.current?.choose?.("total")}>{te?"ఉన్న వాటి మొత్తం వినండి":"Hear current total"}</button>}
       {!!summary.length&&<button type="button" onClick={()=>ref.current?.choose?.("edit")}>{te?"బిల్లు సవరించు":"Edit recognized items"}</button>}</>}
       <button type="button" onClick={()=>ref.current?.choose?.("retry")}>{te?"మళ్లీ మాట్లాడు":"Speak again"}</button>
     </div>}
     {mode&&!streaming&&["items","answer"].includes(phase)&&<button type="button" style={{background:"#096849",color:"white"}} onClick={()=>ref.current?.finish?.()}>{te?"మాట్లాడాను · ఇప్పుడే పంపు":"Send speech now"}</button>}
     {mode&&phase==="play"&&question!=="final"&&<button type="button" onClick={()=>streaming?ref.current?.cut?.():ref.current?.source?.stop()}>{te?"నేను మాట్లాడతాను":"Let me speak"}</button>}
     {summary.map(i=><p key={i.id}>{i.name} · {i.quantity} {i.unit} · ₹{i.amount}</p>)}
     {!!summary.length&&<h2>₹{summary.reduce((s,i)=>s+i.amount,0)} · {v[payment]}</h2>}
     <h3 hidden={!!waiting} role="status" data-step={phase}>{mode&&phase==="play"?(te?"వినండి":"Listen…"):mode&&phase==="items"&&repair?(te?"ఇప్పుడు చెప్పండి":"Listening for correction"):mode&&phase==="items"?(question==="askproduct"?(te?"వస్తువు చెప్పండి":"Say the product"):question==="quantity"?(te?"పరిమాణం చెప్పండి":"Say quantity and unit"):(te?"వింటున్నాను · మొత్తం కోసం చాలు అనండి":"Listening · "+local[9]+" → total")):label}</h3>
     {streaming&&question==="final"&&phase==="items"&&<p>{te?"సేవ్ చేయి అనండి":"Say save bill"}</p>}
     {phase==="answer"&&<><h2>{v.phrase}</h2><p>{v.commands.cancel[0]} / {v.commands.edit[0]}</p></>}
     {streaming&&repair&&<button type="button" onClick={()=>ref.current?.skipPending?.()}>{te?"ఈ ఒక్కటి వదిలేయి":"Skip this item"}</button>}
     {streaming&&!!summary.length&&!repair&&<button type="button" onClick={()=>{stop();onDraft(summary,"")}}>{te?"బిల్లు సవరించు":"Review draft"}</button>}
     <button type="button" onClick={()=>{if(summary.length){stop();onDraft(summary,repair?"Unresolved item not added":"");}else stop();}}>{te?"బిల్లు చూడండి / ముగించండి":"Finish voice / review bill"}</button>
   </dialog>
 </div>;
}
