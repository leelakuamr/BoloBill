import {useEffect,useState} from "react";
import {supabase} from "./supabaseClient";
import {legacyRecords,mountStore} from "./businessStore.mjs";

async function read(id,head=false){
 const {data,error}=await supabase.rpc("bb_business_read",{p_shop:id,p_head:head});
 if(error)throw error;
 if(!data)throw Error("Shop unavailable");
 return data;
}
export default function BusinessCloud({View,...props}){
 const {shop,active}=props;
 const [session,setSession]=useState(null),[notice,setNotice]=useState(""),[saving,setSaving]=useState(false);
 const [retry,refresh]=useState(0),[stale,setStale]=useState(false);
 const te=props.telugu;
 function reload(){setSession(null);setNotice("");setSaving(false);setStale(false);refresh(n=>n+1);}
 useEffect(()=>{
  const id=shop.id;
  let live=true,store,checking=false;
  function status(state,message){
   if(!live)return;
   setSaving(state==="saving");
   if(state==="error")setNotice(message+" · Reload and check Sales before retrying.");
  }
  async function write(revision,patch){
   const {data,error}=await supabase.rpc("bb_business_write",{p_shop:id,p_revision:revision,p_changes:patch});
   if(error)throw error;
   return data;
  }
  async function load(){
   try{
    const data=await read(id);
    if(!live)return;
    const legacy=data.revision===0?legacyRecords(shop,localStorage):{};
    store=mountStore(shop,data,write,status);
    setSession({store,legacy});
   }catch(e){if(live)setNotice(e.message+" · Check database/004_business_cloud.sql and your connection.");}
  }
  async function check(){
   if(!live||!store||store.busy||checking||document.hidden)return;
   checking=true;
   try{
    const latest=await read(id,true);
    if(live&&!store.busy&&latest.revision>store.revision){
     if(active==="Dashboard"){setSession(null);refresh(n=>n+1);}
     else setStale(true);
    }
   }catch{ /* A failed read never permits a local-only write. */ }
   finally{checking=false;}
  }
  load();
  const timer=setInterval(check,20000);
  window.addEventListener("focus",check);
  function leave(e){if(store?.busy){e.preventDefault();e.returnValue="";}}
  window.addEventListener("beforeunload",leave);
  return ()=>{live=false;store?.close();clearInterval(timer);window.removeEventListener("focus",check);window.removeEventListener("beforeunload",leave);};
 },[shop,active,retry]);
 const hasLocal=session&&Object.keys(session.legacy).length>0;
 async function migrate(){
  if(!confirm("Copy this browser’s records to the empty cloud shop? Local copies will stay unchanged."))return;
  try{await session.store.importLocal(session.legacy);reload();}catch(e){setNotice(e.message);}
 }
 const style={padding:14,background:"#ebfaf4",color:"#154e41",overflowWrap:"anywhere"};
 return <>
  {(notice||stale)&&<div style={style} role="alert">{notice||"Shop updated on another device. Reload before saving."} <button disabled={saving} onClick={()=>{if(!session||confirm("Reload cloud data and discard unsaved edits?"))reload();}}>Reload</button> <button onClick={props.switchBusiness}>My shops</button></div>}
  {!session&&!notice&&<div style={style}>{te?"లోడ్ అవుతోంది…":"Loading cloud records…"}</div>}
  {saving&&<div style={style} role="status">{te?"సేవ్ అవుతోంది…":"Saving to cloud…"}</div>}
  {hasLocal&&<div style={style}><h2>{shop.shopName}</h2><p>{Object.entries(session.legacy).map(([k,v])=>k+" · "+(Array.isArray(v)?v.length:1)).join(" | ")}</p>
    <p>Import from your main device first. Only an empty cloud shop can import. No records are deleted.</p>
    <button disabled={saving||!!notice||stale} onClick={migrate}>{te?"క్లౌడ్‌కి కాపీ చేయండి":"Import to cloud"}</button> <button onClick={props.switchBusiness}>My shops</button></div>}
  {session&&!hasLocal&&<div style={{display:"contents"}} inert={saving||undefined}><View {...props}/></div>}
 </>;
}
