import {reviewRows,voiceBillItems} from './voiceItem.js';
import {decision,digits} from './billLanguages.mjs';

const clean=t=>digits(t).toLowerCase().trim().replace(/[.!।]+$/u,"").trim().replace(/\s+/gu," ");
import {matchShopProduct,understand,hint,measureAndName} from "./shopSpeech.mjs";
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
function applyTurn(prev,raw,products,type,lang){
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
 if(order.parts)return repair(prev,order.parts,products,type,lang);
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
 if(!replace&&rows.length>1&&rows.some(r=>!r.draft?.product||r.short))return repair(prev,s.split(", "),products,type,lang);
 if(!rows.length||rows.some(r=>!r.draft?.product))return replace?keep("unknown"):repair(prev,s.split(", "),products,type,lang);
 if(rows.some(r=>r.short))return keep("short");
 const lines=voiceBillItems(rows);
 if(replace&&(lines.length!==1||lines[0].productId!==replace.id))return keep("unknown");
 const next=base.concat(lines);
 if(next.length>12)return keep("limit");
 if(!stillValid(next,products,type)||!sumCart(next))return keep("changed");
 return {cart:next,prompt:"more",target:""};
}

// Keep recognised items in a draft, outside the payable cart. A reply
// can repair one line, never approve the sale in the same turn.
function repair(prev,parts,products,type,lang){
 const base={cart:prev.cart,prompt:"items",target:""};
 const draft=[],unresolved=[];
 for(let i=0;i<parts.length;i++){
   if(!parts[i])continue;
   const order=understand(parts[i],products,"");
   if(!order.value||order.replace){unresolved.push(i);continue;}
   const rows=reviewRows(order.value,products,type,base.cart.concat(draft));
   if(!rows.length||rows.some(r=>!r.draft?.product||r.short)){unresolved.push(i);continue;}
   draft.push(...voiceBillItems(rows));
 }
 if(base.cart.length+draft.length+unresolved.length>12)return {...base,prompt:"limit"};
 if(!unresolved.length){
   if(!draft.length)return {...base,prompt:base.cart.length?"more":"items"};
   const cart=base.cart.concat(draft);
   if(!stillValid(cart,products,type)||!sumCart(cart))return {...base,prompt:"changed"};
   return {cart,prompt:"more",target:""};
 }
 const index=unresolved[0],heard=parts[index];
 const info=measureAndName(heard);
 const product=info&&matchShopProduct(info.item,products);
 const volume=["L","ml"].includes(product?.unit),mass=["kg","g"].includes(product?.unit);
 const mismatch=product&&((volume&&/ (kg|g)$/.test(info.q))||(mass&&/ (l|ml)$/.test(info.q)));
 const unitIssue=mismatch?{name:product.name,unit:product.unit,quantity:1}:null;
 const match=product?null:hint(heard,products);
 let suggestion=null;
 if(match){
   const rows=reviewRows(match.line,products,type,base.cart.concat(draft));
   const [i]=voiceBillItems(rows);
   if(rows.length===1&&i?.productId===match.id&&/^[\p{L}\p{N}\p{M} .&()'’+/-]{1,56}$/u.test(i.name)){
     suggestion={name:i.name,quantity:i.quantity,unit:i.unit,id:i.productId,line:match.line,rate:i.rate};
   }
 }
 if(!unitIssue&&!draft.length&&!suggestion&&!prev.pending)return {...base,prompt:"unknown"};
 return {...base,prompt:"clarify",pending:{parts,index,heard,draft,suggestion,unitIssue}};
}
export function turn(prev,raw,products,type,lang){
 const text=clean(raw);
 if(prev.pending){
   if(/^(cancel|cancel bill|రద్దు|బిల్లు రద్దు|క్యాన్సిల్)$/u.test(text))return {cart:prev.cart,prompt:"cancel",target:""};
   const {parts,index,suggestion,heard}=prev.pending;
   const next=parts.slice();
   const answer=decision(text,lang);
   if(/^(skip|skip this|skip item|వదిలేయి|వదిలేయండి|స్కిప్|తీసేయి)$/u.test(text)){
     next[index]="";
   }else if(answer==="save"){
     if(!suggestion)return prev;
     const rows=reviewRows(suggestion.line,products,type,prev.cart);
     if(rows.length!==1||rows[0]?.draft?.product?.id!==suggestion.id||Number(rows[0].draft.rate)!==suggestion.rate||rows[0].short)
       return {...prev,pending:{...prev.pending,suggestion:null}};
     next[index]=suggestion.line;
   }else if(answer==="cancel"){
     return {...prev,pending:{...prev.pending,suggestion:null}};
   }else{
     const corrected=understand(text,products,prev.pending.unitIssue?.name||"");
     if(corrected.value&&!corrected.replace){
       if(corrected.value.includes(",")){
         // Do not append a repeated full order to the old draft.
         return applyTurn({...prev,prompt:"items",target:""},text,products,type,lang);
       }
       next[index]=corrected.value;
     }else if(corrected.prompt==="quantity"&&measureAndName(heard)){
       next[index]=measureAndName(heard).q+" "+corrected.target;
     }else return prev;
   }
   return repair(prev,next,products,type,lang);
 }
 return applyTurn(prev,raw,products,type,lang);
}
