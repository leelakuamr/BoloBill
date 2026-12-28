import {useEffect,useLayoutEffect,useRef,useState} from "react";
import {flushSync} from "react-dom";
import {useTranslation} from "react-i18next";
import {AudioLines} from "lucide-react";
import {voiceRequest} from "./voiceApi";
import {connectLive} from "./liveClient.mjs";
import {release,capture} from "./voiceCapture.mjs";
import {step,fromModel,freshMenu,quantities,applyOps} from "./menuVoice.mjs";
import {shopMetric,conversationalText} from "./shopAgent.mjs";
import "./TalkBill.css";

const UI={
 en:{start:"Start voice billing",note:"Say items and quantities. Audio and item names are processed by Sarvam AI.",listen:"Listening…",check:"Checking…",wait:"Preparing reply…",speak:"Speaking…",send:"Send speech now",close:"Finish voice / review bill",error:"Voice stopped. Your draft is unchanged on screen.",mic:"Allow microphone access."},
 te:{start:"వాయిస్ బిల్లింగ్ ప్రారంభించండి",note:"ఐటమ్, పరిమాణం చెప్పండి. ఆడియో, ఐటమ్ పేర్లు Sarvam AIకి పంపబడతాయి.",listen:"వింటున్నాను…",check:"చూస్తున్నాను…",wait:"సమాధానం సిద్ధం చేస్తున్నాను…",speak:"వినండి…",send:"మాట్లాడాను · పంపు",close:"వాయిస్ ముగించి బిల్లు చూడండి",error:"వాయిస్ ఆగింది. మీ బిల్లు స్క్రీన్ మీద అలాగే ఉంది.",mic:"మైక్రోఫోన్ అనుమతి ఇవ్వండి."},
 hi:{start:"वॉइस बिलिंग शुरू करें",note:"आइटम और मात्रा बोलें। ऑडियो और आइटम के नाम Sarvam AI को भेजे जाते हैं।",listen:"सुन रही हूँ…",check:"जाँच रही हूँ…",wait:"जवाब तैयार हो रहा है…",speak:"सुनिए…",send:"अभी भेजें",close:"वॉइस बंद करके बिल देखें",error:"वॉइस रुक गई। आपका बिल स्क्रीन पर वैसा ही है।",mic:"माइक्रोफ़ोन की अनुमति दें।"}
};
const safe=s=>String(s||"").replace(/[^\p{L}\p{N}\p{M} .&()'’+/-]/gu," ").trim().slice(0,56)||"item";

export default function MenuVoice(props){
 const {i18n}=useTranslation();
 const lang=["te","hi"].includes(i18n.resolvedLanguage)?i18n.resolvedLanguage:"en";
 const ui=UI[lang];
 const live=useRef(props),session=useRef(null),dialog=useRef(null);
 useLayoutEffect(()=>{live.current=props;});
 const [phase,show]=useState("idle"),[heard,setHeard]=useState(""),[said,setSaid]=useState(""),[error,warn]=useState("");

 function stop(){const x=session.current;session.current=null;release(x);dialog.current?.close();}
 useEffect(()=>{
  const hide=()=>{if(document.visibilityState!=="visible")stop();};
  document.addEventListener("visibilitychange",hide);
  return ()=>{document.removeEventListener("visibilitychange",hide);stop();};
 },[lang]);

 const name=id=>{const i=live.current.catalog.find(i=>i.id===id);return safe((lang==="te"&&i?.teluguName)||i?.name);};
 const price=id=>Number(live.current.catalog.find(i=>i.id===id)?.price);
 const lines=()=>[...quantities(live.current.items,live.current.itemKey)].map(([id,qty])=>({name:name(id),qty}));

 async function fetchReply(menu,signal){
  return voiceRequest("bill-speech",JSON.stringify({lang,prompt:"menu",menu}),"application/json",AbortSignal.any([signal,AbortSignal.timeout(20000)]));
 }

 const [streaming,setStreaming]=useState(false);
 async function start(realtime=false){
  if(session.current)return;
  setStreaming(realtime);
  const x=session.current=new AbortController();
  const alive=()=>session.current===x&&dialog.current?.open&&document.visibilityState==="visible";
  let state=freshMenu(),reviewed="",turn=0,silent=0;
  warn("");setHeard("");setSaid("");show("opening");dialog.current.showModal();

  async function say(menu){
   if(!alive())return;
   show("loading");
   if(realtime)return x.speak({lang,prompt:"menu",menu:{...menu,turn:turn++}});
   const res=await fetchReply({...menu,turn:turn++},x.signal);
   const audio=await x.audio.decodeAudioData(await res.arrayBuffer());
   if(!alive())return;
   show("play");
   await new Promise((resolve,reject)=>{
    const node=x.source=x.audio.createBufferSource();
    node.buffer=audio;node.connect(x.audio.destination);node.onended=resolve;
    x.guard=setTimeout(()=>reject(Error("Playback timeout")),audio.duration*1000+4000);
    node.start();
   });
   clearTimeout(x.guard);x.source=null;
   await new Promise(r=>setTimeout(r,140));
  }
  const speak=(menu,text)=>{setSaid(text??[...(menu.lines||[]),...(menu.added||[]),...(menu.updated||[])].map(i=>(i.qty??"")+" "+i.name).join(" · "));return say(menu);};

  // Apply checked operations to the on-screen draft, then describe what really changed.
  function change(ops){
   const p=live.current;
   const before=quantities(p.items,p.itemKey);
   const next=applyOps(p.items,ops,{key:p.itemKey,perLine:p.perLine,make:p.make});
   const problem=p.check?.(next);
   if(problem)return speak({kind:"outOfStock"},problem);
   flushSync(()=>p.setItems(next));
   const after=quantities(next,p.itemKey),menu={kind:"changed",added:[],updated:[],removed:[]};
   for(const id of new Set([...before.keys(),...after.keys()])){
    const a=before.get(id)||0,b=after.get(id)||0;
    if(a===b)continue;
    if(!b)menu.removed.push({name:name(id)});
    else if(!a)menu.added.push({name:name(id),qty:b});
    else if(b>a&&ops.every(o=>o.id!==id||o.type==="add"))menu.added.push({name:name(id),qty:b-a});
    else menu.updated.push({name:name(id),qty:b});
   }
   menu.total=live.current.total;
   return speak(menu);
  }

  // Changes on screen (price, table, payment, reward) require a fresh read-back.
  const snapshot=()=>{const p=live.current;return JSON.stringify([p.items,p.total,p.payment,p.orderType,p.table,p.mobile]);};
  async function review(){
   const p=live.current;
   if(!p.items.length)return speak({kind:"empty"},"");
   if(p.orderType==="Dine-in"&&!String(p.table).trim())return speak({kind:"needTable"},"");
   const original=snapshot();
   const played=await speak({kind:"confirm",lines:lines(),total:p.total,payment:p.payment},lines().map(i=>i.qty+" "+i.name).join(" · ")+" · ₹"+p.total+" · "+p.payment);
   if(!alive()||played===false||original!==snapshot()){reviewed="";state={...state,stage:"items"};return;}
   reviewed=original;state={...state,stage:"final"};
  }

  async function save(){
   if(reviewed!==snapshot())return review();
   const p=live.current;
   // Close the microphone before writing, so one approval saves only once.
   stop();
   const ok=await p.save();
   if(!ok)return;
   let url;
   try{
    const res=await fetchReply({kind:"saved"},new AbortController().signal);
    url=URL.createObjectURL(await res.blob());
    const player=new Audio(url);
    player.onended=player.onerror=()=>URL.revokeObjectURL(url);
    await player.play();
   }catch{if(url)URL.revokeObjectURL(url);}
  }

  async function assist(text){
   const p=live.current;
   if(!p.catalog.length||text.length>420||/\d{7}/.test(text))return null;
   const catalog=p.catalog.slice(0,80),held=quantities(p.items,p.itemKey);
   try{
    const r=await voiceRequest("transcribe/menu",JSON.stringify({text,business:p.business,
     names:catalog.map(i=>[i.name,i.teluguName].filter(Boolean).join(" | ").slice(0,120)),
     cart:catalog.map((i,n)=>[n,held.get(i.id)||0]).filter(a=>a[1])}),"application/json",AbortSignal.any([x.signal,AbortSignal.timeout(17000)]));
    return fromModel(await r.json(),state,catalog);
   }catch{return null;}
  }

  let latestAdd="",latestAt=0;
  async function handle(text){
   const p=live.current;
   const metric=shopMetric(conversationalText(text),{bills:p.bills});
   if(metric&&Number.isFinite(metric.value)&&["sales","bills","avgBill","sales7d","lifetimeSales","cashSales","upiSales","cardSales","creditSales"].includes(metric.metric)){
    state={...state,stage:"items",pending:null};
    return speak({kind:"stat",n:metric.value},metric.metric+": "+metric.value);
   }
   let result=step(state,text,{catalog:p.catalog,business:p.business,qty:quantities(p.items,p.itemKey)});
   if(result.unresolved){
    show("checking");
    result=(await assist(text))||result;
    if(!alive())return;
   }
   if(realtime){
    const signature=result.ops.length&&result.ops.every(o=>o.type==="add")?JSON.stringify(result.ops):"";
    if(signature&&signature===latestAdd&&performance.now()-latestAt<6500&&!state.pending){
     result={state:{...state,stage:"items",pending:result.ops},ops:[],say:{kind:"askConfirm",ops:result.ops}};
     latestAdd="";
    }else{latestAdd=signature;latestAt=performance.now();}
   }
   state=result.state;
   flushSync(()=>{
    if(result.orderType)p.setOrderType?.(result.orderType);
    if(result.table!==undefined)p.setTable?.(result.table);
    if(result.payment)p.setPayment(result.payment);
   });
   const s=result.say;
   if(result.end){stop();return;}
   if(result.action==="final")return review();
   if(result.action==="save"){
    if(realtime&&!/^(save bill|save order|save the bill|save chey|save cheyyi|సేవ్ చేయి|సేవ్ చెయ్|సేవ్ చేయండి|బిల్లు సేవ్ చేయి|బిల్లు సేవ్ చేయండి|सेव करो|बिल सेव करो)$/u.test(text.normalize("NFC").toLowerCase().trim().replace(/[.!?।]+$/u,"").trim()))return review();
    return save();
   }
   if(result.action==="loyalty"||result.action==="reward"){
    const info=live.current.loyalty();
    if(!info)return speak({kind:"needMobile"},"");
    if(result.action==="loyalty")return speak({kind:"loyalty",n:info.stars,c:info.coupons},"★ "+info.stars+" · "+info.coupons+" coupons");
    let applied=false;
    flushSync(()=>{applied=live.current.applyReward();});
    return speak({kind:applied?"reward":"noReward"},"₹"+live.current.total);
   }
   if(result.ops.length)return change(result.ops);
   if(s.kind==="which")return speak({kind:"which",lines:s.ids.map(id=>({name:name(id)}))});
   if(s.kind==="price")return speak({kind:"price",lines:s.ids.map(id=>({name:name(id),price:price(id)}))},s.ids.map(id=>name(id)+" ₹"+price(id)).join(" · "));
   if(s.kind==="askConfirm"){
    const ask=s.ops.map(o=>({name:name(o.id),qty:o.qty}));
    return speak({kind:"ask",lines:ask},ask.map(i=>(i.qty??"✕")+" "+i.name).join(" · ")+" ?");
   }
   if(s.kind==="notInBill")return speak({kind:"notInBill",lines:s.ids.map(id=>({name:name(id)}))});
   return speak({kind:s.kind==="changed"?"notChanged":s.kind,n:Number(s.table)||0,payment:s.payment},"");
  }

  try{
   x.audio=new AudioContext();
   await x.audio.resume();
   x.stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
   if(!alive()){x.stream.getTracks().forEach(t=>t.stop());return;}
   x.stream.getAudioTracks().forEach(t=>t.enabled=false);
   x.meter=x.audio.createAnalyser();x.meter.fftSize=2048;
   x.audio.createMediaStreamSource(x.stream).connect(x.meter);
   x.fast=true;
   if(realtime)await connectLive(x,voiceRequest,setHeard,show,()=>{},true);
   if(!alive())return;
   await say({kind:"hello"});
   for(let round=0;alive()&&round<60;round++){
    let text;
    try{text=realtime?await x.next():await capture(x,state.stage==="final"||!!state.pending,show);}
    catch(e){
     if(!alive())return;
     if(e.message!=="No clear speech")throw e;
     state={...state,stage:"items",pending:null};
     if(++silent>=3){stop();return;}
     await say({kind:"silent"});continue;
    }
    if(!alive())return;
    silent=0;setHeard(text);
    await handle(text);
   }
   if(alive())stop();
  }catch(e){
   if(session.current!==x)return;
   stop();warn(ui.error+" "+(e.name==="NotAllowedError"?ui.mic:e.message));
  }
 }

 const label={opening:"…",items:ui.listen,answer:ui.listen,checking:ui.check,loading:ui.wait,play:ui.speak}[phase];
 return <div className="talkbill">
  <button type="button" style={{marginBottom:8,background:"#214a78"}} onClick={()=>start(true)} disabled={!props.catalog.length}><AudioLines size={21}/>{lang==="te"?"లైవ్ వాయిస్ · Live Voice":"Live Voice"}</button>
  <button type="button" onClick={()=>start(false)} disabled={!props.catalog.length}><AudioLines size={21}/>{ui.start}</button>
  <small>{ui.note}</small>
  {error&&<p role="alert">{error}</p>}
  <dialog ref={dialog} onCancel={stop} aria-label={ui.start}>
   <strong>BoloBill · {streaming?"Live Voice":"Human Voice 3.0"}</strong>
   {heard&&<p dir="auto">“{heard.slice(0,140)}”</p>}
   {said&&<p>{said}</p>}
   <h3 role="status" data-step={phase}>{label}</h3>
   {!!props.items.length&&<h2>₹{props.total.toFixed(2)} · {props.payment}</h2>}
   {!streaming&&["items","answer"].includes(phase)&&<button type="button" onClick={()=>session.current?.finish?.()}>{ui.send}</button>}
   <button type="button" onClick={stop}>{ui.close}</button>
  </dialog>
 </div>;
}
