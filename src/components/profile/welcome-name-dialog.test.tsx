import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { WelcomeNameDialog } from "./welcome-name-dialog";

describe("WelcomeNameDialog", () => {
  it("saves a normalized first name", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<WelcomeNameDialog onSave={onSave} />);

    await userEvent.type(screen.getByRole("textbox", { name: /prénom/i }), "  Mariam  ");
    await userEvent.click(screen.getByRole("button", { name: "Continuer" }));

    expect(onSave).toHaveBeenCalledWith("Mariam");
    expect(screen.getByText(/reste uniquement sur cet appareil/i)).toBeVisible();
  });

  it("lets the learner continue without a name", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<WelcomeNameDialog onSave={onSave} />);

    await userEvent.click(screen.getByRole("button", { name: "Plus tard" }));

    expect(onSave).toHaveBeenCalledWith(null);
  });

  it("never interprets a name as HTML", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<WelcomeNameDialog onSave={onSave} />);
    await userEvent.type(screen.getByRole("textbox", { name: /prénom/i }), "<b>Ali</b>");
    expect(screen.getByRole("textbox", { name: /prénom/i })).toHaveValue("<b>Ali</b>");
    expect(document.querySelector("b")).toBeNull();
  });

  it("moves focus inside the modal and keeps keyboard navigation contained", async () => {
    render(<><button type="button">Derrière</button><WelcomeNameDialog onSave={vi.fn()} /></>);
    expect(screen.getByRole("textbox", { name: /prénom/i })).toHaveFocus();
    screen.getByRole("button", { name: "Plus tard" }).focus();
    await userEvent.tab();
    expect(screen.getByRole("textbox", { name: /prénom/i })).toHaveFocus();
    expect(screen.getByRole("button", { name: "Derrière" })).not.toHaveFocus();
  });
});
