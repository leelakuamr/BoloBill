import { useLabels } from "./useLabels";
import { useEffect, useRef, useState } from "react";
export default function VoiceInput() {
    const t = useLabels();
    const [status, setStatus] = useState("idle"), [transcript, setTranscript] = useState(""), [error, setError] = useState("");
    const recorder = useRef(null), streamRef = useRef(null), timer = useRef(null), alive = useRef(true);
    useEffect(() => { alive.current = true; return () => { alive.current = false; clearTimeout(timer.current); if (recorder.current?.state === "recording") recorder.current.stop(); streamRef.current?.getTracks().forEach(track => track.stop()); }; }, []);
    const start = async () => {
        setError(""); setTranscript(""); setStatus("requesting");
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
        const base = (import.meta.env.VITE_API_URL || "http://localhost:3000").replace(/\/$/, "");
        const response = await fetch(`${base}/api/transcribe`, { method: "POST", headers: { "Content-Type": mime }, body: new Blob(chunks, { type: mime }) });
        const data = await response.json(); if (!response.ok) throw new Error(data.error || t("Transcription failed."));
        if (alive.current) setTranscript(data.transcript || "");
        } catch (err) { if (alive.current) setError(err.message || t("Transcription failed.")); }
        if (alive.current) setStatus("idle");
        };
        r.start(); setStatus("recording"); timer.current = setTimeout(() => { if (r.state === "recording") r.stop(); }, 29000);
        } catch (err) { stream?.getTracks().forEach(track => track.stop()); streamRef.current = null; if (alive.current) { setError(err.message || t("Could not start recording.")); setStatus("idle"); } }
        };
        return <div><p>{t("Record up to 29 seconds, then review the transcript before entering items into the bill.")}</p><button type="button" onClick={status === "recording" ? () => recorder.current?.stop() : start} disabled={status === "requesting" || status === "transcribing"}>{status === "recording" ? t("Stop recording") : status === "transcribing" ? t("Transcribing...") : status === "requesting" ? t("Starting...") : t("Start recording")}</button>{error && <p role="alert">{error}</p>}<label>{t("Transcript")}<textarea value={transcript} onChange={event => setTranscript(event.target.value)} rows={4} placeholder={t("Your transcript appears here")} /></label></div>;

    }
