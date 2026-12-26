
require("dotenv").config();

const express = require("express");


const app = express();
const PORT = process.env.PORT || 3000;
const allowedOrigins = new Set(["http://localhost:5173", "http://127.0.0.1:5173", process.env.FRONTEND_ORIGIN].filter(Boolean));
app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin && !allowedOrigins.has(origin)) return res.status(403).json({ error: "Origin not allowed." });
    if (origin) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    }
    if (req.method === "OPTIONS") return res.sendStatus(204);
    next();
    });


app.use(express.json());

app.get("/", (req, res) => {
    res.send("Welcome to BoloBill AI!");
});

app.post("/api/transcribe", express.raw({ type: ["audio/webm", "audio/ogg", "audio/mp4"], limit: "5mb" }), async (req, res) => {
    const key = process.env.SARVAM_API_KEY;
    if (!key) return res.status(503).json({ error: "SARVAM_API_KEY is not configured on the server." });
    if (!Buffer.isBuffer(req.body) || !req.body.length) return res.status(400).json({ error: "A supported audio clip is required." });
    const mime = (req.get("content-type") || "").split(";")[0];
    const extension = mime === "audio/ogg" ? "ogg" : mime === "audio/mp4" ? "mp4" : "webm";
    const form = new FormData();
    form.append("file", new Blob([req.body], { type: mime }), `recording.${extension}`);
    form.append("model", "saaras:v4");
    form.append("mode", "transcribe");
    const response = await fetch("https://api.sarvam.ai/speech-to-text", { method: "POST", headers: { "api-subscription-key": key }, body: form, signal: AbortSignal.timeout(30000) }).catch(() => null);
    if (!response || !response.ok) return res.status(502).json({ error: "Transcription failed. Check server configuration and try again." });
    const result = await response.json().catch(() => null);
    return res.json({ transcript: result?.transcript || "" });
})
app.listen(PORT, () => {
    console.log(`BoloBill AI server running on port ${PORT}`);
});
