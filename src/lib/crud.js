import { Router } from "express";
import { prisma } from "./prisma.js";

export function handleError(err, req, res) {
  const known = {
    P2002: [409, "Data sudah ada (duplikat)"],
    P2003:
      req.method === "DELETE"
        ? [409, "Data masih dipakai oleh data lain"]
        : [400, "Relasi tidak valid (cek genreId/studioId)"],
    P2025: [404, "Data tidak ditemukan"],
  };
  const hit = known[err.code];
  if (hit) return res.status(hit[0]).json({ error: hit[1] });

  if (err.name === "PrismaClientValidationError") {
    return res
      .status(400)
      .json({ error: "Input tidak valid atau field wajib kurang" });
  }
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
}

const cast = { int: Number, float: Number, string: String };

export function crudRouter({
  model,
  fields, // field yang boleh diisi dari body
  include, // relasi yang ikut ditampilkan
  search = [], // field untuk ?q=
  filters = {}, // filter exact, contoh { status: "string" }
  sortable = ["id"],
  extraWhere, // filter tambahan (opsional)
}) {
  const router = Router();
  const db = prisma[model];

  // ambil hanya field yang diizinkan
  const pick = (body = {}) =>
    Object.fromEntries(
      fields.filter((f) => body[f] !== undefined).map((f) => [f, body[f]]),
    );

  // bungkus handler supaya tidak perlu try/catch di setiap route
  const wrap = (fn) => (req, res) =>
    fn(req, res).catch((err) => handleError(err, req, res));

  const idOf = (req) => Number(req.params.id);

  // GET /  (+ query: q, filter, sortBy, order, page, limit)
  router.get(
    "/",
    wrap(async (req, res) => {
      const q = req.query;
      const page = Math.max(Number(q.page) || 1, 1);
      const limit = Math.min(Math.max(Number(q.limit) || 10, 1), 100);

      const where = { ...(extraWhere?.(q) ?? {}) };
      for (const [key, type] of Object.entries(filters)) {
        if (q[key] !== undefined && q[key] !== "")
          where[key] = cast[type](q[key]);
      }
      if (q.q && search.length) {
        where.OR = search.map((f) => ({ [f]: { contains: String(q.q) } }));
      }

      const sortBy = sortable.includes(q.sortBy) ? q.sortBy : "id";
      const order = q.order === "desc" ? "desc" : "asc";

      const [data, total] = await Promise.all([
        db.findMany({
          where,
          include,
          orderBy: { [sortBy]: order },
          skip: (page - 1) * limit,
          take: limit,
        }),
        db.count({ where }),
      ]);

      res.json({
        data,
        meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
      });
    }),
  );

  // GET /:id
  router.get(
    "/:id",
    wrap(async (req, res) => {
      const item = await db.findUnique({ where: { id: idOf(req) }, include });
      if (!item) return res.status(404).json({ error: "Data tidak ditemukan" });
      res.json(item);
    }),
  );

  // POST /
  router.post(
    "/",
    wrap(async (req, res) => {
      const item = await db.create({ data: pick(req.body), include });
      res.status(201).json(item);
    }),
  );

  // PUT /:id
  router.put(
    "/:id",
    wrap(async (req, res) => {
      const item = await db.update({
        where: { id: idOf(req) },
        data: pick(req.body),
        include,
      });
      res.json(item);
    }),
  );

  // DELETE /:id
  router.delete(
    "/:id",
    wrap(async (req, res) => {
      await db.delete({ where: { id: idOf(req) } });
      res.status(204).end();
    }),
  );

  return router;
}
