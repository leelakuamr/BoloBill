import test from "node:test";
import assert from "node:assert/strict";
import {mountStore,legacyRecords,businessBills,transact} from "./businessStore.mjs";
import {getServices,saveServices} from "./services/serviceData.js";
import {getTables,saveTables,updateTableStatus} from "./cafe/cafeTableData.js";
import {getMenuItems,saveMenuItems} from "./cafe/cafeMenuData.js";
import {getIngredients,saveIngredients,updateIngredientStock,getIngredientMovements} from "./cafe/cafeInventoryData.js";
import {registerCustomerFromBill,getCustomers} from "./customers/customerData.js";
import {awardLoyaltyStar,getCustomerLoyalty} from "./rewards/loyaltyEngine.js";
import {getCustomerLedger,recordKhataPayment} from "./khata/khataData.js";
const shop={id:"c",businessType:"cafe"};
function setup(t,kind=shop,send=async rev=>rev+1){
 const s=mountStore(kind,{records:{},revision:0},send,()=>{});
 t.after(()=>s.close());return s;
}
test("local import isolates a single shop and cannot overwrite cloud records",async t=>{
 const old={bolobill_bills:[{shopId:"c",id:"here"},{shopId:"other",id:"there"}],bolobill_cafe_menu_c:[{id:1,name:"Tea"}]};
 const data=legacyRecords(shop,{getItem:key=>JSON.stringify(old[key])});
 const s=setup(t);
 await s.importLocal(data);
 assert.equal(getMenuItems("c")[0].name,"Tea");
 assert.equal(businessBills("c").length,1);
 assert.equal(old.bolobill_bills.length,2);
 assert.throws(()=>s.importLocal(data),/already/);
});
test("cafe recipes, tables, movement history and stock share one revision",async t=>{
 const s=setup(t);
 await transact("c",()=>{
  saveTables("c",[{id:1,name:"A",status:"Available"}]);
  updateTableStatus("c",1,"Occupied");
  saveIngredients("c",[{id:"milk",name:"Milk",unit:"ml",stock:400}]);
  saveMenuItems("c",[{id:"a",recipe:[{ingredientId:"milk",quantity:100}]}]);
  updateIngredientStock("c","milk","Stock Out",100,"test");
 });
 assert.equal(getTables("c")[0].status,"Occupied");
 assert.equal(getIngredients("c")[0].stock,300);
 assert.equal(getIngredientMovements("c").length,1);
 assert.equal(getMenuItems("c")[0].recipe[0].quantity,100);
 assert.equal(s.revision,1);
 await assert.rejects(transact("c",()=>updateIngredientStock("c","milk","Stock Out",600,"test")),/Insufficient/);
 assert.equal(s.revision,1);
});
test("barber customer, receipt, loyalty and credit repayment",async t=>{
 const b={id:"b",businessType:"barber"},mobile="9876543210";
 const cash={id:"sale",shopId:"b",mobile,total:150,customer:"Owner",payment:"Cash",date:new Date().toISOString()};
 setup(t,b);
 await transact("b",store=>{
  saveServices("b",[{name:"Cut",price:150,id:"h"}]);
  store.setItem("bolobill_bills",JSON.stringify([cash,{...cash,id:"debt",payment:"Credit"}]));
  registerCustomerFromBill("b",cash);
  awardLoyaltyStar(b,cash);
  awardLoyaltyStar(b,cash);
 });
 assert.equal(getServices("b")[0].price,150);
 assert.equal(getCustomers("b").length,1);
 assert.equal(getCustomerLoyalty("b",mobile).stars,1);
 await recordKhataPayment("b",mobile,70,"Cash");
 assert.equal(getCustomerLedger("b",mobile).balance,80);
 assert.throws(()=>recordKhataPayment("b",mobile,100,"Cash"),/exceed/);
});
test("network failure leaves no partial changes or retry until reload",async t=>{
 setup(t,shop,async()=>{throw Error("conflict");});
 await assert.rejects(transact("c",()=>saveIngredients("c",[{id:1,stock:20}])),/conflict/);
 assert.deepEqual(getIngredients("c"),[]);
 await assert.rejects(transact("c",()=>saveTables("c",[])),/Reopen/);
});
test("double click and cross-shop key rejected",async t=>{
 const s=setup(t);
 await assert.rejects(s.commit(store=>store.setItem("bolobill_tables_other","[]")),/Unexpected/);
 const first=transact("c",()=>saveTables("c",[]));
 await assert.rejects(transact("c",()=>saveTables("c",[])),/Reopen/);
 await first;
 assert.equal(s.revision,1);
});
