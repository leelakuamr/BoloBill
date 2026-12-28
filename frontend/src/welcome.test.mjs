import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {welcomeClips,welcomeLanguages,preferredWelcomeLanguage,shouldWelcome,rememberWelcome,welcomeKey} from "./welcomeCopy.mjs";
import {generateWelcome} from "../../generate-welcome.mjs";
const storage=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};};
test("first visit, default English, persist language and never auto-repeat",()=>{
 const s=storage();
 assert.equal(shouldWelcome(s,{}),true);
 assert.equal(preferredWelcomeLanguage(undefined),"en");
 assert.equal(rememberWelcome(s,"te"),"te");
 assert.equal(s.getItem("bolobill_language"),"te");
 assert.equal(s.getItem(welcomeKey),"1");
 assert.equal(shouldWelcome(s,{}),false);
 assert.equal(rememberWelcome(storage(),"xyz"),"en");
});
test("auth callbacks bypass onboarding; private storage failure doesn't block login",()=>{
 for(const loc of [{search:"?reset=1"},{hash:"#type=recovery"},{search:"?code=123"},{hash:"#access_token=x"},{search:"?error=bad"}])assert.equal(shouldWelcome(storage(),loc),false);
 assert.equal(shouldWelcome({getItem(){throw Error("denied")}},{}),false);
});
test("11 native-language welcomes plus English selection prompt",()=>{
 assert.equal(Object.keys(welcomeLanguages).length,11);
 assert.equal(welcomeClips.length,12);assert.equal(welcomeClips[0].file,"select");
 assert.equal(new Set(welcomeClips.map(c=>c.file)).size,12);
 for(const clip of welcomeClips)assert.ok(clip.text.length>20&&clip.text.length<2500);
});
test("generator creates all MP3s using v4; repeat does not spend credits",async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"bb-welcome-"));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const bytes=Buffer.concat([Buffer.from("ID3"),Buffer.alloc(300)]);
 let calls=0;
 const request=async(url,init)=>{
  calls++;assert.equal(url,"https://api.sarvam.ai/text-to-speech");
  assert.equal(init.headers["api-subscription-key"],"test-key");
  assert.equal(JSON.parse(init.body).model,"bulbul:v4-flash");
  assert.equal(JSON.parse(init.body).output_audio_codec,"mp3");
  return Response.json({audios:[bytes.toString("base64")]});
 };
 const opts={apiKey:"test-key",dir,request,log:()=>{}};
 assert.equal((await generateWelcome(opts)).length,12);assert.equal(calls,12);
 assert.equal(fs.readdirSync(dir).length,12);
 assert.equal((await generateWelcome(opts)).length,0);assert.equal(calls,12);
});
test("generator fails closed without a key, no invented audio on API error",async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"bb-welcome-error-"));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 await assert.rejects(generateWelcome({dir,log:()=>{}}),/SARVAM_API_KEY/);
 await assert.rejects(generateWelcome({apiKey:"test",dir,request:async()=>new Response("",{status:403}),log:()=>{}}),/HTTP 403/);
 assert.equal(fs.readdirSync(dir).length,0);
});
