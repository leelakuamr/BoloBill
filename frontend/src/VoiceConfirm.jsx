import {useCallback,useEffect,useRef,useState} from "react";
import {useTranslation} from "react-i18next";
import {Volume2,Mic} from "lucide-react";
import {voiceRequest} from "./voiceApi";
import "./VoiceConfirm.css";

import {voices,decision} from "./billLanguages.mjs";
export default function VoiceConfirm({count,paise,payment,onSave,disabled}){
  const {i18n}=useTranslation();
  const base=i18n.resolvedLanguage?.split("-")[0];
  const [override,setLang]=useState(null);
  const lang=override?.base===base && override ? override.value : Object.hasOwn(voices,base)?base:"en";
  const v=voices[lang];
  const [phase,set]=useState("idle"),[error,warn]=useState("");
  const dialog=useRef(), player=useRef(), active=useRef(null);
  const cancel=useCallback(()=>{
    const x=active.current;active.current=null;
    if(x){
      x.abort();clearTimeout(x.timer);
      if(x.rec?.state==="recording")x.rec.stop();
      x.stream?.getTracks().forEach(t=>t.stop());
      if(x.url)URL.revokeObjectURL(x.url);
    }
    player.current?.pause();
  },[]);
  const close=useCallback(()=>{cancel();dialog.current?.close();set("idle");warn("");},[cancel]);
  useEffect(()=>{
    const hide=()=>{if(document.visibilityState!=="visible" && active.current)close();};
    document.addEventListener("visibilitychange",hide);
    return ()=>{document.removeEventListener("visibilitychange",hide);cancel();};
  },[cancel,close]);
  useEffect(()=>()=>{cancel();},[lang,cancel]);
  async function post(x,...args){
    const timer=setTimeout(()=>x.abort(),40000);
    try{return await voiceRequest(...args,x.signal);}finally{clearTimeout(timer);}
  }
  async function hear(){
    cancel();warn("");set("loading");
    const x=active.current=new AbortController();
    if(!dialog.current.open)dialog.current.showModal();
    try {
      const response=await post(x,"bill-speech",JSON.stringify({count,paise,payment,lang}),"application/json");
      const blob=await response.blob();
      if(active.current!==x)return;
      player.current.src=x.url=URL.createObjectURL(blob);
      set("play");
      await player.current.play().catch(()=>{});
    }catch(e){if(active.current===x){warn(e.message);set("failed");}}
  }
  async function record(){
    const x=active.current;
    if(!x||x.listening||phase!=="ready"||!dialog.current.open)return;
    x.listening=true;
    warn("");set("starting");
    try{
      const mime=["audio/webm","audio/mp4","audio/ogg"].find(v=>MediaRecorder.isTypeSupported(v));
      if(!mime)throw Error();
      const stream=await navigator.mediaDevices.getUserMedia({audio:{noiseSuppression:true,echoCancellation:true}});
      if(active.current!==x){stream.getTracks().forEach(t=>t.stop());return;}
      x.stream=stream;
      const rec=x.rec=new MediaRecorder(stream,{mimeType:mime}), chunks=[];
      rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
      rec.onerror=()=>{if(active.current===x){cancel();warn("Recording failed.");set("failed");}};
      rec.onstop=async()=>{
        stream.getTracks().forEach(t=>t.stop());clearTimeout(x.timer);
        if(active.current!==x)return;
        set("checking");
        try{
          if(!chunks.length){x.listening=false;warn(v.mismatch);set("ready");return;}
          const response=await post(x,"transcribe",new Blob(chunks,{type:mime}),mime);
          const {transcript}=await response.json();
          if(active.current!==x)return;
          const action=decision(transcript,lang);
          if(action==="cancel"||action==="edit"){close();return;}
          if(action!=="save"){
            warn(v.mismatch+" "+String(transcript||"").slice(0,80));
            x.listening=false;set("ready");return;
          }
          if(document.visibilityState!=="visible"||!dialog.current?.open){close();return;}
          close();onSave();
        }catch(e){if(active.current===x){set("failed");warn(e.message);}}
      };
      rec.start();set("recording");
      x.timer=setTimeout(()=>{if(rec.state==="recording")rec.stop();},3500);
    }catch{if(active.current===x){cancel();set("failed");warn(v.permission);}}
  }
  const hearLabel=v.hear;
  return <div className="bv4">
    <button type="button" disabled={disabled} onClick={hear}><Volume2 size={18}/>{hearLabel}</button>
    <select aria-label="Voice language" value={lang} onChange={e=>setLang({base,value:e.target.value})}>{Object.entries(voices).map(([k,x])=><option key={k} value={k}>{x.name}</option>)}</select>
    <dialog ref={dialog} aria-label={hearLabel} onCancel={close}>
      <strong>{v.review}</strong>
      <h2>₹{paise/100} · {v[payment]}</h2>
      <audio ref={player} controls hidden={phase!=="play"} onEnded={()=>set("ready")}/>
      <p role="status">{error||({loading:v.loading,play:v.play,starting:"…",recording:v.recording,checking:v.checking})[phase]}</p>
      {["ready","recording"].includes(phase)&&<>
        <p>{v.explain}</p>
        <h3>{v.phrase}</h3>
        <p>{v.cancel} · “{v.commands.cancel[0]}” / “{v.commands.edit[0]}”</p>
        <button type="button" onClick={phase==="ready"?record:()=>{const r=active.current?.rec;if(r?.state==="recording")r.stop();}}><Mic size={18}/>{phase==="ready"?v.speak:v.stop}</button>
      </>}
      {["ready","failed"].includes(phase)&&<button type="button" onClick={hear}>{v.replay}</button>}
      <button type="button" onClick={close}>{v.cancel}</button>
    </dialog>
  </div>;
}
