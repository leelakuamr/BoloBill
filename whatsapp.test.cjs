const test=require('node:test');
const assert=require('node:assert/strict');
const handler=require('./whatsapp.cjs');
const mobile="9876543210",billId=crypto.randomUUID(),shopId=crypto.randomUUID();
const config={WA_OWNER_ID:'owner',WA_TOKEN:'fake',WA_MODE:'test',WA_PHONE_ID:'123',WA_VERSION:'v27.0',WA_TEMPLATE:'receipt',WA_LANGUAGE:'en_US',SUPABASE_URL:'https://example.supabase.co',SUPABASE_PUBLISHABLE_KEY:'public',WA_TEST_MOBILE:mobile};
async function run({env={},input={},owner='owner',duplicate=false,fail=false}={}){
 let sent,out;
 const request=async(url,options)=>{
  if(String(url).includes('/auth/'))return Response.json({id:owner});
  if(String(url).includes('/rpc/'))return Response.json({duplicate,mobile,total:160,shop:'BB',payment:"Cash",stars:3});
  sent=JSON.parse(options.body);
  if(fail)throw Error("timeout");
  return Response.json({messages:[{id:"mock"}]});
 };
 await handler({...config,...env},request)({body:{mobile,shopId,billId,consent:true,...input},get:()=>"Bearer mock"},{json:v=>out=v.status,sendStatus:n=>out=n});
 return {sent,out};
}
test("Receipt uses saved values, ignores client price and recipient override",async()=>{
 const {sent,out}=await run({input:{total:1,to:"911234567890"}});
 assert.equal(out,"accepted");assert.equal(sent.to,"91"+mobile);
 assert.deepEqual(sent.template.components[0].parameters.map(i=>i.text),['BB',billId.slice(0,12).toUpperCase(),'160.00','CASH','3','No']);
});
for(const [title,options,expected] of [
 ["No consent",{input:{consent:false}},400],["Test recipient mismatch",{input:{mobile:'9123456789'}},'test_only'],
 ["Missing token",{env:{WA_TOKEN:""}},"disabled"],["Wrong owner",{owner:"other"},"owner_only"],
 ["Duplicate suppressed",{duplicate:true},"duplicate"]
])test(title,async()=>assert.deepEqual(await run(options),{sent:undefined,out:expected}));
test("Timeout does not claim delivery",async()=>assert.equal((await run({fail:true})).out,"unknown"));
