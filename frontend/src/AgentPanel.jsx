import {useState,useEffect} from "react";
import {voiceRequest} from "./voiceApi";
async function send(action,data){
 const res=await voiceRequest("voice-owner",JSON.stringify({action,...data}),"application/json");
 return res.json();
}
export default function AgentPanel({shop}){
 const [session,set]=useState(null),[state,update]=useState({}),[error,warn]=useState(""),[busy,lock]=useState(false);
 const id=session?.id;
 useEffect(()=>{
   if(!id||state.status==="saved")return;
   let live=true,timer;
   async function poll(){
     try{
       const result=await send("status",{id});
       if(live){update(old=>old.status==="saved"?old:result);if(result.status!=="saved")timer=setTimeout(poll,3500);}
     }catch{if(live)warn("Session unavailable. Check Sales before retrying. Reopen this page after expiry.");}
   }
   poll();return ()=>{live=false;clearTimeout(timer);};
 },[id,state.status==="saved"]);
 async function act(action){
   lock(true);warn("");
   try{
     const result=await send(action,{id,shop:shop.id,bill_id:state.bill?.id});
     if(action==="open"){set(result);update({status:"waiting"});}
     else if(action==="close"){set(null);update({});}
     else update(result);
   }catch(e){warn(e.message+" Check Sales, credit limit and stock. Do not duplicate a sale.");}
   finally{lock(false);}
 }
 const b=state.bill;
 const button={padding:10,borderRadius:8,background:"#08674f",color:"white",border:0,margin:5};
 return <details style={{margin:"16px 0",padding:14,border:"1px solid #aacdc2",borderRadius:14}}>
  <summary style={{cursor:"pointer"}}>Sarvam Agent · Private test</summary>
  <p>Use an empty test bill. Keep this tab open. One call per session.</p>
  {!id?<button type="button" style={button} disabled={busy} onClick={()=>act("open")}>Start 10-minute session</button>:<>
   <p>Private session · expires {new Date(session.expires).toLocaleTimeString()}</p>
   <button type="button" style={button} onClick={()=>navigator.clipboard.writeText(id).then(()=>warn("Session ID copied."),()=>warn("Clipboard unavailable."))}>Copy session ID</button>
   {state.status==="waiting"&&<p>Waiting for the agent to submit a bill…</p>}
   {b&&<section>
     <h3>Review before saving · {b.payment}</h3>
     <p>{b.customer} {b.mobile}</p>
     {b.items.map(i=><p key={i.id}>{i.name} · {i.quantity} {i.unit} × ₹{i.rate}/{i.rateUnit} → ₹{i.amount}</p>)}
     <p>Subtotal ₹{b.subtotal} · Discount ₹{b.rewardDiscount}</p>
     <button type="button" disabled={busy} style={button} onClick={()=>act("approve")}>Approve & save ₹{b.total}</button>
   </section>}
   {state.status==="saved"&&<p>Saved · {state.bill_id}. Let the agent check the result, then open Sales to see the receipt. Refresh before creating another bill.</p>}
   <button type="button" disabled={busy} style={{...button,background:"#6e4143"}} onClick={()=>act("close")}>{b?"Reject & close":"End session"}</button>
  </>}
  <p role="status">{error}</p>
 </details>;
}
