import { describe, expect, it } from "vitest";
import { FAVORITE_RECITATIONS, favoriteForSurah, youtubeEmbedUrl } from "./favorites";

describe("favorite recitations", () => {
  it("lists Al-Baqara and Maryam, each from an official video and a Spotify link", () => {
    expect(FAVORITE_RECITATIONS.map((favorite) => favorite.surah)).toEqual([2, 19]);
    for (const favorite of FAVORITE_RECITATIONS) {
      expect(favorite.youtubeId).toMatch(/^[\w-]{11}$/);
      expect(favorite.spotifyUrl).toMatch(/^https:\/\/open\.spotify\.com\//);
    }
  });

  it("finds a surah's favorite, and nothing for the others", () => {
    expect(favoriteForSurah(19)?.youtubeId).toBe("K-X0YrHhgq0");
    expect(favoriteForSurah(1)).toBeNull();
  });

  it("embeds from the privacy-enhanced player", () => {
    expect(youtubeEmbedUrl("1aDXh6yELHQ")).toBe("https://www.youtube-nocookie.com/embed/1aDXh6yELHQ?rel=0&playsinline=1");
  });
});
