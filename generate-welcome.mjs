// Run once on the developer's PC before building/deploying the frontend.
// The Sarvam key never leaves this Node process except to Sarvam's API.
import {existsSync,mkdirSync,readFileSync,writeFileSync,renameSync,unlinkSync} from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {createRequire} from "node:module";
import {welcomeClips} from "./frontend/src/welcomeCopy.mjs";
const {restBody,modelV4}=createRequire(import.meta.url)("./ttsProfile.cjs");
const root=path.dirname(fileURLToPath(import.meta.url));
const isMp3=buf=>buf.length>200&&(buf.subarray(0,3).toString()==="ID3"||(buf[0]===0xff&&(buf[1]&0xe0)===0xe0));
export async function generateWelcome({apiKey,dir,request=fetch,force=false,log=console.log}){
 if(!apiKey)throw Error("SARVAM_API_KEY is missing. Add it to the existing backend .env locally, then rerun.");
 mkdirSync(dir,{recursive:true});
 const generated=[];
 for(const {file,lang,text} of welcomeClips){
  const out=path.join(dir,file+".mp3");
  if(!force&&existsSync(out)&&isMp3(readFileSync(out))){log("Already available: "+file);continue;}
  const r=await request("https://api.sarvam.ai/text-to-speech",{
   method:"POST",redirect:"error",signal:AbortSignal.timeout(45000),
   headers:{"api-subscription-key":apiKey,"Content-Type":"application/json"},
   body:JSON.stringify(restBody({BOLO_TTS_MODEL:modelV4},lang,"ishita",text,"mp3"))
  });
  if(!r.ok)throw Error("Sarvam returned HTTP "+r.status+" for "+file+". Rerun after fixing access/quota; existing clips are preserved.");
  const audio=(await r.json()).audios?.[0];
  if(typeof audio!=="string")throw Error("Missing audio for "+file);
  const bytes=Buffer.from(audio,"base64");if(!isMp3(bytes))throw Error("Unexpected audio format for "+file);
  const temp=out+".tmp";
  try{writeFileSync(temp,bytes);renameSync(temp,out);}finally{if(existsSync(temp))unlinkSync(temp);}
  generated.push(file);log("Generated: "+file+".mp3");
 }
 return generated;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{
  if(existsSync(path.join(root,".env")))process.loadEnvFile(path.join(root,".env"));
  await generateWelcome({apiKey:process.env.SARVAM_API_KEY,dir:path.join(root,"frontend","public","welcome"),force:process.argv.includes("--force")});
  console.log("Welcome audio ready. Add frontend/public/welcome to Git. No API key was written.");
 }catch(e){console.error(e.message);process.exitCode=1;}
}
