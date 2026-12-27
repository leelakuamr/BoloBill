import {extendNames,extendAliases,localQuantities,splitLocal} from "./grocerySpeech.mjs";
// A suggestion is always reviewed in the normal billing form before adding.
const units = {
  kg: 'kg kgs kilo kilos kilogram kilograms కిలో కేజీ కేజి కిలోలు కిలోల కేజీలు కిలోగ్రాములు',
  g: 'g gm gms gram grams గ్రాములు గ్రాము గ్రాముల గ్రామ్స్ గ్రా',
  L: 'l litre liter litres liters లీటరు లీటర్ లీటర్లు లీటర్ల',
  ml: 'ml millilitre millilitres మిల్లీలీటర్లు ఎంఎల్',
  piece: 'piece pieces pcs పీస్ పీసులు',
  packet: 'packet packets ప్యాకెట్ ప్యాకెట్లు',
  dozen: 'dozen డజను'
};
extendNames(units);
const groups = {kg:1,g:1,L:2,ml:2,piece:3,dozen:3,packet:4};
const synonyms = [['chilli powder','chili powder','red chilli powder','red chili powder','mirchi powder','karam','kaaram','కారం','కారంపొడి','కారం పొడి','మిర్చి పొడి','మిరప పొడి','మిరపకాయల పొడి'],['sugar','suger','cheeni','chini','షుగర్','చక్కెర','పంచదార'],['oil','నూనెను','ఆయిల్','నూనె','ఆయిలు'],['rice','రైస్','బియ్యం'],
 ['milk','పాలు','మిల్క్'],['salt','ఉప్పు','సాల్ట్'],['flour','పిండి'],
 ['tea','టీ'],['coffee','కాఫీ'],['eggs','egg','గుడ్లు','గుడ్డు']];
extendAliases(synonyms);
const normalize = s => String(s).normalize('NFC').replace(/[\u200b-\u200d]/g,'').toLowerCase().trim().replace(/\s+/g,' ');
function normalizedSpeech(text) {
  return normalize(localQuantities(text)).replace(/[౦-౯]/g,c=>String(c.charCodeAt(0)-0xC66))
    .replace(/[.!।?]+$/u,'').replace(/\s+(ఇవ్వండి|కావాలి|please)$/u,'')
    .replace(/అరవై ఐదు/g,'65').replace(/రెండు వందల అరవై/g,'260')
    .replace(/ఒకటి|ఒక్క|ఒక|\bone\b/gu,'1').replace(/రెండు|\btwo\b/gu,'2')
    .replace(/రెండు\s*వందల?/gu,'200').replace(/2\s*వంద(?:ల|లు)?/gu,'200')
    .replace(/వంద|\bhundred\b/gu,'100').replace(/అర\s*(కిలో|లీటర్|లీటరు)/gu,'0.5 $1')
    .replace(/(\d)(?=[a-zఅ-హ])/gu,'$1 ');
}

export function matchesShopAlias(input,product){
 const key=normalize(input);
 if(!key)return false;
 const group=synonyms.find(g=>g.includes(key))||[key];
 return [product.name,product.teluguName,...String(product.aliases||"").split(/[,;|\n]/)].some(x=>x&&group.includes(normalize(x)));
}

export function findNamedProduct(input,products){
 const name=normalize(input);
 if(!name)return null;
 const match=products.filter(p=>!p.archived&&matchesShopAlias(name,p));
 return match.length===1?match[0]:null;
}

export function parseVoiceItem(text, products, priceType) {
  let line = normalizedSpeech(text);
  if (/కాదు|\b(?:not|instead)\b/u.test(line)) return null;
  if (/[-;\n]/.test(text) || /\s(and|మరియు)\s/.test(line)) return null;
  const rate = line.match(/(?:@\s*₹|₹|@|rs\.?|at|ధర)\s*(\d+(?:\.\d+)?)\s*(?:rupees|రూపాయలు|రూపాయల)?$|(\d+(?:\.\d+)?)\s*(?:rupees|రూపాయలు|రూపాయల)$/u);
  if (rate) line = line.slice(0,rate.index).trim().replace(/\s+is$/u,'').replace(/,$/,'').trim();
  // Treat a trailing price basis as part of the rate, never as a second purchase.
  // Example: "100 grams sugar, 1 kg ₹65."
  let basis = null;
  if (rate) {
    const suffix = line.match(/(?:,\s*|\s+)(?:1\s+|per\s+|ఒక్కో\s+)([^\s,]+)$/u);
    if (suffix) {
      const prefix = line.slice(0,suffix.index).trim().replace(/,$/,'').trim();
      const basisUnit = Object.keys(units).find(k=>units[k].split(' ').includes(suffix[1]));
      if (basisUnit && /\d/.test(prefix)) {
        basis = basisUnit;
        line = prefix;
      }
    }
    line = line.replace(/,$/,'').trim();
  }
  if (line.includes(',')) return null;
  const words = line.split(' ');
  const index = words.findIndex(x=>/^\d+(?:\.\d+)?$/.test(x));
  if (index<0 || !(Number(words[index])>0)) return null;
  const unit = Object.keys(units).find(k=>units[k].split(' ').includes(words[index+1]));
  if (!unit) return null;
  const quantity = words[index];
  words.splice(index,2);
  const name = words.join(' ').trim();
  if (!name || !/[\p{L}]/u.test(name) || /[₹@\d]/.test(name)) return null;
  const names = synonyms.find(list=>list.includes(name)) || [name];
  const candidates = products.filter(p=>!p.archived).map(p=>({
    p, labels:[p.name,p.teluguName,...String(p.aliases||'').split(/[,;|\n]/)].filter(Boolean).map(normalize)
  }));
  const matches = candidates.filter(({labels})=>labels.some(x=>names.includes(x))).map(x=>x.p);
  // Never resolve an ambiguous brand or size by guessing.
  if (!matches.length && names.length>1) {
    const partial = candidates.filter(({labels})=>labels.some(x=>x.split(' ').some(word=>names.includes(word))));
    if (partial.length) return null;
  }
  if (matches.length>1) return null;
  const product = matches[0] || null;
  if (!product || groups[unit]!==groups[product.unit]) return null;
  const base = product?.unit || ({g:'kg',ml:'L'}[unit] || unit);
  const saved = priceType==='wholesale' && Number(product?.wholesalePrice)>0
    ? product.wholesalePrice : product?.retailPrice;
  let price = rate ? (rate[1] || rate[2]) : saved;
  if (basis) {
    if (groups[basis] !== groups[base]) return null;
    const factors = {kg:1000,g:1,L:1000,ml:1,piece:1,dozen:12,packet:1};
    price = Number((Number(price)*factors[base]/factors[basis]).toFixed(8));
  }
  if (!(Number(price)>0) || !Number.isFinite(Number(price))) return null;
  return {sourceName:name,product,name:product?.name || name,quantity,unit,rate:String(price),base};
}

// Keep a separate rate clause with its purchase, e.g. "100 g sugar, 1 kg ₹65".
export function voiceLines(text) {
  const parts = splitLocal(text).replace(/(₹\s*\d{1,3}),(?=\d{3}(?:\s*(?:[,;\n]|$)))/gu,'$1')
    .replace(/\s*,?\s*కాదు\s*,?\s*/gu,' కాదు ').replace(/\bRs\.\s*/gi,'₹')
    .split(/[,;\n।]+|\.(?=\s|$)|\s+(?:and|మరియు|అండ్|plus)\s+/iu);
  const result = [];
  for (const part of parts) {
    const line = part.trim();
    if (!line) continue;
    const basis = /^(?:(?:1|౧|one|ఒక|per)\s*[^\s₹@\d]+\s*)?(?:(?:@\s*₹|₹|@|rs\.?|ధర)\s*[\d౦-౯]+(?:\.[\d౦-౯]+)?(?:\s*(?:rupees|రూపాయలు))?|[\d౦-౯]+(?:\.[\d౦-౯]+)?\s*(?:rupees|రూపాయలు))$/iu;
    if (result.length && basis.test(line)) result[result.length-1] += ', ' + line;
    else result.push(line);
  }
  return result;
}

const factors={kg:1000,g:1,L:1000,ml:1,piece:1,dozen:12,packet:1};
export function previewAmount(item) {
  const paise=Math.round((Number(item.quantity)*factors[item.unit]/factors[item.base])*Number(item.rate)*100);
  return Math.floor(paise/100)+(paise%100>10?1:0);
}

const qtyInBase = d => Number(d.quantity)*factors[d.unit]/factors[d.base];
const identity = d => d.product ? 'id:'+d.product.id :
  'name:'+(synonyms.find(list=>list.includes(d.sourceName))?.[0] || d.sourceName);

// Corrections apply only to uncommitted transcript rows. Keep the original
// rate clause, even when the owner had quoted a special rate.
export function reviewRows(text, products, priceType, items) {
  const rows=[];
  for (const line of voiceLines(text)) {
    const speech=normalizedSpeech(line);
    const change=speech.match(/^(.+?)\s+(?:కాదు|instead use|change to)\s+(\d+(?:\.\d+)?)\s+([^\s]+)$/u);
    if (!change) {
      const draft=parseVoiceItem(line,products,priceType);
      rows.push({line,draft});
      continue;
    }
    const old=parseVoiceItem(change[1]+' @ 1',products,priceType);
    const unit=Object.keys(units).find(k=>units[k].split(' ').includes(change[3]));
    if (!old || !unit || groups[unit]!==groups[old.unit] || !(Number(change[2])>0)) {
      rows.push({line,draft:null}); continue;
    }
    const same=rows.filter(r=>r.draft && identity(r.draft)===identity(old));
    const matches=same.filter(r=>groups[r.draft.unit]===groups[old.unit] &&
      Math.abs(Number(r.draft.quantity)*factors[r.draft.unit]-Number(old.quantity)*factors[old.unit])<1e-8);
    if(matches.length>1 || (same.length && !matches.length) ||
       (!same.length && old.product && items.some(i=>i.productId===old.product.id))) {
      rows.push({line,draft:null}); continue;
    }
    const target=matches[0];
    const original=target?.line || change[1];
    const updated=normalizedSpeech(original).replace(/\d+(?:\.\d+)?\s+[^\s,]+/u,change[2]+' '+unit);
    const draft=parseVoiceItem(updated,products,priceType);
    if(!draft || identity(draft)!==identity(old) || (target && draft.rate!==target.draft.rate)) {
      rows.push({line,draft:null}); continue;
    }
    const revised={line:updated,draft,corrected:true};
    if(target) Object.assign(target,revised);
    else rows.push(revised);
  }
  const available=new Map();
  for(const p of products) available.set(p.id,Number(p.stock));
  for(const i of items) if(i.productId) available.set(i.productId,available.get(i.productId)-Number(i.stockQuantity));
  for(const row of rows) {
    const d=row.draft;
    if(!d) continue;
    if(!Number.isFinite(qtyInBase(d)) || !Number.isSafeInteger(previewAmount(d)) ||
       Number(d.quantity)<0.001 || Number(d.rate)<=0) {row.draft=null;continue;}
    if(!d.product) continue;
    const id=d.product.id;
    const before=available.get(id);
    row.available=Number.isFinite(before)?Number(Math.max(0,before).toFixed(9)):0;
    row.short=!Number.isFinite(before) || before+1e-9<qtyInBase(d);
    available.set(id,before-qtyInBase(d));
  }
  return rows;
}

export function voiceBillItems(rows) {
  if(!rows.length || rows.some(r=>!r.draft || r.short)) return [];
  return rows.map(({draft:d})=>({
    id:crypto.randomUUID(),productId:d.product?.id??null,name:d.name,
    quantity:Number(d.quantity),unit:d.unit,rate:Number(d.rate),rateUnit:d.base,
    rawAmount:qtyInBase(d)*Number(d.rate),amount:previewAmount(d),
    stockQuantity:d.product ? qtyInBase(d):0,
    costPrice:d.product ? Number(d.product.costPrice):null
  }));
}
