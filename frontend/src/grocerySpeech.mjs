import {digits} from "./billLanguages.mjs";
const extra={
 kg:"किलो किलोग्राम केजी किग्रा கிலோ கிலோகிராம் ಕಿಲೋ ಕೆಜಿ കിലോ കിലോഗ്രാം কিলো কেজি કિલો કિલોગ્રામ ਕਿਲੋ ਕਿਲੋਗ੍ਰਾਮ କିଲୋ କେଜି",
 g:"ग्राम ग्रॅम கிராம் ಗ್ರಾಂ ഗ്രാം গ্রাম ગ્રામ ਗ੍ਰਾਮ ଗ୍ରାମ",
 L:"लीटर लिटर லிட்டர் ಲೀಟರ್ ലിറ്റർ লিটার લિટર લીટર ਲੀਟਰ ଲିଟର",
 ml:"मिलीलीटर मिली मिलिलीटर மில்லி மிலி ಮಿಲಿ മില്ലി মিলি મિલી ਮਿਲੀ ମିଲି",
 packet:"पैकेट पाकीट பாக்கெட் ಪ್ಯಾಕೆಟ್ പാക്കറ്റ് প্যাকেট પેકેટ ਪੈਕੇਟ ପ୍ୟାକେଟ",
 piece:"पीस नग பீஸ் ಪೀಸ್ എണ്ണം পিস નંગ ਪੀਸ ପିସ୍"
};
const aliases={
 sugar:"चीनी शक्कर साखर சர்க்கரை ಸಕ್ಕರೆ പഞ്ചസാര চিনি ખાંડ ਖੰਡ ଚିନି",
 rice:"चावल तांदूळ அரிசி ಅಕ್ಕಿ അരി চাল ચોખા ਚੌਲ ਚਾਵਲ ଚାଉଳ",
 oil:"तेल எண்ணெய் ಎಣ್ಣೆ എണ്ണ তেল તેલ ਤੇਲ ତେଲ",
 salt:"नमक मीठ உப்பு ಉಪ್ಪು ഉപ്പ് লবণ লবন મીઠું ਲੂਣ ଲୁଣ",
 milk:"दूध दूध् பால் ಹಾಲು പാൽ দুধ દૂધ ਦੁੱਧ କ୍ଷୀର",
 flour:"आटा पीठ மாவு ಹಿಟ್ಟು മാവ് আটা લોટ ਆਟਾ ଅଟା"
};
export function extendNames(units){
 for(const [k,s] of Object.entries(extra))units[k]+=" "+s.normalize("NFC");
}
export function extendAliases(groups){
 for(const g of groups)if(aliases[g[0]])g.push(...aliases[g[0]].normalize("NFC").split(" "));
}
const values=new Map();
for(const [n,s] of [
 [1,"एक ஒரு ஒன்று ಒಂದು ഒരു ഒന്ന് এক એક ਇੱਕ ਇਕ ଏକ ଗୋଟିଏ"],
 [2,"दो दोन இரண்டு ரெண்டு ಎರಡು രണ്ട് দুই બે ਦੋ ଦୁଇ"],
 [3,"तीन மூன்று ಮೂರು മൂന്ന് তিন ત્રણ ਤਿੰਨ ତିନି"],
 [4,"चार நான்கு ನಾಲ್ಕು നാല് চার ચાર ਚਾਰ ଚାରି"],
 [5,"पाँच पांच पाच ஐந்து ಐದು അഞ്ച് পাঁচ પાંચ ਪੰਜ ପାଞ୍ଚ"],
 [0.5,"आधा अर्धा அரை ಅರ್ಧ അര আধা અડધો ਅੱਧਾ ଅଧା"]
])for(const w of s.normalize("NFC").split(" "))values.set(w,String(n));
const names=new Set((Object.values(extra).join(" ")+" kg g l ml packet piece").normalize("NFC").split(" "));
export function localQuantities(text){
 const words=digits(text).replace(/(\d)(?=\p{L})/gu,"$1 ").split(/\s+/u);
 return words.map((w,i)=>names.has(words[i+1]?.toLowerCase())?(values.get(w)??w):w).join(" ");
}
export function splitLocal(text){
 return digits(text).replace(/\s+(?:और|आणि|மற்றும்|ಮತ್ತು|കൂടാതെ|এবং|અને|ਅਤੇ|ଏବଂ)\s+/gu,", ");
}
