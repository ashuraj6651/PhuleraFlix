/**
 * Demo catalog seeder (optional, sandbox/preview convenience).
 *
 * Run:  bun scripts/seed-demo.ts   (or: bun run seed)
 *
 * Creates a handful of clearly-labelled DEMO titles so the homepage has
 * content to show before the owner registers their real Mux playback IDs
 * through the dashboard. Their playback IDs are placeholders and will show
 * a player error until replaced — exactly like real unverified assets.
 * Demo rows can be deleted from /admin/content like any other content.
 */
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

type DemoMovie = {
  title: string;
  description: string;
  year: number;
  durationSec: number;
  genres: string[];
  seed: string;
  playbackId: string;
};

type DemoSeries = {
  title: string;
  description: string;
  year: number;
  genres: string[];
  seed: string;
  seasons: { number: number; episodes: { number: number; title: string; playbackId: string }[] }[];
};

const MOVIES: DemoMovie[] = [
  {
    title: "Demo · Midnight in Phulera",
    description:
      "Sample entry created by scripts/seed-demo.ts. Replace the playback ID from /admin/content with your own Mux playback ID to stream real video.",
    year: 2024,
    durationSec: 6120,
    genres: ["Drama", "Mystery"],
    seed: "phulera-midnight",
    playbackId: "DEMOPLACEHOLDER1",
  },
  {
    title: "Demo · The Long Monsoon",
    description: "Sample entry — swap the playback ID in the dashboard to stream your own asset.",
    year: 2023,
    durationSec: 5400,
    genres: ["Drama"],
    seed: "phulera-monsoon",
    playbackId: "DEMOPLACEHOLDER2",
  },
  {
    title: "Demo · Rooftop Sessions",
    description: "Sample entry — a light documentary placeholder for your catalog.",
    year: 2025,
    durationSec: 3900,
    genres: ["Documentary", "Music"],
    seed: "phulera-rooftop",
    playbackId: "DEMOPLACEHOLDER3",
  },
  {
    title: "Demo · Last Train Home",
    description: "Sample entry — replace with a title you own the rights to host.",
    year: 2022,
    durationSec: 6600,
    genres: ["Thriller"],
    seed: "phulera-train",
    playbackId: "DEMOPLACEHOLDER4",
  },
];

const SERIES: DemoSeries[] = [
  {
    title: "Demo · Phulera Diaries",
    description: "Sample series with two seasons to demonstrate seasons and episode playback.",
    year: 2025,
    genres: ["Comedy", "Slice of Life"],
    seed: "phulera-diaries",
    seasons: [
      {
        number: 1,
        episodes: [
          { number: 1, title: "Welcome to Phulera", playbackId: "DEMOPLACEHOLDER5" },
          { number: 2, title: "The Panchayat Cup", playbackId: "DEMOPLACEHOLDER6" },
        ],
      },
      {
        number: 2,
        episodes: [{ number: 1, title: "New Neighbours", playbackId: "DEMOPLACEHOLDER7" }],
      },
    ],
  },
];

const poster = (seed: string) => `https://picsum.photos/seed/${seed}/600/900`;
const backdrop = (seed: string) => `https://picsum.photos/seed/${seed}-bd/1600/900`;

async function main() {
  let created = 0;

  for (const m of MOVIES) {
    const exists = await db.content.findFirst({ where: { title: m.title } });
    if (exists) continue;
    await db.content.create({
      data: {
        title: m.title,
        searchTitle: m.title.toLowerCase(),
        description: m.description,
        type: "MOVIE",
        posterUrl: poster(m.seed),
        backdropUrl: backdrop(m.seed),
        releaseYear: m.year,
        durationSec: m.durationSec,
        status: "PUBLISHED",
        featured: m.seed === "phulera-midnight",
        publishedAt: new Date(),
        genres: {
          create: m.genres.map((name) => ({ genre: { connectOrCreate: { where: { name }, create: { name } } } })),
        },
        videoAssets: {
          create: {
            muxPlaybackId: m.playbackId,
            status: "UNVERIFIED",
            statusMessage: "Demo playback ID — replace with your own Mux playback ID.",
            isPrimary: true,
            durationSec: m.durationSec,
            label: "Main feature (demo)",
          },
        },
      },
    });
    created++;
  }

  for (const s of SERIES) {
    const exists = await db.content.findFirst({ where: { title: s.title } });
    if (exists) continue;
    const content = await db.content.create({
      data: {
        title: s.title,
        searchTitle: s.title.toLowerCase(),
        description: s.description,
        type: "SERIES",
        posterUrl: poster(s.seed),
        backdropUrl: backdrop(s.seed),
        releaseYear: s.year,
        status: "PUBLISHED",
        featured: false,
        publishedAt: new Date(),
        genres: {
          create: s.genres.map((name) => ({ genre: { connectOrCreate: { where: { name }, create: { name } } } })),
        },
      },
    });
    for (const season of s.seasons) {
      const createdSeason = await db.season.create({
        data: {
          contentId: content.id,
          seasonNumber: season.number,
          title: `Season ${season.number}`,
        },
      });
      for (const e of season.episodes) {
        await db.episode.create({
          data: {
            seasonId: createdSeason.id,
            contentId: content.id,
            episodeNumber: e.number,
            title: e.title,
            durationSec: 2400,
            videoAssets: {
              create: {
                muxPlaybackId: e.playbackId,
                status: "UNVERIFIED",
                statusMessage: "Demo playback ID — replace with your own Mux playback ID.",
                isPrimary: true,
                durationSec: 2400,
              },
            },
          },
        });
      }
    }
    created++;
  }

  console.log(`Seeded ${created} demo title(s). Manage or delete them at /admin/content.`);
  console.log("Their playback IDs are placeholders — the player will show an error until you replace them.");
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
