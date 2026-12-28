import {useEffect,useRef,useState} from "react";
import {useTranslation} from "react-i18next";
import {Volume2,VolumeX,Globe,ArrowRight} from "lucide-react";
import {languagePrompt,welcomeLanguages,shouldWelcome,rememberWelcome,preferredWelcomeLanguage} from "./welcomeCopy.mjs";
import "./WelcomeIntro.css";

const DELAY=20000;
export default function WelcomeIntro(){
 const {i18n}=useTranslation();
 const [open,setOpen]=useState(()=>shouldWelcome(window.localStorage,window.location));
 const [lang,setLang]=useState(null),[sound,setSound]=useState("loading");
 const dialog=useRef(null),audio=useRef(null),timer=useRef(null),generation=useRef(0),selected=useRef(null);
 const current=lang?welcomeLanguages[lang]:null;

 function stop(){
  generation.current++;
  const player=audio.current;
  if(player){player.onended=null;player.onerror=null;player.pause();}
 }
 function dismiss(){
  clearTimeout(timer.current);stop();
  if(!selected.current)rememberWelcome(window.localStorage,"en");
  if(dialog.current?.open)dialog.current.close();
  setOpen(false);
 }
 function play(file,finish=false){
  const player=audio.current;if(!player)return;
  stop();const ticket=generation.current;
  setSound("loading");
  const ready=()=>generation.current===ticket;
  player.onerror=()=>{if(ready())setSound("unavailable");};
  player.onended=()=>{if(!ready())return;setSound("ended");if(finish)dismiss();};
  player.src=import.meta.env.BASE_URL+"welcome/"+file+".mp3";
  // Called directly on a click when autoplay permission is needed.
  try{
   const p=player.play();
   if(p?.then)p.then(()=>{if(ready())setSound("playing");}).catch(e=>{if(ready())setSound(e.name==="NotAllowedError"?"blocked":"unavailable");});
  }catch{if(ready())setSound("unavailable");}
 }
 function choose(code){
  if(selected.current)return;
  clearTimeout(timer.current);
  const picked=preferredWelcomeLanguage(code);
  selected.current=picked;
  rememberWelcome(window.localStorage,picked);
  setLang(picked);
  // Keep this call synchronous with language selection for browser autoplay.
  play(picked,true);
  void i18n.changeLanguage(picked);
 }
 function replay(){
  if(!selected.current){clearTimeout(timer.current);play("select");}
  else play(selected.current,true);
 }
 function skip(){
  if(!selected.current){
   selected.current="en";rememberWelcome(window.localStorage,"en");void i18n.changeLanguage("en");
  }
  dismiss();
 }
 useEffect(()=>{
  if(!open)return;
  const el=dialog.current;
  if(!el.open)el.showModal();
  play("select");
  // No interaction defaults the language to English; any intentional
  // keyboard/focus interaction with the picker cancels this timeout.
  timer.current=setTimeout(()=>choose("en"),DELAY);
  return ()=>{clearTimeout(timer.current);stop();if(el.open)el.close();};
  // First-visit flow is initialized once. Current language is in refs.
  // eslint-disable-next-line react-hooks/exhaustive-deps
 },[open]);
 if(!open)return null;
 return <dialog className="bb-welcome-dialog" ref={dialog}
  aria-labelledby="bb-welcome-title" onCancel={e=>{e.preventDefault();skip();}}
  onKeyDown={()=>clearTimeout(timer.current)} onPointerDown={()=>clearTimeout(timer.current)}>
  <audio ref={audio} preload="auto" aria-hidden="true"/>
  <div className="bb-welcome-brand"><span>B</span>BoloBill AI</div>
  {!current?<>
   <h1 id="bb-welcome-title"><Globe size={23}/> Choose your language</h1>
   <p>{languagePrompt}</p>
   <div className="bb-welcome-languages" role="group" aria-label="Choose your language">
    {Object.entries(welcomeLanguages).map(([code,entry])=><button key={code} type="button" lang={code} onClick={()=>choose(code)}>
     {entry.name}
    </button>)}
   </div>
   <p className="bb-welcome-note">English continues by default if you don't choose. You can change the language anytime.</p>
  </>:<>
   <h1 id="bb-welcome-title" lang={lang}>{current.name} · BoloBill AI</h1>
   <p lang={lang} className="bb-welcome-script">{current.text}</p>
  </>}
  {sound==="blocked"&&<p className="bb-welcome-status" role="status">Tap the audio button to hear the welcome.</p>}
  {sound==="unavailable"&&<p className="bb-welcome-status" role="status">Audio is unavailable. You can read the introduction and continue.</p>}
  <div className="bb-welcome-actions">
   <button type="button" className="bb-welcome-secondary" onClick={()=>sound==="playing"?(stop(),setSound("stopped")):replay()}>
    {sound==="playing"?<><VolumeX size={19}/> Stop audio</>:<><Volume2 size={19}/> {current?.listen||"Hear welcome"}</>}
   </button>
   <button type="button" className="bb-welcome-primary" onClick={()=>current?dismiss():choose("en")}>
    {current?.start||"Continue in English"} <ArrowRight size={18}/>
   </button>
  </div>
  {!current&&<button type="button" className="bb-welcome-skip" onClick={skip}>Skip introduction</button>}
 </dialog>;
}
