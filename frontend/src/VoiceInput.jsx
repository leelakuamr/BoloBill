import {stockLabel} from "./stockDisplay.mjs";
import {voiceRequest} from "./voiceApi";
import { useTranslation } from "react-i18next";
import { useLabels } from "./useLabels";
import { useEffect, useRef, useState } from "react";
import { Mic, Square, Pencil, ShoppingCart } from "lucide-react";
import { previewAmount } from "./voiceItem";
import "./VoiceInput.css";

export default function VoiceInput({ talk, rows, onAddAll, onReview, transcript, setTranscript, reviewIndex, onCancel }) {
    const [seconds, setSeconds] = useState(0);

    const t = useLabels();
    const {i18n} = useTranslation();
    const [addLabel,manual,changed] = ({
      en:["Add All to Bill","Manual item · Stock not tracked","Quantity corrected"],
      te:["అన్నీ బిల్లులో జోడించండి","మాన్యువల్ ఐటమ్ · స్టాక్ తగ్గదు","పరిమాణం మార్చబడింది"],
      hi:["सभी बिल में जोड़ें","मैनुअल आइटम · स्टॉक नहीं घटेगा","मात्रा बदली गई"],
      ta:["அனைத்தையும் பில்லில் சேர்க்கவும்","கைமுறைப் பொருள் · இருப்பு குறையாது","அளவு மாற்றப்பட்டது"],
      kn:["ಎಲ್ಲವನ್ನೂ ಬಿಲ್‌ಗೆ ಸೇರಿಸಿ","ಹಸ್ತಚಾಲಿತ ವಸ್ತು · ದಾಸ್ತಾನು ಕಡಿಮೆಯಾಗದು","ಪ್ರಮಾಣ ಬದಲಾಗಿದೆ"],
      ml:["എല്ലാം ബില്ലിൽ ചേർക്കുക","മാനുവൽ ഇനം · സ്റ്റോക്ക് കുറയില്ല","അളവ് മാറ്റി"],
      mr:["सर्व बिलात जोडा","हाताने नोंद · साठा कमी होणार नाही","प्रमाण बदलले"],
      bn:["সব বিলে যোগ করুন","ম্যানুয়াল আইটেম · মজুত কমবে না","পরিমাণ সংশোধিত"],
      gu:["બધું બિલમાં ઉમેરો","મેન્યુઅલ વસ્તુ · સ્ટોક ઘટશે નહીં","જથ્થો સુધાર્યો"],
      pa:["ਸਭ ਬਿੱਲ ਵਿੱਚ ਜੋੜੋ","ਹੱਥੀਂ ਐਂਟਰੀ · ਸਟਾਕ ਨਹੀਂ ਘਟੇਗਾ","ਮਾਤਰਾ ਬਦਲੀ"],
      or:["ସବୁ ବିଲ୍‌ରେ ଯୋଡ଼ନ୍ତୁ","ମାନୁଆଲ୍ ଆଇଟମ୍ · ଷ୍ଟକ୍ କମିବ ନାହିଁ","ପରିମାଣ ବଦଳିଛି"]
    })[i18n.resolvedLanguage] || ["Add All to Bill","Manual item · Stock not tracked","Quantity corrected"];
    const [status, setStatus] = useState("idle"), [error, setError] = useState("");
    const recorder = useRef(null), streamRef = useRef(null), timer = useRef(null), alive = useRef(true);
    useEffect(() => { alive.current = true; return () => { alive.current = false; clearTimeout(timer.current); if (recorder.current?.state === "recording") recorder.current.stop(); streamRef.current?.getTracks().forEach(track => track.stop()); }; }, []);
    const start = async () => {
        setError(""); setStatus("requesting");
        if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") { setError(t("Voice recording is not supported in this browser.")); setStatus("idle"); return; }
        let stream;
        try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (!alive.current) { stream.getTracks().forEach(track => track.stop()); return; }
        streamRef.current = stream;
        const mime = ["audio/webm", "audio/ogg", "audio/mp4"].find(type => MediaRecorder.isTypeSupported(type));
        if (!mime) throw new Error(t("No supported recording format is available."));
        const chunks = []; let failed = false;
        const r = new MediaRecorder(stream, { mimeType: mime }); recorder.current = r;
        r.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
        r.onerror = () => { failed = true; if (alive.current) setError(t("Recording failed.")); };
        r.onstop = async () => {
        clearTimeout(timer.current); stream.getTracks().forEach(track => track.stop()); streamRef.current = null; recorder.current = null;
        if (!alive.current) return;
        if (failed || !chunks.length) { setStatus("idle"); if (!failed) setError(t("No audio was recorded.")); return; }
        setStatus("transcribing");
        try {
        const response = await voiceRequest("transcribe",new Blob(chunks,{type:mime}),mime);
        const data = await response.json();
        if (alive.current) {
          if (data.transcript?.trim()) setTranscript(previous => [previous, data.transcript.trim()].filter(Boolean).join("\n"));
          else setError(t("No audio was recorded."));
        }
        } catch (err) { if (alive.current) setError(err.message || t("Transcription failed.")); }
        if (alive.current) setStatus("idle");
        };
        r.start(); setStatus("recording"); timer.current = setTimeout(() => { if (r.state === "recording") r.stop(); }, 29000);
        } catch (err) { stream?.getTracks().forEach(track => track.stop()); streamRef.current = null; if (alive.current) { setError(err.message || t("Could not start recording.")); setStatus("idle"); } }
        };
    const recording = status === "recording";
    useEffect(() => {
      if (!recording) return;
      const tick = setInterval(() => setSeconds(n => Math.min(n + 1,29)),1000);
      return () => clearInterval(tick);
    }, [recording]);
    const valid = rows.length > 0 && rows.every(r=>r.draft && !r.short);
    const locked = reviewIndex !== null;
    const busy = status !== "idle";
    return (
      <div className="bb-voice">
        {talk?.(busy)}
        <button type="button" className={recording ? "bb-record bb-stop" : "bb-record"}
          onClick={recording ? () => { if (recorder.current?.state === "recording") recorder.current.stop(); } : () => {setSeconds(0);start();}}
          disabled={locked || status === "requesting" || status === "transcribing"}>
          {recording ? <Square size={21}/> : <Mic size={24}/>}
          {recording ? t("Stop recording") : status === "transcribing" ? t("Transcribing...") : status === "requesting" ? t("Starting...") : t("Start recording")}
          {recording && <span>{seconds}s / 29s</span>}
        </button>
        {error && <p role="alert">{error}</p>}
        <label>{t("Transcript")}
          <textarea rows={3} value={transcript} disabled={busy || locked}
            placeholder="100 g Sugar @ 65, 500 ml Oil @ 260"
            onChange={event => setTranscript(event.target.value)} />
        </label>
        <div className="bb-preview" aria-live="polite">
          {!rows.length && <p>{t("Record up to 29 seconds, then review the transcript before entering items into the bill.")}</p>}
          {rows.map(({line,draft,available,short,corrected},i) => (
            <div key={i} className="bb-line">
              {draft ? <>
                <strong>{draft.name} · ₹{previewAmount(draft)}</strong>
                <p>{draft.quantity} {draft.unit} · ₹{draft.rate}/{draft.base}</p>
                {corrected && <p className="bb-corrected">✓ {changed}</p>}
                {draft.product ? <p role={short?"alert":undefined}>
                  {t(short?"Insufficient stock. Available":"Available Stock")} · <span title={String(available)}>{stockLabel(available)}</span> {draft.base}
                </p> : <p className="bb-manual">{manual}</p>}
              </> : <><strong>{line}</strong><p role="alert">{i18n.resolvedLanguage==="te"?"వస్తువు పేరు, పరిమాణం, యూనిట్ సరిచూడండి. అవసరమైతే మాన్యువల్‌గా జోడించండి.":i18n.resolvedLanguage==="en"?"Check the catalog name, quantity and unit, or add manually.":t("Enter valid item details.")}</p></>}
              <div className="bb-actions">
                {reviewIndex === i ? <button type="button" onClick={onCancel}>{t("Cancel")}</button> :
                  <>
                    {draft && <button type="button" disabled={busy || locked} onClick={()=>onReview(draft,i)}>
                      <Pencil size={18}/> {t("Edit")} · {t("Add Item")}
                    </button>}
                    <button type="button" disabled={busy || locked}
                      onClick={()=>setTranscript(rows.filter((_,n)=>n!==i).map(r=>r.line).join("\n"))}>
                      {t("Remove")}
                    </button>
                  </>}
              </div>
            </div>
          ))}
          {rows.length>0 && rows.every(r=>r.draft) &&
            <strong>{t("Transcript")} · {t("Subtotal")} ₹{rows.reduce((sum,r)=>sum+previewAmount(r.draft),0)}</strong>}

          {rows.length>0 && <button type="button" className="bb-all"
            disabled={!valid || busy || locked} onClick={onAddAll}>
            <ShoppingCart size={21}/> {addLabel} ({rows.length})
          </button>}
          {locked && <p>{t("Edit")} ↓ {t("Add Item")} · {t("Add to Bill")}</p>}
        </div>
      </div>
    );
}
