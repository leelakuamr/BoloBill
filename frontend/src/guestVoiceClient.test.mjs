import test from "node:test";
import assert from "node:assert/strict";
import {guestVoiceClient} from "./guestVoiceClient.mjs";
const token="bbg_"+"a".repeat(64);
test("guest client obtains one isolated credential and never calls privileged routes",async()=>{
 let now=1000,issued=0,calls=[];
 const send=async(url,req)=>{
  calls.push([url.pathname,req.headers?.Authorization]);
  if(url.pathname==="/api/guest/session"){issued++;return Response.json({token,expires:2000});}
  return Response.json({ok:true});
 };
 const req=guestVoiceClient("https://backend.test",send,()=>now);
 await Promise.all([req("transcribe/ticket","{}","application/json"),req("bill-speech","{}","application/json")]);
 assert.equal(issued,1);
 assert.equal(calls[0][1],undefined);assert.ok(calls.slice(1).every(c=>c[1]==="Bearer "+token));
 for(const route of ["scan-list","voice-owner","whatsapp/receipt","transcribe/menu"])await assert.rejects(req(route,"{}","application/json"));
 assert.equal(calls.length,3);
 now=3000;await assert.rejects(req("bill-speech","{}","application/json"),/expired/);
});
test("guest voice may be disabled without exposing owner credentials",async()=>{
 const req=guestVoiceClient("https://backend.test",async()=>new Response("",{status:503}));
 await assert.rejects(req("transcribe","x","audio/webm"),/manual billing/);
});
