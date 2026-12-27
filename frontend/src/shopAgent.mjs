// Deterministic conversation vocabulary. No model is permitted to invent prices,
// modify records, or execute arbitrary website commands.
export function conversationalText(raw){
 const t=raw.normalize("NFC").trim().toLowerCase().replace(/[.!?,।]+$/u,"").trim().replace(/\s+/g," ");
 if(/^(?:(?:done|finish|total|చాలు|అంతే|chaalu|chalu)(?:[ ,]+|$)){2,}$/u.test(t)||/^(?:done|చాలు) (?:yes|ok|okay|సరే)$/u.test(t))return "done";
 if(/^(?:chalu|chaalu|anthe|ayipoyindi|bill complete|bill ready|finish the bill|final total|బిల్లు పూర్తి చేయి|బిల్లు పూర్తి చేయండి|ఇక చాలు)$/u.test(t))return "done";
 if(/^(?:save chey|save cheyyi|save cheyandi|confirm bill|save the bill|బిల్లు సేవ్ చేయి|బిల్లు సేవ్ చేయండి|అవును సేవ్ చెయ్|సేవ్ చెయ్|సరే సేవ్ చెయ్)$/u.test(t))return "save bill";
 if(/^(?:(?:yes|ok|okay|సరే|అవును)(?:[ ,]+|$)){2,}$/u.test(t))return "ok";
 if(/^(?:sare|sare andi|okay andi|avunu|yes please)$/u.test(t))return "ok";
 if(/^(?:ippati varaku entha|ippativaraku entha|current total|running total|total till now|how much so far|ఇప్పటివరకు ఎంత అయింది|ఇప్పటికి ఎంత అయింది)$/u.test(t))return "subtotal";
 if(/^(?:wait a minute|one minute|hold on a second|okka nimisham|okka second|aagu|కొంచెం ఆగు|ఒక్క నిమిషం ఆగు)$/u.test(t))return "wait";
 if(/^(?:vaddu|kaadu|no thanks|వద్దండి)$/u.test(t))return "no";
 return t;
}
export function shopHelp(text){
 if(/^(?:what can you do|what features (?:are there|do you have)|what is bolobill|help|features|app features|bolobill features|ఈ యాప్ లో ఏమేం ఉన్నాయి|ఈ యాప్ లో ఏం ఉన్నాయి|బోలోబిల్ లో ఏమేం ఉన్నాయి|నువ్వు ఏం చేయగలవు|నువ్వు ఏమేం చేయగలవు|ఏం చేయగలవు)$/u.test(text))return "features";
 const question=/^(?:how (?:do i|to|can i)|what is|explain|tell me about) (.+)$/u.exec(text)||/^(.+?) (?:గురించి చెప్పు|ఎలా వాడాలి|ఎలా చేయాలి|అంటే ఏంటి|అంటే ఏమిటి)$/u.exec(text);
 if(!question)return null;
 const q=question[1];
 for(const [topic,pattern] of Object.entries({billing:"bill|billing|receipt|బిల్|బిల్లు|బిల్లింగ్|రసీదు",products:"product|products|catalog|ఉత్పత్తులు|ప్రొడక్ట్స్",inventory:"stock|inventory|స్టాక్|ఇన్వెంటరీ",sales:"sales|అమ్మకాలు|సేల్స్",customers:"customer|customers|కస్టమర్లు",rewards:"rewards|loyalty|coupons|రివార్డ్స్|కూపన్లు",khata:"khata|credit|credit ledger|ఖాతా|అప్పు",future:"reports|expenses|settings|నివేదికలు|ఖర్చులు|సెట్టింగ్స్"})){
  if(new RegExp("^(?:"+pattern+")$","u").test(q))return topic;
 }
 return null;
}
export const monetaryMetric=m=>["sales","khata","sales7d","lifetimeSales","avgBill","stockValue","topProduct","cashSales","upiSales","cardSales","creditSales"].includes(m);
const stats=[
 ["sales7d",/^(?:last (?:7|seven) days sales|sales last (?:7|seven) days|weekly sales|గత వారం అమ్మకాలు|గత ఏడు రోజుల అమ్మకాలు)$/u],
 ["lifetimeSales",/^(?:lifetime sales|all time sales|total sales|మొత్తం అమ్మకాలు|మొత్తం సేల్స్)$/u],
 ["avgBill",/^(?:average bill|average bill value|average order value|సగటు బిల్లు)$/u],
 ["stockValue",/^(?:stock value|inventory value|retail inventory value|స్టాక్ విలువ|మొత్తం స్టాక్ విలువ)$/u],
 ["topProduct",/^(?:top selling product|best selling product|top product today|ఎక్కువ అమ్ముడైన వస్తువు|ఈరోజు ఎక్కువ అమ్ముడైన వస్తువు)$/u],
 ["cashSales",/^(?:cash sales|cash sales today|ఈరోజు క్యాష్ అమ్మకాలు)$/u],
 ["upiSales",/^(?:upi sales|upi sales today|ఈరోజు యూపీఐ అమ్మకాలు)$/u],
 ["cardSales",/^(?:card sales|card sales today|ఈరోజు కార్డ్ అమ్మకాలు)$/u],
 ["creditSales",/^(?:credit sales|credit sales today|ఈరోజు అరువు అమ్మకాలు)$/u],

 ["sales",/^(?:today'?s sales|today sales|sales today|how much (?:did we sell|sales) today|ivala sales entha|eeroju sales entha|(?:ఈరోజు|ఈ రోజు|ఇవాళ|నేటి) (?:సేల్స్|అమ్మకాలు)(?: ఎంత| ఎన్ని| ఎంత అయ్యాయి)?)(?: చెప్పు| చెప్పండి)?$/u],
 ["bills",/^(?:today'?s bills|today bills|how many bills today|bill count today|(?:ఈరోజు|ఈ రోజు|ఇవాళ|నేటి) (?:ఎన్ని బిల్లులు|బిల్లులు ఎన్ని|బిల్స్ ఎన్ని|బిల్లులు))(?: చెప్పు| చెప్పండి)?$/u],
 ["products",/^(?:product count|total products|how many products|ఎన్ని ఉత్పత్తులు|ఉత్పత్తులు ఎన్ని|ప్రొడక్ట్స్ ఎన్ని)$/u],
 ["lowStock",/^(?:low stock count|how many low stock items|తక్కువ స్టాక్ వస్తువులు ఎన్ని|లో స్టాక్ ఎన్ని)$/u],
 ["rewards",/^(?:active coupons|available coupons|how many coupons|కూపన్లు ఎన్ని|యాక్టివ్ కూపన్లు ఎన్ని)$/u],
 ["khata",/^(?:total khata|total credit due|outstanding credit|మొత్తం ఖాతా బాకీ|మొత్తం అప్పు ఎంత|ఖాతా బాకీ ఎంత)$/u],
 ["customers",/^(?:customer count|total customers|how many customers(?: do we have)?|(?:మొత్తం )?కస్టమర్లు (?:ఎంతమంది|ఎందరు|ఎంత మంది|ఎన్ని)|ఎంతమంది కస్టమర్లు ఉన్నారు)(?: చెప్పు| చెప్పండి)?$/u]
];
export function shopMetric(text,cloud){
 const metric=stats.find(([,re])=>re.test(text))?.[0];
 if(!metric)return null;
 const day=new Date().toLocaleDateString("en-IN",{timeZone:"Asia/Kolkata"});
 const bills=cloud?.bills;
 if(metric==="customers")return {metric,value:Array.isArray(cloud?.customers)?cloud.customers.filter(c=>!c.archived).length:null};
 if(metric==="products"||metric==="lowStock"){
  if(!Array.isArray(cloud?.products))return {metric,value:null};
  return {metric,value:cloud.products.filter(p=>!p.archived&&(metric==="products"||(p.lowStock!=null&&Number(p.stock)<=Number(p.lowStock)))).length};
 }
 if(metric==="rewards"){
  return {metric,value:Array.isArray(cloud?.loyalty)?cloud.loyalty.reduce((n,l)=>n+(Array.isArray(l.coupons)?l.coupons.filter(c=>c.status==="Available"&&(!c.expiresAt||Date.parse(c.expiresAt)>Date.now())).length:0),0):null};
 }
 if(metric==="khata"){
  if(!Array.isArray(bills)||!Array.isArray(cloud?.customers)||!Array.isArray(cloud?.payments))return {metric,value:null};
  const balances=new Map();
  const add=(mobile,n)=>{if(mobile)balances.set(mobile,(balances.get(mobile)||0)+Number(n));};
  for(const c of cloud.customers)add(c.mobile,c.openingBalance||0);
  for(const b of bills)if(b.payment==="Credit"&&!["Cancelled","Refunded"].includes(b.status)&&b.paymentStatus!=="Refunded")add(b.mobile,b.total);
  for(const p of cloud.payments)add(p.mobile,-Number(p.amount));
  return {metric,value:[...balances.values()].reduce((n,v)=>n+Math.max(0,Math.round(v*100)/100),0)};
 }
 if(metric==="stockValue"){
  if(!Array.isArray(cloud?.products))return {metric,value:null};
  let total=0;
  for(const p of cloud.products.filter(p=>!p.archived)){
   const stock=Number(p.stock),price=Number(p.retailPrice);
   if(p.stock==null||p.retailPrice==null||!Number.isFinite(stock)||!Number.isFinite(price)||stock<0||price<0)return {metric,value:null};
   total+=stock*price;
  }
  return {metric,value:Math.round(total*100)/100};
 }
 if(!Array.isArray(bills))return {metric,value:null};
 const valid=bills.filter(b=>!["Cancelled","Refunded"].includes(b.status)&&b.paymentStatus!=="Refunded");
 const today=valid.filter(b=>new Date(b.date).toLocaleDateString("en-IN",{timeZone:"Asia/Kolkata"})===day);
 const sum=rows=>Math.round(rows.reduce((n,b)=>n+Number(b.total),0)*100)/100;
 if(metric==="lifetimeSales")return {metric,value:sum(valid)};
 if(metric==="sales7d"){
  const dates=new Set(Array.from({length:7},(_,i)=>new Date(Date.now()-i*86400000).toLocaleDateString("en-IN",{timeZone:"Asia/Kolkata"})));
  return {metric,value:sum(valid.filter(b=>dates.has(new Date(b.date).toLocaleDateString("en-IN",{timeZone:"Asia/Kolkata"}))))};
 }
 if(metric==="avgBill")return {metric,value:today.length?Math.round(sum(today)*100/today.length)/100:0};
 const method={cashSales:"Cash",upiSales:"UPI",cardSales:"Card",creditSales:"Credit"}[metric];
 if(method)return {metric,value:sum(today.filter(b=>b.payment===method))};
 if(metric==="topProduct"){
  const totals=new Map();
  for(const b of today)for(const i of Array.isArray(b.items)?b.items:[]){
   if(typeof i.name==="string"&&Number.isFinite(Number(i.amount)))totals.set(i.name,(totals.get(i.name)||0)+Number(i.amount));
  }
  const top=[...totals].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))[0];
  return {metric,name:top?.[0]||"",value:top?.[1]??0};
 }
 return {metric,value:metric==="bills"?today.length:sum(today)};
}
const pages=[
 ["Dashboard","dashboard|home|హోమ్|డాష్బోర్డ్|డాష్ బోర్డ్"],
 ["Products","products|product list|ఉత్పత్తులు|ప్రొడక్ట్స్"],
 ["Inventory","inventory|stock|స్టాక్|ఇన్వెంటరీ"],
 ["Sales","sales|sales history|అమ్మకాలు|సేల్స్"],
 ["Customers","customers|కస్టమర్లు"],
 ["Rewards","rewards|రివార్డ్స్"],
 ["Khata","khata|credit ledger|ఖాతా"],
 ["New Bill","billing|new bill|కొత్త బిల్లు"]
];
export function shopPage(text){
 for(const [page,pattern] of pages){
  if(new RegExp("^(?:(?:open|show|go to|navigate to) (?:the )?(?:"+pattern+")(?: page)?|(?:"+pattern+") (?:ఓపెన్ చేయి|ఓపెన్ చెయ్యి|ఓపెన్ చెయ్|చూపించు|పేజీకి వెళ్ళు|open chey|open cheyyi))$","u").test(text))return page;
 }
 return null;
}
