import test from "node:test";
import assert from "node:assert/strict";
import {agent} from "./assistant.mjs";
import {freshTurn,sumCart} from "./cartTurns.mjs";
const products=[
 {id:"s",name:"Sugar",teluguName:"చక్కెర",unit:"kg",stock:20,retailPrice:65},
 {id:"r",name:"Rice",teluguName:"బియ్యం",unit:"kg",stock:10,retailPrice:60},
 {id:"d",name:"Toor Dal",teluguName:"కందిపప్పు",unit:"kg",stock:5,retailPrice:145},
 {id:"o",name:"Oil",teluguName:"నూనె",unit:"L",stock:10,retailPrice:260},
 {id:"b",name:"Biscuit",unit:"packet",stock:10,retailPrice:10.5}
];
const cloud={bills:[{date:new Date().toISOString(),total:185}],customers:[{archived:false},{archived:true}]};
const say=(s,t)=>agent(s,t,products,"retail","te",cloud);
test("Telugu order uses shop price",()=>{const s=say(freshTurn(),"ఒక కేజీ కందిపప్పు");assert.equal(s.prompt,"more");assert.equal(sumCart(s.cart),145);});
test("stock and follow-up addition",()=>{let s=say(freshTurn(),"షుగర్ ఎంత స్టాక్ ఉంది");assert.equal(s.prompt,"inventory");assert.equal(s.report.rows[0].quantity,20);s=say(s,"అందులో నుంచి ఒక కిలో వేయి");assert.equal(sumCart(s.cart),65);});
test("Roman Telugu and multiple orders",()=>{let s=say(freshTurn(),"oka kilo sugar");s=say(s,"inka rendu kilo biyyam");assert.equal(sumCart(s.cart),185);assert.equal(s.cart.length,2);});
test("decimal rates and price questions",()=>{let s=say(freshTurn(),"price of biscuit");assert.equal(s.prompt,"rate");assert.equal(s.value,10.5);});
test("correction and removing item",()=>{let s=say(freshTurn(),"one kg sugar and two kg rice");assert.equal(sumCart(s.cart),185);s=say(s,"change sugar to 2 kg");assert.equal(sumCart(s.cart),250);s=say(s,"బియ్యం తీసేయి");assert.equal(sumCart(s.cart),130);});
test("short stock will not add",()=>{let s=say(freshTurn(),"one kg rice");const before=s.cart;s=say(s,"20 kg rice");assert.equal(s.prompt,"short");assert.deepEqual(s.cart,before);});
test("sales and customer count do not change the cart",()=>{let s=say(freshTurn(),"one kg sugar");s=say(s,"ఈరోజు సేల్స్ ఎంత");assert.equal(s.metric.value,185);assert.equal(sumCart(s.cart),65);s=say(s,"customer count");assert.equal(s.metric.value,1);});
test("voice navigation must not discard a draft",()=>{assert.equal(say(freshTurn(),"open sales").page,"Sales");const s=say(say(freshTurn(),"one kg sugar"),"open sales");assert.equal(s.prompt,"finishFirst");assert.equal(sumCart(s.cart),65);});
test("checkout requires final review, and exact confirmation",()=>{let s=say(freshTurn(),"one kg sugar");assert.notEqual(say(s,"ok").prompt,"save");s=say(s,"done");assert.equal(s.prompt,"final");assert.notEqual(say(s,"yes add rice").prompt,"save");assert.equal(say(s,"save bill").prompt,"save");});
test("unknown command cannot produce a sale",()=>{let s=say(freshTurn(),"delete whole website");assert.equal(s.cart.length,0);assert.notEqual(s.prompt,"save");});
test("feature questions and planned modules",()=>{assert.equal(say(freshTurn(),"what can you do").topic,"features");assert.equal(say(freshTurn(),"what is khata").topic,"khata");assert.equal(say(freshTurn(),"explain reports").topic,"future");});
test("read-only aggregate counts and khata",()=>{
 const c={products,bills:[{payment:"Credit",mobile:"sample",total:85}],customers:[{mobile:"sample",openingBalance:20}],payments:[{mobile:"sample",amount:15}],loyalty:[{coupons:[{status:"Available"}]}]};
 for(const [q,v] of [["total products",5],["total khata",90],["available coupons",1]])assert.equal(agent(freshTurn(),q,products,"retail","te",c).metric.value,v);
});
test("slow fragmented speech retains quantity",()=>{let s=say(freshTurn(),"ఒక కేజీ");assert.equal(s.prompt,"askproduct");s=say(s,"ఉమ్");assert.equal(s.measure,"1 kg");s=say(s,"కందిపప్పు");assert.equal(sumCart(s.cart),145);});
