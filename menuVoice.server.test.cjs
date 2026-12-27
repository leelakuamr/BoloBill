const test=require("node:test");
const assert=require("node:assert/strict");
const {compose}=require("./menuSpeech.cjs");
const assist=require("./menuAssist.cjs");
const createApp=require("./server.js");

test("speech uses supplied shop figures and rejects free text",()=>{
 const r=compose("te",{kind:"confirm",lines:[{name:"Coffee",qty:2}],total:40,payment:"Cash"});
 assert.match(r.text,/2 Coffee/);assert.match(r.text,/40/);
 assert.equal(compose("ta",{kind:"hello"}).lang,"en");
 assert.equal(compose("en",{kind:"anything"}),null);
 assert.equal(compose("en",{kind:"price",lines:[{name:"<script>",price:1}]}),null);
});
test("assist accepts only catalogue indices and safe actions",()=>{
 assert.equal(assist.validate({action:"save"},3),null);
 assert.equal(assist.validate({action:"add",items:[[3,1]]},3),null);
 assert.deepEqual(assist.validate({action:"add",items:[[0,2,999]],price:1},3),{action:"add",items:[[0,2]]});
});
test("new routes work over HTTP with a mocked Sarvam",async t=>{
 const mock=async url=>({ok:true,json:async()=>url.includes("chat")?{choices:[{message:{content:'{"action":"add","items":[[0,2]]}'}}]}:{audios:["UklGAAAA"]}});
 const server=createApp({SARVAM_API_KEY:"test"},mock,true).listen(0,"127.0.0.1");
 t.after(()=>server.close());
 await new Promise(r=>server.once("listening",r));
 const post=(path,body,origin="http://localhost:5173")=>fetch(`http://127.0.0.1:${server.address().port}/api/${path}`,{method:"POST",headers:{Origin:origin,"Content-Type":"application/json"},body:JSON.stringify(body)});
 const ai=await post("transcribe/menu",{text:"do coffee",business:"cafe",names:["Coffee"],cart:[]});
 assert.deepEqual(await ai.json(),{action:"add",items:[[0,2]]});
 const voice=await post("bill-speech",{lang:"en",prompt:"menu",menu:{kind:"hello"}});
 assert.equal(voice.status,200);assert.equal(voice.headers.get("x-bolo-turn"),"1");
 assert.equal((await post("transcribe/menu",{},"https://evil.example")).status,403);
});
