"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { RotateCcw, Trash2, Undo2 } from "lucide-react";
import { acceptStroke, evaluateTrace, type TraceEvaluation } from "@/features/trace/evaluate";
import { resampleStroke, type Point, type Stroke } from "@/features/trace/geometry";
import { evaluateGlyphTrace, glyphMaskFromDevicePixels, type GlyphMask } from "@/features/trace/glyph-mask";

type TraceCanvasProps = {
  reference?: Stroke[];
  targetGlyph?: string;
  // Dictation: the model is used to score the trace but never drawn, and there is no demo.
  hideGuide?: boolean;
  onChange(evaluation: TraceEvaluation, strokes: Stroke[]): void;
};

const NO_REFERENCE: Stroke[] = [];
const DEMO_DURATION_MS = 1600;
const DEMO_HOLD_MS = 1200;

// Portion of each reference stroke drawn at a given demo progress, strokes played one after another.
export function demoStrokes(reference: Stroke[], progress: number): Stroke[] {
  const played = progress * reference.length;
  return reference.flatMap((stroke, index) => {
    const portion = Math.max(0, Math.min(1, played - index));
    if (portion === 0) return [];
    const sampled = resampleStroke(stroke, 32);
    return [sampled.slice(0, Math.max(2, Math.ceil(portion * sampled.length)))];
  });
}

function canvasPoint(canvas: HTMLCanvasElement, event: React.PointerEvent<HTMLCanvasElement>): Point {
  const rect = canvas.getBoundingClientRect();
  return { x: event.clientX - rect.left, y: event.clientY - rect.top };
}

export function TraceCanvas({ reference = NO_REFERENCE, targetGlyph, hideGuide = false, onChange }: TraceCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const glyphMask = useRef<GlyphMask | null>(null);
  const active = useRef<{ pointerId: number; startedAt: number; points: Stroke } | null>(null);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [demoProgress, setDemoProgress] = useState<number | null>(null);
  const demoTimers = useRef<{ frame?: number; hide?: number }>({});

  // Paints the guide, committed strokes and the stroke in progress. The canvas is only
  // resized when its box changes, and the glyph mask is only rebuilt on request so a
  // pointer move never pays for a full-canvas getImageData.
  const paint = useCallback(({ refreshMask = false }: { refreshMask?: boolean } = {}) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let context: CanvasRenderingContext2D | null = null;
    try { context = canvas.getContext("2d"); } catch { return; }
    if (!context) return;
    const { width, height } = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const pixelWidth = Math.max(1, Math.round(width * dpr));
    const pixelHeight = Math.max(1, Math.round(height * dpr));
    const resized = canvas.width !== pixelWidth || canvas.height !== pixelHeight;
    if (resized) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.clearRect(0, 0, width, height);
    context.lineCap = "round";
    context.lineJoin = "round";
    // Colors follow the light or dark theme.
    const styles = getComputedStyle(document.documentElement);
    const color = (name: string, fallback: string) => styles.getPropertyValue(name).trim() || fallback;
    const ink = color("--ink", "#082e4a");
    if (reference.length && !hideGuide) {
      context.setLineDash([7, 8]);
      context.strokeStyle = color("--trace-guide", "#b8b8b4");
      context.lineWidth = 5;
      for (const stroke of reference) drawStroke(context, stroke.map((point) => ({ x: point.x * width, y: point.y * height })));
      if (demoProgress !== null) {
        context.setLineDash([]);
        context.strokeStyle = color("--trace-demo", "#e8a33d");
        context.lineWidth = 9;
        for (const stroke of demoStrokes(reference, demoProgress)) drawStroke(context, stroke.map((point) => ({ x: point.x * width, y: point.y * height })));
      }
    } else if (targetGlyph) {
      context.setLineDash([]);
      context.globalAlpha = 0.2;
      context.fillStyle = ink;
      const arabicFamily = styles.getPropertyValue("--font-noto-naskh-arabic").trim() || '"Noto Naskh Arabic"';
      context.font = `${Math.round(height * 0.72)}px ${arabicFamily}, serif`;
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(targetGlyph, width / 2, height / 2);
      context.globalAlpha = 1;
      if (refreshMask || resized || !glyphMask.current) {
        try { glyphMask.current = glyphMaskFromDevicePixels(context.getImageData(0, 0, canvas.width, canvas.height), dpr); } catch { glyphMask.current = null; }
      }
      if (hideGuide) context.clearRect(0, 0, width, height);
    }
    context.setLineDash([]);
    context.strokeStyle = ink;
    context.lineWidth = 7;
    for (const stroke of strokes) drawStroke(context, stroke);
    if (active.current) drawStroke(context, active.current.points);
  }, [demoProgress, hideGuide, reference, strokes, targetGlyph]);

  // The glyph mask only depends on the glyph, the canvas size and the loaded font, so it is
  // rebuilt when the glyph changes or fonts finish loading, never on each repaint.
  const latestPaint = useRef(paint);
  useEffect(() => { latestPaint.current = paint; paint(); }, [paint]);
  useEffect(() => {
    let mounted = true;
    latestPaint.current({ refreshMask: true });
    if (targetGlyph) void document.fonts?.ready.then(() => { if (mounted) latestPaint.current({ refreshMask: true }); });
    return () => { mounted = false; };
  }, [targetGlyph]);

  useEffect(() => () => {
    if (demoTimers.current.frame !== undefined) cancelAnimationFrame(demoTimers.current.frame);
    window.clearTimeout(demoTimers.current.hide);
  }, []);

  function playDemo() {
    if (demoTimers.current.frame !== undefined) cancelAnimationFrame(demoTimers.current.frame);
    window.clearTimeout(demoTimers.current.hide);
    setDemoProgress(0);
    const startedAt = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / DEMO_DURATION_MS);
      setDemoProgress(progress);
      if (progress < 1) demoTimers.current.frame = requestAnimationFrame(tick);
      else demoTimers.current.hide = window.setTimeout(() => setDemoProgress(null), DEMO_HOLD_MS);
    };
    demoTimers.current.frame = requestAnimationFrame(tick);
  }

  function update(next: Stroke[]) {
    setStrokes(next);
    const evaluation = reference.length
      ? evaluateTrace(next, reference.map((stroke) => stroke.map((point) => ({ x: point.x * 300, y: point.y * 300 }))))
      : glyphMask.current
        ? evaluateGlyphTrace(next, glyphMask.current)
        : { score: 0, passed: false, reversed: false, missingStrokes: 0 };
    onChange(evaluation, next);
  }

  return (
    <div>
      <div className="relative aspect-square overflow-hidden rounded-[1.5rem] border border-line bg-surface shadow-inner">
        <canvas
          ref={canvasRef}
          aria-label="Zone de tracé"
          className="size-full touch-none"
          onPointerDown={(event) => {
            if (!event.isPrimary || active.current) return;
            event.currentTarget.setPointerCapture?.(event.pointerId);
            active.current = { pointerId: event.pointerId, startedAt: performance.now(), points: [canvasPoint(event.currentTarget, event)] };
          }}
          onPointerMove={(event) => {
            if (active.current?.pointerId !== event.pointerId) return;
            active.current.points.push(canvasPoint(event.currentTarget, event));
            paint();
          }}
          onPointerUp={(event) => {
            const capture = active.current;
            if (!capture || capture.pointerId !== event.pointerId) return;
            capture.points.push(canvasPoint(event.currentTarget, event));
            active.current = null;
            if (!acceptStroke({ durationMs: performance.now() - capture.startedAt, points: capture.points, isPrimary: event.isPrimary, cancelled: false })) { paint(); return; }
            update([...strokes, capture.points]);
          }}
          onPointerCancel={(event) => {
            if (active.current?.pointerId !== event.pointerId) return;
            active.current = null;
            paint();
          }}
        />
        {demoProgress !== null && <div className="pointer-events-none absolute inset-x-4 top-4 rounded-xl bg-saffron px-4 py-3 text-center text-sm font-semibold text-ink">Suivez le guide proposé, puis tracez à votre tour.</div>}
      </div>
      <p className="mt-3 text-center text-xs text-muted">{hideGuide ? "Tracez de mémoire, sans modèle." : reference.length ? "Guide proposé à partir des indications éditoriales du cours." : "Suivez la silhouette de la lettre avec votre doigt."}</p>
      <div className={`mt-4 grid gap-3 ${hideGuide ? "grid-cols-2" : "grid-cols-3"}`}>
        {!hideGuide && <button type="button" aria-label="Revoir le geste" onClick={playDemo} className="min-h-16 rounded-2xl bg-surface text-xs font-semibold"><RotateCcw className="mx-auto mb-1" size={20} />Revoir</button>}
        <button type="button" aria-label="Annuler le dernier trait" disabled={!strokes.length} onClick={() => update(strokes.slice(0, -1))} className="min-h-16 rounded-2xl bg-surface text-xs font-semibold disabled:opacity-40"><Undo2 className="mx-auto mb-1" size={20} />Annuler</button>
        <button type="button" aria-label="Effacer le tracé" disabled={!strokes.length} onClick={() => update([])} className="min-h-16 rounded-2xl bg-surface text-xs font-semibold disabled:opacity-40"><Trash2 className="mx-auto mb-1" size={20} />Effacer</button>
      </div>
    </div>
  );
}

function drawStroke(context: CanvasRenderingContext2D, stroke: Stroke) {
  if (!stroke.length) return;
  context.beginPath();
  context.moveTo(stroke[0].x, stroke[0].y);
  for (const point of stroke.slice(1)) context.lineTo(point.x, point.y);
  context.stroke();
}
