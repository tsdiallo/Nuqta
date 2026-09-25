import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TraceCanvas } from "./trace-canvas";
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
});
