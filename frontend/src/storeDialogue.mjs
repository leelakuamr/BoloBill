import {answer} from "./businessAnswers.mjs";
const clean=s=>s.normalize("NFC").toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu," ").trim();
const intents={sales:"today sales",yesterday:"yesterday sales",change:"compare with yesterday",profit:"gross profit",bills:"bill count",customers:"customers today",low:"low stock",items:"total stock",top:"top seller"};
const periods=/week|month|last \d|tomorrow|రేపు|వారం|నెల|net profit|నికర|expense|ఖర్చు|cash|upi|card|credit sales|క్యాష్|యూపీఐ|discount|డిస్కౌంట్/;
const unrelated=/weather|cricket|movie|joke|football|politic|poem|song|recipe|news|వాతావరణ|సినిమా|పాట పాడు|జోక్|క్రికెట్|వార్తలు|temperature|రాజకీయ|వర్షం|మ్యాచ్|చెప్పు కథ/;
const privateQ=/dues?|owe|balance|history|purchase|బాకీ|బాకి|కొన్న|అప్పు|ఖాతా|హిస్టరీ|చరిత్ర|baaki|baki|khata|\d{4}/;
export function dialogue(){
 let topic="",prev="",at=-Infinity,lastAdvice=-Infinity,previousAnswer;
 return async function ask(raw,data,te,model,live=false,now=Date.now()){
  const q=clean(raw),t=(en,tel)=>te?tel:en;
  const note=(kind,value)=>({title:t("Shop assistant","షాప్ సహాయకుడు"),value,rows:[],speech:{kind,n:0}});
  if(live&&(!q||/^(um+|h+m+|uh+|ah+|ఆ+|అ+|హ్మ్|ఉమ్|మ్మ్|okay|ok|సరే|ఓకే)$/.test(q)||(q===prev&&now-at<4000)))return null;
  prev=q;at=now;
  if(/^(stop|stop listening|exit|close|bye|ఆపు|ఆపేయి|చాలు|బై|aapu|chalu)$/.test(q))return {stop:true};
  if(/^(repeat|say that again|మళ్ళీ చెప్పు|మళ్లీ చెప్పు|malli cheppu)$/.test(q)&&previousAnswer)return previousAnswer;
  if(/^(hi|hey|hello|హాయ్|హలో|నమస్కారం|help|what can you do|ఏం చేయగలవు)( bolobill| బోలోబిల్)?$/.test(q))return note("helloShop",t("Hi! Ask about sales, bills or customers.","నమస్కారం! అమ్మకాలు, బిల్లులు లేదా కస్టమర్ల గురించి అడగండి."));
  function advice(){
   const a=note("shopOnly",t("Please ask a shop question. Try “How much did we sell today?”","మీ షాప్ గురించి అడగండి. ఉదాహరణకు, ఈరోజు అమ్మకాలు ఎంత?"));
   if(live&&now-lastAdvice<14000)a.speech=null;
   else lastAdvice=now;
   return a;
  }
  if(/^(ఎంత అయింది|ఎంత వచ్చింది|ఎంత|how much|entha)$/.test(q))return note("clarifyShop",t("Do you mean sales?","అమ్మకాల గురించా?"));
  if(periods.test(q))return note("unsupportedShop",t("I can compare today’s and yesterday’s sales. Try asking for today’s total.","ఈరోజు, నిన్నటి అమ్మకాలు పోల్చగలను. ఈరోజు మొత్తం అమ్మకాలు అడగండి."));
  if(unrelated.test(q)||/salesforce|stock market|stock price|share market|bitcoin|bill gates|స్టాక్ మార్కెట్|how to|how can i|explain|define/.test(q)||/delete|refund|cancel bill|తొలగించు|reset|password|otp/.test(q))return advice();
  let query=q;
  if(/^(and |what about |మరి )?(yesterday|నిన్న|నిన్నటి|ninna|నిన్నది|today|ఇవాళ|ఈరోజు)( అయితే| ఎంత| సంగతేంటి| entha| మరి)?$/.test(q)){
   if(!["sales","yesterday","change"].includes(topic))return note("clarifyShop",t("Do you mean sales? Ask for today's or yesterday's sales.","అమ్మకాల గురించా? ఈరోజు లేదా నిన్నటి అమ్మకాలు అని అడగండి."));
   query=/నిన్న|yesterday|ninna/.test(q)?intents.yesterday:intents.sales;
  }else if(["sales","yesterday","change"].includes(topic)&&/^(and |మరి )?(compare|difference|తేడా|తేడా ఎంత|ఎంత తేడా|polchu|పోల్చు)$/.test(q))query=intents.change;
  else if(/^\d{4}$/.test(q)&&["history","due"].includes(topic))query=q+(topic==="history"?" history":" dues");
  else if(/నిన్న|yesterday|ninna/.test(q)&&/లాభ|profit|customer|bills|stock|స్టాక్|కస్టమ|బిల్లులు/.test(q))return advice();
  else if(/(ఈరోజు|ఈ రోజు|ఇవాళ|నిన్న|నేడు).*ఎంత (వచ్చి|అయింది|జరిగింది)|turnover|revenue|how much did (we|i) sell|vyaparam|(eeroju|ninna|ivala).*entha vach|ammakalu|ఎంత అమ్మ/.test(q)&&!/profit|లాభ|stock|స్టాక్|customer|కస్టమ|బాకీ/.test(q))query=q+" sales";
  else if(/తేడా|పోల్చి|compare|vs yesterday/.test(q)&&!/profit|లాభ/.test(q))query=intents.change;
  else if(/కొత్త బిల్|new bill|new order|కొత్త ఆర్డర్/.test(q)&&/open|తెరు|ఓపెన్/.test(q))query="new bill";
  let a=answer(query,data,te,now);
  if(a.open)return a;
  if(!a.speech&&privateQ.test(q)){
   topic=/history|కొన్న|హిస్టరీ|చరిత్ర|purchase/.test(q)?"history":"due";
   return {...a,speech:{kind:"checkScreen",n:0}};
  }
  if(!a.speech&&/top seller|ఎక్కువ అమ్ము|profit|లాభ|labham|ప్రాఫిట్|stock|స్టాక్|inventory/.test(query))return {...a,speech:{kind:"checkScreen",n:0}};
  if(!a.speech&&model&&!/\d|@/.test(q)&&q.length>3&&!privateQ.test(q)){
   try{
    const key=await model(q,topic);
    if(model.signal?.aborted)return null;
    if(Object.hasOwn(intents,key))a=answer(intents[key],data,te,now);
   }catch{/* Keep the exact local results available offline. */}
  }
  if(!a.speech)return advice();
  topic=a.speech.kind;previousAnswer=a;return a;
 };
}
