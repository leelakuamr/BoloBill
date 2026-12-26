  // Run in frontend with Node 20+. This file is never imported into React.
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {setTimeout as sleep} from 'node:timers/promises';
const dir=fileURLToPath(new URL('./src/locales/',import.meta.url));
const read=lang=>JSON.parse(fs.readFileSync(dir+lang+'.json','utf8'));
const keys=Object.keys(read('en'));
const codes=['hi','ta','kn','ml','mr','bn','gu','pa','or','te'];
const choice=process.argv[2] || '--check';
if (!['--check','all',...codes].includes(choice)) throw Error('Use --check, all or a language code.');
const languages=codes.includes(choice)?[choice]:codes;
const key=process.env.SARVAM_API_KEY;
const ranges={hi:/[ऀ-ॿ]/,mr:/[ऀ-ॿ]/,ta:/[஀-௿]/,kn:/[ಀ-೿]/,ml:/[ഀ-ൿ]/,bn:/[ঀ-৿]/,pa:/[਀-੿]/,gu:/[઀-૿]/,or:/[଀-୿]/,te:/[ఀ-౿]/};
const pending=(d)=>keys.filter(k=>!d[k]?.trim());
let calls=0;
async function request(input,lang){
  for(let n=0;n<5;n++){
    await sleep(350);
    const response=await fetch('https://api.sarvam.ai/translate',{
      method:'POST',headers:{'Content-Type':'application/json','api-subscription-key':key},
      body:JSON.stringify({input,source_language_code:'en-IN',target_language_code:(lang==='or'?'od':lang)+'-IN',model:'sarvam-translate:v1'}),
      signal:AbortSignal.timeout(60000)
    });
    calls++;
    if(response.status===429||response.status>=500){await sleep(2000*2**n);continue;}
    if(!response.ok)throw Error('Sarvam HTTP '+response.status+'. Check key, access and credits.');
    return (await response.json()).translated_text?.trim() || '';
  }
  throw Error('Rate limit or server unavailable. Retry later.');
}
function valid(k,v,lang){
  return !!v && ranges[lang].test(v) && !/[{}]/.test(v) &&
    (k.match(/[0-9]+/g)||[]).join() === (v.match(/[0-9]+/g)||[]).join() &&
    (!k.includes('₹') || v.includes('₹'));
}
async function fill(batch,lang,d){
  const single=batch.length===1;
  const input=single?batch[0]:batch.map((k,i)=>'['+(i+1)+'] '+k).join('\n');
  const output=await request(input,lang);
  if(single){if(valid(input,output,lang))d[input]=output;else console.log('Review manually:',lang,input);return;}
  const lines=output.split(/\r?\n/).filter(s=>s.trim()).map(s=>s.trim().match(/^\[(\d+)\]\s*(.+)$/));
  if(lines.length!==batch.length||lines.some((m,i)=>!m||Number(m[1])!==i+1)){
    for(const k of batch)await fill([k],lang,d);
    return;
  }
  for(const [i,k] of batch.entries()){
    const v=lines[i][2].trim();
    if(valid(k,v,lang))d[k]=v;else await fill([k],lang,d);
  }
}
for(const lang of languages){
  const d=read(lang), missing=pending(d);
  console.log(lang, keys.length-missing.length+'/'+keys.length,'present,',missing.length,'missing,',missing.join('').length,'source characters');
  if(!missing.length||choice==='--check')continue;
  if(!key)throw Error('Run translate.ps1 in PowerShell to enter your key privately.');
  const path=dir+lang+'.json';
  for(let i=0;i<missing.length;i+=20){
    const batch=missing.slice(i,i+20);
    try{await fill(batch,lang,d);}
    finally{
      fs.writeFileSync(path+'.tmp',JSON.stringify(d,null,2)+'\n');
      fs.renameSync(path+'.tmp',path);
    }
    console.log(lang,pending(d).length,'left.',calls,'API requests so far.');
  }
  if(pending(d).length){console.warn('Check these labels:',pending(d));process.exitCode=2;}
}
