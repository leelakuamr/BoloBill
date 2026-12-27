import {reviewRows,voiceBillItems,findNamedProduct} from './voiceItem.js';
import {decision,digits} from './billLanguages.mjs';

const clean=t=>digits(t).toLowerCase().trim().replace(/[.!।]+$/u,"").trim().replace(/\s+/gu," ");
const sayNumbers=t=>t.replace(/\b(three|four|five|half)\b/g,s=>({three:3,four:4,five:5,half:0.5})[s])
 .replace(/(^|\s)(మూడు|నాలుగు|ఐదు|అర)(?=\s)/gu,(_,space,n)=>space+({"మూడు":3,"నాలుగు":4,"ఐదు":5,"అర":0.5})[n])
 .replace(/(\d)(?=\p{L})/gu,'$1 ');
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
 const done=/^(done|finish|finish bill|total|bill total|that's all|చాలు|అంతే|మొత్తం|మొత్తం ఎంత|బిల్లు ఎంత|బిల్లు చెప్పు|టోటల్|ఇంకేం లేదు)$/u.test(text);
 if(intent==="cancel"&&prompt!=="more")return keep("cancel");
 if(done||intent==="cancel")return keep(cart.length?"final":"items");
 let s=sayNumbers(text).replace(/^(?:please |add |ఇంకో |ఇంకా )/u,"").replace(/\s+(?:కూడా )?(?:జోడించు|కలుపు|యాడ్ చేయి|యాడ్ చెయ్|add చేయి|కూడా)$/u,"");
 const remove=s.match(/^remove (.+)$/u)||s.match(/^(.+?) (?:తీసేయి|తీసెయ్యి|తీసివేయి|తొలగించు|రిమూవ్ చేయి)$/u);
 if(remove){
   const p=findNamedProduct(remove[1],products);
   if(!p||!cart.some(i=>i.productId===p.id))return keep("missing");
   const next=cart.filter(i=>i.productId!==p.id);
   return {cart:next,prompt:next.length?"more":"empty",target:""};
 }
 const change=s.match(/^(?:change|set) (.+?) to (.+)$/u)||s.match(/^(.+?) (.+?)(?:కి|కు|గా)? (?:మార్చు|మార్చండి|చేయి|చెయ్యి)$/u);
 let replace=null;
 if(change){
   replace=findNamedProduct(change[1],products);
   if(!replace||!cart.some(i=>i.productId===replace.id))return keep("missing");
   s=change[2]+" "+change[1];
 }
 const p=findNamedProduct(s,products);
 if(p)return keep("quantity",s);
 if(target&&prompt==="quantity"&&/^\S+\s+\S+$/u.test(s))s+=" "+target;
 if(/[₹@]|\b(?:rupees|rs|price)\b|రూపాయ/u.test(s))return keep("price");
 if(!s||/[,;]\s*[,;]|^[,;]|[,;]$/.test(s))return keep("unknown");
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
