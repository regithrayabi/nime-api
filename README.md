# NusaPerpus API

REST API sederhana untuk sistem perpustakaan (pengelolaan buku, anggota, dan peminjaman), dibuat dengan **Express.js**, **Prisma ORM (v6)**, dan database **SQLite**.

|             |                   |
| ----------- | ----------------- |
| Nama        | _isi nama kamu_   |
| NIM         | _isi NIM kamu_    |
| Mata kuliah | _isi mata kuliah_ |
| Dosen       | _isi nama dosen_  |

## Daftar Isi

1. [Deskripsi](#deskripsi)
2. [Teknologi](#teknologi)
3. [Struktur Folder](#struktur-folder)
4. [Skema Database](#skema-database)
5. [Instalasi dan Menjalankan](#instalasi-dan-menjalankan)
6. [Dokumentasi Endpoint](#dokumentasi-endpoint)
7. [Kode Status dan Format Error](#kode-status-dan-format-error)
8. [Cara Testing](#cara-testing)
9. [Perintah Prisma](#perintah-prisma)
10. [Troubleshooting](#troubleshooting)
11. [Catatan Pengembangan](#catatan-pengembangan)
12. [Rencana Pengembangan](#rencana-pengembangan)

## Deskripsi

NusaPerpus API menyediakan backend untuk perpustakaan kampus. Data disimpan di database SQLite yang berada di folder `storage/`, dan diakses melalui Prisma ORM sehingga kode tidak perlu menulis SQL secara manual.

**Fitur yang sudah tersedia:**

- Melihat daftar buku
- Menambah buku baru
- Penanganan ISBN duplikat (respons `409`)
- Database SQLite yang tersimpan permanen di `storage/dev.db`

## Teknologi

| Teknologi  | Versi                 | Fungsi                                      |
| ---------- | --------------------- | ------------------------------------------- |
| Node.js    | 18.18 atau lebih baru | Runtime JavaScript (ES Modules)             |
| Express.js | 5.x                   | Web framework untuk membuat API             |
| Prisma ORM | 6.x                   | ORM, schema, dan migration                  |
| SQLite     | -                     | Database berbasis file                      |
| Zod        | -                     | Validasi input (terpasang, rencana dipakai) |
| Nodemon    | -                     | Auto-restart server saat development        |

## Struktur Folder

```
nusaperpus-api/
├── prisma/
│   ├── schema.prisma        # definisi model (Book, Member, Loan)
│   └── migrations/          # riwayat migration (di-commit ke Git)
├── src/
│   ├── lib/
│   │   └── prisma.js        # satu PrismaClient untuk seluruh aplikasi
│   └── app.js               # Express app, route, dan server
├── storage/
│   ├── .gitkeep             # agar folder ikut ter-commit
│   └── dev.db               # file database SQLite (tidak di-commit)
├── .env                     # konfigurasi lokal (tidak di-commit)
├── .env.example             # contoh konfigurasi
├── .gitignore
├── prisma.config.ts         # konfigurasi Prisma
├── package.json
└── README.md
```

**Mengapa database di `storage/`?** File database dipisahkan dari kode (`src/`) dan dari definisi schema (`prisma/`), sehingga mudah diabaikan oleh Git, di-backup, atau dipindahkan.

## Skema Database

### Diagram relasi

```mermaid
erDiagram
    Book ||--o{ Loan : "dipinjam dalam"
    Member ||--o{ Loan : "melakukan"

    Book {
        int id PK
        string isbn UK
        string title
        string author
        int stock
        datetime createdAt
        datetime updatedAt
    }
    Member {
        int id PK
        string name
        string email UK
    }
    Loan {
        int id PK
        int bookId FK
        int memberId FK
        datetime borrowedAt
        datetime returnedAt
    }
```

### Model `Book`

| Kolom       | Tipe     | Keterangan                        |
| ----------- | -------- | --------------------------------- |
| `id`        | Int      | Primary key, auto increment       |
| `isbn`      | String   | Unik, tidak boleh sama antar buku |
| `title`     | String   | Judul buku                        |
| `author`    | String   | Nama penulis                      |
| `stock`     | Int      | Jumlah stok, default `1`          |
| `createdAt` | DateTime | Diisi otomatis saat dibuat        |
| `updatedAt` | DateTime | Diperbarui otomatis setiap update |

### Model `Member`

| Kolom   | Tipe   | Keterangan                  |
| ------- | ------ | --------------------------- |
| `id`    | Int    | Primary key, auto increment |
| `name`  | String | Nama anggota                |
| `email` | String | Unik                        |

### Model `Loan`

| Kolom        | Tipe      | Keterangan                                     |
| ------------ | --------- | ---------------------------------------------- |
| `id`         | Int       | Primary key, auto increment                    |
| `bookId`     | Int       | Foreign key ke `Book`                          |
| `memberId`   | Int       | Foreign key ke `Member`                        |
| `borrowedAt` | DateTime  | Waktu pinjam, default waktu sekarang           |
| `returnedAt` | DateTime? | Kosong (`null`) selama buku belum dikembalikan |

Relasi: satu `Book` dan satu `Member` dapat memiliki banyak `Loan` (one-to-many). Tabel `Loan` juga berfungsi sebagai penghubung many-to-many antara buku dan anggota. Kolom `memberId` diberi index karena sering dipakai untuk pencarian.

## Instalasi dan Menjalankan

### Prasyarat

- Node.js 18.18 atau lebih baru (cek dengan `node -v`)
- npm
- Git

### 1. Clone dan install dependency

```bash
git clone <url-repository>
cd nusaperpus-api
npm install
```

### 2. Siapkan environment

Salin `.env.example` menjadi `.env`:

```bash
# Windows PowerShell
copy .env.example .env

# macOS / Linux
cp .env.example .env
```

Isi `.env`:

```env
DATABASE_URL="file:../storage/dev.db"
```

Path SQLite dihitung relatif terhadap lokasi `schema.prisma` (folder `prisma/`), sehingga `../storage/dev.db` mengarah ke `storage/dev.db` di root project.

### 3. Pastikan folder `storage` ada

Folder ini sudah disertakan lewat `storage/.gitkeep`. Jika belum ada:

```bash
mkdir storage
```

Prisma bisa membuat file `dev.db`, tetapi tidak membuatkan foldernya.

### 4. Buat tabel di database

```bash
npx prisma migrate deploy
```

Perintah ini menerapkan semua migration di `prisma/migrations` ke `storage/dev.db`. Untuk development setelah mengubah `schema.prisma`, gunakan `npx prisma migrate dev --name nama_perubahan`.

### 5. Jalankan server

```bash
npx nodemon src/app.js
```

Server berjalan di `http://localhost:3000`. Jika ingin memakai `npm run dev`, tambahkan di `package.json`:

```json
"scripts": {
  "dev": "nodemon src/app.js",
  "start": "node src/app.js"
}
```

Pastikan `package.json` juga memiliki `"type": "module"` karena project memakai sintaks `import`.

## Dokumentasi Endpoint

Base URL: `http://localhost:3000`. Semua request dan response berformat JSON. Untuk request `POST`, kirim header `Content-Type: application/json`.

### Ringkasan

| Method | Path     | Deskripsi         | Sukses | Error                             |
| ------ | -------- | ----------------- | ------ | --------------------------------- |
| GET    | `/`      | Cek API berjalan  | `200`  | -                                 |
| GET    | `/books` | Daftar semua buku | `200`  | -                                 |
| POST   | `/books` | Tambah buku baru  | `201`  | `409` ISBN sudah terdaftar, `500` |

### GET /

Memastikan server hidup.

**Respons `200`**

```json
{ "message": "NusaPerpus API" }
```

### GET /books

Mengambil semua buku. Hasilnya array kosong `[]` jika belum ada data.

**Respons `200`**

```json
[
  {
    "id": 1,
    "isbn": "9786020000001",
    "title": "Laskar Pelangi",
    "author": "Andrea Hirata",
    "stock": 1,
    "createdAt": "2026-12-14T06:15:00.000Z",
    "updatedAt": "2026-12-14T06:15:00.000Z"
  }
]
```

### POST /books

Menambah satu buku.

**Body**

| Field    | Tipe    | Wajib | Keterangan                       |
| -------- | ------- | ----- | -------------------------------- |
| `isbn`   | string  | Ya    | Harus unik (disarankan 13 digit) |
| `title`  | string  | Ya    | Judul buku                       |
| `author` | string  | Ya    | Nama penulis                     |
| `stock`  | integer | Tidak | Default `1`                      |

**Contoh request**

```json
{
  "isbn": "9786020000001",
  "title": "Laskar Pelangi",
  "author": "Andrea Hirata"
}
```

**Respons `201 Created`**

```json
{
  "id": 1,
  "isbn": "9786020000001",
  "title": "Laskar Pelangi",
  "author": "Andrea Hirata",
  "stock": 1,
  "createdAt": "2026-12-14T06:15:00.000Z",
  "updatedAt": "2026-12-14T06:15:00.000Z"
}
```

**Respons `409 Conflict`** (ISBN sudah ada)

```json
{ "error": "ISBN sudah terdaftar" }
```

## Kode Status dan Format Error

Error dikirim dalam bentuk JSON dengan field `error`:

```json
{ "error": "pesan kesalahan" }
```

| Status                      | Arti                             | Contoh penyebab                     |
| --------------------------- | -------------------------------- | ----------------------------------- |
| `200 OK`                    | Permintaan berhasil              | GET berhasil                        |
| `201 Created`               | Data baru berhasil dibuat        | POST /books berhasil                |
| `400 Bad Request`           | Data yang dikirim tidak valid    | Rencana: validasi zod               |
| `404 Not Found`             | Data atau route tidak ditemukan  | Rencana: buku dengan id tidak ada   |
| `409 Conflict`              | Bertabrakan dengan data yang ada | ISBN duplikat (kode Prisma `P2002`) |
| `500 Internal Server Error` | Kesalahan tak terduga di server  | Bug atau database bermasalah        |

Kode error Prisma yang relevan:

| Kode    | Arti                                                               | Status HTTP |
| ------- | ------------------------------------------------------------------ | ----------- |
| `P2002` | Pelanggaran unique constraint (misal ISBN atau email kembar)       | `409`       |
| `P2003` | Pelanggaran foreign key (misal menghapus buku yang masih dipinjam) | `409`       |
| `P2025` | Data yang akan diubah atau dihapus tidak ditemukan                 | `404`       |

## Cara Testing

Gunakan Thunder Client (ekstensi VS Code), Postman, atau browser.

### Skenario tes

| No  | Request                                  | Hasil yang diharapkan                          |
| --- | ---------------------------------------- | ---------------------------------------------- |
| 1   | `GET /`                                  | `200`, `{"message":"NusaPerpus API"}`          |
| 2   | `GET /books`                             | `200`, `[]` atau daftar buku                   |
| 3   | `POST /books` dengan isbn, title, author | `201`, data buku beserta `id`                  |
| 4   | `GET /books`                             | Buku dari langkah 3 muncul                     |
| 5   | `POST /books` dengan ISBN yang sama      | `409`, `{"error":"ISBN sudah terdaftar"}`      |
| 6   | Restart server, lalu `GET /books`        | Data masih ada (tersimpan di `storage/dev.db`) |

### Melihat isi database

```bash
npx prisma studio
```

Buka `http://localhost:5555` untuk melihat dan mengedit data tabel secara visual.

### Tes dari nol (simulasi clone)

1. Salin project ke folder baru tanpa `node_modules`, `.env`, dan `storage/dev.db`.
2. Buat `.env` dari `.env.example`.
3. Jalankan `npm install`, `npx prisma migrate deploy`, lalu `npx nodemon src/app.js`.
4. Jalankan skenario tes di atas.

## Perintah Prisma

| Perintah                               | Kapan dipakai                        | Fungsi                                                          |
| -------------------------------------- | ------------------------------------ | --------------------------------------------------------------- |
| `npx prisma migrate dev --name <nama>` | Development, setelah mengubah schema | Membuat file migration, menerapkannya, dan meng-generate client |
| `npx prisma migrate deploy`            | Setelah clone, atau di production    | Menerapkan migration yang belum dijalankan                      |
| `npx prisma migrate status`            | Kapan saja                           | Mengecek status migration                                       |
| `npx prisma migrate reset`             | Development saja                     | Menghapus semua data lalu mengulang semua migration             |
| `npx prisma generate`                  | Setelah menarik perubahan schema     | Meng-generate ulang Prisma Client                               |
| `npx prisma studio`                    | Development                          | Membuka GUI database di browser                                 |

## Troubleshooting

| Gejala                                                       | Penyebab                                                                      | Solusi                                                                |
| ------------------------------------------------------------ | ----------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| `Cannot find module '...\index.js'` saat menjalankan nodemon | Perintah menyertakan file yang tidak ada, atau `main` di `package.json` salah | Jalankan `npx nodemon src/app.js` dari root project                   |
| `Cannot use import statement outside a module`               | `package.json` belum memakai ES Modules                                       | Tambahkan `"type": "module"` di `package.json`                        |
| Browser menampilkan `Cannot GET /`                           | Route `/` belum dibuat                                                        | Normal. Tambahkan `app.get("/")`, atau buka `/books`                  |
| `P2002 Unique constraint failed on the fields: (isbn)`       | ISBN yang dikirim sudah ada di database                                       | Gunakan ISBN lain                                                     |
| `unable to open database file`                               | Folder `storage` belum ada atau path `DATABASE_URL` salah                     | Buat folder `storage`, cek `.env`                                     |
| Muncul `prisma/dev.db` baru, data kosong                     | Path di `DATABASE_URL` tidak sesuai                                           | Hapus file itu, perbaiki path, cek dengan `npx prisma migrate status` |
| `Environment variable not found: DATABASE_URL`               | File `.env` belum dibuat                                                      | Salin dari `.env.example`                                             |
| Error 500 berisi HTML dengan path folder                     | Belum ada error handler                                                       | Tangani error dengan try/catch atau error middleware                  |
| `@prisma/client did not initialize yet`                      | Client belum di-generate                                                      | Jalankan `npx prisma generate`                                        |

## Catatan Pengembangan

- File `storage/dev.db` dan `.env` **tidak** di-commit (lihat `.gitignore`). Folder `prisma/migrations` **harus** di-commit.
- Jangan mengubah migration yang sudah diterapkan. Buat migration baru untuk setiap perubahan schema.
- Gunakan satu `PrismaClient` yang dibagikan lewat `src/lib/prisma.js`. Membuat client baru di setiap request akan menghabiskan koneksi.
- Pesan error mentah dan stack trace tidak boleh dikirim ke client karena membocorkan struktur server.
- SQLite hanya mengizinkan satu penulis dalam satu waktu. Cocok untuk belajar dan aplikasi kecil; untuk production dengan banyak pengguna, gunakan PostgreSQL atau MySQL.
- Pencarian `contains` di SQLite tidak membedakan huruf besar dan kecil untuk karakter ASCII. Opsi `mode: 'insensitive'` tidak didukung SQLite dan akan menyebabkan error.
- Pindah database: ubah `provider` di `schema.prisma` dan `DATABASE_URL`, hapus folder `prisma/migrations`, lalu jalankan `npx prisma migrate dev --name init`.

## Rencana Pengembangan

Bagian ini belum diimplementasikan.

- [ ] **Validasi dengan Zod.** Contoh aturan untuk buku: `isbn` 13 karakter, `title` 1 sampai 200 karakter, `author` wajib, `stock` bilangan bulat minimal 0. Input yang tidak valid dijawab `400` beserta daftar kesalahan.
- [ ] Error handler terpusat yang memetakan `P2002`, `P2003`, `P2025` ke status HTTP yang tepat
- [ ] Struktur berlapis: routes → controllers → services
- [ ] Endpoint buku lengkap: `GET /api/books/:id`, `PATCH /api/books/:id`, `DELETE /api/books/:id`, serta pencarian dan pagination
- [ ] Resource anggota: `/api/members` dengan lima endpoint
- [ ] Endpoint peminjaman `POST /api/books/:id/borrow` menggunakan `$transaction` agar pengurangan stok dan pembuatan data pinjaman berhasil bersamaan
- [ ] Endpoint pengembalian buku (mengisi `returnedAt`)
