import { prisma } from "../src/lib/prisma.js";

const genres = [
  "Action",
  "Fantasy",
  "Comedy",
  "Romance",
  "Sci-Fi",
  "Slice of Life",
];
const studios = ["MAPPA", "Ufotable", "Kyoto Animation", "Bones", "Madhouse"];

const animes = [
  ["Jujutsu Kaisen", 24, "completed", 8.7, "Action", "MAPPA"],
  ["Chainsaw Man", 12, "completed", 8.5, "Action", "MAPPA"],
  ["Demon Slayer", 26, "completed", 8.6, "Fantasy", "Ufotable"],
  ["Fate/Zero", 25, "completed", 8.3, "Fantasy", "Ufotable"],
  ["K-On!", 14, "completed", 7.8, "Slice of Life", "Kyoto Animation"],
  ["Violet Evergarden", 13, "watching", 8.5, "Fantasy", "Kyoto Animation"],
  ["Mob Psycho 100", 12, "completed", 8.6, "Comedy", "Bones"],
  ["My Hero Academia", 13, "watching", 7.9, "Action", "Bones"],
  [
    "Fullmetal Alchemist: Brotherhood",
    64,
    "completed",
    9.1,
    "Fantasy",
    "Bones",
  ],
  ["Death Note", 37, "completed", 8.6, "Sci-Fi", "Madhouse"],
  ["Hunter x Hunter", 148, "planned", null, "Action", "Madhouse"],
  ["Toradora!", 25, "planned", null, "Romance", "Kyoto Animation"],
];

// bersihkan data lama (urutan penting karena relasi)
await prisma.anime.deleteMany();
await prisma.studio.deleteMany();
await prisma.genre.deleteMany();

const genreId = {};
for (const name of genres) {
  genreId[name] = (await prisma.genre.create({ data: { name } })).id;
}

const studioId = {};
for (const name of studios) {
  studioId[name] = (await prisma.studio.create({ data: { name } })).id;
}

for (const [title, episodes, status, rating, genre, studio] of animes) {
  await prisma.anime.create({
    data: {
      title,
      episodes,
      status,
      rating,
      genreId: genreId[genre],
      studioId: studioId[studio],
    },
  });
}

console.log(
  `Seed selesai: ${genres.length} genre, ${studios.length} studio, ${animes.length} anime`,
);
await prisma.$disconnect();
