"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {createGuestAccess}=require("./guestAccess.cjs");
const origin="https://guest.test",env={GUEST_VOICE_ENABLED:"1",SARVAM_API_KEY:"mock"};
test("guest access is disabled unless explicitly enabled",()=>{
 const gate=createGuestAccess({SARVAM_API_KEY:"mock"});
 assert.equal(gate.issue(origin).status,503);
 assert.equal(gate.authorize("Bearer bbg_"+"a".repeat(64),"/api/transcribe",origin).status,503);
 assert.equal(gate.authorize("Bearer owner-jwt","/api/transcribe",origin),null);
});
test("guest session is limited to voice endpoints and original allowed origin",()=>{
 const gate=createGuestAccess(env),s=gate.issue(origin),auth="Bearer "+s.token;
 assert.equal(s.status,200);
 assert.equal(gate.authorize(auth,"/api/transcribe/ticket",origin).status,200);
 assert.equal(gate.authorize(auth,"/api/bill-speech",origin).status,200);
 for(const path of ["/api/scan-list","/api/voice-owner","/api/voice/bills","/api/whatsapp/receipt","/api/transcribe/menu"])
  assert.equal(gate.authorize(auth,path,origin).status,403);
 assert.equal(gate.authorize(auth,"/api/transcribe","https://other.test").status,403);
 assert.equal(gate.authorize(auth,"/api/transcribe",undefined).status,403);
 assert.equal(gate.authorize("Bearer bbg_invalid","/api/transcribe",origin).status,401);
});
test("guest request and session limits, no automatic renewal",()=>{
 let now=Date.UTC(2026,11,28,1);
 const gate=createGuestAccess({...env,GUEST_SESSIONS_DAILY:"2",GUEST_REQUESTS_PER_SESSION:"2",GUEST_REQUESTS_DAILY:"3"},()=>now);
 const a=gate.issue(origin),b=gate.issue(origin);
 assert.equal(gate.issue(origin).status,429);
 const use=s=>gate.authorize("Bearer "+s.token,"/api/transcribe",origin).status;
 assert.equal(use(a),200);assert.equal(use(a),200);assert.equal(use(a),429);
 assert.equal(use(b),200);assert.equal(use(b),429);
 now+=16*60*1000;assert.equal(use(a),401);assert.equal(gate.issue(origin).status,429);
 now+=86400000;assert.equal(gate.issue(origin).status,200);
});
