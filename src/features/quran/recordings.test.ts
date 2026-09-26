import { describe, expect, it } from "vitest";
import { formatDuration, recordingMimeType } from "./recordings";

describe("recordings", () => {
  it("picks the first audio format the browser records", () => {
    expect(recordingMimeType((type) => type === "audio/mp4")).toBe("audio/mp4");
    expect(recordingMimeType(() => true)).toBe("audio/webm;codecs=opus");
    expect(recordingMimeType(() => false)).toBeUndefined();
  });

  it("formats a duration as minutes and seconds", () => {
    expect([formatDuration(4400), formatDuration(65_000)]).toEqual(["0:04", "1:05"]);
  });
});
