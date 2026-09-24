import { describe, expect, it } from "vitest";
import { buildFeedbackMailto } from "./mailto";

describe("buildFeedbackMailto", () => {
  it("preserves multilingual feedback and reserved characters", () => {
    const href = buildFeedbackMailto({
      category: "Tracé",
      message: "س & ?\nTrès utile 🙂",
      replyTo: " test@example.com ",
      page: "/lecon/n0u2l1",
      version: "0.1.0",
    });
    const url = new URL(href);

    expect(url.protocol).toBe("mailto:");
    expect(url.pathname).toBe("diallo.tsadou08@gmail.com");
    expect(url.searchParams.get("subject")).toBe("[Nuqta] Tracé");
    expect(url.searchParams.get("body")).toContain("س & ?\nTrès utile 🙂");
    expect(url.searchParams.get("body")).toContain("Réponse : test@example.com");
    expect(url.searchParams.get("body")).toContain("Page : /lecon/n0u2l1");
  });

  it("omits an empty reply address", () => {
    const url = new URL(buildFeedbackMailto({ category: "Autre", message: "Une idée", replyTo: "  ", page: "/profil", version: "0.1.0" }));
    expect(url.searchParams.get("body")).not.toContain("Réponse :");
  });
});
