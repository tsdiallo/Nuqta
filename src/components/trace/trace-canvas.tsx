"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { RotateCcw, Trash2, Undo2 } from "lucide-react";
import { acceptStroke, evaluateTrace, type TraceEvaluation } from "@/features/trace/evaluate";
import type { Point, Stroke } from "@/features/trace/geometry";
import { evaluateGlyphTrace, glyphMaskFromDevicePixels, type GlyphMask } from "@/features/trace/glyph-mask";

type TraceCanvasProps = {
  reference?: Stroke[];
  targetGlyph?: string;
  onChange(evaluation: TraceEvaluation, strokes: Stroke[]): void;
};

const NO_REFERENCE: Stroke[] = [];

function canvasPoint(canvas: HTMLCanvasElement, event: React.PointerEvent<HTMLCanvasElement>): Point {
  const rect = canvas.getBoundingClientRect();
  return { x: event.clientX - rect.left, y: event.clientY - rect.top };
}

export function TraceCanvas({ reference = NO_REFERENCE, targetGlyph, onChange }: TraceCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const glyphMask = useRef<GlyphMask | null>(null);
  const active = useRef<{ pointerId: number; startedAt: number; points: Stroke } | null>(null);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [demo, setDemo] = useState(false);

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
    if (reference.length) {
      context.setLineDash([7, 8]);
      context.strokeStyle = "#B8B8B4";
      context.lineWidth = 5;
      for (const stroke of reference) drawStroke(context, stroke.map((point) => ({ x: point.x * width, y: point.y * height })));
    } else if (targetGlyph) {
      context.setLineDash([]);
      context.globalAlpha = 0.2;
      context.fillStyle = "#082E4A";
      const arabicFamily = getComputedStyle(document.documentElement).getPropertyValue("--font-noto-naskh-arabic").trim() || '"Noto Naskh Arabic"';
      context.font = `${Math.round(height * 0.72)}px ${arabicFamily}, serif`;
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(targetGlyph, width / 2, height / 2);
      context.globalAlpha = 1;
      if (refreshMask || resized || !glyphMask.current) {
        try { glyphMask.current = glyphMaskFromDevicePixels(context.getImageData(0, 0, canvas.width, canvas.height), dpr); } catch { glyphMask.current = null; }
      }
    }
    context.setLineDash([]);
    context.strokeStyle = "#082E4A";
    context.lineWidth = 7;
    for (const stroke of strokes) drawStroke(context, stroke);
    if (active.current) drawStroke(context, active.current.points);
  }, [reference, strokes, targetGlyph]);

  useEffect(() => { paint({ refreshMask: true }); }, [paint]);
  useEffect(() => {
    let mounted = true;
    if (targetGlyph) void document.fonts?.ready.then(() => { if (mounted) paint({ refreshMask: true }); });
    return () => { mounted = false; };
  }, [paint, targetGlyph]);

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
        {demo && <div className="pointer-events-none absolute inset-x-4 top-4 rounded-xl bg-saffron px-4 py-3 text-center text-sm font-semibold text-ink">Suivez le guide proposé, puis tracez à votre tour.</div>}
      </div>
      <p className="mt-3 text-center text-xs text-muted">{reference.length ? "Guide proposé à partir des indications éditoriales du cours." : "Suivez la silhouette de la lettre avec votre doigt."}</p>
      <div className="mt-4 grid grid-cols-3 gap-3">
        <button type="button" aria-label="Revoir le geste" onClick={() => setDemo(true)} className="min-h-16 rounded-2xl bg-surface text-xs font-semibold"><RotateCcw className="mx-auto mb-1" size={20} />Revoir</button>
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
