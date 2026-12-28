import {useState} from "react";
import {voiceRequest} from "./voiceApi";
export function useWhatsApp(){
 const [approved,approve]=useState("");
 const [result,setResult]=useState(null);
 function afterSave(bill){
  approve("");
  if(import.meta.env.VITE_WA_RECEIPTS!=="1"||!approved||approved!==bill.mobile)return;
  const id=bill.id;
  setResult({id,status:"pending"});
  function finish(status){setResult(old=>old?.id===id?{id,status}:old);}
  voiceRequest("whatsapp/receipt",JSON.stringify({shopId:bill.shopId,billId:id,mobile:approved,consent:true}),"application/json")
   .then(r=>r.json()).then(data=>finish(data.status)).catch(()=>finish("unknown"));
 }
 return {approved,approve,afterSave,result};
}
