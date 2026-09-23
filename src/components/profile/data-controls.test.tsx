import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DataControls } from "./data-controls";

describe("DataControls", () => {
  it("does not reset before explicit confirmation", async () => {
    const reset = vi.fn();
    render(<DataControls onReset={reset} onExport={vi.fn()} />);
    await userEvent.click(screen.getByRole("button", { name: /réinitialiser mes données/i }));
    expect(reset).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeVisible();
  });

  it("resets only after confirmation", async () => {
    const reset = vi.fn();
    render(<DataControls onReset={reset} onExport={vi.fn()} />);
    await userEvent.click(screen.getByRole("button", { name: /réinitialiser mes données/i }));
    await userEvent.click(screen.getByRole("button", { name: "Tout effacer" }));
    expect(reset).toHaveBeenCalledOnce();
  });
});
