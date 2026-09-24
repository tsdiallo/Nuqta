import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { NameEditor } from "./name-editor";

describe("NameEditor", () => {
  it("edits and saves the learner name", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<NameEditor firstName="Aïcha" onSave={onSave} />);

    const input = screen.getByRole("textbox", { name: /votre prénom/i });
    await userEvent.clear(input);
    await userEvent.type(input, "  Mariam  ");
    await userEvent.click(screen.getByRole("button", { name: "Enregistrer" }));

    expect(onSave).toHaveBeenCalledWith("Mariam");
    expect(input).toHaveValue("Mariam");
    expect(await screen.findByRole("status")).toHaveTextContent("Prénom mis à jour");
  });

  it("allows the learner to remove the name", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<NameEditor firstName="<b>Ali</b>" onSave={onSave} />);
    expect(document.querySelector("b")).toBeNull();

    await userEvent.clear(screen.getByRole("textbox", { name: /votre prénom/i }));
    await userEvent.click(screen.getByRole("button", { name: "Enregistrer" }));

    expect(onSave).toHaveBeenCalledWith(null);
  });

  it("adopts a name that arrives after hydration without overwriting an active edit", async () => {
    const onSave = vi.fn();
    const { rerender } = render(<NameEditor firstName={null} onSave={onSave} />);
    const input = screen.getByRole("textbox", { name: /votre prénom/i });
    rerender(<NameEditor firstName="Aïcha" onSave={onSave} />);
    expect(input).toHaveValue("Aïcha");

    await userEvent.clear(input);
    await userEvent.type(input, "Mariam");
    rerender(<NameEditor firstName="Fatima" onSave={onSave} />);
    expect(input).toHaveValue("Mariam");
  });
});
