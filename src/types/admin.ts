/** Types shared by the admin dashboard client components (JSON-serialized). */

export type AdminAssetRow = {
  id: string;
  label: string | null;
  muxPlaybackId: string;
  muxAssetId: string | null;
  status: string;
  statusMessage: string | null;
  isPrimary: boolean;
  playbackPolicy: string;
  durationSec: number | null;
  updatedAt: string;
};

export type AdminEpisodeRow = {
  id: string;
  episodeNumber: number;
  title: string;
  description: string | null;
  durationSec: number | null;
  posterUrl: string | null;
  published: boolean;
  updatedAt: string;
  videoAssets: AdminAssetRow[];
};

export type AdminSeasonRow = {
  id: string;
  seasonNumber: number;
  title: string | null;
  description: string | null;
  episodes: AdminEpisodeRow[];
};

export type AdminGenreGroup = { genre: { name: string } };

export type AdminContentDetail = {
  id: string;
  title: string;
  description: string;
  type: string;
  posterUrl: string | null;
  backdropUrl: string | null;
  releaseYear: number | null;
  language: string | null;
  durationSec: number | null;
  status: string;
  featured: boolean;
  createdAt: string;
  updatedAt: string;
  genres: AdminGenreGroup[];
  videoAssets: AdminAssetRow[];
  seasons: AdminSeasonRow[];
};

export type AdminContentRow = {
  id: string;
  title: string;
  type: string;
  status: string;
  posterUrl: string | null;
  releaseYear: number | null;
  createdAt: string;
  updatedAt: string;
  genres: AdminGenreGroup[];
  videoAssets: { id: string; status: string }[];
  seasons: { id: string; _count: { episodes: number } }[];
  _count: { favorites: number };
};

export type AdminUserRow = {
  id: string;
  email: string;
  name: string | null;
  role: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  _count: { favorites: number; watchProgress: number };
};

export type AdminInviteRow = {
  id: string;
  token: string;
  email: string | null;
  role: string;
  expiresAt: string;
  usedAt: string | null;
  createdAt: string;
  createdBy: { email: string; name: string | null };
  usedBy: { email: string; name: string | null } | null;
};

export type AdminVideoAssetRow = AdminAssetRow & {
  content: { id: string; title: string; type: string; status: string } | null;
  episode: {
    id: string;
    title: string;
    episodeNumber: number;
    season: {
      seasonNumber: number;
      contentId: string;
      content: { title: string };
    };
  } | null;
};

export function assetStatusBadgeClass(status: string): string {
  switch (status) {
    case "READY":
      return "border-green-600/40 bg-green-600/15 text-green-400";
    case "ERRORED":
      return "border-red-600/40 bg-red-600/15 text-red-400";
    default:
      return "border-amber-600/40 bg-amber-600/15 text-amber-400";
  }
}
