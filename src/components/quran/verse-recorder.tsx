"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, Pause, Play, Square, Trash2 } from "lucide-react";
import { createBlobPlayer, deviceRecordings, formatDuration, recordingMimeType, type Recording } from "@/features/quran/recordings";

type Phase = "idle" | "recording" | "denied" | "unsupported";

// « Ma récitation » next to the reference: record yourself, then listen to both.
export function VerseRecorder({ recordingKey, onPlayReference, onClose }: { recordingKey: string; onPlayReference(): void; onClose(): void }) {
  const [phase, setPhase] = useState<Phase>(() => (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia || !recordingMimeType() ? "unsupported" : "idle"));
  const [recording, setRecording] = useState<Recording | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [playing, setPlaying] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null);
  const [player] = useState(() => createBlobPlayer());

  useEffect(() => {
    let active = true;
    void deviceRecordings.get(recordingKey).then((saved) => { if (active && saved) setRecording(saved); });
    return () => {
      active = false;
      recorder.current?.stream.getTracks().forEach((track) => track.stop());
      player.dispose();
    };
  }, [recordingKey, player]);

  useEffect(() => {
    if (phase !== "recording") return;
    const started = Date.now();
    const timer = window.setInterval(() => setElapsed(Date.now() - started), 250);
    return () => window.clearInterval(timer);
  }, [phase]);

  async function start() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const media = new MediaRecorder(stream, { mimeType: recordingMimeType() });
      const chunks: Blob[] = [];
      const started = Date.now();
      media.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
      media.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        const saved: Recording = { key: recordingKey, blob: new Blob(chunks, { type: media.mimeType }), recordedAt: new Date().toISOString(), durationMs: Date.now() - started };
        setRecording(saved);
        void deviceRecordings.set(saved);
      };
      recorder.current = media;
      media.start();
      setElapsed(0);
      setPhase("recording");
    } catch {
      setPhase("denied");
    }
  }

  function stop() {
    recorder.current?.stop();
    setPhase("idle");
  }

  function playMine() {
    if (!recording) return;
    if (playing) { player.pause(); setPlaying(false); return; }
    setPlaying(true);
    void player.play(recording.blob, () => setPlaying(false)).catch(() => setPlaying(false));
  }

  async function remove() {
    player.pause();
    setPlaying(false);
    await deviceRecordings.delete(recordingKey);
    setRecording(null);
  }

  const action = "btn-3d inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold";
  return (
    <section aria-label="Ma récitation" className="glass mt-3 rounded-2xl p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-serif font-bold">Ma récitation</h3>
        <button type="button" onClick={onClose} className="min-h-10 px-2 text-sm font-semibold text-muted">Fermer</button>
      </div>
      {phase === "unsupported" && <p className="mt-2 text-sm text-muted">Ce navigateur ne permet pas l’enregistrement audio.</p>}
      {phase === "denied" && <p role="alert" className="mt-2 rounded-xl bg-warning-soft p-3 text-sm">Le micro n’est pas autorisé. Autorisez-le dans les réglages du navigateur, puis réessayez.</p>}
      {phase !== "unsupported" && (
        <p className="mt-1 text-xs leading-5 text-muted">Récitez le verset, puis comparez avec le récitateur. L’enregistrement reste sur votre appareil.</p>
      )}
      <div className="mt-3 grid grid-cols-2 gap-2">
        {phase === "recording"
          ? <button type="button" onClick={stop} className={`${action} btn-accent col-span-2`}><Square size={16} fill="currentColor" aria-hidden />Arrêter · {formatDuration(elapsed)}</button>
          : phase !== "unsupported" && <button type="button" onClick={() => void start()} className={`${action} btn-primary col-span-2`}><Mic size={18} aria-hidden />{recording ? "Enregistrer à nouveau" : "M’enregistrer"}</button>}
        {recording && phase !== "recording" && (
          <>
            <button type="button" onClick={playMine} className={`${action} btn-soft`}>{playing ? <Pause size={16} aria-hidden /> : <Play size={16} aria-hidden />}Ma récitation · {formatDuration(recording.durationMs)}</button>
            <button type="button" onClick={onPlayReference} className={`${action} btn-soft`}><Play size={16} aria-hidden />Référence</button>
            <button type="button" onClick={() => void remove()} className="col-span-2 inline-flex min-h-10 items-center justify-center gap-2 text-sm font-semibold text-muted"><Trash2 size={15} aria-hidden />Supprimer mon enregistrement</button>
          </>
        )}
      </div>
    </section>
  );
}
