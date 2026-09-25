import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { DailyGoalPicker } from "./daily-goal-picker";

it("lets the learner pick a daily XP goal", async () => {
  const onChange = vi.fn();
  render(<DailyGoalPicker goal={20} onChange={onChange} />);
  expect(screen.getByRole("radio", { name: /Régulier/ })).toBeChecked();
  await userEvent.click(screen.getByRole("radio", { name: /Intense/ }));
  expect(onChange).toHaveBeenCalledWith(30);
});
