import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AudioButton } from "./audio-button";

describe("AudioButton", () => {
  it("keeps the exercise usable when offline and no Arabic voice exists", async () => {
    const speak = vi.fn().mockResolvedValue({ ok: false, reason: "voice-unavailable" });
    const onUnavailable = vi.fn();
    render(<AudioButton text="بَ" slug="audio/lettres/ba.mp3" speak={speak} onUnavailable={onUnavailable} />);

    await userEvent.click(screen.getByRole("button", { name: /écouter/i }));

    expect(await screen.findByText(/audio indisponible/i)).toBeVisible();
    expect(screen.getByRole("button", { name: /écouter/i })).toBeEnabled();
    expect(onUnavailable).toHaveBeenCalledOnce();
  });
});
