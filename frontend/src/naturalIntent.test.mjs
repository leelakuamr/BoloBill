import test from "node:test";
import assert from "node:assert/strict";
import {agent} from "./assistant.mjs";
import {freshTurn,sumCart} from "./cartTurns.mjs";
import {intentRequest,applyIntent,additionSignature,shouldClarifyRepeat} from "./intentAgent.mjs";
const p=[{id:"s",name:"Sugar",teluguName:"చక్కెర",unit:"kg",stock:20,retailPrice:65},{id:"d",name:"Toor Dal",teluguName:"కందిపప్పు",unit:"kg",stock:20,retailPrice:145},{id:"o",name:"Oil",teluguName:"నూనె",unit:"L",stock:10,retailPrice:260}];
const c={products:p,bills:[],customers:[],payments:[],loyalty:[]};
const say=(s,t)=>agent(s,t,p,"retail","te",c);
const apply=(g,s)=>applyIntent(g,s,p,p,"retail","te",c);
test("actual stock and price phrases from live test",()=>{let s=say(freshTurn(),"షుగర్ కేజీ how much price");assert.equal(s.prompt,"rate");assert.equal(s.value,65);s=say(s,"how much stock in sugar");assert.equal(s.prompt,"inventory");assert.equal(s.report.rows[0].quantity,20);assert.equal(s.cart.length,0);});
test("actual mixed-language add with stock context",()=>{let s=say(freshTurn(),"కందిపప్పు స్టాక్ ఎంత ఉంది");s=say(s,"అర కేజీ ఆడ్ చేయి");assert.equal(s.cart[0].quantity,.5);assert.equal(s.cart[0].productId,"d");assert.equal(say(freshTurn(),"half kg కందిపప్పు in the bill list").cart[0].productId,"d");});
test("repeated final total is recognized and checkout is separate",()=>{let s=say(freshTurn(),"one kg sugar");assert.equal(say(s,"save bill").prompt,"final");s=say(s,"done done done done");assert.equal(s.prompt,"final");assert.equal(say(s,"save bill").prompt,"save");});
test("model intent uses verified shop price and matching product",()=>{const s=apply({action:"price",product:1,quantity:.5,unit:"kg"},freshTurn());assert.equal(s.value,72.5);assert.equal(s.cart.length,0);});
test("model add validates stock, units and real product",()=>{let s=apply({action:"add",items:[[1,0.5,"kg"]]},freshTurn());assert.equal(s.cart[0].productId,"d");assert.equal(s.cart[0].quantity,.5);assert.equal(apply({action:"add",items:[[2,2,"kg"]]},s),null);assert.equal(apply({action:"add",items:[[1,99,"kg"]]},s),null);assert.equal(apply({action:"add",items:[[100,2,"kg"]]},s),null);});
test("model cannot save, pay, or delete data",()=>{const s=say(freshTurn(),"one kg sugar");for(const action of ["save","pay","delete","admin"])assert.equal(apply({action},s),null);assert.equal(apply({action:"done"},s).prompt,"final");});
test("model can query stock, metrics and feature help without changing cart",()=>{const s=say(freshTurn(),"one kg sugar");assert.equal(apply({action:"stock",product:1},s).report.rows[0].quantity,20);assert.equal(apply({action:"metric",metric:"products"},s).metric.value,3);assert.equal(apply({action:"help",topic:"features"},s).topic,"features");assert.equal(apply({action:"page",page:"Sales"},s).prompt,"finishFirst");assert.equal(sumCart(s.cart),65);});
test("model context sends only catalogue and cart positions, never monetary or personal data",()=>{const s=say(freshTurn(),"one kg sugar");const r=intentRequest("another half kilo",s,p);assert.equal(r.body.focus,0);assert.equal(r.body.cart[0][0],0);assert.equal(Object.hasOwn(r.body,"price"),false);assert.equal(Object.hasOwn(r.body,"customer"),false);});
test("repeat order prompts instead of silently adding duplicate",()=>{const before=freshTurn(),first=say(before,"one kg sugar"),second=say(first,"one kg sugar");const last={signature:additionSignature(before,first),at:100};assert.ok(shouldClarifyRepeat(first,second,last,"one kg sugar",6000));assert.ok(!shouldClarifyRepeat(first,second,last,"another one kg sugar",6000));});
test("entire stock order accounts for existing draft",()=>{
 const products=p.map(x=>x.id==="s"?{...x,stock:96}:x);
 let s=agent(freshTurn(),"3 kg sugar",products,"retail","te",c);
 s=agent(s,"how much stock sugar",products,"retail","te",c);
 assert.equal(s.report.rows[0].quantity,96);
 const next=agent(s,"I want all stock in the sugar, 96 kgs, add this in this bill",products,"retail","te",c);
 assert.equal(next.prompt,"more");assert.equal(next.cart.reduce((n,i)=>n+i.stockQuantity,0),96);
 assert.equal(next.allStock.remaining,93);
 assert.equal(agent(next,"add all sugar to the bill",products,"retail","te",c).prompt,"allInBill");
});
test("model all-stock action uses remaining verified inventory and rejects contradictory quantity",()=>{
 let s=say(freshTurn(),"3 kg sugar");
 const n=apply({action:"allStock",product:0},s);assert.equal(n.cart.reduce((x,i)=>x+i.stockQuantity,0),20);
 assert.equal(apply({action:"allStock",product:0,quantity:99,unit:"kg"},s).prompt,"allStockCheck");
});
test("repeated yes confirms only after bill readback",()=>{
 let s=say(freshTurn(),"one kg sugar");assert.notEqual(say(s,"yes yes yes").prompt,"save");s=say(s,"done");assert.equal(say(s,"yes yes yes").prompt,"save");
});
