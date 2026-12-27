// Standalone health check. Reads the existing server .env; prints no secret or customer data.
// Run in the BoloBill root: node check-voice-ai.cjs
require("dotenv").config({quiet:true});
const handler=require("./shopAssist.cjs")(process.env,fetch);
(async()=>{
 let ok=false;
 const res={
  json(result){if(result.action==="stock"&&result.product===0){console.log("Sarvam natural-language model: OK");ok=true;}else console.log("Model answered with a different intent:",result.action||"unknown");return this;},
  status(code){console.log("Model request failed with app status:",code);return this;},
  sendStatus(code){console.log("Model request failed with app status:",code);return this;}
 };
 await handler({body:{mode:"intent",text:"Could you check how much sugar we have in stock?",names:["Sugar | చక్కెర | kg"],focus:null,cart:[],recent:[],previousPrompt:"items"}},res);
 if(!ok){console.log("Check the Sarvam key, account credits and chat model access in the backend; no key is printed here.");process.exitCode=1;}
})();
