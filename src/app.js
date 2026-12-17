import express from "express";
import { crudRouter } from "./lib/crud.js";

const app = express();
app.use(express.json());

app.get("/", (req, res) => {
  res.json({ message: "NimeNime API" });
});

app.use(
  "/genres",
  crudRouter({
    model: "genre",
    fields: ["name"],
    include: { _count: { select: { animes: true } } },
    search: ["name"],
    sortable: ["id", "name"],
  }),
);

app.use(
  "/studios",
  crudRouter({
    model: "studio",
    fields: ["name"],
    include: { _count: { select: { animes: true } } },
    search: ["name"],
    sortable: ["id", "name"],
  }),
);

app.use(
  "/animes",
  crudRouter({
    model: "anime",
    fields: ["title", "episodes", "status", "rating", "genreId", "studioId"],
    include: { genre: true, studio: true },
    search: ["title"],
    filters: { status: "string", genreId: "int", studioId: "int" },
    sortable: ["id", "title", "rating", "episodes"],
    extraWhere: (q) =>
      q.minRating ? { rating: { gte: Number(q.minRating) } } : {},
  }),
);

// route tidak dikenal
app.use((req, res) => res.status(404).json({ error: "Route tidak ditemukan" }));

// JSON body rusak, dan error lain yang lolos
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "JSON tidak valid" });
  }
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});

app.listen(3333, () => console.log("API on http://localhost:3333"));
