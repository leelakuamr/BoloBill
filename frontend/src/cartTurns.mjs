import {reviewRows,voiceBillItems} from './voiceItem.js';
import {decision,digits} from './billLanguages.mjs';

const clean=t=>digits(t).toLowerCase().trim().replace(/[.!।]+$/u,"").trim().replace(/\s+/gu," ");
import {understand} from "./shopSpeech.mjs";
export const freshTurn=()=>({cart:[],prompt:"items",target:""});
export const sumCart=cart=>cart.reduce((a,b)=>a+b.amount,0);
export function stillValid(cart,products,type){
 const used=new Map();
 return cart.length>0&&cart.every(i=>{
  const p=products.find(p=>!p.archived&&p.id===i.productId);
  if(!p||p.unit!==i.rateUnit||p.name!==i.name)return false;
  const rate=type==="wholesale"&&Number(p.wholesalePrice)>0?p.wholesalePrice:p.retailPrice;
  const n=(used.get(p.id)||0)+i.stockQuantity;used.set(p.id,n);
  return Number(rate)===i.rate&&Number(p.stock)+1e-9>=n;
 });
}
export function turn(prev,raw,products,type,lang){
 const {cart,prompt,target}=prev;
 const keep=(prompt,target="")=>({cart,prompt,target});
 const text=clean(raw);
 const intent=decision(text,lang);
 if(/^(cancel|cancel bill|రద్దు|బిల్లు రద్దు|క్యాన్సిల్)$/u.test(text))return keep("cancel");
 if(intent==="save"){
   if(prompt==="final"&&stillValid(cart,products,type))return keep("save");
   return keep(prompt==="final"?"changed":"items");
 }
 if(intent==="edit")return keep("edit");
 const done=/^(ఇంకేమీ లేదు|చాలు అండి|చాలండి|బిల్లు చెప్పండి|ఎంత అయింది|మొత్తం చెప్పు|మొత్తం చెప్పండి|total please|how much|done|finish|finish bill|total|bill total|that's all|చాలు|అంతే|మొత్తం|మొత్తం ఎంత|బిల్లు ఎంత|బిల్లు చెప్పు|టోటల్|ఇంకేం లేదు)$/u.test(text);
 if(intent==="cancel"&&prompt!=="more")return keep("cancel");
 if(done||intent==="cancel")return keep(cart.length?"final":"items");
 const order=understand(text,products,prompt==="quantity"?target:"");
 if(order.prompt)return keep(order.prompt,order.target);
 if("remove" in order){
   const p=order.remove;
   if(!p||!cart.some(i=>i.productId===p.id))return keep("missing");
   const next=cart.filter(i=>i.productId!==p.id);
   return {cart:next,prompt:next.length?"more":"empty",target:""};
 }
 const s=order.value;
 let replace=null;
 if(order.replace){
   const rows=reviewRows(s,products,type,[]);
   replace=rows.length===1&&rows[0].draft?.product;
   if(!replace||!cart.some(i=>i.productId===replace.id))return keep("missing");
 }
 const base=replace?cart.filter(i=>i.productId!==replace.id):cart;
 const rows=reviewRows(s,products,type,base);
 if(!rows.length||rows.some(r=>!r.draft?.product))return keep("unknown");
 if(rows.some(r=>r.short))return keep("short");
 const lines=voiceBillItems(rows);
 if(replace&&(lines.length!==1||lines[0].productId!==replace.id))return keep("unknown");
 const next=base.concat(lines);
 if(next.length>12)return keep("limit");
 if(!stillValid(next,products,type)||!sumCart(next))return keep("changed");
 return {cart:next,prompt:"more",target:""};
}
