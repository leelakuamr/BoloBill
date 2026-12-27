import {accounts} from "./cloudAccounts";
import {useEffect,useState} from "react";
import {supabase} from "./supabaseClient";
import {useLabels} from "./useLabels";
const busy=new Set();
async function snapshot(id){
 const {data,error}=await supabase.rpc("bb_snapshot",{p_shop:id});
 if(error)throw error;
 if(!data)throw Error("This shop is unavailable. Sign in again.");
 if(!Array.isArray(data.customers))throw Error("Run database/003_customers.sql first.");
 return data;
}
export function shopSales(shop){
 const local=JSON.parse(localStorage.getItem("bolobill_bills")||"[]").filter(b=>b.shopId===shop.id);
 const byId=new Map(local.map(b=>[b.id,b]));
 for(const b of shop.cloud?.bills||[])byId.set(b.id,{...byId.get(b.id),...b});
 return [...byId.values()].sort((a,b)=>Date.parse(a.date)-Date.parse(b.date));
}
export default function KiranaCloud({View,...props}){
 if(props.shop.businessType!=="kirana" || !["Dashboard","Products","Inventory","New Bill","Scan & Bill","Voice Billing","Sales","Customers","Rewards","Khata","AI Assistant"].includes(props.active))return <View {...props}/>;
 return <Load key={props.shop.id+props.active} View={View} {...props}/>;
}
function Load({View,...props}){
 const {shop,active}=props;
 const t=useLabels();
 const [cloud,ready]=useState(null);
 const [message,report]=useState("");
 const [retry,refresh]=useState(0);
 const [pending,setPending]=useState(false);
 const [legacy,setLegacy]=useState([]);
 useEffect(()=>{
  let live=true;
  async function load(){
   try{
    const data=await snapshot(shop.id);
    if(!live)return;
    if(!data.revision && !data.products.length && active==="Products"){
      const old=JSON.parse(localStorage.getItem("bolobill_products_"+shop.id)||"[]");
      if(Array.isArray(old))setLegacy(old);
    }
    data.write=async(action,payload)=>{
      if(busy.has(shop.id))throw Error("Saving in progress.");
      if(data.blocked)throw Error("Reopen this page and verify the latest records.");
      busy.add(shop.id);setPending(true);
      let committed=false;
      try{
        const result=await supabase.rpc("bb_apply",{p_shop:shop.id,p_revision:data.revision,p_action:action,p_payload:payload});
        if(result.error)throw result.error;
        committed=true;
        const latest=await snapshot(shop.id);
        Object.assign(data,latest);
      }catch(e){
        data.blocked=true;
        const msg=committed?"Saved in cloud. Reload to see the latest data.":(e.message||"Network error") + " — Reload and check your records before retrying.";
        if(live)report(msg);
        if(!committed)throw Error(msg);
      }finally{
        busy.delete(shop.id);
        if(live)setPending(false);
      }
    };
    accounts.set(shop.id,data);
    ready(data);
   }catch(e){if(live)report(e.message||"Cloud unavailable");}
  }
  load();
  return ()=>{live=false;accounts.delete(shop.id);};
 },[shop.id,active,retry]);
 function again(){ready(null);setLegacy([]);report("");refresh(i=>i+1);}
 async function migrate(){
   if(!confirm("Copy "+legacy.length+" local products with opening stock to this empty cloud shop? Local records will be kept."))return;
   try{await cloud.write("import",legacy);again();}catch(e){report(e.message);}
 }
 const style={padding:"14px 18px",color:"#064b3b",background:"#e6fcf5",fontSize:16};
 return <>
 {message && <div role="alert" style={style}>{message} <button onClick={again}>Reload page data</button> <button onClick={props.switchBusiness}>My shops</button></div>}
 {!cloud && !message && <div style={style}>{t("Loading…","లోడ్ అవుతోంది…")}</div>}
 {cloud && legacy.length>0 && <div style={style}><button disabled={pending} onClick={migrate}>Import {legacy.length} local products with opening stock</button> · Import before creating any new product. <button onClick={props.switchBusiness}>My shops</button></div>}
 {active==="Khata" && <div style={style}>Cloud balances only. Check earlier offline payments before collecting or sending reminders.</div>}
 {pending && <div role="status" style={style}>{t("Saving…","సేవ్ అవుతోంది…")}</div>}
 {cloud && !legacy.length && <div style={{display:"contents"}} inert={pending || undefined}><View {...props} shop={{...shop,cloud}}/></div>}
 </>;
}
