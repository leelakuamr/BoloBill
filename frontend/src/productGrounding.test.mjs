import test from "node:test";
import assert from "node:assert/strict";
import {agent} from "./assistant.mjs";
import {freshTurn} from "./cartTurns.mjs";
import {groundedIntent,transcriptEvidence} from "./intentAgent.mjs";
const p=[{id:"s",name:"Sugar",teluguName:"చక్కెర",unit:"kg",stock:96,retailPrice:65},{id:"d",name:"Toor Dal",teluguName:"కందిపప్పు",unit:"kg",stock:20,retailPrice:145},{id:"t",name:"Tea Powder",teluguName:"టీ పొడి",unit:"kg",stock:10,retailPrice:260}];
const cloud={products:p,bills:[{date:new Date().toISOString(),total:130,payment:"Cash",items:[{name:"Sugar",amount:130}]}],customers:[],payments:[],loyalty:[]};
const decide=(text,g,state=freshTurn(),products=p)=>groundedIntent(g,state,products,products,"retail","te",cloud,text,agent(state,text,products,"retail","te",cloud));
test("actual failure: absent karam must never add Toor Dal or Tea Powder",()=>{
 for(const i of [1,2]){
  const s=decide("టూ కేజీస్ కారం",{action:"add",items:[[i,2,"kg"]]});
  assert.equal(s.prompt,"productUnavailable");assert.equal(s.cart.length,0);
 }
});
test("absent karam with old focus cannot reuse the focus",()=>{
 const before=agent(freshTurn(),"one kg sugar",p,"retail","te",cloud);
 const s=decide("two kgs kaaram",{action:"add",items:[[0,2,"kg"]]},before);
 assert.equal(s.prompt,"productUnavailable");assert.deepEqual(s.cart,before.cart);
});
test("correct local parsing cannot be overwritten by a wrong model product or quantity",()=>{
 const s=decide("one kg sugar",{action:"add",items:[[1,2,"kg"]]});
 assert.equal(s.cart[0].productId,"s");assert.equal(s.cart[0].quantity,1);
 const price=decide("price of sugar",{action:"add",items:[[1,2,"kg"]]});
 assert.equal(price.prompt,"rate");assert.equal(price.cart.length,0);
});
test("chilli powder alias works if actually catalogued",()=>{
 const products=[...p,{id:"c",name:"Chilli Powder",unit:"kg",stock:4,retailPrice:300}];
 const s=decide("టూ కేజీస్ కారం",{action:"add",items:[[1,2,"kg"]]},freshTurn(),products);
 assert.equal(s.cart[0].productId,"c");assert.equal(s.cart[0].quantity,2);
});
test("semantic model cannot invent quantity when local text is unfamiliar",()=>{
 const s=groundedIntent({action:"add",items:[[0,99,"kg"]]},freshTurn(),p,p,"retail","te",cloud,"could you kindly put two kg of sugar on my running grocery bill",{cart:[],prompt:"unknown"});
 assert.equal(s.prompt,"clarifyQuantity");assert.equal(s.cart.length,0);
 const ok=groundedIntent({action:"add",items:[[0,2,"kg"]]},freshTurn(),p,p,"retail","te",cloud,"could you kindly put two kg of sugar on my running grocery bill",{cart:[],prompt:"unknown"});
 assert.equal(ok.cart[0].quantity,2);
});
test("unknown product does not become a different product price",()=>{
 const s=decide("how much is one kg kaaram",{action:"price",product:1,quantity:1,unit:"kg"});assert.equal(s.prompt,"productUnavailable");assert.equal(s.cart.length,0);
});
test("fallback with explicit context may use the previously named product",()=>{
 const before=agent(freshTurn(),"sugar stock",p,"retail","te",cloud);
 const s=groundedIntent({action:"add",items:[[0,2,"kg"]]},before,p,p,"retail","te",cloud,"add two kg of it",{cart:[],prompt:"unknown"});
 assert.equal(s.cart[0].productId,"s");
});
test("business metrics come from actual supplied records",()=>{
 for(const [question,value] of [["weekly sales",130],["total sales",130],["average bill",130],["cash sales",130],["stock value",11740]]){
  assert.equal(agent(freshTurn(),question,p,"retail","te",cloud).metric.value,value);
 }
 const top=agent(freshTurn(),"top selling product",p,"retail","te",cloud);assert.equal(top.metric.name,"Sugar");assert.equal(top.metric.value,130);
});
