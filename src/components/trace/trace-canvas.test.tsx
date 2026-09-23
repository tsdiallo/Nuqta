import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TraceCanvas } from "./trace-canvas";

describe("TraceCanvas", () => {
  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
      scale: vi.fn(), clearRect: vi.fn(), setLineDash: vi.fn(), beginPath: vi.fn(), moveTo: vi.fn(), lineTo: vi.fn(), stroke: vi.fn(),
    } as unknown as CanvasRenderingContext2D);
  });

  it("exposes replay, undo and clear controls", async () => {
    render(<TraceCanvas reference={[[{ x: 0, y: 0 }, { x: 1, y: 1 }]]} onChange={() => undefined} />);
    expect(screen.getByRole("button", { name: /revoir le geste/i })).toBeEnabled();
    expect(screen.getByRole("button", { name: /annuler le dernier trait/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /effacer/i })).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: /revoir le geste/i }));
    expect(screen.getByText(/suivez le guide/i)).toBeVisible();
  });
});
