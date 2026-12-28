const normal=s=>String(s??"").normalize("NFC").toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu," ").trim();
const day=t=>Math.floor((+new Date(t)+19800000)/86400000);
const cents=n=>Math.round(Number(n)*100);
const money=n=>"₹"+(n/100).toLocaleString("en-IN",{maximumFractionDigits:2});
const valid=n=>n!=null&&String(n).trim()!==""&&Number.isFinite(Number(n));
const mobile=x=>String(x.mobile||"").replace(/\D/g,"").slice(-10);
const date=x=>new Date(x.date).toLocaleDateString("en-IN",{timeZone:"Asia/Kolkata"});
export function answer(raw,data,te=false,now=Date.now()){
 const t=(a,b)=>te?b:a,q=normal(raw),has=r=>r.test(q);
 const out=(title,value,rows=[],speech=null)=>({title,value,rows,speech});
 const note=s=>out(t("Shop assistant","షాప్ సహాయకుడు"),s);
 const scoped=rows=>(rows||[]).filter(x=>!x.shopId||x.shopId===data.id);
 const match=s=>normal(s)&&(" "+q+" ").includes(" "+normal(s)+" ");
 const num=(kind,n,title,rows=[])=>out(title,money(n),rows,{kind,n});
 if(/^(?:open |start )?(?:a )?new (?:bill|order)(?: open chey)?$|^కొత్త (?:బిల్|బిల్లు|ఆర్డర్)(?: ఓపెన్| తెరువు| పెట్టు| చేయి| చెయ్| చేయండి| ఓపెన్ చెయ్| ఓపెన్ చేయి)?$/u.test(q))return {open:true};
 if(!Array.isArray(data.bills))return note(t("Reopen this page to load bills.","బిల్లుల కోసం పేజీ మళ్లీ తెరవండి."));
 const bills=scoped(data.bills).filter(b=>![b.status,b.paymentStatus].some(s=>/^(cancelled|canceled|refunded|void|draft)$/i.test(s)));
 const today=day(now),current=bills.filter(b=>day(b.date)===today),yesterday=bills.filter(b=>day(b.date)===today-1);
 const sum=xs=>xs.reduce((a,b)=>a+cents(b.total),0),sales=sum(current),prev=sum(yesterday);
 const empty=t("No matching records","వివరాలు లేవు");
 const count=(kind,title,rows)=>out(title,String(rows.length),rows,{kind,n:rows.length});
 if(has(/month|week|last (?:7|seven)|వారం|నెల|గత ఏడు|రేపు/))return note(t("Try today or yesterday.","ఈరోజు లేదా నిన్న అని అడగండి."));
 if(has(/stock|inventory|స్టాక్|స్టాకు|అయిపోతు|తగ్గిపో|స్టాకులో/)){
  if(data.type==="barber")return note(t("Salon services have no stock ledger.","సెలూన్ సేవలకు స్టాక్ లెక్క లేదు."));
  const list=scoped(data.stock).filter(x=>!x.archived);
  const low=has(/low|running out|shortage|తక్కువ|అయిపోతు|తగ్గిపో|లో స్టాక్/);
  const names=x=>[x.name,x.teluguName,...String(x.aliases||"").split(/[,|;]/),...(/^sug[ae]r$/i.test(x.name)?["షుగర్","షుగరు","చక్కెర","పంచదార","sugar"]:[])];
  const all=low||/^(?:total |all |మొత్తం )?(stock|inventory|స్టాక్)( ఎంత ఉంది| ఎంతుంది| list| చెప్పు)?$/.test(q);
  const found=list.filter(x=>names(x).some(match));
  const rows=low?list.filter(x=>valid(x.stock)&&(+x.stock<=0||(valid(x.lowStock)&&+x.stock<=+x.lowStock))):all?list:found;
  const label=x=>(te&&x.teluguName)||x.name;
  const render=x=>label(x)+" · "+(valid(x.stock)?Number(x.stock)+" "+x.unit:"—");
  if(!all&&rows.length===1&&valid(rows[0].stock)){
   const x=rows[0];return out(label(x),x.stock+" "+x.unit,[],{kind:"stock",n:+x.stock,unit:x.unit});
  }
  if(!all&&!rows.length)return note(t("Try the exact inventory name.","స్టాక్‌లో ఉన్న పేరు చెప్పండి."));
  return count(low?"low":"items",low?t("Low or empty stock","తక్కువ లేదా అయిపోయిన స్టాక్"):t("Inventory items","స్టాక్ వస్తువులు"),rows.map(render));
 }
 if(bills.some(b=>!valid(b.total)||!Number.isFinite(day(b.date))))return note(t("Check bill dates and totals.","బిల్లు తేదీలు, మొత్తాలు చెక్ చేయండి."));
 const history=has(/history|purchase|కొన్న|చరిత్ర|హిస్టరీ|కొనుగో|పర్చే/);
 const due=has(/dues?|owe|balance|khata|బాకీ|బాకి|అప్పు|ఖాతా|baaki|baki/);
 if(history||due){
  const people=new Map();
  function add(x,name){
   const m=mobile(x);if(!m)return;
   if(!people.has(m))people.set(m,{name:name||"Customer",m,balance:0,bills:[],names:new Set()});
   const p=people.get(m);if(name)p.names.add(name);
   return p;
  }
  for(const c of scoped(data.customers)){const p=add(c,c.name);if(p)p.balance+=cents(c.openingBalance||0);}
  for(const b of bills){const p=add(b,b.customer);if(!p)continue;p.bills.push(b);if(b.payment==="Credit")p.balance+=cents(b.total);}
  for(const r of scoped(data.payments)){const p=people.get(mobile(r));if(p)p.balance-=cents(r.amount);}
  const all=[...people.values()],digits=q.match(/\d{4,}/)?.[0];
  const hits=all.filter(p=>digits?p.m.endsWith(digits.slice(-10)):[...p.names].some(match));
  const label=p=>p.name+" · ••••"+p.m.slice(-4);
  if(hits.length>1)return out(t("Enter last 4 digits","చివరి 4 అంకెలు ఇవ్వండి"),"",hits.map(label));
  const p=hits[0];
  if(history){
   if(!p)return note(t("Enter a saved customer name or last 4 digits + history.","కస్టమర్ పేరు లేదా చివరి 4 అంకెలతో history అని అడగండి."));
   const rows=p.bills.sort((a,b)=>Date.parse(b.date)-Date.parse(a.date)).map(b=>date(b)+" · "+money(cents(b.total))+" · "+(b.items||[]).map(i=>i.name).join(", "));
   return num("history",sum(p.bills),label(p)+" · "+rows.length+" bills",rows);
  }
  if(!p&&(digits||!has(/who|all|total|ఎవరు|ఎవరెవరు|మొత్తం|^khata$|^dues$/)))return note(empty);
  const owed=(p?[p]:all).filter(a=>a.balance>0).sort((a,b)=>b.balance-a.balance);
  return num("due",owed.reduce((a,b)=>a+b.balance,0),p?label(p):t("Outstanding credit","మొత్తం బాకీ"),owed.map(a=>label(a)+" · "+money(a.balance)));
 }
 if(has(/compare|vs |పోలిస్తే|పోల్చ|తేడా|difference|పోలిక/)||has(/yesterday|నిన్న|ninna/)&&has(/today|ఈ రోజు|ఈరోజు|ఇవాళ|eeroju/)){
  return num("change",sales-prev,t("Change since yesterday","నిన్నటితో తేడా"),[t("Today ","ఈరోజు ")+money(sales),t("Yesterday ","నిన్న ")+money(prev)]);
 }
 if(has(/yesterday|నిన్న|ninna/)&&has(/sale|వ్యాపారం|సేల్స్|అమ్మక/))return num("yesterday",prev,t("Yesterday’s sales","నిన్నటి అమ్మకాలు"));
 if(has(/yesterday|నిన్న|ninna/))return note(t("Try yesterday sales.","నిన్నటి అమ్మకాలు అని అడగండి."));
 if(has(/profit|margin|లాభ|ప్రాఫిట్|labham/)){
  if(has(/net|నికర/))return note(t("Only gross profit is available.","స్థూల లాభం మాత్రమే లెక్కించగలను."));
  let cost=0;
  for(const b of current){
   if(!b.items?.length)return note(empty);
   for(const i of b.items){
    const qty=data.type==="kirana"?i.stockQuantity:i.quantity;
    if(!valid(i.costPrice)||+i.costPrice<=0||!valid(qty)||+qty<=0)return note(t("Missing or zero unit cost or quantity. Cannot verify profit.","ఖర్చు లేదా పరిమాణం నమోదు కాలేదు. లాభం నిర్ధారించలేను."));
    cost+=i.costPrice*qty;
   }
  }
  return num("profit",sales-cents(cost),t("Today’s gross profit","ఈరోజు స్థూల లాభం"),[t("Sales ","అమ్మకాలు ")+money(sales),t("Item costs ","వస్తువుల ఖర్చు ")+money(cents(cost))]);
 }
 if(has(/top |best sell|most sold|ఎక్కువ.*అమ్ము|ఎక్కువ.*అమ్మి|బెస్ట్ సెల్లింగ్/)){
  const amounts=new Map();
  for(const b of current)for(const i of b.items||[])if(i.name&&valid(i.amount))amounts.set(i.name,(amounts.get(i.name)||0)+cents(i.amount));
  const ranked=[...amounts].sort((a,b)=>b[1]-a[1]);
  if(!ranked.length)return note(empty);
  return num("top",ranked[0][1],ranked[0][0],[t("Today by sales before bill discounts","ఈరోజు బిల్లు డిస్కౌంట్ ముందు అమ్మకాల ప్రకారం"),...ranked.map(([k,n])=>k+" · "+money(n))]);
 }
 if(has(/customer|కస్టమ|వినియోగ|ఎంతమంది/)){
  const n=new Set(current.map(mobile).filter(Boolean)).size;
  return out(t("Distinct mobile numbers today","ఈరోజు వేర్వేరు మొబైల్ నంబర్లు"),String(n),[t("Bills without a number · ","నంబర్ లేని బిల్లులు · ")+current.filter(b=>!mobile(b)).length],{kind:"customers",n});
 }
 if(has(/bill count|how many bills|ఎన్ని బిల్లులు|బిల్లులు ఎన్ని/))return count("bills",t("Today’s bills","నేటి బిల్లులు"),current.map(b=>b.payment+" · "+money(cents(b.total))));
 if(has(/sales?|business today|వ్యాపారం|సేల్స్|అమ్మక|vyaparam/)&&!has(/weekly|month|week|last|వారం|నెల|upi|cash|credit|card|నగదు|క్యాష్/))return num("sales",sales,t("Today’s sales","ఈరోజు అమ్మకాలు"),[current.length+" "+t("bills including credit","బిల్లులు, బాకీతో సహా")]);
 return note(t("Try a question below or enter a customer name + history.","కింద ప్రశ్న ఎంచుకోండి లేదా కస్టమర్ పేరుతో history అని అడగండి."));
}
