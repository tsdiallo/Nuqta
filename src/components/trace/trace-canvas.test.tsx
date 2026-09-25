import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { demoStrokes, TraceCanvas } from "./trace-canvas";
import { TraceExercise } from "@/components/exercises/trace-exercise";
import type { Exercise } from "@/features/curriculum/schema";

describe("TraceCanvas", () => {
  const context = {
    scale: vi.fn(), setTransform: vi.fn(), clearRect: vi.fn(), setLineDash: vi.fn(), beginPath: vi.fn(), moveTo: vi.fn(), lineTo: vi.fn(), stroke: vi.fn(), fillText: vi.fn(),
    getImageData: vi.fn(() => ({ width: 300, height: 300, data: new Uint8ClampedArray(300 * 300 * 4) })),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context as unknown as CanvasRenderingContext2D);
  });

  it("exposes replay, undo and clear controls", async () => {
    render(<TraceCanvas reference={[[{ x: 0, y: 0 }, { x: 1, y: 1 }]]} onChange={() => undefined} />);
    expect(screen.getByRole("button", { name: /revoir le geste/i })).toBeEnabled();
    expect(screen.getByRole("button", { name: /annuler le dernier trait/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /effacer/i })).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: /revoir le geste/i }));
    expect(screen.getByText(/suivez le guide/i)).toBeVisible();
  });

  it("renders a scoreable canvas for a letter without editorial strokes", () => {
    const exercise = {
      id: "trace-jim",
      type: "tracage",
      consigne: "Trace la lettre.",
      question: "Reproduis ج.",
      arabe: "ج",
    } satisfies Exercise;

    render(<TraceExercise exercise={exercise} onAnswer={vi.fn()} disabled={false} />);

    expect(screen.getByLabelText("Zone de tracé")).toBeInTheDocument();
    expect(screen.queryByText("Tracé guidé en préparation")).not.toBeInTheDocument();
    expect(context.fillText).toHaveBeenCalledWith("ج", expect.any(Number), expect.any(Number));
  });

  it("offers a keyboard-accessible unscored continuation", async () => {
    const onAnswer = vi.fn();
    render(<TraceExercise exercise={{ id: "trace", type: "tracage", consigne: "Tracez.", question: "Tracez ب.", arabe: "ب" }} onAnswer={onAnswer} disabled={false} />);
    await userEvent.click(screen.getByRole("button", { name: /continuer sans notation/i }));
    expect(onAnswer).toHaveBeenCalledWith(expect.objectContaining({ skipped: true }));
  });

  it("draws the stroke in progress without rebuilding the glyph mask on every move", () => {
    render(<TraceCanvas targetGlyph="ج" onChange={() => undefined} />);
    const canvas = screen.getByLabelText("Zone de tracé");
    const maskBuilds = context.getImageData.mock.calls.length;
    context.lineTo.mockClear();

    fireEvent.pointerDown(canvas, { pointerId: 1, isPrimary: true, clientX: 10, clientY: 10 });
    fireEvent.pointerMove(canvas, { pointerId: 1, isPrimary: true, clientX: 40, clientY: 30 });
    fireEvent.pointerMove(canvas, { pointerId: 1, isPrimary: true, clientX: 70, clientY: 50 });

    expect(context.lineTo).toHaveBeenCalledWith(70, 50);
    expect(context.getImageData.mock.calls.length).toBe(maskBuilds);
  });

  it("replays the guide stroke by stroke, then hides the demo", () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "setTimeout", "clearTimeout", "performance"] });
    try {
      render(<TraceCanvas reference={[[{ x: 0, y: 0 }, { x: 1, y: 0 }], [{ x: 0, y: 1 }, { x: 1, y: 1 }]]} onChange={() => undefined} />);
      fireEvent.click(screen.getByRole("button", { name: /revoir le geste/i }));
      expect(screen.getByText(/suivez le guide/i)).toBeVisible();
      act(() => { vi.advanceTimersByTime(4000); });
      expect(screen.queryByText(/suivez le guide/i)).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });
  it("dictation scores against the letter without drawing it or offering a demo", async () => {
    const onAnswer = vi.fn();
    render(<TraceExercise exercise={{ id: "d", type: "tracage", consigne: "Écoutez.", question: "Tracez la lettre que vous entendez.", arabe: "ج", audio: "audio/lettres/jim.mp3" }} onAnswer={onAnswer} disabled={false} dictation />);
    expect(screen.getByRole("button", { name: "Écouter" })).toBeVisible();
    expect(screen.queryByText("ج")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /revoir le geste/i })).not.toBeInTheDocument();
    expect(screen.getByText("Tracez de mémoire, sans modèle.")).toBeVisible();
    // The glyph is rendered once to build the scoring mask, then cleared.
    expect(context.fillText).toHaveBeenCalledWith("ج", expect.any(Number), expect.any(Number));
    expect(context.clearRect.mock.calls.length).toBeGreaterThan(context.fillText.mock.calls.length);
  });
});

describe("demoStrokes", () => {
  const reference = [[{ x: 0, y: 0 }, { x: 1, y: 0 }], [{ x: 0, y: 1 }, { x: 1, y: 1 }]];

  it("plays strokes one after another", () => {
    expect(demoStrokes(reference, 0)).toEqual([]);
    const half = demoStrokes(reference, 0.5);
    expect(half).toHaveLength(1);
    expect(half[0].at(-1)).toEqual({ x: 1, y: 0 });
    const threeQuarters = demoStrokes(reference, 0.75);
    expect(threeQuarters).toHaveLength(2);
    expect(threeQuarters[1].at(-1)!.x).toBeCloseTo(0.5, 1);
    expect(demoStrokes(reference, 1)[1].at(-1)).toEqual({ x: 1, y: 1 });
  });
});
