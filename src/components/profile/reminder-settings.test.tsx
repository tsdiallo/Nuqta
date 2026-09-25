import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ReminderSettings } from "./reminder-settings";

const setup = (result: "scheduled" | "denied" | "unsupported", enabled = false) => {
  const props = { onChange: vi.fn(), enableBackground: vi.fn(async () => result), disableBackground: vi.fn(async () => undefined), downloadCalendar: vi.fn() };
  render(<ReminderSettings reminder={{ enabled, time: "19:00" }} {...props} />);
  return props;
};

describe("ReminderSettings", () => {
  it("enables the reminder and reports background scheduling honestly", async () => {
    const props = setup("scheduled");
    await userEvent.click(screen.getByRole("switch", { name: "Me rappeler de pratiquer" }));
    expect(props.onChange).toHaveBeenCalledWith({ enabled: true, time: "19:00" });
    expect(await screen.findByText(/Le navigateur choisit le moment exact/)).toBeVisible();
  });

  it("points to the calendar when background notifications are unavailable", async () => {
    setup("unsupported");
    await userEvent.click(screen.getByRole("switch", { name: "Me rappeler de pratiquer" }));
    expect(await screen.findByText(/Ajoutez le rappel à votre calendrier : il fonctionne partout/)).toBeVisible();
  });

  it("disables background reminders when switched off", async () => {
    const props = setup("scheduled", true);
    await userEvent.click(screen.getByRole("switch", { name: "Me rappeler de pratiquer" }));
    expect(props.onChange).toHaveBeenCalledWith({ enabled: false, time: "19:00" });
    expect(props.disableBackground).toHaveBeenCalled();
  });

  it("downloads a calendar reminder at the chosen time", async () => {
    const props = setup("scheduled");
    await userEvent.click(screen.getByRole("button", { name: "Ajouter au calendrier" }));
    expect(props.downloadCalendar).toHaveBeenCalledWith("19:00");
  });
});
