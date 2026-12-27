"use strict";
const {randomUUID,timingSafeEqual}=require("node:crypto");
const express=require("express");
const uuid=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
function check(ok,message,status=422){ if(!ok)throw Object.assign(Error(message),{client:status}); }
function field(body,key,max=100,optional=false){
 const x=body[key]??(optional?"":null);
 check(typeof x==="string"&&x.length<=max&&(optional||x.trim())&&!/[\x00-\x1f]/.test(x),"Check "+key);
 return x.trim();
}
const phone=(b,opt=false)=>{
 const n=field(b,"customer_phone",16,opt);
 check((!n&&opt)||/^[6-9]\d{9}$/.test(n),"Use a 10-digit Indian mobile number");return n;
};
function money(b,key){
 const s=field(b,key,16);
 check(/^\d{1,10}(?:\.\d{1,2})?$/.test(s),"Check "+key);return Number(s);
}
const units={kg:[0,1000],g:[0,1],L:[1,1000],ml:[1,1],piece:[2,1],dozen:[2,12],packet:[3,1]};
const unitNames={l:"L",litre:"L",liter:"L",litres:"L",liters:"L",grams:"g",gram:"g",gm:"g",kilogram:"kg",kilograms:"kg",pieces:"piece",pcs:"piece",packets:"packet"};
const norm=s=>String(s||"").normalize("NFC").toLowerCase().trim().replace(/\s+/g," ");
function line(db,str){
 const m=str.trim().match(/^(\d{1,6}(?:\.\d{1,3})?)\s*([a-z]+)\s+(.+)$/i);
 check(m&&Number(m[1])>0,"Use quantity, unit and product, e.g. 200 g sugar");
 const u=norm(m[2]),unit=Object.hasOwn(unitNames,u)?unitNames[u]:u;
 const name=norm(m[3]);
 const found=db.products.filter(p=>!p.archived&&[p.name,p.teluguName,...String(p.aliases||"").split(/[,;|\n]/)].some(v=>norm(v)===name));
 check(found.length===1,"Product missing or ambiguous. Use exact catalog name.");
 const p=found[0],base=p.unit;
 check(Object.hasOwn(units,unit)&&Object.hasOwn(units,base)&&units[base][0]===units[unit][0],"Incompatible units");
 const quantity=Number(m[1]),rate=Number(p.retailPrice);
 check(Number.isFinite(rate)&&rate>0&&rate<1e10,"Check retail price");
 const milli=BigInt(Math.round(quantity*1000)),den=BigInt(units[base][1]);
 const nano=(milli*1000000n*BigInt(units[unit][1])+den/2n)/den;
 const cents=(nano*BigInt(Math.round(rate*100))+500000000n)/1000000000n;
 const amount=Number(cents/100n+(cents%100n>10n?1n:0n));
 check(Number.isSafeInteger(amount)&&Number.isSafeInteger(Number(nano)),"Quantity too large");
 return {id:randomUUID(),productId:p.id,name:p.name,quantity,unit,rate,rateUnit:base,amount,
  stockQuantity:Number(nano)/1e9,costPrice:Number(p.costPrice||0),rawAmount:Number(cents)/100};
}
function loyalty(db,n){
 const customer=db.customers.find(c=>c.mobile===n);
 check(!customer?.archived,"Customer archived");
 const record=db.loyalty.find(r=>r.mobile===n);
 const coupon=record?.coupons.find(c=>c.status==="Available");
 return {coupon,customer,stars:record?.stars||0};
}
function quote(db,b,n){
 const discount=money(b,"discount_amount");
 const parts=field(b,"items_text",1000).split(",");
 check(parts.length<=25,"Too many lines");
 const items=parts.map(x=>line(db,x));
 const used=new Map();
 for(const i of items){
   const qty=(used.get(i.productId)||0)+i.stockQuantity;used.set(i.productId,qty);
   check(qty<=Number(db.products.find(p=>p.id===i.productId).stock)+1e-10,"Insufficient stock");
 }
 const subtotal=items.reduce((v,i)=>v+i.amount,0);
 check(subtotal>0&&subtotal<1e10,"Check subtotal");
 const coupon=discount&&n?loyalty(db,n).coupon:null;
 check(!discount||(discount===100&&coupon&&subtotal>=2000),"No eligible discount. Check loyalty or use 0.");
 return {items,subtotal,rewardDiscount:discount,total:subtotal-discount,rewardCouponId:coupon?.id||null};
}
module.exports=function mount(app,env,request,limit){
 // Single-process owner sessions. Keep only a filtered snapshot, never a stored user JWT.
 const sessions=new Map();
 const trim=()=>{for(const [id,s] of sessions)if(s.expires<=Date.now())sessions.delete(id);};
 setInterval(trim,30000).unref();
 const route=fn=>async(req,res)=>{
   try{trim();check(req.body&&typeof req.body==="object"&&!Array.isArray(req.body),"JSON body required",400);
     res.json(await fn(req,req.body));}
   catch(e){res.status(e.client||503).json({error:e.client?e.message:"Service unavailable. Check Sales before retrying."});}
 };
 async function rpc(req,fn,body){
  const r=await request(new URL("/rest/v1/rpc/"+fn,env.SUPABASE_URL),{
    method:"POST",headers:{apikey:env.SUPABASE_PUBLISHABLE_KEY,Authorization:req.get("Authorization"),"Content-Type":"application/json"},
    body:JSON.stringify(body),redirect:"error",signal:AbortSignal.timeout(14000)});
  check(r.ok,"Database rejected request. Check Sales, stock and credit limit.",409);
  return r.json();
 }
 const configured=()=>typeof env.VOICE_TOOL_SECRET==="string"&&/^[a-zA-Z0-9_-]{40,200}$/.test(env.VOICE_TOOL_SECRET);
 app.post("/api/voice-owner",limit(100,()=>"owner"),express.json({limit:"1kb"}),route(async(req,b)=>{
   check(configured()&&env.VOICE_OWNER_ID&&env.SUPABASE_PUBLISHABLE_KEY&&/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(env.SUPABASE_URL),"Configure voice tools on server",503);
   const token=req.get("Authorization");
   check(/^Bearer \S+$/i.test(token||""),"Sign in",401);
   const action=b.action;
   if(action==="open"||action==="approve"){
     const r=await request(new URL("/auth/v1/user",env.SUPABASE_URL),{headers:{apikey:env.SUPABASE_PUBLISHABLE_KEY,Authorization:token},redirect:"error",signal:AbortSignal.timeout(6000)});
     check(r.ok,"Sign in again",401);
     const owner=await r.json();
     check(owner.id===env.VOICE_OWNER_ID&&!owner.is_anonymous,"Owner only",403);
     req.owner=owner.id;
   }
   const digest=require("node:crypto").createHash("sha256").update(token).digest("hex");
   if(action==="open"){
     check(uuid.test(b.shop),"Invalid shop");
     const data=await rpc(req,"bb_snapshot",{p_shop:b.shop});
     check(data&&Array.isArray(data.loyalty),"Shop access denied or SQL 003 missing",403);
     check(sessions.size<20,"Too many sessions",429);
     for(const s of sessions.values())check(s.shop!==b.shop||s.done,"Close previous session or wait 10 minutes",409);
     const id=randomUUID(),expires=Date.now()+600000;
     const {revision}=data;
     const products=data.products.map(({id,name,teluguName,aliases,retailPrice,unit,stock,costPrice,archived})=>({id,name,teluguName,aliases,retailPrice,unit,stock,costPrice,archived}));
     const customers=data.customers.map(({name,mobile,archived})=>({name,mobile,archived}));
     const loyalty=data.loyalty.map(({mobile,stars,coupons})=>({mobile,stars,coupons:coupons.filter(c=>c.status==="Available").map(({id,status})=>({id,status}))}));
     sessions.set(id,{id,shop:b.shop,expires,digest,db:{revision,products,customers,loyalty}});
     return {id,expires};
   }
   const s=sessions.get(b.id);
   check(s&&s.digest===digest,"Session expired or login changed",403);
   if(action==="close"){check(!s.busy,"Saving",409);sessions.delete(s.id);return {status:"closed"};}
   if(s.done)return s.done;
   if(action==="status")return s.pending?{status:"pending",bill:s.pending}:{status:"waiting"};
   check(action==="approve"&&s.pending&&b.bill_id===s.pending.id&&!s.busy,"No matching pending bill",409);
   s.busy=true;
   try{
     const bill=s.pending;
     const data=await rpc(req,"bb_snapshot",{p_shop:s.shop});
     const prior=data?.bills?.find(x=>x.id===bill.id);
     if(!prior){
       check(env.VOICE_TOOL_WRITES==="true"&&s.expires>Date.now(),"Session expired or writes disabled",403);
       check(data?.revision===s.db.revision,"Shop changed. Cancel and recalculate.",409);
       const revision=await rpc(req,"bb_apply",{p_shop:s.shop,p_revision:s.db.revision,p_action:"sale",p_payload:bill});
       check(Number(revision)===Number(s.db.revision)+1,"Verify Sales before retrying.",409);
     }
     s.done={status:"saved",bill_id:bill.id};s.db=null;s.pending=null;return s.done;
   }finally{s.busy=false;}
 }));
 app.use("/api/voice",limit(120,()=>"tools"),(req,res,next)=>{
   res.set("Cache-Control","no-store");
   const supplied=Buffer.from(req.get("Authorization")||"");
   const correct=Buffer.from("Bearer "+env.VOICE_TOOL_SECRET);
   if(!configured()||supplied.length!==correct.length||!timingSafeEqual(supplied,correct))return res.sendStatus(401);
   next();
 },express.json({limit:"6kb",inflate:false}));
 for(const name of ["products","totals","loyalty","bills"])app.post("/api/voice/"+name,route(async(req,b)=>{
   const s=sessions.get(req.get("X-Bolo-Session")),call=req.get("X-Interaction-Id");
   check(s&&/^[a-zA-Z0-9_.:-]{3,160}$/.test(call||"")&&(!s.call||s.call===call),"Start a private owner session",403);
   s.call=call;
   const db=s.db;
   if(s.done||s.pending){
     check(name==="bills"&&s.signature===signature(b),"One frozen bill per session",409);
     return s.done||{status:"pending_owner_approval"};
   }
   if(name==="products"){
     const quantity=field(b,"quantity",32);
     check(/^\d{1,6}(?:\.\d{1,3})?\s*[a-z]+$/i.test(quantity),"Check quantity and unit");
     const item=line(db,quantity+" "+field(b,"product_name"));
     const p=db.products.find(x=>x.id===item.productId);
     return {product_name:p.name,unit_price:item.rate,unit:p.unit==="L"?"litre":p.unit,stock:Number(p.stock)>=item.stockQuantity?"in stock":"out of stock"};
   }
   if(name==="loyalty"){
     s.quote=null;s.phone=null;
     const n=phone(b),l=loyalty(db,n);s.phone=n;
     return {customer:l.customer?.name||"Customer",stars:l.stars,reward_available:!!l.coupon,reward_value:l.coupon?100:0,minimum_purchase:2000};
   }
   if(name==="totals"){
     s.quote=null;
     const q=quote(db,b,s.phone);s.quote={text:b.items_text,q};
     return {status:"calculated",subtotal:q.subtotal,discount_amount:q.rewardDiscount,total:q.total};
   }
   check(env.VOICE_TOOL_WRITES==="true","Writes disabled",403);
   const n=phone(b,true),customer=field(b,"customer_name",80,true),payment=field(b,"payment_mode",12);
   check(["Cash","UPI","Card","Credit"].includes(payment),"Invalid payment");
   const saved=s.quote;
   check(saved&&saved.text===b.items_text,"Calculate again with identical items",409);
   const q=saved.q;
   check(q.total===money(b,"final_amount")&&q.rewardDiscount===money(b,"loyalty_discount"),"Incorrect amount. Recalculate.");
   if(n)loyalty(db,n);
   check(!q.rewardDiscount||(s.phone===n&&payment!=="Credit"),"Check coupon customer and payment");
   check(payment!=="Credit"||(n&&customer),"Credit needs name and phone");
   s.signature=signature(b);
   s.pending={...q,id:randomUUID(),visitId:randomUUID(),shopId:s.shop,businessType:"kirana",date:new Date().toISOString(),
     customer:customer||(n&&loyalty(db,n).customer?.name)||"Walk-in Customer",mobile:n,payment,paymentStatus:payment==="Credit"?"Unpaid":"Recorded"};
   return {status:"pending_owner_approval"};
 }));
 function signature(b){return JSON.stringify(["items_text","final_amount","payment_mode","customer_name","customer_phone","loyalty_discount"].map(k=>b[k]??""));}
};
