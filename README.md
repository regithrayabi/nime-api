# NimeNime API

REST API untuk mengelola daftar anime, dibuat dengan **Express** dan **Prisma ORM** (database **SQLite**).

Terdapat 3 resource yang saling berelasi: **Genre**, **Studio**, dan **Anime**. Setiap resource mendukung operasi `GET`, `POST`, `PUT`, dan `DELETE`.

## Teknologi

- Node.js (disarankan v20.6 atau lebih baru)
- Express
- Prisma ORM
- SQLite
- Nodemon (development)

## Struktur Proyek

```
nimenime-api/
├── prisma/
│   ├── schema.prisma     # definisi model dan relasi
│   └── seed.js           # data dummy
├── src/
│   ├── lib/
│   │   ├── prisma.js     # instance Prisma Client
│   │   └── crud.js       # pabrik router CRUD (menghindari kode berulang)
│   └── app.js            # entry point: middleware dan routes
├── storage/              # lokasi file database SQLite
├── prisma.config.ts
├── package.json
└── README.md
```

## Cara Menjalankan

### 1. Clone dan instal dependensi

```bash
git clone https://github.com/regithrayabi/NAMA-REPO.git
cd NAMA-REPO
npm install
```

Jika npm memblokir script instalasi `@prisma/engines`, setujui dengan:

```bash
npm install-scripts approve @prisma/engines
npm install
```

### 2. Buat file `.env`

Buat file `.env` di root proyek:

```
DATABASE_URL="file:./storage/dev.db"
```

Pastikan folder `storage` sudah ada:

```bash
mkdir storage
```

### 3. Migrasi database

```bash
npx prisma generate
npx prisma migrate dev --name init
```

### 4. Isi data dummy (opsional)

```bash
npm run seed
```

Seed akan menghapus semua data lama, lalu mengisi 6 genre, 5 studio, dan 12 anime.

### 5. Jalankan server

```bash
npm run dev      # development (nodemon)
npm start        # production
```

Server berjalan di `http://localhost:3333`.

## Model Data

| Model      | Field                                                                | Keterangan                                    |
| ---------- | -------------------------------------------------------------------- | --------------------------------------------- |
| **Genre**  | `id`, `name`                                                         | `name` unik                                   |
| **Studio** | `id`, `name`                                                         |                                               |
| **Anime**  | `id`, `title`, `episodes`, `status`, `rating`, `genreId`, `studioId` | `status` default `planned`, `rating` opsional |

Relasi: satu Genre dan satu Studio dapat memiliki banyak Anime (one-to-many).

Nilai `status` yang disarankan: `planned`, `watching`, `completed`.

## Daftar Endpoint

| Method | Endpoint       | Fungsi           |
| ------ | -------------- | ---------------- |
| GET    | `/`            | Cek API berjalan |
| GET    | `/genres`      | Daftar genre     |
| GET    | `/genres/:id`  | Detail genre     |
| POST   | `/genres`      | Tambah genre     |
| PUT    | `/genres/:id`  | Ubah genre       |
| DELETE | `/genres/:id`  | Hapus genre      |
| GET    | `/studios`     | Daftar studio    |
| GET    | `/studios/:id` | Detail studio    |
| POST   | `/studios`     | Tambah studio    |
| PUT    | `/studios/:id` | Ubah studio      |
| DELETE | `/studios/:id` | Hapus studio     |
| GET    | `/animes`      | Daftar anime     |
| GET    | `/animes/:id`  | Detail anime     |
| POST   | `/animes`      | Tambah anime     |
| PUT    | `/animes/:id`  | Ubah anime       |
| DELETE | `/animes/:id`  | Hapus anime      |

Catatan: buat `Genre` dan `Studio` terlebih dahulu sebelum membuat `Anime`, karena `Anime` membutuhkan `genreId` dan `studioId` yang valid.

## Query Parameter

Berlaku untuk endpoint daftar (`GET /genres`, `/studios`, `/animes`).

| Parameter   | Berlaku di | Contoh              | Fungsi                                                  |
| ----------- | ---------- | ------------------- | ------------------------------------------------------- |
| `q`         | semua      | `?q=jujutsu`        | Cari berdasarkan judul (anime) atau nama (genre/studio) |
| `status`    | animes     | `?status=completed` | Filter berdasarkan status                               |
| `genreId`   | animes     | `?genreId=1`        | Filter berdasarkan genre                                |
| `studioId`  | animes     | `?studioId=2`       | Filter berdasarkan studio                               |
| `minRating` | animes     | `?minRating=8.5`    | Rating minimal                                          |
| `sortBy`    | semua      | `?sortBy=rating`    | Urutkan berdasarkan field                               |
| `order`     | semua      | `?order=desc`       | `asc` (default) atau `desc`                             |
| `page`      | semua      | `?page=2`           | Halaman (default 1)                                     |
| `limit`     | semua      | `?limit=5`          | Jumlah data per halaman (default 10, maks 100)          |

Field `sortBy` yang didukung: untuk animes `id`, `title`, `rating`, `episodes`; untuk genres dan studios `id`, `name`.

Parameter dapat digabung:

```
GET /animes?status=completed&minRating=8&sortBy=rating&order=desc&page=1&limit=5
```

## Contoh Request dan Response

### Tambah genre

`POST /genres`

```json
{ "name": "Mecha" }
```

Response `201`:

```json
{ "id": 7, "name": "Mecha", "_count": { "animes": 0 } }
```

### Tambah anime

`POST /animes`

```json
{
  "title": "Jujutsu Kaisen",
  "episodes": 24,
  "status": "completed",
  "rating": 8.7,
  "genreId": 1,
  "studioId": 1
}
```

Response `201`:

```json
{
  "id": 13,
  "title": "Jujutsu Kaisen",
  "episodes": 24,
  "status": "completed",
  "rating": 8.7,
  "genreId": 1,
  "studioId": 1,
  "genre": { "id": 1, "name": "Action" },
  "studio": { "id": 1, "name": "MAPPA" }
}
```

### Ubah anime

`PUT /animes/13`

```json
{ "status": "watching", "rating": 9.0 }
```

Response `200`: objek anime yang sudah diperbarui.

### Daftar anime (dengan pagination)

`GET /animes?page=1&limit=2`

```json
{
  "data": [{ "id": 3, "title": "Demon Slayer", "...": "..." }],
  "meta": { "page": 1, "limit": 2, "total": 12, "totalPages": 6 }
}
```

### Hapus anime

`DELETE /animes/13` menghasilkan status `204` tanpa body.

## Penanganan Error

| Status | Kondisi                                 | Contoh                                              |
| ------ | --------------------------------------- | --------------------------------------------------- |
| `400`  | Input tidak valid atau relasi tidak ada | `genreId` tidak ditemukan, field wajib kurang       |
| `404`  | Data tidak ditemukan                    | `GET /animes/999`                                   |
| `409`  | Data duplikat, atau data masih dipakai  | Nama genre sama, hapus genre yang masih punya anime |
| `500`  | Error server tak terduga                |                                                     |

Format response error:

```json
{ "error": "Data tidak ditemukan" }
```

## Skenario Pengujian

Gunakan Postman atau Thunder Client.

| #   | Request                                              | Hasil yang diharapkan      |
| --- | ---------------------------------------------------- | -------------------------- |
| 1   | `GET /animes`                                        | 200, ada `data` dan `meta` |
| 2   | `GET /animes?q=jujutsu`                              | 200, hasil terfilter       |
| 3   | `GET /animes?minRating=8.5&sortBy=rating&order=desc` | 200, urut rating tertinggi |
| 4   | `POST /genres` `{"name":"Mecha"}`                    | 201                        |
| 5   | `POST /genres` dengan nama yang sama                 | 409                        |
| 6   | `POST /animes` dengan data valid                     | 201                        |
| 7   | `PUT /animes/:id` `{"rating": 9.5}`                  | 200                        |
| 8   | `POST /animes` dengan `genreId: 999`                 | 400                        |
| 9   | `PUT /animes/999`                                    | 404                        |
| 10  | `DELETE /genres/:id` yang masih punya anime          | 409                        |

## Script npm

| Script         | Fungsi                         |
| -------------- | ------------------------------ |
| `npm run dev`  | Jalankan server dengan nodemon |
| `npm start`    | Jalankan server                |
| `npm run seed` | Isi database dengan data dummy |

## Catatan Desain

Ketiga resource memiliki pola CRUD yang sama, sehingga logikanya dipusatkan di `src/lib/crud.js` melalui fungsi `crudRouter()`. Setiap resource cukup mendefinisikan konfigurasi (model, field yang boleh diisi, relasi, field pencarian, filter, dan kolom pengurutan). Dengan cara ini tidak ada kode berulang antar resource, dan field yang tidak terdaftar di body request akan diabaikan.

## Lisensi

Dibuat untuk keperluan tugas "Write Your Own REST API".
