// Deterministic conversation rules for Barber and Cafe voice billing.
// Items and prices come only from the selected shop. This file never saves a bill.
import {numberWord} from "./shopSpeech.mjs";
import {digits} from "./billLanguages.mjs";

const MAX=50;
const words=s=>digits(String(s??"")).normalize("NFC").toLowerCase().replace(/[\u200b-\u200d]/g,"")
 .replace(/[,;।]+/g," and ").replace(/(\d)(?=\p{L})/gu,"$1 ")
 .replace(/[^\p{L}\p{M}\p{N}.&+]+/gu," ").replace(/\.(?!\d)/g," ").trim().split(/\s+/).filter(Boolean);

// canonical word first, then spoken or written variants
const SYNONYMS=[
 "haircut|hair cut|hair cutting|cutting|హెయిర్ కట్|హెయిర్కట్|కటింగ్|हेयर कट|हेयरकट|कटिंग",
 "shave|shaving|షేవింగ్|షేవ్|शेव|शेविंग","beard|గడ్డం|బియర్డ్|दाढ़ी|बियर्ड",
 "trim|trimming|ట్రిమ్|ట్రిమ్మింగ్|ट्रिम|ट्रिमिंग","facial|ఫేషియల్|फेशियल",
 "head|హెడ్|हेड","massage|మసాజ్|मसाज|मालिश","hair|హెయిర్|हेयर","color|colour|కలర్|कलर",
 "coffee|కాఫీ|కాఫి|कॉफी|कॉफ़ी","tea|chai|టీ|చాయ్|चाय","samosa|సమోసా|समोसा",
 "sandwich|శాండ్విచ్|శాండ్‌విచ్|सैंडविच","juice|జ్యూస్|जूस","milkshake|milk shake|మిల్క్ షేక్|मिल्कशेक",
 "mango|మామిడి|మ్యాంగో|आम|मैंगो","orange|ఆరెంజ్|ऑरेंज","lemon|లెమన్|నిమ్మ|नींबू","banana|బనానా|अरటి|केला",
 "apple|ఆపిల్|सेब","chocolate|చాక్లెట్|चॉकलेट","cold|కోల్డ్|कोल्ड","masala|మసాలా|मसाला",
 "ginger|అల్లం|अदरक","veg|వెజ్|वेज","chicken|చికెన్|चिकन","puff|పఫ్|पफ","cake|కేక్|केक","milk|పాలు|दूध"
].map(g=>g.normalize("NFC").split("|"));

const stem=w=>/^[a-z]+$/.test(w)&&w.length>3?(/(ch|sh|ss|x)es$/.test(w)?w.slice(0,-2):/[^s]s$/.test(w)?w.slice(0,-1):w):w;
const phrases=SYNONYMS.flatMap(([main,...rest])=>[main,...rest].map(v=>[v.split(" ").map(stem),main]))
 .sort((a,b)=>b[0].length-a[0].length);
const known=new Set(phrases.filter(p=>p[0].length===1).map(p=>p[0][0]));
function canon(list){
 const w=list.map(x=>x.endsWith("లు")&&known.has(x.slice(0,-2))?x.slice(0,-2):stem(x)),out=[];
 for(let i=0;i<w.length;){
  const hit=phrases.find(([p])=>p.every((x,j)=>w[i+j]===x));
  if(hit){out.push(hit[1]);i+=hit[0].length;}else out.push(w[i++]);
 }
 return out;
}

const set=s=>new Set(canon(words(s)));
const NUM={eleven:11,fifteen:15,twenty:20,"छह":6,"सात":7,"आठ":8,"नौ":9,"दस":10,"ఇంకొకటి":1,"ఒకటి":1};
function number(w){
 const n=NUM[w]??numberWord(w);
 return Number.isFinite(Number(n))&&Number(n)>0?Number(n):null;
}
const REMOVE=set("remove delete drop తీసేయి తీసేయండి తీసెయ్ తీసెయ్యి తీసివేయి తొలగించు తొలగించండి వద్దు teeseyi teeseyandi teesey हटाओ हटाइए हटा निकालो निकाल hatao");
const SET=set("make change set instead మార్చు మార్చండి మార్చేయి बदलो बदल बदलिए कर कीजिए");
const ADD=set("add put give want need వేయి వేయండి వెయ్యి ఆడ్ యాడ్ జోడించు జోడించండి ఇవ్వు ఇవ్వండి కావాలి जोड़ो जोड़िए जोड़ डालो डाल चाहिए");
const FILLER=set("for a an the to of in on it its i me we us please actually also just bill order now more another ok okay yes so plate plates cup cups glass glasses number చేయి చేయండి చెయ్ చెయ్యి అండి ప్లేట్ ప్లేట్లు కప్ కప్పు కప్పులు గ్లాస్ గ్లాసులు కూడా బిల్లు బిల్ ఆర్డర్ లో కి కు నాకు మాకు సరే అన్నా సార్ అది దాన్ని इसे उसे भी कप प्लेट गिलास में को दीजिए करो मुझे कृपया हाँ");
const SPLIT=new Set(["and","then","plus","మరియు","ఇంకా","అలాగే","అండ్","और","फिर","तथा"]);

const is=(t,list)=>new RegExp("^(?:"+list+")$","u").test(t);
const SAVE="save|save bill|save the bill|save order|save the order|save chey|save cheyyi|confirm bill|confirm order|సేవ్ చేయి|సేవ్ చేయండి|సేవ్ చెయ్|సేవ్ చెయ్యి|బిల్లు సేవ్ చేయి|బిల్లు సేవ్ చేయండి|ఆర్డర్ సేవ్ చేయి|सेव करो|बिल सेव करो|सेव कर दो";
const TOTAL="total|the total|what is the total|how much total|total how much|done|finish|finish bill|that's all|thats all|bill|total bill|total entha|bill entha|chalu|anthe|చాలు|అంతే|మొత్తం|మొత్తం ఎంత|టోటల్|టోటల్ ఎంత|బిల్లు ఎంత|ఎంత అయింది|बस|टोटल|कुल|कुल कितना|कितना हुआ|बिल बताओ";
const YES="yes|ok|okay|yes please|సరే|అవును|ఓకే|avunu|sare|हाँ|हां|जी हाँ|ठीक है";
const NO="no|no thanks|కాదు|వద్దు|vaddu|kaadu|नहीं|मत करो";
const CANCEL="cancel|cancel bill|stop|close|exit|రద్దు|క్యాన్సిల్|ఆపు|बंद करो|रद्द करो";
const HELLO="hi|hello|are you there|హలో|హాయ్|నమస్తే|नमस्ते";
const PRICE=/(?:^| )(?:price|rate|cost|how much|entha|ధర|రేటు|ఎంత|कीमत|दाम|कितने का|कितना)(?= |$)/u;

export const freshMenu=()=>({stage:"items",pending:null,focus:null});

// Finds shop items inside the utterance. Longest complete name wins.
function tokenize(list,catalog){
 const labels=catalog.flatMap(item=>[item.name,item.teluguName].filter(Boolean)
  .map(n=>({id:item.id,w:canon(words(n))}))).filter(l=>l.w.length);
 const out=[];
 for(let i=0;i<list.length;){
  const hits=labels.filter(l=>l.w.every((x,j)=>list[i+j]===x));
  const len=Math.max(0,...hits.map(h=>h.w.length));
  if(len){
   const ids=[...new Set(hits.filter(h=>h.w.length===len).map(h=>h.id))];
   out.push(ids.length===1?{id:ids[0]}:{choose:ids});i+=len;
  }else out.push({w:list[i++]});
 }
 return out;
}
function partial(word,catalog){
 return catalog.filter(i=>[i.name,i.teluguName].some(n=>n&&canon(words(n)).includes(word))).map(i=>i.id);
}

export function step(state,raw,{catalog,business,qty}){
 const base={...state,pending:null};
 const reply=(say,extra={})=>({state:base,ops:[],say,...extra});
 const unresolved=()=>({state:base,ops:[],unresolved:true,say:{kind:"again"}});
 let text=words(raw).join(" ");
 const has=id=>qty.get(id)>0;
 if(is(text,CANCEL))return reply({kind:"bye"},{end:true});
 if(state.pending){
  if(is(text,YES))return {state:base,ops:state.pending,say:{kind:"changed"}};
  if(is(text,NO))return reply({kind:"notChanged"});
 }
 if(is(text,SAVE))return reply({kind:"confirm"},{action:state.stage==="final"?"save":"final"});
 if(state.stage==="final"&&is(text,YES))return reply({kind:"confirm"},{action:"save"});
 base.stage="items";
 if(is(text,NO))return reply({kind:"notChanged"});
 if(is(text,TOTAL))return reply({kind:"confirm"},{action:"final"});
 if(is(text,HELLO))return reply({kind:"hello"});
 if(/(apply|use|redeem).*(reward|coupon)|(కూపన్|రివార్డ్) (వాడు|వాడండి|వేయి|అప్లై)|(कूपन|रिवॉर्ड) (लगाओ|लगा)/u.test(text))return reply({kind:"reward"},{action:"reward"});
 if(/loyalty|(?:^| )stars?(?: |$)|rewards?$|స్టార్స్|రివార్డ్స్|కూపన్లు|स्टार|इनाम/u.test(text))return reply({kind:"loyalty"},{action:"loyalty"});
 const pay=text.match(/^(?:payment |pay by |by )?(cash|upi|card|credit|నగదు|క్యాష్|యూపీఐ|కార్డు|ఖాతా|नकद|कार्ड|यूपीआई|उधार)(?: payment| పేమెంట్)?$/u)?.[1];
 if(pay){
  const payment={cash:"Cash","నగదు":"Cash","క్యాష్":"Cash","नकद":"Cash",upi:"UPI","యూపీఐ":"UPI","यूपीआई":"UPI",card:"Card","కార్డు":"Card","कार्ड":"Card"}[pay]||"Credit";
  return reply({kind:"payment",payment},{payment});
 }
 const extra={};
 if(business==="cafe"){
  const table=text.match(/(?:^| )(?:table|టేబుల్|टेबल)(?: number| నంబర్| नंबर)? (\S+)/u);
  if(table&&Number.isInteger(number(table[1]))){extra.table=String(number(table[1]));extra.orderType="Dine-in";text=text.replace(table[0]," ").trim();}
  const away=text.match(/(?:^| )(takeaway|take away|parcel|పార్సెల్|పార్శిల్|पार्सल)(?= |$)/u);
  if(away){extra.orderType="Takeaway";extra.table="";text=text.replace(away[0]," ").trim();}
  if(!text&&extra.orderType)return reply({kind:extra.table?"table":"takeaway",table:extra.table},extra);
 }
 // Hindi and mixed phrases that would otherwise collide with number words.
 text=text.replace(/जोड़ दो|डाल दो|दे दो|add कर दो|add करो/gu,"add").replace(/कर दो/gu,"कर").replace(/हटा दो|निकाल दो/gu,"हटाओ");
 const asksPrice=PRICE.test(text);
 if(asksPrice)text=text.replace(new RegExp(PRICE.source,"gu")," ").replace(/(?:^| )(?:what|is|for|are|का|की|है)(?= |$)/gu," ").trim();
 const tokens=tokenize(canon(text.split(" ").filter(Boolean)),catalog);
 const several=tokens.find(t=>t.choose);
 if(several)return reply({kind:"which",ids:several.choose});
 const stray=tokens.filter(t=>t.w&&!FILLER.has(t.w)&&!ADD.has(t.w)&&!SET.has(t.w)&&!REMOVE.has(t.w)&&!SPLIT.has(t.w)&&number(t.w)===null);
 if(stray.length){
  const ids=[...new Set(stray.flatMap(t=>partial(t.w,catalog)))];
  return ids.length?reply({kind:"which",ids:ids.slice(0,6)}):unresolved();
 }
 const named=tokens.filter(t=>t.id).map(t=>t.id);
 if(asksPrice){
  const ids=named.length?[...new Set(named)]:state.focus?[state.focus]:[];
  return ids.length?{state:{...base,focus:ids.at(-1)},ops:[],say:{kind:"price",ids},...extra}:unresolved();
 }
 const clauses=[[]];
 for(const t of tokens)if(t.w&&SPLIT.has(t.w))clauses.push([]);else clauses.at(-1).push(t);
 const ops=[];
 let previous=null,focus=state.focus,pendingVerbless=false;
 for(const clause of clauses.filter(c=>c.length)){
  const verbs=[];
  clause.forEach((t,at)=>{
   if(!t.w)return;
   const v=REMOVE.has(t.w)?"remove":SET.has(t.w)?"set":ADD.has(t.w)?"add":null;
   if(v)verbs.push({v,at});
  });
  let kinds=new Set(verbs.map(v=>v.v));
  if(kinds.has("add")&&kinds.has("set")&&kinds.size===2)kinds=new Set(["add"]);
  if(kinds.size>1)return unresolved();
  const verb=[...kinds][0];
  // "coffee and samosa తీసేయి": unclear which items the last verb covers.
  if(verb==="remove"&&pendingVerbless&&verbs[0].at>0)return unresolved();
  if(!verb&&!previous)pendingVerbless=true;
  // "కాఫీ మూడు చేయి" (item, then number, then "make") is a correction, not an addition.
  const telMake=!verb&&["చేయి","చెయ్","చెయ్యి","చేయండి"].includes(clause.at(-1)?.w)&&
   clause.findIndex(t=>t.id)>=0&&clause.findIndex(t=>t.id)<clause.findIndex(t=>t.w&&number(t.w)!==null);
  const intent=telMake?"set":verb||previous||"add";
  if(verb)previous=verb;
  const seq=clause.map(t=>t.id?{id:t.id}:number(t.w)!==null&&!/^(a|an)$/.test(t.w)?{n:number(t.w)}:null).filter(Boolean);
  const pairs=[],numberFirst=seq[0]?.n!==undefined;
  let n=null;
  for(const s of seq){
   if(s.id){pairs.push({id:s.id,n:numberFirst?n:null});n=null;}
   else if(numberFirst){if(n!==null)return unresolved();n=s.n;}
   else{const last=pairs.at(-1);if(!last||last.n!==null)return unresolved();last.n=s.n;}
  }
  if(!pairs.length){
   const more=clause.some(t=>["more","another","ఇంకొకటి","ఇంకో"].includes(t.w));
   if(focus&&(n!==null||verb==="remove"||more))pairs.push({id:focus,n:n??(more?1:null)});
   else if(seq.length||verb)return unresolved();
   else continue;
  }else if(numberFirst&&n!==null)return unresolved();
  for(const p of pairs){
   if(p.n!==null&&(!Number.isInteger(p.n)||p.n>MAX))return unresolved();
   if(intent==="remove"){
    if(!has(p.id)&&!ops.some(o=>o.id===p.id))return reply({kind:"notInBill",ids:[p.id]});
    ops.push(p.n===null?{type:"remove",id:p.id}:{type:"less",id:p.id,qty:p.n});
   }else if(intent==="set"){
    if(p.n===null)return unresolved();
    ops.push({type:"set",id:p.id,qty:p.n});
   }else ops.push({type:"add",id:p.id,qty:p.n??1});
   focus=p.id;
  }
 }
 if(!ops.length)return extra.orderType?reply({kind:extra.table?"table":"takeaway",table:extra.table},extra):unresolved();
 return {state:{...base,focus},ops,say:{kind:"changed"},...extra};
}

// The model only proposes. Every proposal must be confirmed by the owner.
export function fromModel(g,state,catalog){
 const item=i=>Number.isInteger(i)?catalog[i]:null;
 const base={...state,pending:null,stage:"items"};
 const out=(say,more={})=>({state:base,ops:[],say,...more});
 if(g?.action==="total")return out({kind:"confirm"},{action:"final"});
 if(g?.action==="price"&&item(g.items?.[0]?.[0]))return out({kind:"price",ids:[item(g.items[0][0]).id]});
 if(!["add","set","remove"].includes(g?.action)||!Array.isArray(g.items)||!g.items.length)return out({kind:"again"});
 const ops=[];
 for(const [i,q] of g.items){
  if(!item(i)||!Number.isInteger(q)||q<1||q>MAX)return out({kind:"again"});
  ops.push(g.action==="remove"?{type:"remove",id:item(i).id}:{type:g.action,id:item(i).id,qty:q});
 }
 return {state:{...base,pending:ops},ops:[],say:{kind:"askConfirm",ops}};
}

export function quantities(items,key){
 const map=new Map();
 for(const i of items)map.set(i[key],(map.get(i[key])||0)+Number(i.quantity));
 return map;
}

// Barber keeps one line per service (own price and staff). Cafe keeps one line per item.
export function applyOps(items,ops,{key,perLine,make}){
 let next=items.slice();
 for(const op of ops){
  const have=quantities(next,key).get(op.id)||0;
  const want=Math.min(MAX,Math.max(0,op.type==="add"?have+op.qty:op.type==="set"?op.qty:op.type==="less"?have-op.qty:0));
  if(want===have)continue;
  if(perLine){
   for(let n=have;n<want;n++){const line=make(op.id);if(line)next.push(line);}
   for(let n=have;n>want;n--)next.splice(next.findLastIndex(i=>i[key]===op.id),1);
  }else if(!want)next=next.filter(i=>i[key]!==op.id);
  else{
   const at=next.findIndex(i=>i[key]===op.id);
   const line=at<0?make(op.id):next[at];
   if(!line)continue;
   const updated={...line,quantity:want,amount:Math.round(want*line.rate*100)/100};
   if(at<0)next.push(updated);else next[at]=updated;
  }
 }
 return next;
}
