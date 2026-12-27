import {hear,normal} from "./counter.mjs";
import {matchShopProduct} from "./shopSpeech.mjs";
const units=["kg","g","L","ml","piece","packet","dozen"];
export function inventory(rows){
 const totals=new Map();
 for(const p of rows){
  if(p.archived)continue;
  if(!units.includes(p.unit)||p.stock==null||String(p.stock).trim()===""||!Number.isFinite(+p.stock)||+p.stock<0)return null;
  totals.set(p.unit,(totals.get(p.unit)||0)+Number(p.stock));
 }
 return [...totals].map(([unit,n])=>({unit,quantity:Number(n.toFixed(6))}));
}
export function agent(prev,input,products,type,lang){
 const text=normal(input).replace(/^(?:(?:సరే|అంటే|ఆ|హా|ఉమ్|umm?|actually|like)[, .…]+)+(?=.+)/u,"")
 .replace(/(?:^|\s)(?:ఉమ్|ఆహ్|umm?|uhh?)[, .…]+/gu," ").replace(/\s+/g," ").trim()
 .replace(/^(షుగర్|ఆయిల్|బియ్యం|sugar|rice|oil)[, ]+\1 /u,"$1 ");
 const answer=(prompt,extra={})=>({...prev,prompt,info:null,value:null,report:null,...extra});
 if(/^(hi|hello|హలో|హాయ్|నమస్తే|వింటున్నావా|are you there)$/u.test(text))return answer("hello");
 if(/^(wait|hold on|ఒక్క నిమిషం|ఆగు|ఒక్క సెకండ్|ఉండు)$/u.test(text))return answer("listen");
 const stock=text.replace(/^(?:నాకు |మన |మన షాపులో |షాపులో |please |tell me |what is the )+/u,"")
 .replace(/(?: చెప్పు| చెప్పండి| చూపించు| please)$/u,"").replace(/ఎంతుంది|ఎంతుందని|ఎంతుందో|ఎంత ఉంది|ఎంత మిగిలింది|ఎంత మిగిలి ఉంది/gu,"ఎంత");
 const all=/^(?:(?:total|టోటల్|మొత్తం) )?(?:స్టాక్|stock|inventory)(?: ఎంత| left| available)?$|^how much stock(?: is left| do we have)?$/u.test(stock);
 const part=stock.match(/^(.+?) (?:స్టాక్|stock)(?: ఎంత| left| available)?$/u)||stock.match(/^(?:stock of|stock for|స్టాక్) (.+)$/u)||stock.match(/^how much (.+?) (?:is left|do we have)$/u)||text.match(/^(.+?) ఎంత (?:మిగిలింది|మిగిలి ఉంది|ఉంది)$/u);
 if(all||part){
  const p=!all&&matchShopProduct(part[1],products);
  if(!all&&!p)return answer("noInventory",{focus:null});
  const rows=inventory(all?products:[p]);
  if(!rows?.length)return answer("noInventory",{focus:null});
  return answer("inventory",{report:{name:p?.name||"",rows},focus:p?.id??null});
 }
 let t=text;
 const focus=prev.focus!=null&&products.find(p=>p.id===prev.focus&&!p.archived);
 if(focus&&!prev.pending&&!prev.target){
  if(/^(అందులో|అందులోంచి|అది|దాంట్లో|దానిలో|దాన్నే|అదే) /u.test(t))
   t=focus.name+" "+t.slice(t.indexOf(" ")+1);
  else if(/^add .+ of (it|that)$/u.test(t))t=t.slice(4).replace(/ of (it|that)$/u," "+focus.name);
  else if(/^(దాని ధర ఎంత|దాని రేటు ఎంత|what is its price)$/u.test(t))t="price of "+focus.name;
 }
 if(prev.pending&&["hello","inventory","noInventory","listen"].includes(prev.prompt)){
  prev={cart:prev.cart,target:prev.target,pending:prev.pending,prompt:"clarify"};
 }
 const next=hear(prev,t,products,type,lang);
 if(next.prompt==="unknown"&&/^(ఇంకా|మరి|అంటే|ఆ|ఉమ్|hmm|um)$/u.test(text))return answer("listen");
 const id=next.prompt==="rate"?products.find(p=>p.name===next.info?.name)?.id:next.prompt==="more"?next.cart.at(-1)?.productId:undefined;
 return {...next,focus:id??(next.prompt==="empty"?null:prev.focus)};
}
export function issue(s){
 if(s.pending&&s.prompt==="clarify")return "pending:"+s.pending.index+":"+s.pending.heard;
 return ["unknown","quantity","items","missing","short","price","limit","changed","noInventory"].includes(s.prompt)?s.prompt+":"+(s.target||""):"";
}
