import express from "express";
import { prisma } from "./lib/prisma.js";

const app = express();
app.use(express.json());

app.get("/books", async (req, res) => {
  res.json(await prisma.book.findMany());
});

app.post("/books", async (req, res) => {
  try {
    const book = await prisma.book.create({ data: req.body });
    res.status(201).json(book);
  } catch (err) {
    if (err.code === "P2002") {
      return res.status(409).json({ error: "ISBN sudah terdaftar" });
    }
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

app.get("/", (req, res) => {
  res.json({ message: "NusaPerpus API" });
});

app.listen(3000, () => console.log("API on http://localhost:3000"));
