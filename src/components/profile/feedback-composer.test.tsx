import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { FeedbackComposer } from "./feedback-composer";

describe("FeedbackComposer", () => {
  it("requires a message and prepares an email link without claiming delivery", async () => {
    render(<FeedbackComposer page="/profil" version="0.1.0" />);
    expect(screen.getByText(/ne stocke pas votre message/i)).toBeVisible();

    await userEvent.click(screen.getByRole("button", { name: "Préparer l’e-mail" }));
    expect(screen.getByRole("textbox", { name: /message/i })).toBeInvalid();

    await userEvent.selectOptions(screen.getByRole("combobox", { name: /catégorie/i }), "Tracé");
    await userEvent.type(screen.getByRole("textbox", { name: /message/i }), "Le guide & les points sont utiles 🙂");
    await userEvent.click(screen.getByRole("button", { name: "Préparer l’e-mail" }));

    const link = screen.getByRole("link", { name: "Ouvrir mon application e-mail" });
    expect(link).toHaveAttribute("href", expect.stringContaining("mailto:diallo.tsadou08@gmail.com"));
    expect(screen.getByText(/vérifiez le message/i)).toBeVisible();
    expect(screen.queryByText(/message envoyé/i)).not.toBeInTheDocument();
  });

  it("copies the prepared body", async () => {
    const copyText = vi.fn().mockResolvedValue(undefined);
    render(<FeedbackComposer page="/profil" version="0.1.0" copyText={copyText} />);
    await userEvent.type(screen.getByRole("textbox", { name: /message/i }), "Améliorer le tracé");
    await userEvent.click(screen.getByRole("button", { name: "Préparer l’e-mail" }));
    await userEvent.click(screen.getByRole("button", { name: "Copier le message" }));
    expect(copyText).toHaveBeenCalledWith(expect.stringContaining("Améliorer le tracé"));
    expect(screen.getByRole("status")).toHaveTextContent("Message copié");
  });

  it("keeps the message visible when clipboard access fails", async () => {
    const copyText = vi.fn().mockRejectedValue(new Error("blocked"));
    render(<FeedbackComposer page="/profil" version="0.1.0" copyText={copyText} />);
    await userEvent.type(screen.getByRole("textbox", { name: /message/i }), "Mon retour important");
    await userEvent.click(screen.getByRole("button", { name: "Préparer l’e-mail" }));
    await userEvent.click(screen.getByRole("button", { name: "Copier le message" }));
    expect(screen.getByRole("status")).toHaveTextContent("Impossible de copier automatiquement");
    expect((screen.getByRole("textbox", { name: "Message à copier manuellement" }) as HTMLTextAreaElement).value).toContain("Mon retour important");
  });

  it("rejects whitespace and invalidates a prepared email when any field changes", async () => {
    render(<FeedbackComposer page="/profil" version="0.1.0" />);
    const message = screen.getByRole("textbox", { name: /message/i });
    await userEvent.type(message, "   ");
    await userEvent.click(screen.getByRole("button", { name: "Préparer l’e-mail" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Saisissez un message");

    await userEvent.clear(message);
    await userEvent.type(message, "Une suggestion");
    await userEvent.click(screen.getByRole("button", { name: "Préparer l’e-mail" }));
    expect(screen.getByRole("link", { name: "Ouvrir mon application e-mail" })).toBeVisible();
    await userEvent.selectOptions(screen.getByRole("combobox", { name: /catégorie/i }), "Audio");
    expect(screen.queryByRole("link", { name: "Ouvrir mon application e-mail" })).not.toBeInTheDocument();
  });
});
