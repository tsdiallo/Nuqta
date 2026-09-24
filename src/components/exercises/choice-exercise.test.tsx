import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";

vi.mock("@/components/arabic/audio-button", () => ({
  AudioButton: ({ onUnavailable }: { onUnavailable(): void }) => <button type="button" onClick={onUnavailable}>Simuler un audio indisponible</button>,
}));

import { ChoiceExercise } from "./choice-exercise";

it("offers an unscored continuation only after audio playback is unavailable", async () => {
  const onAnswer = vi.fn();
  render(<ChoiceExercise exercise={{ id: "listen", type: "ecoute_audio", consigne: "Écoutez.", question: "Quelle lettre ?", audio: "audio/lettres/ba.mp3", reponse: "ب" }} choices={["ب", "ت"]} disabled={false} onAnswer={onAnswer} />);
  expect(screen.queryByRole("button", { name: "Continuer sans notation" })).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Simuler un audio indisponible" }));
  await userEvent.click(screen.getByRole("button", { name: "Continuer sans notation" }));
  expect(onAnswer).toHaveBeenCalledWith({ skipped: true });
});
