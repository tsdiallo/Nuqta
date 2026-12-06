// « Mes coups de cœur »: whole-surah recitations by Omar Hisham Al-Arabi, played from his
// official channels. Nothing is copied: the videos are embedded from his YouTube channel
// (@OmarHishamAlArabi) and listening offline goes through his official Spotify profile.
// Checked on 2026-12-06 with YouTube's oEmbed (author_url) and the Spotify artist page.

export type FavoriteRecitation = {
  surah: number;
  reciter: string;
  title: string;
  duration: string;
  youtubeId: string;
  spotifyUrl: string;
  spotifyLabel: string;
};

export const OMAR_HISHAM = {
  name: "Omar Hisham Al-Arabi",
  youtube: "https://www.youtube.com/@OmarHishamAlArabi",
  spotify: "https://open.spotify.com/artist/1RlnzIazwomBpkg7vHVs2s",
};

export const FAVORITE_RECITATIONS: readonly FavoriteRecitation[] = [
  {
    surah: 2,
    reciter: OMAR_HISHAM.name,
    title: "Surah Al Baqarah FULL!",
    duration: "1\u00a0h\u00a054",
    youtubeId: "1aDXh6yELHQ",
    spotifyUrl: OMAR_HISHAM.spotify,
    spotifyLabel: "Son profil Spotify",
  },
  {
    surah: 19,
    reciter: OMAR_HISHAM.name,
    title: "Surah Maryam (Be Heaven)",
    duration: "19\u00a0min",
    youtubeId: "K-X0YrHhgq0",
    spotifyUrl: "https://open.spotify.com/track/440z6qH8GTYI32xCApmh9h",
    spotifyLabel: "Sourate Maryam sur Spotify",
  },
];

export const favoriteForSurah = (surah: number) => FAVORITE_RECITATIONS.find((favorite) => favorite.surah === surah) ?? null;

// The privacy-enhanced player: no cookie until the learner presses play.
export const youtubeEmbedUrl = (id: string) => `https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1`;
export const youtubeWatchUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`;
