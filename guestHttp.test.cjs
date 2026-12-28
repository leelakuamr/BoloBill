"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const createApp=require("./server.js");
const origin="https://guest.test";
test("guest HTTP access: enable, issue and transcribe without Supabase; reject privileged routes",async t=>{
 let calls=[];
 const mock=async(url,options)=>{
  calls.push(String(url));
  assert.equal(String(url),"https://api.sarvam.ai/speech-to-text");
  return Response.json({transcript:"1 kg sugar"});
 };
 const server=createApp({FRONTEND_ORIGIN:origin,GUEST_VOICE_ENABLED:"1",SARVAM_API_KEY:"mock"},mock).listen(0,"127.0.0.1");
 await new Promise(resolve=>server.once("listening",resolve));t.after(()=>server.close());
 const base="http://127.0.0.1:"+server.address().port;
 const post=(path,body,headers)=>fetch(base+path,{method:"POST",body,headers});
 let r=await post("/api/guest/session",null,{Origin:"https://bad.test"});
 assert.equal(r.status,403);
 r=await post("/api/guest/session",null,{Origin:origin});
 assert.equal(r.status,200);
 const {token}=await r.json();
 const headers={Origin:origin,Authorization:"Bearer "+token,"Content-Type":"audio/webm"};
 r=await post("/api/transcribe","fake-audio",headers);assert.equal(r.status,200);
 assert.deepEqual(await r.json(),{transcript:"1 kg sugar"});assert.equal(calls.length,1);
 for(const path of ["/api/scan-list","/api/voice-owner","/api/whatsapp/receipt","/api/transcribe/menu"]){
  r=await post(path,"{}",{...headers,"Content-Type":"application/json"});assert.equal(r.status,403,path);
 }
 assert.equal(calls.length,1);
});
