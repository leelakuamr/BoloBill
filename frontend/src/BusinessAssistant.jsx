import {useEffect,useRef,useState} from "react";
import {Mic,Volume2,ArrowRight,Square} from "lucide-react";
import {businessBills,storageFor} from "./businessStore.mjs";
import {capture,release} from "./voiceCapture.mjs";
import {voiceRequest as ownerVoiceRequest} from "./voiceApi";
import {answer} from "./businessAnswers.mjs";
import "./BusinessAssistant.css";
import {connectLive} from "./liveClient.mjs";
import {dialogue} from "./storeDialogue.mjs";

function records(shop){
 const id=shop.id,type=shop.businessType;
 if(type==="kirana")return {...shop.cloud,id,type,stock:shop.cloud?.products};
 const read=k=>JSON.parse(storageFor(id).getItem("bolobill_"+k+"_"+id)||"[]");
 return {id,type,bills:businessBills(id),customers:read("customers"),payments:read("khata_payments"),stock:type==="cafe"?read("ingredients"):[]};
}
async function play(x,speech,te,voiceRequest){
 const response=await voiceRequest("bill-speech",JSON.stringify({prompt:"shopAnswer",lang:te?"te":"en",...speech}),"application/json",AbortSignal.any([x.signal,AbortSignal.timeout(22000)]));
 const lines=(await response.text()).trim().split("\n").map(l=>JSON.parse(l));
 if(!lines.pop()?.done||!lines.length)throw Error("Audio unavailable");
 const bytes=lines.map(l=>atob(l.audio)).join("");
 if(x.signal.aborted)return;
 const b=x.audio.createBuffer(1,bytes.length>>1,16000),pcm=b.getChannelData(0);
 for(let i=0;i<pcm.length;i++)pcm[i]=((bytes.charCodeAt(i*2)|(bytes.charCodeAt(i*2+1)<<8))<<16>>16)/32768;
 const src=x.source=x.audio.createBufferSource();
 src.buffer=b;src.connect(x.audio.destination);
 await new Promise(resolve=>{src.onended=resolve;src.start();});
}
export default function BusinessAssistant({shop,te,openBill,voiceRequest=ownerVoiceRequest}){
 const t=(a,b)=>te?b:a;
 const [text,input]=useState(""),[status,set]=useState(""),[error,warn]=useState("");
 const [result,display]=useState(()=>answer("today sales",records(shop),te));
 const ref=useRef(null);
 const [live,toggle]=useState(false),[busy,noise]=useState(true);
 const [respond]=useState(()=>dialogue());
 async function start(){
  stop();warn("");input("");toggle(true);set("opening");
  const x=ref.current=new AbortController();
  const model=async(text,previousPrompt)=>{
   const r=await voiceRequest("transcribe/assist",JSON.stringify({mode:"shopQuestion",text,names:[],previousPrompt}),"application/json",AbortSignal.any([x.signal,AbortSignal.timeout(5500)]));
   return (await r.json()).intent;
  };
  model.signal=x.signal;
  try{
   x.audio=new AudioContext();await x.audio.resume();
   if(x.signal.aborted)return;
   const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:false,channelCount:1}});
   if(x.signal.aborted){stream.getTracks().forEach(track=>track.stop());return;}
   x.stream=stream;
   x.guard=setTimeout(()=>{if(ref.current===x)stop();},180000);
   await connectLive(x,voiceRequest,input,set,()=>{},!busy);
   while(!x.signal.aborted){
    const q=await x.next();
    if(x.signal.aborted)return;
    input(q);set("checking");
    const a=await respond(q,records(shop),te,model,true);
    if(x.signal.aborted)return;
    if(!a)continue;
    if(a.stop)break;
    if(a.open){stop();openBill();return;}
    display(a);
    if(a.speech)await x.speak({prompt:"shopAnswer",lang:te?"te":"en",...a.speech});
   }
  }catch(e){if(!x.signal.aborted)warn(e.message);}
  finally{if(ref.current===x)stop();}
 }
 function stop(){const x=ref.current;ref.current=null;release(x);toggle(false);set("");}
 useEffect(()=>{
  const hide=()=>{if(document.hidden)stop();};
  document.addEventListener("visibilitychange",hide);
  return ()=>{document.removeEventListener("visibilitychange",hide);const x=ref.current;ref.current=null;release(x);};
 },[]);
 async function ask(q,mic=false,replay=false){
  stop();warn("");
  const x=ref.current=new AbortController();
  try{
   if(mic||replay){
    set("opening");x.audio=new AudioContext();await x.audio.resume();
    if(x.signal.aborted)return;
   }
   if(mic){
    const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
    if(x.signal.aborted){stream.getTracks().forEach(track=>track.stop());return;}
    x.stream=stream;x.meter=x.audio.createAnalyser();x.meter.fftSize=2048;
    x.audio.createMediaStreamSource(stream).connect(x.meter);
    q=await capture(x,false,set,voiceRequest);
    stream.getTracks().forEach(track=>track.stop());
    if(x.signal.aborted)return;
   }
   set("checking");
   const a=replay?result:await respond(q,records(shop),te);
   if(x.signal.aborted||a?.stop||!a)return;
   if(a.open){stop();openBill();return;}
   input(q);display(a);
   if((mic||replay)&&a.speech){
    set("reply");await play(x,a.speech,te,voiceRequest);
   }
  }catch(e){if(!x.signal.aborted)warn(e.message+" · "+t("You can type your question.","మీ ప్రశ్న టైప్ చేయవచ్చు."));}
  finally{if(ref.current===x)stop();}
 }
 const choices=te?["ఈరోజు సేల్స్ ఎంత","నిన్నటితో పోల్చు","ఈరోజు లాభం","ఎంతమంది కస్టమర్లు","ఎక్కువ అమ్ముడైన వస్తువు","ఎవరు ఎంత బాకీ","ఎన్ని బిల్లులు"]:["Today’s sales","Compare with yesterday","Gross profit","Customers today","Top seller","Who owes money","Bill count"];
 if(shop.businessType!=="barber")choices.push(t("Low stock","తక్కువ స్టాక్"),t("Total stock","మొత్తం స్టాక్"));
 return <section className="bba">
 <small>{shop.shopName} · IST</small>
 <h1>{t("AI Business Assistant","AI వ్యాపార సహాయకుడు")}</h1>
 <div className="conversation">
 <button className="talk" aria-pressed={live} onClick={live?stop:start}>
 {live?<Square size={17}/>:<Mic size={19}/>}{live?t("End conversation","సంభాషణ ఆపు"):t("Start conversation","సంభాషణ మొదలుపెట్టు")}</button>
 {live&&status==="play"&&<button onClick={()=>ref.current?.cut?.()}>{t("Skip reply","సమాధానం దాటు")}</button>}
 <label><input type="checkbox" checked={busy} disabled={live} onChange={e=>noise(e.target.checked)}/>{t("Busy shop · pause mic during replies","షాప్‌లో శబ్దం · సమాధానం సమయంలో మైక్ ఆపు")}</label>
 </div>
 <p>{t("Ask “How much did we sell today?” then “And yesterday?” Say “stop” to finish. Sarvam processes audio, spoken summaries and unclear live questions. Type private details.","“ఈరోజు ఎంత అమ్మాం?” తర్వాత “మరి నిన్న?” అని అడగండి. ముగించడానికి “ఆపు” అనండి. ఆడియో, సమాధానాలు, స్పష్టంగా లేని లైవ్ ప్రశ్నలు Sarvamకి వెళ్తాయి. వ్యక్తిగత వివరాలు టైప్ చేయండి.")}</p>
 {live?<p>{text}</p>:<form onSubmit={e=>{e.preventDefault();if(text.trim())ask(text);}}>
 <input aria-label="Question" maxLength={200} value={text} onChange={e=>input(e.target.value)} placeholder={t("Ask about sales or Ravi history","అమ్మకాలు లేదా రవి హిస్టరీ అడగండి")}/>
 <button disabled={!text.trim()}>{t("Ask","అడుగు")} <ArrowRight size={18}/></button>
 <button type="button" onClick={()=>status==="items"?ref.current?.finish?.():status?stop():ask("",true)}>
 {status?<Square size={17}/>:<Mic size={19}/>}{status==="items"?t("Send now","ఇప్పుడే పంపు"):status?t("Stop","ఆపు"):t("Ask by voice","మాట్లాడండి")}</button>
 </form>}
 <p role="status">{status==="items"?t("Listening…","వింటున్నాను…"):status==="play"||status==="reply"?t("Speaking…","మాట్లాడుతున్నాను…"):status?t("One moment…","ఒక్క క్షణం…"):""}</p>
 {error&&<p role="alert">{error}</p>}
 <article aria-live="polite"><b>{result.title}</b><h2>{result.value}</h2>
 {result.speech&&<button onClick={()=>ask(text,false,true)} disabled={!!status}><Volume2 size={18}/>{t("Hear summary","వినండి")}</button>}
 {result.rows?.length>0&&<ul>{result.rows.map((row,i)=><li key={i}>{row}</li>)}</ul>}
 </article>
 <h3>{t("Quick questions","త్వరిత ప్రశ్నలు")}</h3>
 <div>{choices.map(c=><button key={c} disabled={live} onClick={()=>ask(c)}>{c}</button>)}</div>
 <button onClick={()=>{stop();openBill();}}>{shop.businessType==="cafe"?t("New order","కొత్త ఆర్డర్"):t("New bill","కొత్త బిల్లు")} <ArrowRight size={18}/></button>
 </section>;
}
