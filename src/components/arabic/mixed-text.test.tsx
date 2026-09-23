import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MixedText } from "./mixed-text";

describe("MixedText", () => {
  it("isolates Arabic runs inside French text", () => {
    render(<MixedText>Exemple : شَمْس · chams</MixedText>);

    const arabic = screen.getByText("شَمْس");
    expect(arabic).toHaveAttribute("lang", "ar");
    expect(arabic).toHaveAttribute("dir", "rtl");
    expect(screen.getByText(/Exemple/)).toBeInTheDocument();
  });
});
