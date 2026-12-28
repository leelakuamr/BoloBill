"use strict";
// Builds Barber/Cafe replies from checked fields only (not an open text-to-speech proxy).
const speakers={te:"priya",hi:"priya",en:"ishita"};
const T={
 en:{hello:["Hello, tell me the order.","Ready. What would you like to add?"],added:["Added","Got it, added"],updated:["Changed to","Updated to"],removed:"Removed",
  total:"Total {t} rupees.",more:["Anything else?","What next?"],confirm:"Payment {p}. Shall I save this bill? Say yes or save bill.",
  ask:"Did you mean {l}? Say yes or no.",price:"Price: {l}.",rupees:"rupees",which:"Which one: {l}?",again:["Sorry, I could not match that. Please say the item name.","Could you say that item again?"],
  notInBill:"{l} is not in this bill.",notChanged:"Okay, nothing changed.",empty:"The bill is empty.",needTable:"Tell me the table number, or say parcel.",table:"Table {n} noted.",takeaway:"Marked as parcel.",
  payment:"Payment set to {p}.",outOfStock:"Not enough ingredient stock. The bill is unchanged.",silent:"I am listening.",bye:"Okay. Your draft is on screen.",saved:"Bill saved. Thank you.",
  needMobile:"Please enter the customer mobile number on screen.",loyalty:"This customer has {n} stars and {c} coupons.",reward:"Reward applied.",noReward:"No reward can be applied to this bill.",stat:"{n}.",Cash:"cash",UPI:"UPI",Card:"card",Credit:"credit"},
 te:{hello:["నమస్కారం, ఆర్డర్ చెప్పండి.","చెప్పండి, ఏం వేయాలి?"],added:["సరే, వేశాను","జోడించాను"],updated:["సరిచేశాను","మార్చాను"],removed:"తీసేశాను",
  total:"మొత్తం {t} రూపాయలు.",more:["ఇంకేమైనా?","ఇంకా ఏం కావాలి?"],confirm:"చెల్లింపు {p}. ఈ బిల్లు సేవ్ చేయమంటారా? అవును లేదా సేవ్ చేయి అనండి.",
  ask:"{l}, ఇదేనా? అవును లేదా కాదు అనండి.",price:"ధర: {l}.",rupees:"రూపాయలు",which:"ఏది కావాలి: {l}?",again:["క్షమించండి, అర్థం కాలేదు. ఐటమ్ పేరు చెప్పండి.","ఆ ఐటమ్ మరోసారి చెప్పగలరా?"],
  notInBill:"{l} ఈ బిల్లులో లేదు.",notChanged:"సరే, ఏమీ మార్చలేదు.",empty:"బిల్లు ఖాళీగా ఉంది.",needTable:"టేబుల్ నంబర్ చెప్పండి, లేదా పార్సెల్ అనండి.",table:"టేబుల్ {n} నోట్ చేశాను.",takeaway:"పార్సెల్ గా పెట్టాను.",
  payment:"చెల్లింపు {p}.",outOfStock:"పదార్థాల స్టాక్ సరిపోదు. బిల్లు మార్చలేదు.",silent:"వింటున్నాను, చెప్పండి.",bye:"సరే. బిల్లు స్క్రీన్ మీద ఉంది.",saved:"బిల్లు సేవ్ అయింది. ధన్యవాదాలు.",
  needMobile:"కస్టమర్ మొబైల్ నంబర్ స్క్రీన్ మీద నమోదు చేయండి.",loyalty:"ఈ కస్టమర్‌కు {n} స్టార్లు, {c} కూపన్లు ఉన్నాయి.",reward:"రివార్డ్ వర్తింపజేశాను.",noReward:"ఈ బిల్లుకు రివార్డ్ వర్తించదు.",stat:"{n}.",Cash:"నగదు",UPI:"యూపీఐ",Card:"కార్డు",Credit:"ఖాతా"},
 hi:{hello:["नमस्ते, ऑर्डर बताइए।","बताइए, क्या जोड़ूँ?"],added:["जोड़ दिया","ठीक है, जोड़ा"],updated:["बदल दिया","अपडेट किया"],removed:"हटा दिया",
  total:"कुल {t} रुपये।",more:["और कुछ?","आगे बताइए।"],confirm:"भुगतान {p}। क्या यह बिल सेव करूँ? हाँ या सेव करो कहिए।",
  ask:"क्या आपका मतलब {l} है? हाँ या नहीं कहिए।",price:"कीमत: {l}।",rupees:"रुपये",which:"कौन सा चाहिए: {l}?",again:["माफ़ कीजिए, समझ नहीं आया। आइटम का नाम बताइए।","वह आइटम फिर से बताइए।"],
  notInBill:"{l} इस बिल में नहीं है।",notChanged:"ठीक है, कुछ नहीं बदला।",empty:"बिल खाली है।",needTable:"टेबल नंबर बताइए, या पार्सल कहिए।",table:"टेबल {n} लिख लिया।",takeaway:"पार्सल कर दिया।",
  payment:"भुगतान {p}।",outOfStock:"सामग्री का स्टॉक कम है। बिल नहीं बदला।",silent:"सुन रही हूँ, बताइए।",bye:"ठीक है। बिल स्क्रीन पर है।",saved:"बिल सेव हो गया। धन्यवाद।",
  needMobile:"ग्राहक का मोबाइल नंबर स्क्रीन पर भरिए।",loyalty:"इस ग्राहक के {n} स्टार और {c} कूपन हैं।",reward:"रिवॉर्ड लगा दिया।",noReward:"इस बिल पर रिवॉर्ड नहीं लग सकता।",stat:"{n}।",Cash:"नकद",UPI:"यूपीआई",Card:"कार्ड",Credit:"उधार"}
};
const isName=n=>typeof n==="string"&&/^[\p{L}\p{N}\p{M} .&()'’+/-]{1,56}$/u.test(n);
const money=n=>Number.isFinite(n)&&n>=0&&n<=1e8;
const count=n=>Number.isInteger(n)&&n>=0&&n<=9999;
function compose(lang,menu,live=false){
 const l=Object.hasOwn(T,lang)?lang:"en",t=T[l];
 if(!menu||typeof menu!=="object")return null;
 const {kind,added=[],updated=[],removed=[],lines=[],total,payment,n,c,turn=0}=menu;
 const all=[added,updated,removed,lines];
 if(all.some(a=>!Array.isArray(a)||a.length>80||a.some(i=>!isName(i?.name)||(i.qty!=null&&!count(i.qty))||(i.price!=null&&!money(i.price)))))return null;
 if((total!=null&&!money(total))||(payment!=null&&!["Cash","UPI","Card","Credit"].includes(payment))||(n!=null&&!money(n))||(c!=null&&!count(c)))return null;
 const list=a=>a.map(i=>(i.qty!=null?i.qty+" ":"")+i.name+(i.price!=null?" "+i.price+" "+t.rupees:"")).join(", ");
 const pick=v=>Array.isArray(v)?v[Math.abs(turn|0)%v.length]:v;
 const fill=s=>s.replace("{t}",total??0).replace("{l}",list(lines)).replace("{n}",n??0).replace("{c}",c??0).replace("{p}",t[payment]||"");
 let out;
 if(kind==="changed"){
  const parts=[[added,"added"],[updated,"updated"],[removed,"removed"]].filter(([a])=>a.length).map(([a,k])=>pick(t[k])+" "+list(a)+".");
  out=[...parts,fill(t.total),pick(t.more)].join(" ");
 }else if(kind==="confirm")out=[lines.length>12?"":list(lines)+".",fill(t.total),live?({te:"చెల్లింపు {p}. సేవ్ చేయాలంటే సేవ్ చేయి అనండి.",en:"Payment {p}. To save, say save bill.",hi:"भुगतान {p}। सेव करने के लिए सेव करो कहें।"})[l].replace("{p}",t[payment]||""):fill(t.confirm)].join(" ").trim();
 else if(Object.hasOwn(t,kind)&&!["added","updated","removed","more","rupees"].includes(kind))out=fill(pick(t[kind]));
 else return null;
 return {text:out.slice(0,1500),lang:l,speaker:speakers[l]};
}
function handler(env,request){
 return async(req,res)=>{
  const made=compose(req.body.lang,req.body.menu,req.body.live===true);
  if(!made)return res.sendStatus(400);
  if(!env.SARVAM_API_KEY)return res.sendStatus(503);
  if(req.body.live===true){
   return require("./liveVoice.cjs").speak(res,env.SARVAM_API_KEY,made.lang,made.speaker,made.text);
  }
  try{
   const r=await request("https://api.sarvam.ai/text-to-speech",{method:"POST",redirect:"error",signal:AbortSignal.timeout(25000),
    headers:{"api-subscription-key":env.SARVAM_API_KEY,"Content-Type":"application/json"},
    body:JSON.stringify({text:made.text,language_code:made.lang+"-IN",model:"bulbul:v3",speaker:made.speaker,output_audio_codec:"wav"})});
   if(!r.ok)return res.sendStatus(r.status===429?429:502);
   const audio=(await r.json()).audios?.[0];
   if(typeof audio!=="string"||!audio.startsWith("UklG"))return res.sendStatus(502);
   res.set("X-Bolo-Turn","1").set("Access-Control-Expose-Headers","X-Bolo-Turn");
   return res.type("audio/wav").send(Buffer.from(audio,"base64"));
  }catch{return res.sendStatus(502);}
 };
}
module.exports={compose,handler};
