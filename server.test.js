const test = require("node:test");
const assert = require("node:assert/strict");
const create = require("./server");
const origin = "https://example.org";
const env = {FRONTEND_ORIGIN:origin, SARVAM_API_KEY:"mock",
 SUPABASE_URL:"https://demo.supabase.co",SUPABASE_PUBLISHABLE_KEY:"demo",VOICE_OWNER_ID:"owner"};
async function setup(t,config=env,local=false) {
  const calls=[];
  const mock = async (url,options)=>{
    calls.push(String(url));
    if(String(url)==="https://demo.supabase.co/auth/v1/user"){
      const id=options.headers.Authorization.split(" ")[1];
      if(id==="bad")return new Response(null,{status:401});
      return Response.json({id});
    }
    assert.equal(String(url),"https://api.sarvam.ai/speech-to-text");
    assert.equal(options.headers["api-subscription-key"],"mock");
    assert.equal(options.body.get("model"),"saaras:v4");
    return Response.json({transcript:"100 grams sugar"});
  };
  const server=create(config,mock,local).listen(0,"127.0.0.1");
  await require("node:events").once(server,"listening");
  t.after(()=>{server.closeAllConnections();server.close()});
  const base="http://127.0.0.1:"+server.address().port;
  const post=(id,source=origin,type="audio/webm;codecs=opus",body="demo")=>
    fetch(base+"/api/transcribe",{method:"POST",headers:{
      ...(id?{Authorization:"Bearer "+id}:{}),...(source?{Origin:source}:{}),"Content-Type":type},body});
  return {base,post,calls};
}
test("health and CORS",async t=>{
 const {base,post}=await setup(t);
 assert.equal(await (await fetch(base)).text(),"Welcome to BoloBill AI!");
 assert.deepEqual(await (await fetch(base+"/health")).json(),{ok:true});
 assert.equal((await fetch(base+"/api/transcribe",{method:"OPTIONS",headers:{Origin:origin}})).status,204);
 assert.equal((await post("owner","https://elsewhere.example")).status,403);
});
test("reject missing, invalid and non-owner tokens before spending credits",async t=>{
 const {post,calls}=await setup(t);
 assert.equal((await post(null,null)).status,401);
 assert.equal((await post("bad")).status,401);
 assert.equal((await post("other")).status,403);
 assert.equal(calls.some(x=>x.includes("sarvam")),false);
});
test("missing configuration fails closed",async t=>{
 const {post,calls}=await setup(t,{});
 assert.equal((await post("owner",null)).status,503);
 assert.equal(calls.length,0);
});
test("format, size, empty audio and successful mock",async t=>{
 const {post}=await setup(t);
 assert.equal((await post("owner",origin,"text/plain")).status,415);
 assert.equal((await post("owner",origin,"audio/mp4","")).status,400);
 assert.equal((await post("owner",origin,"audio/ogg",Buffer.alloc(5242881))).status,413);
 assert.deepEqual(await (await post("owner")).json(),{transcript:"100 grams sugar"});
});
test("owner quota",async t=>{
 const {post}=await setup(t);
 for(let i=0;i<10;i++) assert.equal((await post("owner")).status,200);
 assert.equal((await post("owner")).status,429);
});
test("global quota",async t=>{
 const {post}=await setup(t);
 for(let i=0;i<60;i++)assert.equal((await post()).status,401);
 assert.equal((await post()).status,429);
});
test("local development restricted to local frontend and disabled on Render",async t=>{
 assert.throws(()=>create({RENDER:"true"},fetch,true));
 const {post}=await setup(t,env,true);
 assert.equal((await post(null,null)).status,403);
 assert.equal((await post(null,"http://localhost:5173")).status,200);
});
