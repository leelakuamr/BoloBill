import {conversationalText,shopMetric,shopPage,shopHelp} from "./shopAgent.mjs";
import {turn} from "./cartTurns.mjs";
import {hear,normal} from "./counter.mjs";
import {matchShopProduct,measureOnly,measureAndName} from "./shopSpeech.mjs";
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
export function quoteProduct(state,p,type,quantity=1,unit=p?.unit){
 const factors={kg:[1,1000],g:[1,1],L:[2,1000],ml:[2,1],piece:[3,1],dozen:[3,12],packet:[4,1]};
 if(!p||p.archived||!Object.hasOwn(factors,p.unit)||!Object.hasOwn(factors,unit)||!Number.isFinite(quantity)||quantity<.001||quantity>9999||factors[p.unit][0]!==factors[unit][0])return null;
 const rate=Number(type==="wholesale"&&Number(p.wholesalePrice)>0?p.wholesalePrice:p.retailPrice);
 const amount=Math.round(quantity*factors[unit][1]/factors[p.unit][1]*rate*100)/100;
 if(!Number.isFinite(amount)||amount<=0||amount>99999999)return null;
 return {...state,prompt:"rate",focus:p.id,info:{name:p.name,quantity,unit},value:amount,report:null,metric:null};
}
// A request for the entire stock means the total quantity in this draft
// must equal the catalogue stock, not catalogue stock plus existing lines.
export function allStockOrder(prev,p,products,type,lang,quantity,unit){
 const unchanged=(prompt)=>({...prev,prompt,focus:p?.id??prev.focus,report:null,metric:null,info:null,value:null});
 if(!p||p.archived||prev.pending||prev.target||prev.prompt==="final")return unchanged("unknown");
 const stock=Number(p.stock);
 if(!Number.isFinite(stock)||stock<0)return unchanged("noInventory");
 const used=prev.cart.filter(i=>i.productId===p.id).reduce((n,i)=>n+Number(i.stockQuantity),0);
 const remaining=Number((stock-used).toFixed(9));
 if(quantity!=null){
  const factor={kg:[1,1000],g:[1,1],L:[2,1000],ml:[2,1],piece:[3,1],dozen:[3,12],packet:[4,1]};
  if(!factor[unit]||!factor[p.unit]||factor[unit][0]!==factor[p.unit][0]||!Number.isFinite(quantity))return unchanged("allStockCheck");
  const requested=quantity*factor[unit][1]/factor[p.unit][1];
  if(Math.abs(requested-stock)>1e-6&&Math.abs(requested-remaining)>1e-6)return unchanged("allStockCheck");
 }
 if(remaining<=1e-9)return unchanged(stock===0?"short":"allInBill");
 if(remaining>999999||Math.abs(remaining-Number(remaining.toFixed(3)))>1e-8)return unchanged("allStockCheck");
 const next=turn({...prev,prompt:"items",target:""},remaining+" "+p.unit+" "+p.name,products,type,lang);
 return {...next,focus:p.id,allStock:next.prompt==="more"?{name:p.name,remaining,stock,unit:p.unit}:null};
}
export function agent(prev,input,products,type,lang,cloud){
 const text=normal(conversationalText(input)).replace(/^(?:(?:సరే|అంటే|ఆ|హా|ఉమ్|umm?|actually|like)[, .…]+)+(?=.+)/u,"")
 .replace(/(?:^|\s)(?:ఉమ్|ఆహ్|umm?|uhh?)[, .…]+/gu," ").replace(/\s+/g," ").trim()
 .replace(/^(షుగర్|ఆయిల్|బియ్యం|sugar|rice|oil)[, ]+\1 /u,"$1 ");
 const answer=(prompt,extra={})=>({...prev,prompt,info:null,value:null,report:null,metric:null,page:null,...extra});
 const topic=shopHelp(text);
 if(topic)return answer("help",{topic});
 if(/^(?:list (?:the )?bill|bill list|what(?:'s| is) (?:in|on) (?:the |my )?bill|show (?:the )?bill items|బిల్లులో ఏం ఉన్నాయి|బిల్లులో ఉన్నవి చెప్పు)$/u.test(text))return answer(prev.cart.length?"billList":"items");
 // An explicit early save request reads the total first; never commits a sale.
 if(prev.prompt!=="final"&&!prev.pending&&!prev.target&&prev.cart.length&&/^(?:save(?: the)? bill|save|save chey|save cheyyi|సేవ్ చేయి|సేవ్ చెయ్|సేవ్ చెయ్యి|బిల్లు సేవ్ చేయి)$/u.test(text))return answer("final");
 // Safety: do not turn a stock question into an order.
 if(!prev.pending&&!prev.target&&/(?:\ball\b|\bentire\b|మొత్తం|అంతా|అన్నీ)/u.test(text)&&/(?:\badd\b|\bput\b|\bwant\b|వేయి|వేయండి|ఆడ్|యాడ్|జోడించు)/u.test(text)&&!/(?:how much|what is|ఎంత)/u.test(text)){
  const norm=x=>String(x||"").normalize("NFC").toLowerCase();
  const matches=products.filter(p=>!p.archived&&[p.name,p.teluguName,...String(p.aliases||"").split(/[,;|\n]/)].filter(Boolean).some(label=>(" "+text+" ").replace(/[,?.]/g," ").includes(" "+norm(label)+" ")));
  const selected=matches.length===1?matches[0]:matches.length===0&&/(?:of it|of that|అందులో|దానిలో)/u.test(text)?products.find(p=>p.id===prev.focus):null;
  if(selected){
   const q=text.match(/(\d+(?:\.\d+)?)\s*(kgs?|kilograms?|కిలోలు?|కేజీలు?|lit(?:re|er)s?|l|ml|grams?|g|packets?|pieces?)\b/iu);
   const aliases={kgs:"kg",kilogram:"kg",kilograms:"kg","కిలో":"kg","కిలోలు":"kg","కేజీ":"kg","కేజీలు":"kg",litre:"L",litres:"L",liter:"L",liters:"L",l:"L",gram:"g",grams:"g",packets:"packet",pieces:"piece"};
   return allStockOrder(prev,selected,products,type,lang,q?Number(q[1]):undefined,q?(aliases[q[2].toLowerCase()]||q[2].toLowerCase()):undefined);
  }
 }
 const page=shopPage(text);
 if(page)return answer(prev.cart.length||prev.pending||prev.target||prev.measure?"finishFirst":"navigate",{page});
 const metric=shopMetric(text,cloud);
 if(metric)return answer(metric.value!==null&&Number.isFinite(metric.value)&&metric.value>=0?"metric":"unavailable",{metric});
 if(/^(hi|hello|హలో|హాయ్|నమస్తే|వింటున్నావా|హాయ్ బోలోబిల్|hello bolobill|are you there)$/u.test(text))return answer("hello");
 if(/^(wait|hold on|ఒక్క నిమిషం|ఆగు|ఒక్క సెకండ్|ఉండు)$/u.test(text))return answer("listen");
 const focused=products.find(p=>p.id===prev.focus&&!p.archived);
 if(!prev.pending&&!prev.target){
  const question=text.match(/^(.+?) (?:how much price|what(?:'s| is) the price|price entha|ప్రైస్ ఎంత|rate entha|ధర ఎంత|రేటు ఎంత)$/u)||
    text.match(/^(?:how much (?:is|for)|price of|rate of|price for) (.+)$/u);
  if(question){
   const parsed=measureAndName(question[1]);
   const q=parsed?.q?.split(" ");
   const p=matchShopProduct(parsed?.item||question[1],products);
   if(p){const price=quoteProduct(prev,p,type,q?Number(q[0]):1,q?(q[1]==="l"?"L":q[1]):p.unit);if(price)return price;}
  }
  if(focused&&/^(?:how much price|price|rate|ధర ఎంత|రేటు ఎంత)$/u.test(text)){const price=quoteProduct(prev,focused,type);if(price)return price;}
 }
 const stock=text.replace(/^(?:నాకు |మన |మన షాపులో |షాపులో |please |tell me |what is the )+/u,"")
 .replace(/(?: చెప్పు| చెప్పండి| చూపించు| please)$/u,"").replace(/ఎంతుంది|ఎంతుందని|ఎంతుందో|ఎంత ఉంది|ఎంత మిగిలింది|ఎంత మిగిలి ఉంది/gu,"ఎంత")
 .replace(/^(.+?) ఎంత (?:స్టాక్|stock)(?: ఎంత| ఉంది| ఉందా)?$/u,"$1 stock ఎంత")
 .replace(/^(.+?) (?:stock entha|stock unda|stock ఎంత ఉంది)$/u,"$1 stock ఎంత");
 const all=/^(?:(?:total|టోటల్|మొత్తం) )?(?:స్టాక్|stock|inventory)(?: ఎంత| left| available)?$|^how much stock(?: is left| do we have)?$/u.test(stock);
 const part=stock.match(/^(?:how much stock(?: in| of| for)?|how much (?:stock|inventory) do we have for) (.+)$/u)||stock.match(/^(.+?) (?:స్టాక్|stock)(?: ఎంత| left| available)?$/u)||stock.match(/^(?:stock of|stock for|స్టాక్) (.+)$/u)||stock.match(/^how much (.+?) (?:is left|do we have)$/u)||text.match(/^(.+?) ఎంత (?:మిగిలింది|మిగిలి ఉంది|ఉంది)$/u);
 if(all||part){
  const p=!all&&matchShopProduct(part[1],products);
  if(!all&&!p)return answer("noInventory",{focus:null});
  const rows=inventory(all?products:[p]);
  if(!rows?.length)return answer("noInventory",{focus:null});
  return answer("inventory",{report:{name:p?.name||"",rows},focus:p?.id??null});
 }
 // Speech can arrive as separate fragments after a natural pause.
 // Remember only an explicit quantity/unit and combine it only with
 // a uniquely matched standalone product. Never guess a missing unit.
 let t=text;
 // Common filler speech is removed only around a complete command.
 t=t.replace(/ (?:in (?:the |my )?bill(?: list)?|to (?:the |my )?bill|into (?:the )?bill)$/u,"")
  .replace(/^(?:add|ఆడ్ (?:చేయి|చెయ్|చెయ్యి|చేయండి)|యాడ్ (?:చేయి|చెయ్|చెయ్యి|చేయండి)) /u,"")
  .replace(/ (?:add|add it|ఆడ్ (?:చేయి|చెయ్|చెయ్యి|చేయండి)|యాడ్ (?:చేయి|చెయ్|చెయ్యి|చేయండి))$/u,"");
 if(focused&&!prev.pending&&!prev.target&&prev.prompt!=="final"&&/(?:^| )(?:add|ఆడ్|యాడ్)(?: |$)/u.test(text)&&measureOnly(t))t=measureOnly(t)+" "+focused.name;
 if(!prev.pending&&!prev.target&&prev.prompt!=="final"){
  const q=measureOnly(t);
  if(q)return answer("askproduct",{measure:q});
  if(prev.measure){
   const matched=matchShopProduct(t,products);
   if(matched)t=prev.measure+" "+matched.name;
   else if(/^(?:um|hmm|ఉమ్|ఆ|అంటే|inka|ఇంకా)$/u.test(t))return answer("listen");
  }
 }
 const focus=prev.focus!=null&&products.find(p=>p.id===prev.focus&&!p.archived);
 if(focus&&!prev.pending&&!prev.target){
  if(/^(అందులో నుంచి|అందులోంచి|అందులో|అది|దాంట్లో నుంచి|దాంట్లో|దానిలో|దాన్నే|అదే|andulo nunchi|andulo|dantlo) /u.test(t))
   t=focus.name+" "+t.replace(/^(?:అందులో నుంచి|అందులోంచి|అందులో|అది|దాంట్లో నుంచి|దాంట్లో|దానిలో|దాన్నే|అదే|andulo nunchi|andulo|dantlo) /u,"");
  else if(/^(?:add |give me )?.+ of (it|that)$/u.test(t))t=t.replace(/^(?:add |give me )/u,"").replace(/ of (it|that)$/u," "+focus.name);
  else if(/^(దాని ధర ఎంత|దాని రేటు ఎంత|దాని ప్రైస్ ఎంత|daani rate entha|what is its price|how much is it)$/u.test(t))t="price of "+focus.name;
 }
 if(prev.pending&&["hello","inventory","noInventory","listen","metric","help","rate","billList"].includes(prev.prompt)){
  prev={cart:prev.cart,target:prev.target,pending:prev.pending,prompt:"clarify"};
 }
 // A quantity-only order after a named item can reuse the requested product,
 // but only when the preceding turn explicitly asked for quantity.
 const next=hear(prev,t,products,type,lang);
 if(next.prompt==="unknown"&&/^(ఇంకా|మరి|అంటే|ఆ|ఉమ్|hmm|um)$/u.test(text))return answer("listen");
 const id=next.prompt==="rate"?products.find(p=>p.name===next.info?.name)?.id:next.prompt==="more"?next.cart.at(-1)?.productId:undefined;
 return {...next,focus:next.prompt==="empty"?null:(id??prev.focus)};
}
export function issue(s){
 if(s.pending&&s.prompt==="clarify")return "pending:"+s.pending.index+":"+s.pending.heard;
 return ["unknown","quantity","items","missing","short","price","limit","changed","noInventory"].includes(s.prompt)?s.prompt+":"+(s.target||""):"";
}
