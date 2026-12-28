import test from "node:test";
import assert from "node:assert/strict";
import {dialogue} from "./storeDialogue.mjs";
const now=Date.now(),data={id:"a",bills:[{total:120,date:now},{total:70,date:now-86400000},{shopId:"b",total:400,date:now}]};
test("Telugu follow ups and repeat",async()=>{
 const ask=dialogue();
 for(const [q,n] of [["ఈరోజు ఎంత అమ్మాం?",12000],["మరి నిన్న?",7000],["తేడా ఎంత?",5000],["మళ్లీ చెప్పు",5000]])assert.equal((await ask(q,data,true,null,true,now)).speech.n,n);
});
test("silence, repeats and stopping",async()=>{
 const ask=dialogue();
 for(const q of ["","um","సరే"])assert.equal(await ask(q,data,true,null,true),null);
 assert.equal((await ask("today sales",data,false,null,true)).speech.kind,"sales");
 assert.equal(await ask("today sales",data,false,null,true),null);
 assert.ok((await ask("ఆపు",data,true)).stop);
});
test("unrelated and unsupported speech",async()=>{
 const ask=dialogue();
 for(const q of ["movie news","cricket score","నిన్న లాభం","weather","delete bills"])assert.equal((await ask(q,data,false)).speech.kind,"shopOnly");
 assert.equal((await ask("monthly sales",data,false)).speech.kind,"unsupportedShop");
 assert.equal((await ask("ఎంత వచ్చింది",data,true)).speech.kind,"clarifyShop");
});
test("classifier can select only a supported question",async()=>{
 const ask=dialogue();
 assert.equal((await ask("how was trade",data,false,async()=>"sales")).speech.n,12000);
 assert.equal((await ask("tell me more",data,false,async()=>"new bill")).speech.kind,"shopOnly");
 let sent=false;
 await ask("Ravi history",data,false,async()=>{sent=true;});
 assert.equal(sent,false);
});
