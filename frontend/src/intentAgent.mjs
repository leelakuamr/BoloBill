import {agent,quoteProduct,allStockOrder} from "./assistant.mjs";
import {matchShopProduct,measureOnly,measureAndName} from "./shopSpeech.mjs";
import {proposal} from "./counter.mjs";
const units={kg:[1,1000],g:[1,1],L:[2,1000],ml:[2,1],piece:[3,1],dozen:[3,12],packet:[4,1]};
const key=s=>String(s??"").normalize("NFC").toLowerCase();
const labels=p=>[p.name,p.teluguName,...String(p.aliases||"").split(/[,;|\n]/)].filter(Boolean);
// Rank matching catalogue entries and focus first. A large shop does not send its entire catalogue.
export function intentRequest(text,state,products,recent=[]){
 const t=key(text);
 const weight=p=>(state.focus===p.id?300:0)+(state.cart.some(i=>i.productId===p.id)?100:0)+labels(p).reduce((n,s)=>n+(t.includes(key(s))?key(s).length+20:0),0);
 const candidates=products.filter(p=>!p.archived).sort((a,b)=>weight(b)-weight(a)).slice(0,60);
 const index=id=>candidates.findIndex(p=>p.id===id);
 return {candidates,body:{mode:"intent",text,names:candidates.map(p=>[p.name,p.teluguName,p.aliases,"Unit: "+p.unit].filter(Boolean).join(" | ").slice(0,180)),
  focus:index(state.focus)<0?null:index(state.focus),previousPrompt:String(state.prompt||"items").slice(0,32),recent:recent.slice(-3).filter(t=>typeof t==="string"&&!/\d{7}/.test(t)).map(t=>t.slice(0,250)),cart:state.cart.filter(i=>index(i.productId)>=0).map(i=>[index(i.productId),i.quantity,i.unit])}};
}
// The classifier only proposes a structured intent. Deterministic shop logic
// remains the source of truth for quantities, existing items, stock and prices.
export function applyIntent(g,state,candidates,products,type,lang,cloud){
 if(!g||typeof g!=="object")return null;
 const call=text=>agent(state,text,products,type,lang,cloud);
 const p=i=>Number.isInteger(i)?candidates[i]:null;
 const metric={sales7d:"weekly sales",lifetimeSales:"total sales",avgBill:"average bill",stockValue:"stock value",topProduct:"top selling product",cashSales:"cash sales",upiSales:"upi sales",cardSales:"card sales",creditSales:"credit sales",sales:"today sales",bills:"today bills",products:"total products",lowStock:"low stock count",customers:"customer count",rewards:"available coupons",khata:"total khata"};
 const commands={hello:"hello",listen:"wait",subtotal:"subtotal",done:"done",billList:"list bill"};
 if(Object.hasOwn(commands,g.action))return call(commands[g.action]);
 if(g.action==="stock")return g.product===null?call("stock"):p(g.product)?call("stock of "+p(g.product).name):null;
 if(g.action==="allStock")return p(g.product)?allStockOrder(state,p(g.product),products,type,lang,g.quantity,g.unit):null;
 if(g.action==="clarify"&&["product","quantity","unit","intent"].includes(g.reason))return {...state,prompt:"clarifyIntent",reason:g.reason,info:null,report:null,metric:null,value:null};
 if(g.action==="price")return quoteProduct(state,p(g.product),type,g.quantity??1,g.unit??p(g.product)?.unit);
 if(g.action==="metric"&&Object.hasOwn(metric,g.metric))return call(metric[g.metric]);
 if(g.action==="help"&&["features","billing","products","inventory","sales","customers","rewards","khata","future"].includes(g.topic))
  return {...state,prompt:"help",topic:g.topic,metric:null,report:null,info:null,value:null};
 if(g.action==="page"&&["Dashboard","Products","Inventory","Sales","Customers","Rewards","Khata","New Bill"].includes(g.page))
  return {...state,prompt:state.cart.length||state.pending||state.target||state.measure?"finishFirst":"navigate",page:g.page};
 if(state.pending||state.target)return null;
 const draftState=state.prompt==="final"?{...state,prompt:"items"}:state;
 if(g.action==="add"&&Array.isArray(g.items)){
  const lines=g.items.map(a=>[products.findIndex(x=>x.id===p(a[0])?.id),a[1],a[2]]);
  const next=proposal(lines,draftState,products,type,lang);
  return next?{...next,focus:next.cart.at(-1)?.productId??state.focus}:null;
 }
 if(g.action==="replace"&&g.items?.length===1){
  const [i,q,u]=g.items[0],product=p(i);
  if(!product||!Object.hasOwn(units,u)||!Number.isFinite(q)||q<=0||q>9999)return null;
  return agent(draftState,"change "+product.name+" to "+q+" "+u,products,type,lang,cloud);
 }
 if(g.action==="remove"&&p(g.product))return agent(draftState,"remove "+p(g.product).name,products,type,lang,cloud);
 return null;
}

export function additionSignature(before,next){
 if(next.prompt!=="more"||next.cart.length<=before.cart.length)return "";
 if(!before.cart.every((item,i)=>next.cart[i]?.id===item.id))return "";
 return next.cart.slice(before.cart.length).map(i=>[i.productId,i.stockQuantity]).sort((a,b)=>String(a[0]).localeCompare(String(b[0]))||a[1]-b[1]).map(JSON.stringify).join("|");
}
export function shouldClarifyRepeat(before,next,previous,raw,now){
 const signature=additionSignature(before,next);
 return !!(signature&&previous&&signature===previous.signature&&now-previous.at<17000&&
 !/(?:^|\s)(?:another|more|extra|again|ఇంకో|ఇంకొక|మరో|అదనంగా|inka|inkoka)(?:\s|$)/iu.test(raw));
}


// Never let a generative model substitute a different product or quantity.
// Evidence is obtained from the actual transcript, not from model output.
function tokens(raw){return key(raw).replace(/[^\p{L}\p{M}\p{N}.\/]+/gu," ").trim().split(/\s+/).filter(Boolean);}
function maximal(spans){
 return spans.filter(a=>!spans.some(b=>b!==a&&b.start<=a.start&&b.end>=a.end&&(b.end-b.start>a.end-a.start)));
}
export function transcriptEvidence(raw,products){
 const w=tokens(raw),names=[],measures=[];
 for(let i=0;i<w.length;i++)for(let j=i+1;j<=Math.min(i+7,w.length);j++){
  const phrase=w.slice(i,j).join(" ");
  const product=matchShopProduct(phrase,products);
  if(product)names.push({id:product.id,start:i,end:j});
  if(j-i<=5){
   const amount=measureOnly(phrase);
   if(amount){const [q,u]=amount.split(" ");if(Number.isFinite(Number(q)))measures.push({quantity:Number(q),unit:u==="l"?"L":u,start:i,end:j});}
  }
 }
 return {names:maximal(names),measures:maximal(measures)};
}
const sameQuantity=(a,b)=>a.unit===b[2]&&Math.abs(a.quantity-b[1])<1e-8;
function contextOnly(raw,state,evidence){
 if(state.focus==null||evidence.names.length)return false;
 const t=key(raw).trim();
 // A mere prior product reference never authorizes replacing an explicit but
 // unknown name. Only a direct pronoun or a bare measure/add request can.
 if(/(?:^|\s)(?:of it|of that|of this|అందులో నుంచి|అందులోంచి|అందులో|దాంట్లో|దానిలో|అదే)(?:\s|$)/u.test(t)){
  const stripped=t.replace(/(?:of it|of that|of this|అందులో నుంచి|అందులోంచి|అందులో|దాంట్లో|దానిలో|అదే)/gu,"").trim();
  const clean=stripped.replace(/^(?:please |add |give me |put |ఇంకో |ఇంకా )+/u,"").replace(/(?: in (?:the )?bill| to (?:the )?bill| వేయి| వేయండి| add| ఆడ్ చేయి| ఆడ్ చెయ్| యాడ్ చేయి)$/u,"").trim();
  return !!measureOnly(clean)||/^(?:price|rate|stock|how much|ధర ఎంత|స్టాక్ ఎంత)$/u.test(clean);
 }
 const bare=t.replace(/^(?:please |add |give me |put |ఇంకో |ఇంకా |ఆడ్ చేయి |ఆడ్ చెయ్ )+/u,"").replace(/(?: in (?:the )?bill| to (?:the )?bill| వేయి| వేయండి| add| ఆడ్ చేయి| ఆడ్ చెయ్| యాడ్ చేయి)$/u,"").trim();
 return /(?:^|\s)(?:add|ఆడ్|యాడ్|వేయి|వేయండి)(?:\s|$)/u.test(t)&&!!measureOnly(bare);
}
const clearPrompts=new Set(["more","rate","inventory","metric","help","navigate","finishFirst","final","allInBill","allStockCheck","short","clarify","quantity","askproduct","empty","billList","save","cancel"]);
export function needsSemanticAssist(local){
 return !local || !clearPrompts.has(local.prompt) && !["hello","listen","subtotal","repeatLast","noInventory","unavailable"].includes(local.prompt);
}
export function groundedIntent(g,state,candidates,products,type,lang,cloud,raw,local){
 const exact=local&&clearPrompts.has(local.prompt);
 // A complete local parse cannot be replaced by any conflicting model proposal.
 if(exact)return local;
 const fail=reason=>({...state,prompt:reason,info:null,report:null,metric:null,value:null});
 const evidence=transcriptEvidence(raw,products);
 const explicitlyNamed=new Set(evidence.names.map(a=>a.id));
 const focused=contextOnly(raw,state,evidence);
 const product=i=>Number.isInteger(i)?candidates[i]:null;
 const bound=i=>{const p=product(i);return p&&(explicitlyNamed.has(p.id)||(focused&&p.id===state.focus));};
 const missingMention=()=>evidence.measures.length>0&&!explicitlyNamed.size&&!focused;
 if(!g||g.action==="unknown"){
  return missingMention()?fail("productUnavailable"):null;
 }
 // A product question or a draft edit must be grounded in the spoken name or
 // an explicit reference to the previously identified product.
 if(["price","stock","allStock","remove"].includes(g.action)&&!(g.action==="stock"&&g.product===null)){
  if(!bound(g.product))return fail(explicitlyNamed.size?"clarifyProduct":"productUnavailable");
  if(g.quantity!=null&&!evidence.measures.some(m=>sameQuantity(m,[g.product,g.quantity,g.unit])))return fail("clarifyQuantity");
 }
 if(["add","replace"].includes(g.action)){
  if(!Array.isArray(g.items)||!g.items.length)return fail("clarifyProduct");
  if(!g.items.every(a=>Array.isArray(a)&&a.length===3&&bound(a[0])))return fail(explicitlyNamed.size?"clarifyProduct":"productUnavailable");
  // Do not allow the model to silently omit a product in a multi-item statement.
  const requested=new Set(g.items.map(a=>product(a[0]).id));
  if(explicitlyNamed.size&&[...explicitlyNamed].some(id=>!requested.has(id)))return fail("clarifyProduct");
  const used=new Set();
  for(const line of g.items){
   const id=product(line[0]).id;
   const matches=evidence.measures.map((m,i)=>({m,i})).filter(({m,i})=>!used.has(i)&&sameQuantity(m,line));
   if(!matches.length)return fail("clarifyQuantity");
   // In a multi-product turn, verify the measurement is closest to the
   // proposed product. If two names are equally close, ask rather than guess.
   const distance=(m,n)=>Math.max(0,Math.max(n.start-m.end,m.start-n.end));
   const compatible=matches.filter(({m})=>{
    if(explicitlyNamed.size<2)return true;
    const use=evidence.names.filter(n=>n.id===id).map(n=>distance(m,n));
    const others=evidence.names.filter(n=>n.id!==id).map(n=>distance(m,n));
    return use.length&&Math.min(...use)<Math.min(...others);
   });
   if(!compatible.length)return fail("clarifyQuantity");
   used.add(compatible[0].i);
  }
 }
 if(g.action==="clarify"&&missingMention())return fail("productUnavailable");
 // Completely unmatched measured requests are not converted to unrelated
 // actions; they need a product lookup or clarification.
 if(missingMention()&&!["price","stock","allStock","add","replace","remove"].includes(g.action))return fail("productUnavailable");
 const next=applyIntent(g,state,candidates,products,type,lang,cloud);
 if(!next&&missingMention())return fail("productUnavailable");
 return next;
}
