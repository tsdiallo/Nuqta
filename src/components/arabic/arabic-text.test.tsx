import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ArabicText } from "./arabic-text";

describe("ArabicText", () => {
  it("isolates vocalized Arabic from French chrome", () => {
    render(<ArabicText>السَّلَامُ ١</ArabicText>);
    const text = screen.getByText("السَّلَامُ ١");
    expect(text).toHaveAttribute("lang", "ar");
    expect(text).toHaveAttribute("dir", "rtl");
    expect(text).toHaveClass("font-arabic", "text-[20px]");
  });
});
