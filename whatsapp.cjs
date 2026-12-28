"use strict";
const uuid=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
module.exports=(env,request)=>async(req,res)=>{
 const {WA_MODE:mode,WA_TOKEN:token,WA_PHONE_ID:phone,WA_VERSION:version,
  WA_TEMPLATE:name,WA_LANGUAGE:code,WA_OWNER_ID=env.VOICE_OWNER_ID,SUPABASE_URL:url,SUPABASE_PUBLISHABLE_KEY:key}=env;
 const {shopId,billId,mobile,consent}=req.body||{};
 const Authorization=req.get("Authorization")||"";
 const reply=status=>res.json({status});
 if(!/^Bearer [^\s]+$/i.test(Authorization))return res.sendStatus(401);
 if(!uuid.test(shopId)||!uuid.test(billId)||consent!==true||typeof mobile!=="string"||!(/^[6-9]\d{9}$/).test(mobile))return res.sendStatus(400);
 if(!["test","live"].includes(mode)||!token||!/^\d+$/.test(phone||"")||!/^v\d+\.\d+$/.test(version||"")||
  !/^[a-z0-9_]+$/.test(name||"")||!/^\w{2,8}$/.test(code||"")||!key||!WA_OWNER_ID||
  !/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(url||""))return reply("disabled");
 if(mode==="test"&&mobile!==env.WA_TEST_MOBILE)return reply("test_only");
 const options={headers:{apikey:key,Authorization,"Content-Type":"application/json"},redirect:"error"};
 let attempted=false;
 try{
  const auth=await request(new URL("/auth/v1/user",url),{...options,signal:AbortSignal.timeout(6000)});
  if(!auth.ok)return res.sendStatus(401);
  const user=await auth.json();
  if(!user.id||user.is_anonymous||user.id!==WA_OWNER_ID)return reply("owner_only");
  const data=await request(new URL("/rest/v1/rpc/bb_wa_claim",url),{...options,method:"POST",
   signal:AbortSignal.timeout(8000),body:JSON.stringify({p_shop:shopId,p_bill:billId,p_consent:true,p_expected_mobile:mobile})});
  if(!data.ok)return reply("not_sent");
  const b=await data.json();
  if(b.duplicate)return reply("duplicate");
  if(b.mobile!==mobile||!Number.isFinite(b.total)||b.total<0)return reply("not_sent");
  const values=[String(b.shop).replace(/\s+/g," ").trim().slice(0,80),billId.slice(0,12).toUpperCase(),b.total.toFixed(2),
   String(b.payment).toUpperCase(),Number.isInteger(b.stars)?String(b.stars):"N/A",b.unlocked===true?"Yes":"No"];
  const body={messaging_product:"whatsapp",to:"91"+mobile,type:"template",
    template:{name,language:{code},components:[{type:"body",parameters:values.map(text=>({type:"text",text}))}]}};
  attempted=true;
  const result=await request("https://graph.facebook.com/"+version+"/"+phone+"/messages",{
    method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
    body:JSON.stringify(body),redirect:"error",signal:AbortSignal.timeout(12000)});
  if(!result.ok)return reply(result.status>=500?"unknown":"rejected");
  return reply((await result.json()).messages?.[0]?.id?"accepted":"unknown");
 }catch{return reply(attempted?"unknown":"not_sent");}
};
