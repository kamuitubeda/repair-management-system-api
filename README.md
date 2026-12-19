# Repair Management System – API

REST API untuk aplikasi pelaporan kerusakan aset (RMS). Fitur saat ini:

- **Login** (JWT)
- **Manajemen SLA** (FR-26): Tambah, Lihat, Ubah, Hapus kebijakan SLA, mengikuti flowchart proses bisnis

Teknologi: Express.js 5, mysql2, JWT, bcryptjs, MySQL 8.

Frontend-nya ada di repo terpisah: **repair-management-system** (Nuxt 4 + shadcn-vue), yang memanggil API ini di `http://localhost:4000/api/v1`.

```
.
├── database/
│   ├── schema.sql                 # struktur 10 tabel (DROP + CREATE)
│   └── seed.sql                   # data awal & akun demo
├── postman/                       # koleksi uji 40 request + environment
├── scripts/db-setup.js            # jalankan schema.sql + seed.sql
└── src/
    ├── config/                    # env & koneksi MySQL
    ├── controllers/               # handler HTTP
    ├── middlewares/               # authenticate (401), requireAccess (403), error handler
    ├── routes/index.js            # daftar endpoint /api/v1
    ├── services/                  # logika bisnis per service (lihat tabel di bawah)
    ├── app.js
    └── server.js
```

## Prasyarat

- Node.js 20+ (diuji dengan Node 26)
- MySQL 8.x

## Cara menjalankan

### 1. Konfigurasi

```bash
cp .env.example .env      # isi DB_USER / DB_PASSWORD, ganti JWT_SECRET dengan string acak
npm install
```

Bila frontend berjalan di alamat selain `http://localhost:3000`, sesuaikan `CORS_ORIGIN` di `.env`.

### 2. Database

Pilih salah satu:

```bash
# a) lewat script (membaca .env)
npm run db:setup
```

```bash
# b) manual
mysql -u root -p < database/schema.sql
mysql -u root -p < database/seed.sql
```

> ⚠️ `schema.sql` menghapus (DROP) tabel yang sudah ada di database `rms_db`.

### 3. Menjalankan API (port 4000)

```bash
npm run dev     # mode watch
npm start       # tanpa watch
```

Cek: `GET http://localhost:4000/api/v1/health`

### Akun demo

Password semua akun: `password123`

| Email | Role | Akses SLA |
| --- | --- | --- |
| `pimpinan@rms.test` | Pimpinan (Kepala Unit Sarpras) | Lihat, tambah, ubah, hapus |
| `teknisi@rms.test` | Teknisi | Ditolak (403) |
| `pelapor@rms.test` | Pelapor | Ditolak (403) |

Data contoh: SLA-0002 dan SLA-0004 sudah dipakai laporan kerusakan, jadi tidak bisa dihapus (409 beserta alasannya).

## Desain database

```
roles 1──* users 1──* repair_reports *──1 assets *──1 categories
  │                       │                                ▲
  └──* access_rights *──1 modules                          │
                          │ sla_id (ON DELETE RESTRICT)    │
                          ▼                                │
                         slas *──1 categories ─────────────┘
                          *──1 priorities
code_sequences (prefix, last_number)  ← dipakai CodeGeneratorService
```

| Tabel | Keterangan |
| --- | --- |
| `roles`, `users` | Akun dan peran (PIMPINAN, TEKNISI, PELAPOR) |
| `modules`, `access_rights` | Hak akses per role per modul (`can_view/create/update/delete`) |
| `categories`, `priorities` | Master kategori aset & tingkat prioritas |
| `slas` | Kebijakan SLA: kode unik, kategori, prioritas, target respons & penyelesaian (jam), keterangan. Unik per kombinasi kategori + prioritas. |
| `code_sequences` | Penomoran kode otomatis (`SLA-0001`, `RPT-0001`, …) |
| `assets`, `repair_reports` | Aset dan laporan kerusakan; `repair_reports.sla_id` mencegah SLA yang masih dipakai dihapus |

## Endpoint API

Semua endpoint berprefix `/api/v1` dan (kecuali `health` dan `auth/login`) membutuhkan header `Authorization: Bearer <token>`.

| No | Service | Operasi | Method | Endpoint | Status |
| --- | --- | --- | --- | --- | --- |
| – | Auth | Login | POST | `/auth/login` | 200, 401, 403, 422 |
| – | Auth | Profil & hak akses | GET | `/auth/me` | 200, 401 |
| 1 | ManageSLAService | Add SLA | POST | `/sla-management-process` | 201, 401, 403, 409, 422, 500 |
| 2 | ManageSLAService | Update SLA | PUT | `/sla-management-process/:slaId` | 200, 401, 403, 404, 422, 500 |
| 3 | ManageSLAService | Delete SLA | DELETE | `/sla-management-process/:slaId` | 200, 401, 403, 404, 409, 500 |
| 4 | ValidateSLAService | Validate SLA | POST | `/sla-validation` | 200, 422 |
| 5 | SLAService | Get SLA List | GET | `/slas?keyword=&categoryId=&priorityId=&page=&limit=` | 200 |
| 6 | SLAService | Get SLA Detail | GET | `/slas/:slaId` | 200, 404 |
| 7 | SLAService | Check SLA Code | GET | `/slas/codes/:code` | 200 |
| 8 | SLAService | Add SLA | POST | `/slas` | 201, 409, 500 |
| 9 | SLAService | Update SLA | PUT | `/slas/:slaId` | 200, 404, 500 |
| 10 | SLAService | Delete SLA | DELETE | `/slas/:slaId` | 204, 404, 500 |
| 11 | RepairReportService | Get Reports By SLA | GET | `/repair-reports?slaId=` | 200 |
| 12 | CodeGeneratorService | Generate Code | POST | `/codes` | 200, 500 |
| 13 | AuthorizationService | Verify Access | GET | `/access-rights/:userId?module=sla` | 200, 403, 404 |
| – | Lookup | Data dropdown form | GET | `/lookups/sla-options` | 200 |

Catatan:

- Endpoint 1–3 (`ManageSLAService`) adalah orkestrator proses bisnis: cek hak akses → generate/cek kode → validasi → simpan, dan untuk hapus memeriksa relasi ke `repair_reports` dulu (409 bila masih dipakai). Frontend memakai endpoint ini untuk menyimpan.
- Endpoint 5–10 adalah operasi data dasar. Endpoint ini juga dilindungi login dan hak akses modul, jadi bisa mengembalikan 401/403 selain status di tabel. Endpoint 8 dan 9 tetap memvalidasi data (422) supaya data yang tidak valid tidak bisa masuk.
- Format respons: `{ success, message, data, meta? }`. Error validasi: `{ success: false, message, errors: { field: "pesan" } }`.

Contoh body Tambah SLA:

```json
{
  "code": "SLA-0005",
  "categoryId": 4,
  "priorityId": 3,
  "responseTargetHours": 2,
  "resolutionTargetHours": 24,
  "description": "Gangguan listrik di ruang kelas"
}
```

`code` opsional; bila kosong atau sudah dipakai, server akan generate kode baru (maks. 3 percobaan, lalu 409).

## Uji coba dengan Postman

Folder [`postman/`](postman) berisi:

- [`RMS-API.postman_collection.json`](postman/RMS-API.postman_collection.json): 40 request untuk semua endpoint, termasuk skenario gagal (401, 403, 404, 409, 422), lengkap dengan test otomatis
- [`RMS.postman_environment.json`](postman/RMS.postman_environment.json): environment **RMS Local** (`baseUrl`, email akun demo, password)

Cara pakai:

1. Di Postman: **Import** → pilih kedua file → pilih environment **RMS Local** di pojok kanan atas.
2. Jalankan folder **Auth** dulu. Request login otomatis menyimpan token ke variabel koleksi `token` (Pimpinan) dan `tokenTeknisi`.
3. Untuk menguji semuanya sekaligus: klik kanan koleksi → **Run collection**. Urutan folder sudah disusun supaya berjalan berurutan, dan data yang dibuat selama pengujian dihapus lagi di akhir, jadi koleksi bisa dijalankan berulang kali.

Satu kombinasi kategori + prioritas hanya boleh punya satu SLA. Karena itu request `Validate SLA - valid (200)`, `1. Add SLA (201)`, dan `8. Add SLA (201)` punya pre-request script yang mencari kombinasi yang belum dipakai (variabel `freeCategoryId` dan `freePriorityId`). SLA sisa dari run yang terhenti di tengah jalan tidak membuat run berikutnya gagal.

Beberapa skenario memakai data seed (SLA id 1 = `SLA-0001`, SLA id 2 = `SLA-0002` yang dipakai laporan). Jika data sudah banyak berubah, jalankan ulang `npm run db:setup`.

Environment bersifat opsional: koleksi sudah membawa nilai default (`baseUrl` = `http://localhost:4000/api/v1` dan akun demo). File environment memuat format Postman (`values`) sekaligus format Bruno/Hoppscotch (`variables`).

Dari terminal:

```bash
npx newman run postman/RMS-API.postman_collection.json -e postman/RMS.postman_environment.json
```

## Mengunggah ke GitHub

```bash
git init
git add .
git commit -m "Initial commit: RMS API + database"
git branch -M main
git remote add origin https://github.com/<username>/repair-management-system-api.git
git push -u origin main
```

File `.env` dan `node_modules/` sudah diabaikan lewat `.gitignore`.
