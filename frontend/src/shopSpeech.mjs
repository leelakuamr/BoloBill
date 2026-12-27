// Parse complete grocery requests, never a substring of a longer reply.
import {findNamedProduct} from "./voiceItem.js";
const units=new Map(),nums=new Map();
function put(map,value,spellings){
 for(const w of spellings.split(" "))map.set(w,value);
}
for(const [k,v] of Object.entries({
 kg:"కేజీస్ కెజీ కెజీలు కేజిస్ కేజీస్‌ కేజీస్ కేజీస్. కేజెస్ kg kgs kgs. k.g. kaygee kilo kilos kilogram kilograms కిలో కిలోలు కిలోల కేజీల కేజీలు కేజిల కేజిలు కిలోస్ किलो కిలొ కేజీ కేజి కెజి కేజీలు కేజీల కిలోగ్రాము కిలోగ్రాములు కిలోగ్రాముల కేజీకి కిలోకి కిలోకు కిలోలకి కిలోలకు",
 g:"g gm gms gram grams గ్రా గ్రా. గ్రాము గ్రాములు గ్రాముల గ్రామ్స్ ग्राम గ్రామ్స్ గ్రాములకు గ్రాములకి",
 l:"l lt ltr ltrs litre liter litres liters లీటరు లీటర్ లీటర్లు లీటర్ల లీటర్‌ లీటర్లకు",
 ml:"ml mls millilitre millilitres milliliter milliliters మిల్లీలీటర్లు మిల్లీలీటర్ ఎంఎల్ ఎమ్ఎల్",
 piece:"pc pcs piece pieces పీస్ పీసు పీసులు పీసుల",
 packet:"pkt pkts pack packs packet packets ప్యాకెట్ ప్యాకెట్లు పాకెట్ పాకెట్లు",
 dozen:"dozen dozens డజను డజన్ డజన్లు"
}))put(units,k,v);
for(const [k,v] of Object.entries({
 1:"एक ఒక ఒక్క ఒకటి ఒక్కటి one a oka okka వన్",
 2:"दो రెండు two rendu టు టూ",3:"तीन మూడు three moodu mudu త్రీ",4:"నాలుగు four ఫోర్ ఫోరు nalugu",5:"ఐదు అయిదు five ఫైవ్ aidu",
 6:"ఆరు six",7:"ఏడు seven",8:"ఎనిమిది eight",9:"తొమ్మిది nine",10:"పది ten",12:"పన్నెండు twelve",
 20:"ఇరవై twenty",25:"పాతిక",50:"యాభై యాబై fifty",100:"వంద నూరు hundred",200:"రెండొందలు రెండువందలు",
 250:"రెండొందలయాభై",500:"ఐదొందలు ఐదువందలు",1000:"వేయి థౌజండ్ తౌసండ్ థౌసండ్ థౌజెండ్ వెయ్యి thousand",
 "0.25":"పావు quarter paavu pavu ¼ 1/4", "0.5":"అర సగం half ara హాఫ్ ½ 1/2",
 "0.75":"ముప్పావు ముక్కాలు ¾ 3/4", "1.5":"ఒకటిన్నర", "2.5":"రెండున్నర", "3.5":"మూడున్నర"
}))put(nums,k,v);
const variants=[
 "chilli powder|chili powder|red chilli powder|red chili powder|mirchi powder|karam|kaaram|కారం|కారంపొడి|కారం పొడి|మిర్చి పొడి|మిరప పొడి|మిరపకాయల పొడి",
 "besan|gram flour|chickpea flour|chana flour|senaga pindi|sanaga pindi|shanaga pindi|shenaga pindi|శెనగపిండి|శనగపిండి|సెనగపిండి|సనగపిండి|బేసన్",
 "sugar|suger|cheeni|chini|chakkera|chakkara|చెకెర|चीनी|சர்க்கரை|ಸಕ್ಕರೆ|panchadara|panchadhara|suggar|చక్కెర|చక్కర|పంచదార|షుగర్|షుగరు",
 "rice|చావల్|चावल|அரிசி|ಅಕ್ಕಿ|బియ్యం|బియ్యము|biyyam|biyyamu|biyam|రైస్","oil|तेल|నూనె|ఆయిల్|ఆయిలు|noone|nune",
 "salt|नमक|ఉప్పు|uppu","milk|పాలు|paalu","tea powder|tee powder|tea podi|టీపొడి|టీ పొడి|టీ పౌడర్",
 "కందిపప్పు|కంది పప్పు|కందిపపు|కందిపప్పు|కంది పపు|kandi pappu|kandipappu|kandippappu|kandipuppu|kandippuppu|kandipapu|kandhipappu|kandi papu|kandi puppu|kandhipuppu|kandi dal|toor dal|tur dal|కందిపపు|కందిపప్పు",
 "శనగ పప్పు|శనగపప్పు|సెనగపప్పు|సెనగ పప్పు|సనగపప్పు|సనగ పప్పు|senaga pappu|sanaga pappu|shanaga pappu|senaga puppu|shenaga pappu|chana dal",
 "పెసరపప్పు|పెసర పప్పు|pesara pappu|pesarappu|moong dal","మినపప్పు|మినప్పప్పు|మినప పప్పు|minapa pappu|minapappu|urad dal"
].map(s=>s.split("|"));
export const languages={"en": ["one two three four five", "kg", "gram", "thousand", "sugar", "toor dal", "besan", "oil", "rice", "done", "Added. Anything else?", "How much?", "Please check item", "Updated.", "Start conversation"], "te": ["ఒక రెండు మూడు నాలుగు ఐదు", "కిలో", "గ్రాములు", "వెయ్యి", "చక్కెర", "కందిపప్పు", "శనగపిండి", "ఆయిల్", "బియ్యం", "చాలు", "వేశాను. ఇంకేమైనా వేయాలా?", "ఎంత వేయాలి?", "ఒక్కసారి చూడండి", "మార్చాను.", "మాట్లాడుతూ బిల్లు చేయండి"], "hi": ["एक दो तीन चार पाँच", "किलो", "ग्राम", "हजार", "चीनी", "अरहर दाल", "बेसन", "तेल", "चावल", "बस", "जोड़ दिया। और कुछ?", "कितना डालूँ?", "यह आइटम बताइए", "बदल दिया।", "बात शुरू करें"], "ta": ["ஒரு இரண்டு மூன்று நான்கு ஐந்து", "கிலோ", "கிராம்", "ஆயிரம்", "சர்க்கரை", "துவரம் பருப்பு", "கடலை மாவு", "எண்ணெய்", "அரிசி", "போதும்", "சேர்த்துவிட்டேன். வேறு ஏதாவது?", "எவ்வளவு?", "இந்தப் பொருளைச் சொல்லுங்கள்", "மாற்றிவிட்டேன்.", "உரையாடலைத் தொடங்கு"], "kn": ["ಒಂದು ಎರಡು ಮೂರು ನಾಲ್ಕು ಐದು", "ಕಿಲೋ", "ಗ್ರಾಂ", "ಸಾವಿರ", "ಸಕ್ಕರೆ", "ತೊಗರಿ ಬೇಳೆ", "ಕಡಲೆ ಹಿಟ್ಟು", "ಎಣ್ಣೆ", "ಅಕ್ಕಿ", "ಸಾಕು", "ಸೇರಿಸಿದೆ. ಇನ್ನೇನಾದರೂ ಬೇಕಾ?", "ಎಷ್ಟು?", "ಈ ವಸ್ತುವನ್ನು ಹೇಳಿ", "ಬದಲಿಸಿದೆ.", "ಮಾತು ಪ್ರಾರಂಭಿಸಿ"], "ml": ["ഒരു രണ്ട് മൂന്ന് നാല് അഞ്ച്", "കിലോ", "ഗ്രാം", "ആയിരം", "പഞ്ചസാര", "തുവരപ്പരിപ്പ്", "കടലമാവ്", "എണ്ണ", "അരി", "മതി", "ചേർത്തു. വേറെ എന്തെങ്കിലും വേണോ?", "എത്ര വേണം?", "ഈ സാധനം പറയൂ", "മാറ്റി.", "സംസാരം തുടങ്ങുക"], "mr": ["एक दोन तीन चार पाच", "किलो", "ग्रॅम", "हजार", "साखर", "तूर डाळ", "बेसन", "तेल", "तांदूळ", "झाले", "जोडले. आणखी काही?", "किती हवे?", "ही वस्तू सांगा", "बदलले.", "बोलायला सुरुवात करा"], "bn": ["এক দুই তিন চার পাঁচ", "কিলো", "গ্রাম", "হাজার", "চিনি", "অড়হর ডাল", "বেসন", "তেল", "চাল", "শেষ", "যোগ করেছি। আর কিছু?", "কতটা লাগবে?", "এই জিনিসটি বলুন", "বদলে দিয়েছি।", "কথা শুরু করুন"], "gu": ["એક બે ત્રણ ચાર પાંચ", "કિલો", "ગ્રામ", "હજાર", "ખાંડ", "તુવેર દાળ", "બેસન", "તેલ", "ચોખા", "બસ", "ઉમેર્યું. બીજું કંઈ?", "કેટલું જોઈએ?", "આ વસ્તુ કહો", "બદલ્યું.", "વાત શરૂ કરો"], "pa": ["ਇੱਕ ਦੋ ਤਿੰਨ ਚਾਰ ਪੰਜ", "ਕਿਲੋ", "ਗ੍ਰਾਮ", "ਹਜ਼ਾਰ", "ਖੰਡ", "ਅਰਹਰ ਦੀ ਦਾਲ", "ਬੇਸਣ", "ਤੇਲ", "ਚੌਲ", "ਬੱਸ", "ਜੋੜ ਦਿੱਤਾ। ਹੋਰ ਕੁਝ?", "ਕਿੰਨਾ ਚਾਹੀਦਾ ਹੈ?", "ਇਹ ਚੀਜ਼ ਦੱਸੋ", "ਬਦਲ ਦਿੱਤਾ।", "ਗੱਲ ਸ਼ੁਰੂ ਕਰੋ"], "or": ["ଏକ ଦୁଇ ତିନି ଚାରି ପାଞ୍ଚ", "କିଲୋ", "ଗ୍ରାମ", "ହଜାର", "ଚିନି", "ହରଡ଼ ଡାଲି", "ବେସନ", "ତେଲ", "ଚାଉଳ", "ସରିଲା", "ଯୋଡ଼ିଲି। ଆଉ କିଛି?", "କେତେ ଦରକାର?", "ଏହି ଜିନିଷଟି କୁହନ୍ତୁ", "ବଦଳାଇଲି।", "କଥା ଆରମ୍ଭ କରନ୍ତୁ"]};
for(const [words,kg,g,k,...labels] of Object.values(languages)){
 words.normalize("NFC").split(" ").forEach((n,i)=>nums.set(n,String(i+1)));
 units.set(kg,"kg");units.set(g,"g");nums.set(k.normalize("NFC"),"1000");
 ["sugar","toor dal","besan","oil","rice"].forEach((key,i)=>variants.find(a=>a.includes(key)).push(labels[i]));
}
export function numberWord(word){return Number(nums.get(word)||word)}
const tidy=s=>s.normalize("NFC").replace(/[\u200b-\u200d]/g,"").trim().replace(/\s+/g," ").toLowerCase();
const compact=s=>tidy(s).replace(/ /g,"");
const groups=new Map(variants.flatMap(g=>g.map(v=>[compact(v),g])));
function dictionary(products){
 const map=new Map();
 for(const p of products){
  if(p.archived)continue;
  for(const raw of [p.name,p.teluguName,...String(p.aliases||"").split(/[,;|\n]/)]){
   if(!raw)continue;
   const label=tidy(raw),key=compact(label);
   if(!key)continue;
   const group=groups.get(key)||[label];
   for(const v of group){
    const k=compact(v),other=map.get(k);
    if(other===undefined)map.set(k,{product:p,label});
    else if(other?.product.id!==p.id)map.set(k,null);
   }
  }
 }
 const cache=new Map();
 return text=>{
  const k=compact(text);
  if(map.has(k))return map.get(k);
  if(cache.has(text))return cache.get(text);
  const p=findNamedProduct(text,products);
  const result=p?{product:p,label:text}:null;
  cache.set(text,result);return result;
 };
}
function clean(s){
 return tidy(s).replace(/^(?:(?:దయచేసి|అయ్యా|మాకు|ఇంకొక|ఒకసారి|అయితే|చూడు|ఇవాళ|కాస్త|please|anna|naaku|naku|inka|koncham|bro|add|give me|i need|i want|నాకు|ఒక్కసారి|ఇంకా|ఇంకో|మరి|అలాగే|బిల్లులో|బిల్ లో|అన్నా|సార్) +)+/u,"")
 .replace(/(?: +(?:మాత్రం|వెయ్యండి|వేసేయ్|వేసేయి|వేసేయండి|వేసి ఇవ్వండి|ఇచ్చేయి|ఇచ్చేయండి|తీసుకోండి|కావాలండి|కావాలి అండి|ఇవ్వండి సార్|కలిపేయి|add cheyyi|kuda|anna|ivvu|ivvandi|kavali|veyi|veyyi|add chey|add cheyi|వేసుకో|వేసుకోండి|అన్నా|సార్|అండి|please|కూడా|కావాలి|ఇవ్వు|ఇవ్వండి|జోడించు|జోడించండి|వేయి|వేయండి|వెయ్యి|వెయ్యండి|పెట్టు|పెట్టండి|కలుపు|కలపండి|(?:యాడ్|add) (?:చేయి|చెయ్యి|చెయ్|చేయండి)|add))+$|[.!?।]+$/u,"").trim();
}
function measure(text){
 let t=text.replace(/^(?:one |a |వన్ |ఒక )?(?:thousand|థౌజండ్|తౌసండ్|థౌసండ్|థౌజెండ్) /u,"1000 ").replace(/(\d)(?=[a-zఅ-హ])/gu,"$1 ").replace(/^(?:a |one |ఒక )?(half|quarter|అర|పావు) (?:a |of a )?/u,"$1 ")
 .replace(/^(?:ఒక |one )?(?:కిలోన్నర|కిలోనర|kilo and a half)$/u,"1.5 kg")
 .replace(/^(?:ఒక )?లీటరున్నర$/u,"1.5 l")
 .replace(/^(ఒకటి|ఒక|రెండు|మూడు) (?:కిలోలన్నర|కిలోన్నర)$/u,(_,v)=>({ఒకటి:1.5,ఒక:1.5,రెండు:2.5,మూడు:3.5})[v]+" kg")
 .replace(/^(అర|పావు|ముప్పావు|ఒక|రెండు|మూడు|అయిదు|ఐదు|half|quarter|oka|ara|one|two)(?=కిలో|కేజీ|లీట|kg|kilo)/u,"$1 ")
 .replace(/^కే జీ$/u,"kg").replace(/కే జీ$/u,"kg").replace(/ఎం ఎల్$/u,"ml")
 .replace(/^(?:రెండు వందల|రెండొందల) యాభై /u,"250 ").replace(/^ఏడు వందల యాభై /u,"750 ")
 .replace(/^one hundred /,"100 ").replace(/^two hundred (?:and )?fifty /,"250 ")
 .replace(/^(రెండు|మూడు|నాలుగు|ఐదు|అయిదు|ఆరు|ఏడు|ఎనిమిది|తొమ్మిది|two|three|four|five|six|seven|eight|nine) (?:వందలు|వందల|hundred) /u,(_,n)=>nums.get(n)+"00 ");
 const parts=t.split(" ");
 const u=units.get(parts.at(-1));
 if(!u)return null;
 if(parts.length===1)return ["kg","l","piece","packet","dozen"].includes(u)?"1 "+u:null;
 if(parts.length!==2)return null;
 const n=nums.get(parts[0])||parts[0];
 if(!/^(?:\d{1,6}(?:\.\d{1,3})?|\.\d{1,3})$/.test(n)||Number(n)<=0)return null;
 if(["piece","packet"].includes(u)&&!Number.isInteger(Number(n)))return null;
 if(u==="g"&&Number(n)%1000===0)return (Number(n)/1000)+" kg";
 return Number(n)+" "+u;
}
export function measureOnly(text){return measure(clean(text));}
function line(s,lookup){
 const words=s.split(" ");
 if(words.length>30)return null;
 const possibilities=new Set();
 for(let i=1;i<words.length;i++){
  const a=words.slice(0,i).join(" "),b=words.slice(i).join(" ");
  for(const [amount,item] of [[a,b],[b,a]]){
   const q=measure(amount);
   if(!q)continue;
   const match=lookup(item.replace(/^of /u,''));
   if(match)possibilities.add(q+" "+match.label);
  }
 }
 return possibilities.size===1?[...possibilities][0]:null;
}
// A run without commas must have exactly one complete interpretation.
// Never accept a valid prefix when another item is missing or ambiguous.
function splitOrder(part,lookup){
 const s=clean(part);
 const whole=line(s,lookup);
 if(whole)return whole;
 const w=s.split(" ");
 if(w.length<4||w.length>36)return null;
 const memo=new Map();
 function read(i){
   if(i===w.length)return [[]];
   if(memo.has(i))return memo.get(i);
   const out=[];
   for(let j=i+2;j<=Math.min(w.length,i+9)&&out.length<2;j++){
     const first=line(w.slice(i,j).join(" "),lookup);
     if(!first)continue;
     for(const rest of read(j))out.push([first,...rest]);
   }
   memo.set(i,out);return out;
 }
 const solutions=read(0);
 return solutions.length===1?solutions[0].join(", "):null;
}
export function understand(text,products,target){
 const lookup=dictionary(products);
 let s=clean(text.replace(/\b(one|two|three|1|2|3) and a half\b/g,(_,n)=>(Number(nums.get(n)||n)+0.5).toString())
 .replace(/\bhalf a kilo\b/g,"half kg").replace(/\b(?:a |one )?kilo and a half\b/g,"1.5 kg")
 .replace(/two hundred and fifty/g,"250")
 .replace(/(కిలో|కేజీ|గ్రాములు|గ్రాముల|లీటర్)(?=చక్కెర|చక్కర|బియ్యం|పంచదార|నూనె|షుగర్|ఆయిల్|కందిపప్పు|పాలు|ఉప్పు)/gu,"$1 ")
 .replace(/(\d)(?:\s*)?(kg|కిలో|కేజీ|gm|ml|గ్రాములు)(?=sugar|oil|rice|salt|milk)/gu,"$1 $2 ")
 .replace(/(\d)\s*(?:కే\s*జీ|కే\s*జి|k g)(?= |$)/gu,"$1 kg")
 .replace(/(\d)\s*(?:ఎం\s*ఎల్|m l)(?= |$)/gu,"$1 ml"));
 if(/[₹@]|\b(?:rupees|rs|price)\b|రూపాయ/u.test(s))return {prompt:"price"};
 if(!s||s.length>600||/\d,\d|[-−]|\b(?:not|except|instead)\b|వద్దు|కాదు/u.test(s))return {prompt:"unknown"};
 const remove=s.match(/^(?:remove|delete|drop) (.+)$/u)||s.match(/^(.+?) (?:తీసేయి|తీసేయండి|తీసెయ్|తీసెయ్ అండి|తీసెయ్యి|తీసివేయి|తొలగించు|తొలగించండి|రిమూవ్ చేయి|remove)$/u);
 if(remove)return {remove:lookup(remove[1])?.product||null};
 const change=s.match(/^(?:change|set) (.+?) to (.+)$/u);
 const tel=s.match(/^(.+) (?:మార్చు|మార్చండి|మార్చేయి|చేయి|చెయ్యి)$/u);
 if(change||tel){
  let request=tel?tel[1].replace(/(?:కి|కు|గా)$/u,""):change[2]+" "+change[1];
  const value=line(request,lookup);
  return value?{value,replace:true}:{prompt:"unknown"};
 }
 const p=lookup(s);
 if(p)return {prompt:"quantity",target:s};
 if(measure(s)){
   if(!target)return {prompt:"items"};
   const product=lookup(target);
   return product?{value:measure(s)+" "+product.label}:{prompt:"unknown"};
 }
 if(/[,;]\s*[,;]|^[,;]|[,;]$/.test(s))return {prompt:"unknown"};
 const parts=s.replace(/\s*\.\s+(?=[a-z0-9అ-హ])/gu,", ").replace(/,\s*(?:and|మరియు|అండ్) /gu,", ").split(/\s*[,;।]\s*|\s+(?:and|और|மற்றும்|ಮತ್ತು|ഒപ്പം|आणि|এবং|અને|ਅਤੇ|ଏବଂ|అండ్|మరియు|ఇంకా|అలాగే|plus|inka|తర్వాత)\s+/u);
 // A pause can separate a single item from its measure.
 if(parts.length===2&&s.includes(",")&&!s.includes(";")){
   const joined=line(parts.join(" "),lookup);
   if(joined)return {value:joined};
 }
 if(parts.length>12)return {prompt:"limit"};
 const lines=parts.map(part=>splitOrder(part,lookup));
 if(lines.length&&lines.every(Boolean))return {value:lines.join(", ")};
 return {prompt:"unknown",parts};
}

// Suggest a similar catalogue label only for a clearly delimited measure.
// A suggestion is never a product selection until confirmed by the speaker.
export function measureAndName(chunk){
 const words=clean(chunk).split(" "),list=[];
 for(let i=1;i<words.length;i++){
   const a=words.slice(0,i).join(" "),b=words.slice(i).join(" ");
   for(const [part,item] of [[a,b],[b,a]]){
     const q=measure(part);
     if(q&&!/[0-9₹@]/u.test(item)&&!item.split(" ").some(w=>nums.has(w)||units.has(w))){
       list.push({q,item:item.replace(/^of /,"")});
     }
   }
 }
 return list.length===1?list[0]:null;
}
const fold=s=>compact(s).replace(/([a-z])\1+/gu,"$1");
function distance(a,b){
 let row=Array.from({length:b.length+1},(_,i)=>i);
 for(let i=0;i<a.length;i++){
   const next=[i+1];
   for(let j=0;j<b.length;j++)next.push(Math.min(row[j+1]+1,next[j]+1,row[j]+Number(a[i]!==b[j])));
   row=next;
 }
 return row[b.length];
}
export function hint(chunk,products){
 const info=measureAndName(chunk);
 if(!info)return null;
 const key=fold(info.item);
 if(key.length<4||key.length>45||!/^([a-z]+|[\u0c00-\u0c7f]+)$/u.test(key))return null;
 const limit=key.length>=8?2:1;
 const hits=new Map();
 for(const product of products){
   if(product.archived)continue;
   for(const label of [product.name,product.teluguName,...String(product.aliases||"").split(/[,;|\n]/)]){
     if(!label)continue;
     const tag=fold(label);
     if(tag.length<4||tag[0]!==key[0]||Math.abs(tag.length-key.length)>limit)continue;
     if(distance(key,tag)<=limit)hits.set(product.id,product);
   }
 }
 if(hits.size!==1)return null;
 const [p]=hits.values();
 const check=dictionary(products)(p.name);
 if(!check||check.product.id!==p.id)return null;
 return {id:p.id,line:info.q+" "+check.label};
}

export const matchShopProduct=(name,products)=>dictionary(products)(clean(name))?.product;
