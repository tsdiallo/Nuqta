import { describe, expect, it } from "vitest";
import { formatStudyTime, recordStudy, STUDY_PATH, weekStudy } from "./study-time";

describe("study time", () => {
  it("adds seconds to the local day and forgets old days", () => {
    const now = new Date(2026, 8, 26, 10);
    expect(recordStudy({ "2026-09-26": 30, "2026-01-01": 100 }, 15.4, now)).toEqual({ "2026-09-26": 45 });
  });

  it("sums the week from Monday and counts the days studied", () => {
    // Saturday 26 September 2026: the week began on Monday the 21st.
    const now = new Date(2026, 8, 26, 10);
    expect(weekStudy({ "2026-09-20": 900, "2026-09-21": 600, "2026-09-23": 30, "2026-09-26": 1200 }, now)).toEqual({ seconds: 1830, days: 2 });
    expect(weekStudy({ "2026-09-20": 900 }, new Date(2026, 8, 20, 10))).toEqual({ seconds: 900, days: 1 });
  });

  it("formats minutes and hours", () => {
    expect(formatStudyTime(59)).toBe("0 min");
    expect(formatStudyTime(12 * 60)).toBe("12 min");
    expect(formatStudyTime(65 * 60)).toBe("1 h 05");
  });

  it("counts study pages only", () => {
    expect(["/lecon/n0u1l1", "/coran/2", "/revisions", "/entrainement", "/ecriture"].every((path) => STUDY_PATH.test(path))).toBe(true);
    expect(["/", "/coran", "/profil", "/parcours"].some((path) => STUDY_PATH.test(path))).toBe(false);
  });
});
