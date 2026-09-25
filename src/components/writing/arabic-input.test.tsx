import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ArabicInput } from "./arabic-input";

function Harness({ keyboard, onSubmit = () => {} }: { keyboard: "nuqta" | "native"; onSubmit?: () => void }) {
  const [value, setValue] = useState("");
  return <ArabicInput label="Réponse" value={value} onChange={setValue} onSubmit={onSubmit} keyboard={keyboard} />;
}

describe("ArabicInput", () => {
  it("types letters and vowels with the Nuqta keyboard, and erases one mark at a time", async () => {
    const user = userEvent.setup();
    render(<Harness keyboard="nuqta" />);
    const field = screen.getByRole("textbox", { name: "Réponse" });
    expect(field).toHaveAttribute("inputmode", "none");
    await user.click(screen.getByRole("button", { name: "ب" }));
    await user.click(screen.getByRole("button", { name: "Fatha" }));
    await user.click(screen.getByRole("button", { name: "ا" }));
    await user.click(screen.getByRole("button", { name: "ب" }));
    expect(field).toHaveValue("بَاب");
    await user.click(screen.getByRole("button", { name: "Effacer" }));
    await user.click(screen.getByRole("button", { name: "Effacer" }));
    expect(field).toHaveValue("بَ");
    await user.click(screen.getByRole("button", { name: "Effacer" }));
    expect(field).toHaveValue("ب");
  });

  it("hides the Nuqta keyboard for the phone's own keyboard and submits on Enter", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<Harness keyboard="native" onSubmit={onSubmit} />);
    expect(screen.queryByRole("group", { name: "Clavier arabe" })).not.toBeInTheDocument();
    const field = screen.getByRole("textbox", { name: "Réponse" });
    await user.type(field, "بيت{Enter}");
    expect(field).toHaveValue("بيت");
    expect(onSubmit).toHaveBeenCalledOnce();
  });
});
