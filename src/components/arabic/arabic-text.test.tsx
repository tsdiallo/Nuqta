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

  it("lets a larger size through but keeps the 20px floor for smaller ones", () => {
    render(<><ArabicText className="text-7xl">ب</ArabicText><ArabicText className="text-sm text-muted">ت</ArabicText></>);
    expect(screen.getByText("ب")).toHaveClass("text-7xl");
    expect(screen.getByText("ب")).not.toHaveClass("text-[20px]");
    expect(screen.getByText("ت")).toHaveClass("text-[20px]");
  });
});

