"use strict";
const express = require("express");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");

const devOrigins = ["http://localhost:5173", "http://127.0.0.1:5173"];
const types = new Map([["audio/webm","webm"],["audio/ogg","ogg"],["audio/mp4","mp4"]]);

function createApp(env, request = fetch, local = false) {
  if (local && (env.RENDER || env.NODE_ENV === "production")) {
    throw new Error("Local mode is disabled in production");
  }
  const app = express();
  app.use(helmet());
  const origins = new Set(local ? devOrigins : [env.FRONTEND_ORIGIN].filter(Boolean));
  app.get("/", (_, res) => res.send("Welcome to BoloBill AI!"));
  app.get("/health", (_, res) => res.json({ok:true}));

  app.use(["/api/transcribe","/api/bill-speech","/api/voice-owner","/api/scan-list","/api/whatsapp/receipt","/api/guest/session"], (req,res,next) => {
    res.set("Cache-Control","no-store");
    res.vary("Origin");
    const origin = req.get("Origin");
    if ((origin && !origins.has(origin)) ||
        (local && (!origin || !["127.0.0.1","localhost"].includes(req.hostname)))) {
      return res.status(403).json({error:"Origin not allowed"});
    }
    if (origin) {
      res.set("Access-Control-Allow-Origin",origin);
      res.set("Access-Control-Allow-Methods","POST, OPTIONS");
      res.set("Access-Control-Allow-Headers","Content-Type, Authorization");
    }
    if (req.method === "OPTIONS") return res.sendStatus(204);
    if(/^Bearer bbg_/i.test(req.get("Authorization")||"") &&
      ["/api/scan-list","/api/voice-owner","/api/whatsapp/receipt"].some(path=>req.originalUrl.split("?")[0]===path))
      return res.sendStatus(403);
    next();
  });

  // Global limit avoids relying on proxy IP headers. Single-instance demo only.
  const limit = (max, keyGenerator) => rateLimit({
    windowMs:60000, limit:max, keyGenerator,
    standardHeaders:"draft-7", legacyHeaders:false,
    message:{error:"Too many requests. Try again in a minute."}
  });

  app.post("/api/whatsapp/receipt", limit(15,()=>"all"), express.json({limit:"1kb"}), require("./whatsapp.cjs")(env,request));
  // Daily caps for non-owner users when VOICE_ALLOW_ALL=1. In memory: resets on restart.
  const used = new Map();
  let day = "", total = 0;
  const cap = (value, fallback) => Number(value) > 0 ? Number(value) : fallback;
  function withinDailyLimit(user) {
    const today = new Date().toISOString().slice(0,10);
    if (today !== day) { day = today; total = 0; used.clear(); }
    const count = used.get(user) || 0;
    if (count >= cap(env.VOICE_DAILY_LIMIT,200) || total >= cap(env.VOICE_DAILY_TOTAL,2000)) return false;
    used.set(user,count+1); total++;
    return true;
  }

  const guest=require("./guestAccess.cjs").createGuestAccess(env);
  app.post("/api/guest/session",limit(8,()=>"guest-issue"),(req,res)=>{
    const origin=req.get("Origin");
    if(!origin||!origins.has(origin))return res.sendStatus(403);
    const issued=guest.issue(origin);
    if(issued.status!==200)return res.sendStatus(issued.status);
    return res.json({token:issued.token,expires:issued.expires});
  });

  async function authorize(req,res,next) {
    const authorization = req.get("Authorization") || "";
    const demo=guest.authorize(authorization,req.route?.path,req.get("Origin"));
    if(demo){
      if(demo.status!==200)return res.sendStatus(demo.status);
      req.voiceUser=demo.user;return next();
    }
    if (local) {
      req.voiceUser = "local";
      return next();
    }
    if (!/^Bearer [^\s]+$/i.test(authorization)) return res.sendStatus(401);
    const {SUPABASE_URL:url, SUPABASE_PUBLISHABLE_KEY:key, VOICE_OWNER_ID:owner} = env;
    if (!owner || !key || !/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(url || "")) {
      return res.status(503).json({error:"Voice login is not configured"});
    }
    try {
      const auth = await request(new URL("/auth/v1/user",url), {
        headers:{apikey:key,Authorization:authorization},
        redirect:"error", signal:AbortSignal.timeout(6000)
      });
      if (!auth.ok) return res.sendStatus([400,401,403].includes(auth.status) ? 401 : 503);
      const user = await auth.json();
      if (!user?.id || user.is_anonymous) return res.sendStatus(403);
      if (user.id !== owner) {
        // The bill scanner stays owner-only; VOICE_ALLOW_ALL opens voice routes.
        if (env.VOICE_ALLOW_ALL !== "1" || req.route?.path === "/api/scan-list") return res.sendStatus(403);
        if (!withinDailyLimit(user.id)) return res.status(429).json({error:"Daily voice limit reached"});
      }
      req.voiceUser = user.id;
    } catch { return res.sendStatus(503); }
    next();
  }

  require("./liveVoice.cjs").attach(app,env,origins,authorize,limit);
  require("./voiceTools.cjs")(app,env,request,limit);
  app.post("/api/scan-list",limit(12,()=>"all"),authorize,limit(4,req=>req.voiceUser),express.raw({type:["image/jpeg","image/png","application/pdf"],limit:"5mb",inflate:false}),require("./scanList.cjs")(env,request));
  app.post("/api/bill-speech", limit(40, () => "all"), authorize,
    limit(local||env.BOLO_BUSY_SHOP==="1"?20:8, req => req.voiceUser), express.json({limit:"5kb",inflate:false}),
    require("./billSpeech.cjs")(env,request));

  app.post("/api/transcribe/assist",limit(20,()=>"all"),authorize,
    limit(local?16:8,req=>req.voiceUser),express.json({limit:"18kb",inflate:false}),require("./shopAssist.cjs")(env,request));
  app.post("/api/transcribe/menu",limit(20,()=>"all"),authorize,
    limit(local?16:8,req=>req.voiceUser),express.json({limit:"18kb",inflate:false}),require("./menuAssist.cjs")(env,request));
  app.post("/api/transcribe", limit(60, () => "all"), authorize,
    limit(local||env.BOLO_BUSY_SHOP==="1"?24:10, req => req.voiceUser),
    express.raw({type:[...types.keys()], limit:"5mb", inflate:false}),
    async (req,res) => {
      const mime = (req.get("content-type") || "").split(";")[0].trim().toLowerCase();
      if (!types.has(mime)) return res.sendStatus(415);
      if (!Buffer.isBuffer(req.body) || !req.body.length) return res.sendStatus(400);
      if (!env.SARVAM_API_KEY) return res.status(503).json({error:"Voice service is not configured"});
      const form = new FormData();
      form.append("file", new Blob([req.body],{type:mime}), "recording."+types.get(mime));
      form.append("model","saaras:v4");
      form.append("mode","transcribe");
      try {
        const response = await request("https://api.sarvam.ai/speech-to-text",{
          method:"POST", headers:{"api-subscription-key":env.SARVAM_API_KEY},
          body:form, signal:AbortSignal.timeout(30000), redirect:"error"
        });
        if (!response.ok) return res.sendStatus(502);
        const result = await response.json();
        if (typeof result?.transcript !== "string") return res.sendStatus(502);
        return res.json({transcript:result.transcript});
      } catch { return res.sendStatus(502); }
    });
  app.use((err,req,res,next) => {
    if (res.headersSent) return next(err);
    res.sendStatus([400,413,415].includes(err.status) ? err.status : 500);
  });
  return app;
}

if (require.main === module) {
  require("dotenv").config({quiet:true});
  const local = process.argv.includes("--local");
  const port = Number(process.env.PORT || 3000);
  createApp(process.env, fetch, local).listen(port,local ? "127.0.0.1" : "0.0.0.0", () =>
    console.log("BoloBill AI " + (local ? "local only" : "protected") + " on port " + port));
}
module.exports = createApp;
