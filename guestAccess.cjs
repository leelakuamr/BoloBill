"use strict";
const {randomBytes}=require("node:crypto");
const routes=new Set(["/api/transcribe","/api/transcribe/ticket","/api/transcribe/assist","/api/bill-speech"]);
const bearer=/^Bearer (bbg_[a-f0-9]{64})$/;
function cap(value,fallback,max){const n=Number(value);return Number.isSafeInteger(n)&&n>0?Math.min(n,max):fallback;}
function createGuestAccess(env,now=Date.now){
 const sessions=new Map();
 let day="",issued=0,used=0;
 const enabled=()=>env.GUEST_VOICE_ENABLED==="1"&&!!env.SARVAM_API_KEY;
 const ttl=15*60*1000;
 function prune(){
  const clock=now(),current=new Date(clock).toISOString().slice(0,10);
  // Rotate UTC daily budget, and remove expired in-memory sessions.
  if(day!==current){day=current;issued=0;used=0;}
  for(const [token,s] of sessions)if(s.expires<=clock)sessions.delete(token);
  return clock;
 }
 function issue(origin){
  if(!enabled())return {status:503};
  if(!origin)return {status:403};
  const clock=prune();
  if(issued>=cap(env.GUEST_SESSIONS_DAILY,30,1000)||used>=cap(env.GUEST_REQUESTS_DAILY,300,10000))return {status:429};
  const token="bbg_"+randomBytes(32).toString("hex"),expires=clock+ttl;
  sessions.set(token,{origin,expires,used:0});issued++;
  return {status:200,token,expires};
 }
 function authorize(auth,path,origin){
  // Any credential claiming to be a guest must never fall through to owner auth.
  if(!/^Bearer bbg_/i.test(auth))return null;
  const token=bearer.exec(auth)?.[1];
  if(!token)return {status:401};
  if(!enabled())return {status:503};
  prune();
  const session=sessions.get(token);
  if(!session)return {status:401};
  if(!origin||session.origin!==origin||!routes.has(path))return {status:403};
  if(session.used>=cap(env.GUEST_REQUESTS_PER_SESSION,20,100)||used>=cap(env.GUEST_REQUESTS_DAILY,300,10000))return {status:429};
  session.used++;used++;
  return {status:200,user:"guest:"+token.slice(4)};
 }
 return {issue,authorize};
}
module.exports={createGuestAccess};
