import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { InfoTip } from "./info-tip";

describe("InfoTip", () => {
  it("explains on demand and closes with its button, Escape or a touch elsewhere", async () => {
    const user = userEvent.setup();
    render(<div><InfoTip label="La série">Chaque jour compte.</InfoTip><p>Ailleurs</p></div>);
    const toggle = screen.getByRole("button", { name: "Aide : La série" });
    expect(screen.queryByRole("note")).not.toBeInTheDocument();
    await user.click(toggle);
    expect(screen.getByRole("note")).toHaveTextContent("Chaque jour compte.");
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    await user.click(screen.getByRole("button", { name: "Fermer l’aide" }));
    expect(screen.queryByRole("note")).not.toBeInTheDocument();
    await user.click(toggle);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("note")).not.toBeInTheDocument();
    await user.click(toggle);
    await user.click(screen.getByText("Ailleurs"));
    expect(screen.queryByRole("note")).not.toBeInTheDocument();
  });
});
