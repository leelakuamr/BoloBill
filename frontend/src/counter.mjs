import {turn,sumCart,stillValid} from './cartTurns.mjs';
import {languages,numberWord,matchShopProduct} from './shopSpeech.mjs';
import {digits} from './billLanguages.mjs';
export function normal(raw){
 return digits(raw).normalize("NFC").toLowerCase().replace(/[\u200b-\u200d]/g,"").trim().replace(/[.?!।,]+$/u,"").trim()
 .replace(/^(?:అన్నా|అయ్యా|బ్రదర్|ఓయ్|అమ్మా|సార్|అండి|please|anna)[, ]+/u,"")
 .replace(/[, ]+(?:అమ్మా|అయ్యా|అన్నా|బాబు|సార్|అండి|please|anna)$/u,"").trim()
 .replace(/నాకొక /gu,"ఒక ").replace(/నాకో /gu,"ఒక ")
 .replace(/(కిలో|కేజీ|లీటర్)లు?(?= వేయండి)/gu,"$1").replace(/కేజీకి మార్చు$/u,"కిలోకి మార్చు")
 .replace(/^(?:అంతేనండి|అంతేనండీ|ఇంతే|ఇవే|చాల్లే|చాలండీ|చాలండి|అంతే ఇక|ఇంకేమీ వద్దు|ఇంకేం వద్దు|బిల్ చెప్పు|బిల్ చెప్పండి|బిల్లు చేయి|బిల్ చేయి|మొత్తం ఎంత అయింది|ఎంతైంది|మొత్తమెంత|టోటల్ ఎంత|మొత్తం ఎంతయ్యింది|బిల్లు ఎంతైంది|ayipoyindi|chalu|chaalu|anthe|finish it|thats it|that's it|बस)$/u,"done");
}
export function hear(prev,raw,products,type,lang){
 let text=normal(raw).replace(/^(?:(?:ok|okay|ఓకే|సరే|ఆ|ఆహా|ఉమ్|హా|like|లైక్)[, .…]+)+(?=.+)/u,"");
 if(Object.values(languages).some(row=>row[9].normalize("NFC")===text))text="done";
 const correction=text.match(/^(.+?) (\S+) కాదు[, ]+([^ ]+)$/u);
 if(correction&&!prev.pending){
   const p=matchShopProduct(correction[1],products);
   const hits=prev.cart.filter(i=>i.productId===p?.id);
   const q=numberWord(correction[3]);
   if(hits.length===1&&hits[0].quantity===numberWord(correction[2])&&q>0&&Number.isFinite(q))
     text="change "+p.name.toLowerCase()+" to "+q+" "+hits[0].unit.toLowerCase();
 }
 const keep={cart:prev.cart,target:prev.target,pending:prev.pending,prompt:prev.pending?"clarify":prev.target?"quantity":"items"};
 const ask=text.match(/^(?:price of|rate of|how much is) (.+)$/u)||text.match(/^(.+?) (?:ధర ఎంత|రేటు ఎంత|రేట్ ఎంత|ఎంత|price|rate)$/u);
 if(!prev.pending&&!prev.target&&ask){
  const p=matchShopProduct(ask[1].replace(/^(కిలో|ఒక కిలో|1 kg) /u,""),products);
  if(p){
   const rate=Number(type==="wholesale"&&Number(p.wholesalePrice)>0?p.wholesalePrice:p.retailPrice);
   if(Number.isFinite(rate)&&Number.isSafeInteger(Math.round(rate*100))&&Math.abs(rate*100-Math.round(rate*100))<1e-7&&rate>0&&rate<10000000&&["kg","g","L","ml","piece","packet","dozen"].includes(p.unit)&&/^[\p{L}\p{N}\p{M} .&()'’+/-]{1,56}$/u.test(p.name))
    return {...keep,prompt:"rate",info:{name:p.name,quantity:1,unit:p.unit},value:rate};
   return {...keep,prompt:"price"};
  }
 }
 if(!prev.pending&&!prev.target&&prev.cart.length){
  if(/^(ఇప్పటికి ఎంత|ఇప్పటివరకు ఎంత|ఇప్పటి వరకు ఎంత|subtotal|total so far)$/u.test(text))return {cart:prev.cart,prompt:"subtotal",value:sumCart(prev.cart)};
  if(/^(last item|repeat last|చివరిది ఏంటి|చివరిగా ఏం వేసావు)$/u.test(text))return {cart:prev.cart,prompt:"repeatLast",info:prev.cart.at(-1)};
  if(/^(undo|remove last|remove last item|చివరిది తీసేయి|లాస్ట్ ఐటమ్ తీసేయి)$/u.test(text))return {cart:prev.cart.slice(0,-1),prompt:prev.cart.length>1?"more":"empty",target:""};
 }
 if(!prev.pending&&prev.prompt!=="final"&&/^(సరే|ఓకే|ok|okay|yes|అవును)$/u.test(text))return {...keep,prompt:prev.target?"quantity":"listen"};
 if(prev.prompt==="final"&&/^(అవును సేవ్ చేయి|సేవ్ చెయ్యి|సరే సేవ్ చేయి|ఓకే సేవ్ చేయి|yes save it|సరే|ఓకే)$/u.test(text))text="ok";
 if(prev.pending&&/^(అవును|అదే|అదే అండి)$/u.test(text))text="yes";
 if(prev.pending&&/^(కాదు|వద్దు)$/u.test(text))text="no";
 const next=turn(prev,text,products,type,lang);
 if(prev.target&&!prev.pending&&next.prompt==="unknown")return keep;
 return next;
}
// Only additive proposals. Replay the validated local path; each ID and unit
// must survive the full parser. Never ask a model to price or save a bill.
export function proposal(items,prev,products,type,lang){
 if(prev.pending||!Array.isArray(items)||!items.length||items.length>12)return;
 let s={cart:prev.cart,prompt:"items",target:""};
 for(const a of items){
  if(!Array.isArray(a)||a.length!==3)return;
  const [n,q,u]=a,p=products[n];
  if(!Number.isInteger(n)||!p||p.archived||!(q>0&&q<=9999)||!Number.isFinite(q)||Number(q.toFixed(3))!==q||
    !["kg","g","L","ml","packet","piece","dozen"].includes(u))return;
  const r=turn(s,q+" "+u+" "+p.name,products,type,lang),last=r.cart.at(-1);
  if(r.prompt!=="more"||r.cart.length!==s.cart.length+1||last.productId!==p.id||last.quantity!==q||last.unit!==u)return;
  s=r;
 }
 return stillValid(s.cart,products,type)?s:undefined;
}
export function gate(reply=false){
 let floor=.004,started=false,hot=0,last=0,peak=0;
 return (level,ms)=>{
  const threshold=Math.max(.011,Math.min(.09,floor*2.2));
  if(!started){
   if(level>threshold)hot++;else hot=0;
   if(hot>=3){started=true;peak=level;last=ms;}
   else if(level<=threshold)floor=.84*floor+.16*level;
  }else{
   peak=Math.max(level,peak*.986);
   if(level>Math.max(.009,Math.min(.085,floor*1.75),peak*.17))last=ms;
  }
  if(started&&ms-last>(reply?1350:2350))return "send";
  if(ms>(reply?15000:45000)||(!started&&ms>9500))return "pause";
 };
}
