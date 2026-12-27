import test from "node:test";
import assert from "node:assert/strict";
import {step,fromModel,freshMenu,applyOps,quantities} from "./menuVoice.mjs";

const cafe=[{id:"c",name:"Coffee",price:20},{id:"s",name:"Samosa",price:15},{id:"w",name:"Sandwich",price:60},{id:"m",name:"Masala Tea",price:18},{id:"g",name:"Ginger Tea",price:18}];
const barber=[{id:"h",name:"Haircut",price:150},{id:"v",name:"Shaving",price:80},{id:"b",name:"Beard Trim",price:70},{id:"f",name:"Facial",price:300},{id:"d",name:"Head Massage",price:100}];
const ctx=(catalog,business,held={})=>({catalog,business,qty:new Map(Object.entries(held))});
const run=(text,held,state=freshMenu())=>step(state,text,ctx(cafe,"cafe",held));
const cut=(text,held,state=freshMenu())=>step(state,text,ctx(barber,"barber",held));
const add=(id,qty)=>({type:"add",id,qty});

test("barber: several services in English, Telugu and Hindi",()=>{
 const want=[add("h",2),add("v",1)];
 for(const t of ["Add two haircuts and one shaving","రెండు హెయిర్ కట్ ఒక షేవింగ్","rendu cutting and oka shaving","दो हेयर कट और एक शेविंग जोड़ दो"])
  assert.deepEqual(cut(t).ops,want,t);
 assert.deepEqual(cut("beard trim, facial and head massage").ops,[add("b",1),add("f",1),add("d",1)]);
});
test("cafe: multiple items",()=>{
 assert.deepEqual(run("Add two coffees, three samosas and one sandwich").ops,[add("c",2),add("s",3),add("w",1)]);
 assert.deepEqual(run("రెండు కాఫీలు మూడు సమోసాలు").ops,[add("c",2),add("s",3)]);
});
test("cafe: correction and removal update without duplicates",()=>{
 const r=run("Actually, make it three coffees and remove the sandwich",{c:2,s:3,w:1});
 assert.deepEqual(r.ops,[{type:"set",id:"c",qty:3},{type:"remove",id:"w"}]);
 const lines=[{menuItemId:"c",quantity:2,rate:20,amount:40},{menuItemId:"w",quantity:1,rate:60,amount:60}];
 const next=applyOps(lines,r.ops,{key:"menuItemId",make:()=>null});
 assert.deepEqual(next,[{menuItemId:"c",quantity:3,rate:20,amount:60}]);
});
test("barber lines keep edited prices when reduced",()=>{
 const lines=[{serviceId:"h",quantity:1,amount:120},{serviceId:"h",quantity:1,amount:150}];
 const next=applyOps(lines,[{type:"set",id:"h",qty:1}],{key:"serviceId",perLine:true,make:()=>null});
 assert.deepEqual(next,[lines[0]]);
 assert.equal(quantities(next,"serviceId").get("h"),1);
});
test("price questions never add",()=>{
 for(const t of ["price of haircut","haircut ధర ఎంత","how much is a haircut"]){
  const r=cut(t);assert.equal(r.say.kind,"price",t);assert.deepEqual(r.ops,[],t);
 }
});
test("unknown items change nothing, even next to a known item",()=>{
 const r=run("one coffee and one pizza");
 assert.ok(r.unresolved);assert.deepEqual(r.ops,[]);
});
test("ambiguous name asks which one",()=>{
 const r=run("one tea");assert.equal(r.say.kind,"which");assert.deepEqual(r.say.ids,["m","g"]);
});
test("context: quantity and removal refer to last item",()=>{
 const s={...freshMenu(),focus:"c"};
 assert.deepEqual(run("make it three",{c:1},s).ops,[{type:"set",id:"c",qty:3}]);
 assert.deepEqual(run("remove it",{c:1},s).ops,[{type:"remove",id:"c"}]);
});
test("unclear postfix removal is not guessed",()=>{
 assert.ok(run("కాఫీ and సమోసా తీసేయి",{c:1,s:1}).unresolved);
});
test("table, parcel and payment commands",()=>{
 assert.equal(run("table 4").table,"4");
 const r=run("table 4 two coffee");assert.equal(r.table,"4");assert.deepEqual(r.ops,[add("c",2)]);
 assert.equal(run("parcel").orderType,"Takeaway");
 assert.equal(run("upi").payment,"UPI");
});
test("saving needs a read-back first",()=>{
 assert.equal(run("save bill").action,"final");
 assert.equal(run("yes").action,undefined);
 const s={...freshMenu(),stage:"final"};
 assert.equal(run("yes",{},s).action,"save");
 assert.equal(run("సేవ్ చేయి",{},s).action,"save");
 assert.equal(run("add one coffee",{},s).state.stage,"items");
});
test("model proposals require confirmation and real items",()=>{
 const r=fromModel({action:"add",items:[[0,2]]},freshMenu(),cafe);
 assert.deepEqual(r.ops,[]);
 assert.deepEqual(run("yes",{},r.state).ops,[add("c",2)]);
 assert.deepEqual(run("no",{},r.state).ops,[]);
 assert.equal(fromModel({action:"add",items:[[99,1]]},freshMenu(),cafe).state.pending,null);
});
test("Telugu and Hindi corrections replace the quantity",()=>{
 for(const t of ["కాఫీ మూడు చేయి","कॉफी तीन कर दो","change coffee to three"])
  assert.deepEqual(run(t,{c:2}).ops,[{type:"set",id:"c",qty:3}],t);
 assert.deepEqual(run("రెండు కాఫీ యాడ్ చేయి").ops,[add("c",2)]);
});
