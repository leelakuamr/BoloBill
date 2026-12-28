const {restBody}=require("./ttsProfile.cjs");
const voices={
  "en": {
    "speaker": "ishita",
    "lines": "Bill lines",
    "total": "Total",
    "rupees": "rupees",
    "paise": "paise",
    "method": "Payment method",
    "Cash": "Cash",
    "UPI": "UPI",
    "Card": "Card",
    "Credit": "Credit",
    "prompt": "Save this bill?"
  },
  "te": {
    "speaker": "priya",
    "lines": "బిల్లులో ఐటెమ్‌ల సంఖ్య",
    "total": "మొత్తం",
    "rupees": "రూపాయలు",
    "paise": "పైసలు",
    "method": "చెల్లింపు విధానం",
    "Cash": "నగదు",
    "UPI": "యూపీఐ",
    "Card": "కార్డు",
    "Credit": "ఖాతా",
    "prompt": "ఈ బిల్లు సేవ్ చేయమంటారా?"
  },
  "hi": {
    "speaker": "priya",
    "lines": "बिल में मदों की संख्या",
    "total": "कुल",
    "rupees": "रुपये",
    "paise": "पैसे",
    "method": "भुगतान का तरीका",
    "Cash": "नकद",
    "UPI": "यूपीआई",
    "Card": "कार्ड",
    "Credit": "उधार",
    "prompt": "क्या यह बिल सेव करूँ?"
  },
  "ta": {
    "speaker": "ishita",
    "lines": "பில் வரிகளின் எண்ணிக்கை",
    "total": "மொத்தம்",
    "rupees": "ரூபாய்",
    "paise": "பைசா",
    "method": "கட்டண முறை",
    "Cash": "ரொக்கம்",
    "UPI": "யூ பி ஐ",
    "Card": "அட்டை",
    "Credit": "கடன்",
    "prompt": "இந்த பில்லைச் சேமிக்கவா?"
  },
  "kn": {
    "speaker": "neha",
    "lines": "ಬಿಲ್ಲಿನಲ್ಲಿರುವ ಸಾಲುಗಳ ಸಂಖ್ಯೆ",
    "total": "ಒಟ್ಟು",
    "rupees": "ರೂಪಾಯಿ",
    "paise": "ಪೈಸೆ",
    "method": "ಪಾವತಿ ವಿಧಾನ",
    "Cash": "ನಗದು",
    "UPI": "ಯುಪಿಐ",
    "Card": "ಕಾರ್ಡ್",
    "Credit": "ಸಾಲ",
    "prompt": "ಈ ಬಿಲ್ ಉಳಿಸಬೇಕೇ?"
  },
  "ml": {
    "speaker": "pooja",
    "lines": "ബില്ലിലെ വരികളുടെ എണ്ണം",
    "total": "ആകെ",
    "rupees": "രൂപ",
    "paise": "പൈസ",
    "method": "പണമടയ്ക്കുന്ന രീതി",
    "Cash": "പണം",
    "UPI": "യുപിഐ",
    "Card": "കാർഡ്",
    "Credit": "കടം",
    "prompt": "ഈ ബിൽ സേവ് ചെയ്യട്ടേ?"
  },
  "mr": {
    "speaker": "priya",
    "lines": "बिलातील नोंदींची संख्या",
    "total": "एकूण",
    "rupees": "रुपये",
    "paise": "पैसे",
    "method": "पैसे देण्याची पद्धत",
    "Cash": "रोख",
    "UPI": "यूपीआय",
    "Card": "कार्ड",
    "Credit": "उधार",
    "prompt": "हे बिल सेव्ह करू का?"
  },
  "bn": {
    "speaker": "roopa",
    "lines": "বিলে পণ্যের লাইনের সংখ্যা",
    "total": "মোট",
    "rupees": "টাকা",
    "paise": "পয়সা",
    "method": "পেমেন্ট পদ্ধতি",
    "Cash": "নগদ",
    "UPI": "ইউপিআই",
    "Card": "কার্ড",
    "Credit": "বাকি",
    "prompt": "এই বিলটি সেভ করব?"
  },
  "gu": {
    "speaker": "priya",
    "lines": "બિલમાં વસ્તુઓની લાઇનની સંખ્યા",
    "total": "કુલ",
    "rupees": "રૂપિયા",
    "paise": "પૈસા",
    "method": "ચુકવણીની રીત",
    "Cash": "રોકડ",
    "UPI": "યુપીઆઈ",
    "Card": "કાર્ડ",
    "Credit": "ઉધાર",
    "prompt": "આ બિલ સાચવું?"
  },
  "pa": {
    "speaker": "roopa",
    "lines": "ਬਿੱਲ ਦੀਆਂ ਲਾਈਨਾਂ ਦੀ ਗਿਣਤੀ",
    "total": "ਕੁੱਲ",
    "rupees": "ਰੁਪਏ",
    "paise": "ਪੈਸੇ",
    "method": "ਭੁਗਤਾਨ ਦਾ ਤਰੀਕਾ",
    "Cash": "ਨਕਦ",
    "UPI": "ਯੂ ਪੀ ਆਈ",
    "Card": "ਕਾਰਡ",
    "Credit": "ਉਧਾਰ",
    "prompt": "ਕੀ ਇਹ ਬਿੱਲ ਸੇਵ ਕਰਾਂ?"
  },
  "or": {
    "speaker": "ritu",
    "lines": "ବିଲରେ ଥିବା ଧାଡ଼ି ସଂଖ୍ୟା",
    "total": "ମୋଟ",
    "rupees": "ଟଙ୍କା",
    "paise": "ପଇସା",
    "method": "ଦେୟ ପଦ୍ଧତି",
    "Cash": "ନଗଦ",
    "UPI": "ୟୁପିଆଇ",
    "Card": "କାର୍ଡ",
    "Credit": "ବାକି",
    "prompt": "ଏହି ବିଲ୍ ସେଭ କରିବି କି?"
  }
};
module.exports = function billSpeech(env, request) {
  const menuReply=require("./menuSpeech.cjs").handler(env,request);
  return async (req,res) => {
    if(req.body?.prompt==="shopAnswer"){
      const {kind,n,lang,unit}=req.body;
      const replies={
       helloShop:["Hi! What would you like to know about your shop?","నమస్కారం! మీ షాపు గురించి ఏం తెలుసుకోవాలనుకుంటున్నారు?"],
       shopOnly:["I can help with your shop. Try asking about sales or bills.","మీ షాపు గురించి మాత్రమే అడగండి. అమ్మకాలు లేదా బిల్లుల గురించి చెప్పగలను."],
       unsupportedShop:["I can compare today's sales with yesterday's. Try asking for today's total.","ఈరోజు, నిన్నటి అమ్మకాలు పోల్చగలను. ఈరోజు మొత్తం అమ్మకాలు అడగండి."],
       clarifyShop:["Do you mean sales? Ask for today or yesterday’s sales.","అమ్మకాల గురించా? ఈరోజు లేదా నిన్నటి అమ్మకాలు అని అడగండి."],
       checkScreen:["Please check the details on screen.","వివరాలు స్క్రీన్ మీద చూడండి."]
      };
      if(["te","en"].includes(lang)&&typeof kind==="string"&&Object.hasOwn(replies,kind)){
       if(!env.SARVAM_API_KEY)return res.sendStatus(503);
       return require("./liveVoice.cjs").speak(res,env.SARVAM_API_KEY,lang,voices[lang].speaker,replies[kind][Number(lang==="te")],undefined,env);
      }
      const labels={
       sales:["Today's sales","ఈరోజు అమ్మకాలు"],profit:["Today's gross profit","ఈరోజు స్థూల లాభం"],
       change:["Change from yesterday","నిన్నటితో పోలిస్తే తేడా"],yesterday:["Yesterday's sales","నిన్నటి అమ్మకాలు"],
       due:["Outstanding balance","బాకీ"],history:["Purchase total","కొనుగోళ్ల మొత్తం"],
       top:["Highest item sales before discounts","డిస్కౌంట్ ముందు అత్యధిక అమ్మకాలు"],
       low:["Low or empty stock items","తక్కువ స్టాక్ వస్తువులు"],items:["Inventory items","స్టాక్ వస్తువులు"],
       customers:["Distinct customer numbers today","నేడు వేర్వేరు కస్టమర్ నంబర్లు"],bills:["Bills today","ఈరోజు బిల్లులు"],stock:["Available stock","మిగిలిన స్టాక్"]
      };
      if(!["en","te"].includes(lang)||typeof kind!=="string"||!Object.hasOwn(labels,kind)||!Number.isFinite(n)||Math.abs(n)>1e15)return res.sendStatus(400);
      const te=lang==="te",count=["low","items","customers","bills","stock"].includes(kind);
      const suffix=kind==="stock"&&["kg","g","L","ml","piece","packet","dozen"].includes(unit)?unit:count?"":te?"రూపాయలు":"rupees";
      let text=labels[kind][+te]+", "+(count?n:n/100)+" "+suffix+".";
      if(kind==="change")text=te?(n===0?"నిన్నటి అమ్మకాలకు ఈరోజు అమ్మకాలకు తేడా లేదు.":"నిన్నటితో పోలిస్తే అమ్మకాలు "+Math.abs(n)/100+" రూపాయలు "+(n>0?"పెరిగాయి.":"తగ్గాయి.")):(n===0?"Sales are the same as yesterday.":"Sales are "+(n>0?"up ":"down ")+Math.abs(n)/100+" rupees from yesterday.");
      if(kind==="sales"||kind==="yesterday")text=te?(kind==="sales"?"ఈరోజు":"నిన్న")+" మొత్తం "+n/100+" రూపాయల అమ్మకాలు జరిగాయి.":"You sold "+n/100+" rupees worth of goods or services "+(kind==="sales"?"today.":"yesterday.");
      if(!env.SARVAM_API_KEY)return res.sendStatus(503);
      return require("./liveVoice.cjs").speak(res,env.SARVAM_API_KEY,lang,voices[lang].speaker,text,undefined,env);
    }
    if(req.body?.prompt==="menu")return menuReply(req,res);
    const {count,paise,payment,lang}=req.body || {};
    const methods={Cash:1,UPI:1,Card:1,Credit:1};
    if(!Number.isInteger(count)||count<1||count>9999||
       !Number.isSafeInteger(paise)||paise<0||paise>9999999999||
       typeof payment!=="string"||!Object.hasOwn(methods,payment)||typeof lang!=="string"||!Object.hasOwn(voices,lang))
      return res.sendStatus(400);
    if(!env.SARVAM_API_KEY)return res.sendStatus(503);
    const rs=Math.floor(paise/100),p=paise%100;
    const v=voices[lang];
    let intro="";
    const details=req.body.details;
    if(details!==undefined){
      if(!Array.isArray(details)||details.length!==count||count>12||details.some(i=>
       typeof i?.name!=="string"||!/^[\p{L}\p{N}\p{M} .&()'’+/-]{1,56}$/u.test(i.name)||
       !Number.isFinite(i.quantity)||i.quantity<0.001||i.quantity>999999||
       !["kg","g","L","ml","piece","packet","dozen"].includes(i.unit)))return res.sendStatus(400);
      const units=lang==="te"?{kg:"కిలోలు",g:"గ్రాములు",L:"లీటర్లు",ml:"మిల్లీలీటర్లు",piece:"పీసులు",packet:"ప్యాకెట్లు",dozen:"డజన్లు"}:{};
      const single=lang==="te"?{kg:"కిలో",g:"గ్రాము",L:"లీటరు",ml:"మిల్లీలీటరు",piece:"పీసు",packet:"ప్యాకెట్",dozen:"డజను"}:{};
      intro=details.map(i=>i.name+", "+i.quantity+" "+((i.quantity===1&&single[i.unit])||units[i.unit]||i.unit)+". ").join("");
    }
    const prompt=req.body.prompt;
    let stockReply="";
    if(prompt==="inventory"){
      const {name,rows}=req.body.report||{};
      const unitNames={kg:"కిలోలు",g:"గ్రాములు",L:"లీటర్లు",ml:"మిల్లీలీటర్లు",packet:"ప్యాకెట్లు",piece:"పీసులు",dozen:"డజన్లు"};
      if(typeof name!=="string"||!/^([\p{L}\p{N}\p{M} .&()'’+/-]{0,56})$/u.test(name)||!Array.isArray(rows)||!rows.length||rows.length>7||rows.some(r=>!Number.isFinite(r?.quantity)||r.quantity<0||r.quantity>1e10||typeof r.unit!=="string"||!Object.hasOwn(unitNames,r.unit)))return res.sendStatus(400);
      const amounts=rows.map(r=>r.quantity+" "+(lang==="te"?unitNames[r.unit]:r.unit)).join(", ");
      stockReply=lang==="te"?(name?name+" స్టాక్ ":"మొత్తం స్టాక్ ")+amounts+".":(name||"Total")+" stock, "+amounts+".";
    }
    if(prompt==="clarify"&&(count!==1||!Number.isInteger(req.body.position)||req.body.position<1||req.body.position>12))return res.sendStatus(400);
    const pos=req.body.position;
    const clarify=lang==="te"?
      (intro?"వస్తువు నంబర్ "+pos+". "+intro+" ఇదేనా? అవును లేదా కాదు అనండి.":"వస్తువు నంబర్ "+pos+" సరిచూడండి. ఆ వస్తువు పేరు, పరిమాణం మళ్లీ చెప్పండి లేదా స్కిప్ అనండి."):
      (intro?"Item "+pos+". "+intro+" Is that right? Say yes or no.":"Please check item "+pos+". Repeat just that product and quantity, or say skip.");
    const fast={
      ack:["Added.","జోడించాను."],updated:["Updated.","సరిచేశాను."],
      again:["Try just one item.","ఒక్క వస్తువు చెప్పండి."],
      askqty:["How much?","ఎంత వేయాలి?"],
      reviewAI:["Check these items on screen before adding.","ఇవి సరైనవేనా? స్క్రీన్ మీద చూసి జోడించండి."],
      subtotal:["So far, "+rs+" rupees.","ఇప్పటికి "+rs+" రూపాయలు."],
      rate:[intro.trim().slice(0,-1)+" costs "+rs+" rupees.",intro.trim().slice(0,-1)+"కి "+rs+" రూపాయలు."],
      repeatLast:[intro,"చివరిగా "+intro]
    };
    if(["rate","repeatLast"].includes(prompt)&&(!intro||count!==1))return res.sendStatus(400);
    const phrases={"en": ["Added. Anything else?", "How much?", "Please check item", "Updated."], "te": ["వేశాను. ఇంకేమైనా వేయాలా?", "ఎంత వేయాలి?", "ఒక్కసారి చూడండి", "మార్చాను."], "hi": ["जोड़ दिया। और कुछ?", "कितना डालूँ?", "यह आइटम बताइए", "बदल दिया।"], "ta": ["சேர்த்துவிட்டேன். வேறு ஏதாவது?", "எவ்வளவு?", "இந்தப் பொருளைச் சொல்லுங்கள்", "மாற்றிவிட்டேன்."], "kn": ["ಸೇರಿಸಿದೆ. ಇನ್ನೇನಾದರೂ ಬೇಕಾ?", "ಎಷ್ಟು?", "ಈ ವಸ್ತುವನ್ನು ಹೇಳಿ", "ಬದಲಿಸಿದೆ."], "ml": ["ചേർത്തു. വേറെ എന്തെങ്കിലും വേണോ?", "എത്ര വേണം?", "ഈ സാധനം പറയൂ", "മാറ്റി."], "mr": ["जोडले. आणखी काही?", "किती हवे?", "ही वस्तू सांगा", "बदलले."], "bn": ["যোগ করেছি। আর কিছু?", "কতটা লাগবে?", "এই জিনিসটি বলুন", "বদলে দিয়েছি।"], "gu": ["ઉમેર્યું. બીજું કંઈ?", "કેટલું જોઈએ?", "આ વસ્તુ કહો", "બદલ્યું."], "pa": ["ਜੋੜ ਦਿੱਤਾ। ਹੋਰ ਕੁਝ?", "ਕਿੰਨਾ ਚਾਹੀਦਾ ਹੈ?", "ਇਹ ਚੀਜ਼ ਦੱਸੋ", "ਬਦਲ ਦਿੱਤਾ।"], "or": ["ଯୋଡ଼ିଲି। ଆଉ କିଛି?", "କେତେ ଦରକାର?", "ଏହି ଜିନିଷଟି କୁହନ୍ତୁ", "ବଦଳାଇଲି।"]};
    const [added,how,check,updated]=phrases[lang];
    const names={"sugar":"షుగర్","kandi pappu":"కందిపప్పు","toor dal":"కందిపప్పు","besan":"శనగపిండి","oil":"ఆయిల్","rice":"బియ్యం"};
    const label=i=>names[i.name.toLowerCase()]||i.name;
    const list=()=>details.map(i=>i.unit==="kg"?(["","ఒక కిలో","రెండు కిలోల","మూడు కిలోల","నాలుగు కిలోల","ఐదు కిలోల"][i.quantity]||i.quantity+" కిలోల")+" "+label(i):i.quantity+" "+i.unit+" "+label(i)).join(", ");
    const one=details?.[0];
    if(prompt==="unitIssue"&&(!one||count!==1))return res.sendStatus(400);
    let phrase=Object.hasOwn(fast,prompt)&&["te","en"].includes(lang)?fast[prompt][lang==="te"?1:0]:prompt==="clarify"?clarify:typeof prompt==="string"?require("./voicePhrases.cjs")(prompt,lang):null;
    if(prompt==="ack"&&one){
      phrase=lang==="te"?"సరే, "+list()+" వేశాను. ఇంకేమైనా వేయాలా?":intro+added;
    }else if(prompt==="updated"){
      phrase=lang==="te"&&one&&one.unit==="kg"?"సరే, "+label(one)+" "+one.quantity+" కిలోలకు మార్చాను.":intro+updated;
    }else if(prompt==="unitIssue"){
      const u=({L:"లీటర్లలో",ml:"మిల్లీలీటర్లలో",kg:"కిలోల్లో",g:"గ్రాముల్లో"})[one.unit]||one.unit;
      phrase=lang==="te"?label(one)+" మన షాపులో "+u+" ఉంది. ఎంత వేయాలి?":one.name+" · "+one.unit+". "+how;
    }else if(prompt==="clarify"&&lang==="te")phrase=intro?list()+" అనుకున్నాను. అదేనా?":pos+"వ వస్తువు ఒక్కటే చెప్పండి.";
    else if(!["te","en"].includes(lang)&&typeof prompt==="string"){
      const other={ack:added,askqty:how,clarify:check+" "+pos+". "+intro+"?",again:check,subtotal:v.total+" "+rs+" "+v.rupees,rate:intro+rs+" "+v.rupees,repeatLast:intro};
      phrase=Object.hasOwn(other,prompt)?other[prompt]:Object.hasOwn(fast,prompt)?fast[prompt][0]:require("./voicePhrases.cjs")(prompt,"en");
    }
    if(prompt==="inventory")phrase=stockReply;
    if(prompt==="billList")phrase=(lang==="te"?"బిల్లులో ఉన్నవి: ":"Current bill: ")+intro+(lang==="te"?"మొత్తం ":"Total ")+rs+(lang==="te"?" రూపాయలు.":" rupees.");
    if(prompt==="metric"){
      const m=req.body.metric;
      if(!["sales","bills","customers","products","lowStock","rewards","khata","sales7d","lifetimeSales","avgBill","stockValue","topProduct","cashSales","upiSales","cardSales","creditSales"].includes(m))return res.sendStatus(400);
      const labels={sales7d:["Recorded sales in the last seven days","గత ఏడు రోజుల నమోదైన అమ్మకాలు"],lifetimeSales:["Total recorded sales","మొత్తం నమోదైన అమ్మకాలు"],avgBill:["Today's average bill","ఈరోజు సగటు బిల్లు"],stockValue:["Estimated retail value of current stock","ప్రస్తుత స్టాక్ అంచనా రిటైల్ విలువ"],topProduct:["Today's top product by recorded item revenue","ఈరోజు అత్యధిక అమ్మకాల విలువ కలిగిన వస్తువు"],cashSales:["Recorded cash sales today","ఈరోజు క్యాష్ అమ్మకాలు"],upiSales:["Recorded UPI sales today","ఈరోజు యూపీఐ అమ్మకాలు"],cardSales:["Recorded card sales today","ఈరోజు కార్డ్ అమ్మకాలు"],creditSales:["Recorded credit sales today","ఈరోజు అరువు అమ్మకాలు"],sales:["Today's recorded sales","ఈరోజు నమోదైన అమ్మకాలు"],bills:["Bills today","ఈరోజు బిల్లులు"],customers:["Active customers","ప్రస్తుత కస్టమర్లు"],products:["Products","మొత్తం వస్తువులు"],lowStock:["Products at or below their low stock threshold","స్టాక్ తక్కువగా ఉన్న వస్తువులు"],rewards:["Available coupons","అందుబాటులో ఉన్న కూపన్లు"],khata:["Total outstanding Khata","మొత్తం ఖాతా బాకీ"]};
      const money=!["bills","customers","products","lowStock","rewards"].includes(m);
      const value=money?rs+(p?"."+String(p).padStart(2,"0"):""):paise;
      phrase=labels[m][lang==="te"?1:0]+". "+value+(money?(lang==="te"?" రూపాయలు":" rupees"):"")+".";
      if(m==="topProduct"){const n=req.body.metricName;if(typeof n!=="string"||!/^[\p{L}\p{N}\p{M} .&()'’+/-]{0,56}$/u.test(n))return res.sendStatus(400);phrase=n?labels[m][lang==="te"?1:0]+". "+n+", "+value+(lang==="te"?" రూపాయలు.":" rupees."):(lang==="te"?"ఈరోజు అమ్మకాల వివరాలు ఇంకా లేవు.":"No item sales are recorded yet today.");}
    }
    if(prompt==="help"){
      const tips={
       features:["BoloBill supports billing, products, inventory, sales, customers, rewards and Khata. Ask about any of these. I can open the page, look up shop data, and create a voice bill.","బోలోబిల్ లో బిల్లింగ్, ఉత్పత్తులు, స్టాక్, అమ్మకాలు, కస్టమర్లు, రివార్డ్స్, ఖాతా ఉన్నాయి. వాటి గురించి అడగండి. పేజీ తెరవగలను, వివరాలు చెప్పగలను, బిల్లు తయారు చేయగలను."],
       billing:["Tell me the product and quantity. I use the shop price. Say done for the total, then save bill to save.","వస్తువు పేరు, పరిమాణం చెప్పండి. షాపు ధర తీసుకుంటాను. చాలు అంటే మొత్తం చెబుతాను. సేవ్ చేయి అంటే సేవ్ చేస్తాను."],
       products:["Products stores product names, units, retail and wholesale prices and stock. Say open products to manage the catalogue.","ఉత్పత్తుల పేజీలో పేరు, యూనిట్, రిటైల్, హోల్‌సేల్ ధరలు, స్టాక్ ఉంటాయి. ప్రొడక్ట్స్ ఓపెన్ చేయి అనండి."],
       inventory:["Ask about a product's stock, or low stock count. Open inventory to manage stock.","వస్తువు స్టాక్ ఎంత ఉందో అడగండి. స్టాక్ ఓపెన్ చేయి అంటే స్టాక్ పేజీ తెరుస్తాను."],
       sales:["Ask today's sales or bill count. Open sales for recorded bills and receipts.","ఈరోజు అమ్మకాలు లేదా బిల్లుల సంఖ్య అడగండి. సేల్స్ ఓపెన్ చేయి అంటే రసీదులు చూడవచ్చు."],
       customers:["Customers stores shop customer records. Ask the customer count or open customers.","కస్టమర్ల వివరాలు ఈ పేజీలో ఉంటాయి. కస్టమర్లు ఎంతమంది అని అడగవచ్చు."],
       rewards:["Rewards tracks loyalty stars and available coupons. Ask how many coupons are available.","రివార్డ్స్ లో లాయల్టీ స్టార్స్, కూపన్లు ఉంటాయి. కూపన్లు ఎన్ని అని అడగండి."],
       khata:["Khata tracks credit bills and repayments. Ask total credit due or open Khata.","ఖాతా అరువు బిల్లులు, తిరిగి చెల్లింపులు చూపిస్తుంది. మొత్తం ఖాతా బాకీ అడగండి."],
       future:["Reports, Expenses and Settings do not have completed workflows in this version.","ఈ వెర్షన్ లో నివేదికలు, ఖర్చులు, సెట్టింగ్స్ ఇంకా పూర్తి కాలేదు."]
      };
      if(!Object.hasOwn(tips,req.body.topic))return res.sendStatus(400);
      phrase=tips[req.body.topic][lang==="te"?1:0];
    }
    if(prompt==="productUnavailable")phrase=lang==="te"?"మీరు చెప్పిన వస్తువు ఈ షాపు కాటలాగ్‌లో సరిపోలలేదు. వేరే వస్తువును బిల్లులో వేయలేదు.":"I couldn't match that product in your shop catalogue. I haven't added a different item.";
    if(prompt==="clarifyProduct")phrase=lang==="te"?"సరైన వస్తువు పేరు లేదా బ్రాండ్ చెప్పగలరా? బిల్లు మారలేదు.":"Which exact product or brand did you mean? I haven't changed the bill.";
    if(prompt==="clarifyQuantity")phrase=lang==="te"?"ఆ వస్తువు పరిమాణం యూనిట్‌తో చెప్పగలరా? బిల్లు మారలేదు.":"Could you tell me the quantity and unit for that product? I haven't changed the bill.";
    if(prompt==="clarifyIntent"){
      const q={product:["Which product do you mean?","ఏ వస్తువు గురించి చెబుతున్నారు?"],quantity:["How much do you need?","ఎంత కావాలి?"],unit:["Which unit, kilograms, litres or pieces?","ఏ యూనిట్ కావాలి? కిలోలు, లీటర్లు లేదా పీసులా?"],intent:["Should I add an item or tell you its price or stock?","వస్తువు జోడించాలా, ధర లేదా స్టాక్ చెప్పాలా?"]};
      if(!Object.hasOwn(q,req.body.reason))return res.sendStatus(400);
      phrase=q[req.body.reason][lang==="te"?1:0];
    }
    if(prompt==="allInBill")phrase=lang==="te"?"ఆ వస్తువు మొత్తం స్టాక్ ఇప్పటికే ఈ బిల్లులో ఉంది.":"All of that product's stock is already in this bill.";
    if(prompt==="allStockCheck")phrase=lang==="te"?"చెప్పిన పరిమాణం మన స్టాక్‌తో సరిపోలడం లేదు. మొత్తం స్టాక్ కావాలా, నిర్దిష్ట పరిమాణమా?":"That quantity does not match stock. Do you want all available stock or a specific quantity?";
    if(prompt==="askproduct")phrase=lang==="te"?"సరే, ఏ వస్తువు వేయాలి?":"Which product should I add?";
    if(prompt==="finishFirst")phrase=lang==="te"?"ముందు ఈ బిల్లు పూర్తి చేయండి లేదా రద్దు చేయండి. తర్వాత ఆ పేజీకి వెళ్దాం.":"Finish or cancel this bill before opening another page.";
    if(prompt==="navigate")phrase=lang==="te"?"సరే, ఆ పేజీ తెరుస్తున్నాను.":"Opening that page.";
    if(prompt==="unavailable")phrase=lang==="te"?"ఆ వివరాలు ఇప్పుడు అందుబాటులో లేవు.":"Those details are not available right now.";
    if(prompt==="noInventory")phrase=lang==="te"?"స్టాక్ వివరాలు దొరకలేదు.":"Stock details unavailable.";
    if(prompt==="hello")phrase=lang==="te"?"నమస్కారం, చెప్పండి.":"Hello, how can I help?";
    if(["ack","updated"].includes(prompt)&&one&&paise>0){
      phrase=(lang==="te"?list()+(prompt==="ack"?" వేశాను. ":" మార్చాను. ")+rs+" రూపాయలు":(prompt==="ack"?"Added ":"Updated ")+intro+" Amount "+rs+" rupees")+(p?(lang==="te"?" "+p+" పైసలు":" "+p+" paise"):"")+".";
    }
    if(["rate","subtotal"].includes(prompt)&&p&&[ "te","en"].includes(lang))phrase=phrase.replace(/\.$/,"")+(lang==="te"?" "+p+" పైసలు.":" "+p+" paise.");
    if(prompt==="repeatAdd"&&one)phrase=lang==="te"?"ఇదే వస్తువు ఇప్పుడే వేశాను. ఇంకొకసారి జోడించమంటారా? అవును లేదా కాదు చెప్పండి.":"I just added that item. Add the same quantity again? Say yes or no.";
    if(prompt==="reviewAI"&&one)phrase=(lang==="te"?list()+" అనుకున్నాను. "+rs+" రూపాయలు. జోడించమంటారా? అవును లేదా కాదు చెప్పండి.":intro+" Amount "+rs+" rupees. Add these items? Say yes or no.");
    if(prompt==="ack"&&one&&req.body.stockTotal){
      const a=req.body.stockTotal;
      if(typeof a.name!=="string"||!Number.isFinite(a.stock)||a.stock<=0||!Number.isFinite(a.remaining)||a.remaining<=0||!["kg","g","L","ml","piece","packet","dozen"].includes(a.unit))return res.sendStatus(400);
      if(a.name!==one.name||a.unit!==one.unit||Math.abs(a.remaining-one.quantity)>1e-8)return res.sendStatus(400);
      phrase=lang==="te"?list()+" వేశాను. ఇప్పుడు "+label(one)+" మొత్తం "+a.stock+" "+a.unit+" బిల్లులో ఉంది.": "Added "+intro+"The bill now has all "+a.stock+" "+a.unit+" of "+one.name+".";
    }
    if(prompt==="again"&&lang==="te")phrase="క్షమించండి, ఆ మాట అర్థం కాలేదు. ఏ వస్తువు లేదా ఏ వివరాలు కావాలో చెప్పండి.";
    if(prompt!==undefined&&!phrase)return res.sendStatus(400);
    if(phrase){res.set("X-Bolo-Turn","1");res.set("Access-Control-Expose-Headers","X-Bolo-Turn");}
    const text=phrase?(prompt==="more"?intro+phrase:phrase):`${intro}${v.lines} ${count}. ${v.total} ${rs} ${v.rupees}${p?" "+p+" "+v.paise:""}. ${v.method} ${v[payment]}. ${v.prompt}`;
    if(req.body.live===true){
      const line=prompt===undefined?text.replace(v.prompt,lang==="te"?"సేవ్ చేయాలంటే సేవ్ చేయి అని చెప్పండి.":"To save, say save bill."):text;
      return require("./liveVoice.cjs").speak(res,env.SARVAM_API_KEY,lang,v.speaker,line,undefined,env);
    }
    try {
      const response=await request("https://api.sarvam.ai/text-to-speech",{
        method:"POST",redirect:"error",signal:AbortSignal.timeout(25000),
        headers:{"api-subscription-key":env.SARVAM_API_KEY,"Content-Type":"application/json"},
        body:JSON.stringify(restBody(env,lang,v.speaker,text))
      });
      if(!response.ok)return res.sendStatus(response.status===429?429:502);
      const encoded=(await response.json()).audios?.[0];
      if(typeof encoded!=="string"||!encoded.startsWith("UklG"))return res.sendStatus(502);
      return res.type("audio/wav").send(Buffer.from(encoded,"base64"));
    }catch{return res.sendStatus(502);}
  };
};
