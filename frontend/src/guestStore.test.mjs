import test from "node:test";
import assert from "node:assert/strict";
import {createGuestShop,guestPages} from "./guestStore.mjs";
import {agent} from "./assistant.mjs";
import {answer} from "./businessAnswers.mjs";
const draft=(shop,p,quantity=1,unit=p.unit,converted=quantity)=>{
 const amount=Math.round(converted*p.retailPrice);
 return {id:crypto.randomUUID(),shopId:shop.id,businessType:"kirana",date:new Date().toISOString(),
 customer:"Walk-in Customer",mobile:"",items:[{id:crypto.randomUUID(),productId:p.id,name:p.name,
 quantity,unit,rateUnit:p.unit,rate:p.retailPrice,stockQuantity:converted,amount,costPrice:p.costPrice}],
 subtotal:amount,total:amount,payment:"Cash",rewardDiscount:0,paymentStatus:"Recorded"};
};
test("30 products, 3 fictional customers, separate copies, no owner paths",()=>{
 const a=createGuestShop(),b=createGuestShop();
 assert.equal(a.cloud.products.length,30);assert.equal(a.cloud.customers.length,3);
 assert.notEqual(a.id,b.id);assert.ok(a.cloud.customers.every(c=>/^0/.test(c.mobile)));
 for(const blocked of ["Scan & Bill","Rewards","Khata","Settings"])assert.ok(!guestPages.includes(blocked));
 a.cloud.products[0].stock=0;assert.equal(b.cloud.products[0].stock,100);
});
test("demo sale deducts fractional stock and leaves another demo untouched",async()=>{
 const a=createGuestShop(),b=createGuestShop(),p=a.cloud.products[0],bill=draft(a,p,500,"g",.5);
 await a.cloud.write("sale",bill);
 assert.equal(a.cloud.products[0].stock,99.5);assert.equal(b.cloud.products[0].stock,100);
 assert.equal(a.cloud.bills.length,4);assert.equal(a.cloud.bills.at(-1).demo,true);
 assert.equal(b.cloud.bills.length,3);
 assert.ok(answer("today sales",{...a.cloud,id:a.id,type:"kirana"}).speech.n>0);
});
test("duplicate, wrong shop, wrong action, credit and bad stock cannot mutate demo",async()=>{
 const a=createGuestShop(),b=createGuestShop(),p=a.cloud.products[0],bill=draft(a,p);
 await a.cloud.write("sale",bill);
 const before=JSON.stringify(a.cloud);
 for(const [action,payload] of [
  ["sale",bill],["sale",draft(b,b.cloud.products[0])],["product",bill],
  ["sale",{...draft(a,p),payment:"Credit"}],["sale",draft(a,p,50000)],
  ["sale",{...draft(a,p),mobile:"9876543210"}],
  ["sale",{...draft(a,p),total:90000}]
 ])await assert.rejects(a.cloud.write(action,payload));
 assert.equal(JSON.stringify(a.cloud),before);
});
test("local real-world voice parser works with sample products and totals",async()=>{
 const shop=createGuestShop();
 const {freshTurn}=await import("./cartTurns.mjs");
 const state=agent(freshTurn(),"1 kg sugar and 2 kg rice",shop.cloud.products,"retail","en",shop.cloud);
 assert.equal(state.cart.length,2);assert.equal(state.cart.reduce((s,p)=>s+p.amount,0),185);
});
