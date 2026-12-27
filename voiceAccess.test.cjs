const test=require("node:test");
const assert=require("node:assert/strict");
const createApp=require("./server.js");
const env={SARVAM_API_KEY:"t",SUPABASE_URL:"https://x.supabase.co",SUPABASE_PUBLISHABLE_KEY:"k",VOICE_OWNER_ID:"owner",FRONTEND_ORIGIN:"https://app.example"};
const mock=async(url,o)=>String(url).includes("/auth/")
 ?{ok:true,json:async()=>({id:o.headers.Authorization.slice(7)})}
 :{ok:true,json:async()=>({audios:["UklGAAAA"]})};
async function open(t,extra){
 const server=createApp({...env,...extra},mock).listen(0,"127.0.0.1");
 t.after(()=>server.close());
 await new Promise(r=>server.once("listening",r));
 return (user,path="bill-speech")=>fetch(`http://127.0.0.1:${server.address().port}/api/${path}`,{method:"POST",
  headers:{Origin:env.FRONTEND_ORIGIN,Authorization:"Bearer "+user,"Content-Type":"application/json"},
  body:JSON.stringify({lang:"en",prompt:"menu",menu:{kind:"hello"}})}).then(r=>r.status);
}
test("without the setting only the owner gets voice",async t=>{
 const post=await open(t,{});
 assert.equal(await post("owner"),200);
 assert.equal(await post("newuser"),403);
});
test("with the setting new users get voice, limited per day; scanner stays owner-only",async t=>{
 const post=await open(t,{VOICE_ALLOW_ALL:"1",VOICE_DAILY_LIMIT:"2"});
 assert.equal(await post("newuser","scan-list"),403);
 assert.equal(await post("newuser"),200);
 assert.equal(await post("newuser"),200);
 assert.equal(await post("newuser"),429);
 assert.equal(await post("another"),200);
 assert.equal(await post("owner"),200);
});
