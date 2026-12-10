# node-mysql-production-kit (Panduan Bahasa Indonesia)

> 🇬🇧 **English Documentation:** Read the English version in **[README.md](./README.md)**.

Starter kit REST API berbasis **Node.js**, **Express**, dan **Sequelize (MySQL)** yang dirancang untuk menjembatani tahap belajar CRUD dasar menuju pola arsitektur *backend* yang siap dipakai di lingkungan produksi (*production-ready*).

Jika kamu baru saja menyelesaikan starter dasar seperti **[node-mysql-kit](https://github.com/PoietesDev/node-mysql-kit)** dan ingin belajar bagaimana sistem nyata mengamankan autentikasi, mencegah transaksi ganda, serta memvalidasi *webhook* pembayaran, repositori ini dibuat sebagai bahan belajar sekaligus fondasi proyekmu.

---

## Apa Saja yang Dipelajari & Diterapkan di Sini?

1. **JWT Access Token & Refresh Token Rotation:**
   - *Access token* dibuat berumur pendek (`15m`) agar risiko kebocoran minimal.
   - *Refresh token* tidak disimpan mentah di database, melainkan di-hash menggunakan **SHA-256** pada tabel `refresh_tokens`. Saat `/refresh` dipanggil, token lama langsung di-revoke (*token rotation*) dan diganti pasangan token baru.
2. **Role-Based Access Control (RBAC):**
   - Pembatasan hak akses berdasarkan peran pengguna (`admin`, `staff`, `user`) menggunakan middleware `requireRole(...)`.
3. **Keamanan Webhook dengan HMAC-SHA256 & Anti-Replay:**
   - Endpoint callback dari layanan eksternal (misalnya *payment gateway*) dilindungi oleh 3 lapisan: `X-Api-Key`, `X-Timestamp` (menolak request yang usianya lewat dari 5 menit untuk mencegah *replay attack*), dan `X-Signature` yang dihitung dari `${timestamp}.${rawBody}` menggunakan `crypto.timingSafeEqual`.
4. **Idempotency-Key Middleware:**
   - Pada endpoint penting seperti pembuatan transaksi (`POST /api/v1/transactions`), klien wajib mengirim header `Idempotency-Key`. Jika jaringan terputus dan klien mengirim ulang request yang sama persis, server mengembalikan respons tersimpan (`X-Idempotent-Replay: true`) tanpa membuat data ganda di MySQL.
5. **Rate Limiter, Helmet, & Graceful Shutdown:**
   - Pembatasan jumlah request per menit lengkap dengan header `Retry-After`, header keamanan HTTP via `helmet`, serta penutupan koneksi MySQL secara aman saat server dimatikan.
6. **Siap Docker (`Dockerfile` & `docker-compose.yml`):**
   - Bisa langsung dijalankan bersama MySQL 8.0 dalam satu perintah tanpa repot instalasi manual.

---

## Struktur Folder & Fungsi Tiap Bagian

```text
node-mysql-production-kit/
├── .env.example                    # Template konfigurasi environment
├── Dockerfile                      # Image container untuk aplikasi Node.js
├── docker-compose.yml              # Orkestrasi container API + MySQL 8.0
├── package.json                    # Daftar dependensi & skrip npm
└── src/
    ├── config/
    │   ├── database.js             # Koneksi Sequelize ke MySQL & connection pool
    │   └── env.js                  # Pembaca variabel .env terpusat
    ├── controllers/
    │   ├── auth.controller.js      # Logika register, login, refresh token, logout, profil
    │   ├── health.controller.js    # Cek kesehatan server & koneksi database
    │   └── transaction.controller.js # Logika transaksi & callback webhook pembayaran
    ├── middlewares/
    │   ├── auth.middleware.js      # Verifikasi Bearer JWT & pengecekan role (RBAC)
    │   ├── errorHandler.js         # Penanganan error terpusat agar format JSON konsisten
    │   ├── hmacAuth.middleware.js  # Validasi API Key, Timestamp, dan HMAC-SHA256
    │   ├── idempotency.middleware.js # Mencegah duplikasi request lewat Idempotency-Key
    │   └── rateLimiter.js          # Pembatas trafik request per IP / user
    ├── models/
    │   ├── index.js                # Auto-loader model (*.js selain index.js) & associate(db)
    │   ├── IdempotencyRecord.js    # Model idempotency_records (cache respons per Idempotency-Key)
    │   ├── RefreshToken.js         # Model refresh_tokens (token_hash, expires_at, revoked_at)
    │   ├── Transaction.js          # Model transactions (entitas transaksi keuangan)
    │   └── User.js                 # Model users (id UUID, name, email, password_hash, role)
    ├── routes/
    │   ├── auth.routes.js          # Routing /api/v1/auth/*
    │   ├── health.routes.js        # Routing /api/v1/health
    │   ├── index.js                # Penggabung semua grup route v1
    │   ├── transaction.routes.js   # Routing /api/v1/transactions
    │   └── webhook.routes.js       # Routing /api/v1/webhooks/*
    ├── utils/
    │   ├── crypto.js               # Helper SHA-256, HMAC-SHA256, dan timingSafeEqual
    │   └── jwt.js                  # Helper pembuatan & verifikasi Access/Refresh Token
    ├── app.js                      # Konfigurasi Express, rawBody capture, dan middleware global
    └── server.js                   # Entry point: koneksi DB, sync tabel, dan listen port
```

### Catatan Pola `src/models/`
- Setiap file model di `src/models/` memakai format `(sequelize) => sequelize.define(...)` dan mendefinisikan relasi lewat `Model.associate = (models) => { ... }`.
- `src/models/index.js` membaca otomatis semua file `*.js` (kecuali `index.js`), mendaftarkannya ke `db[model.name]`, dan menjalankan `associate(db)`—sehingga menambah model baru cukup membuat file modelnya saja tanpa mengubah `index.js`.

---

## Cara Menjalankan Proyek

### Cara 1: Menjalankan Secara Lokal (Node.js + MySQL)

1. **Clone repositori dan install dependensi:**
   ```bash
   git clone [https://github.com/PoietesDev/node-mysql-production-kit.git](https://github.com/PoietesDev/node-mysql-production-kit.git)
   cd node-mysql-production-kit
   npm install
   ```

2. **Salin file `.env.example` menjadi `.env`:**
   - Di Windows (PowerShell):
     ```powershell
     Copy-Item .env.example .env
     ```
   - Di Linux/macOS:
     ```bash
     cp .env.example .env
     ```
   Sesuaikan `DB_HOST`, `DB_USER`, `DB_PASS`, dan `DB_NAME` di dalam `.env`.

3. **Buat database kosong di MySQL:**
   ```sql
   CREATE DATABASE node_mysql_prod_db;
   ```

4. **Jalankan server dalam mode development:**
   ```bash
   npm run dev
   ```
   Jika berhasil, terminal akan menampilkan:
   ```text
   [DB] Connected & models synchronized.
   [SERVER] Running at http://localhost:4000
   ```

### Cara 2: Menjalankan dengan Docker Compose

Jika sudah menginstall Docker Desktop, cukup jalankan:
```bash
docker compose up --build
```
Docker akan otomatis menyiapkan container MySQL 8.0, menunggu hingga database siap (*healthy*), lalu menyalakan API di `http://localhost:4000`.

---

## Daftar Endpoint API

Semua endpoint berada di bawah prefix `/api/v1`.

| Method | Endpoint | Keamanan / Header Wajib | Fungsi |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Publik | Mengecek status server, *uptime*, dan koneksi MySQL |
| `POST` | `/api/v1/auth/register` | Publik | Mendaftarkan akun baru & mendapatkan pasangan token |
| `POST` | `/api/v1/auth/login` | Publik | Login dengan email & password |
| `POST` | `/api/v1/auth/refresh` | Publik (kirim `refreshToken`) | Menukar refresh token lama dengan pasangan token baru |
| `POST` | `/api/v1/auth/logout` | Publik (kirim `refreshToken`) | Mencabut (*revoke*) refresh token agar tidak bisa dipakai lagi |
| `GET` | `/api/v1/auth/me` | `Authorization: Bearer <token>` | Melihat profil user yang sedang login |
| `GET` | `/api/v1/auth/admin-check` | `Bearer <token>` (role `admin`) | Contoh endpoint yang hanya bisa diakses oleh `admin` |
| `GET` | `/api/v1/transactions` | `Authorization: Bearer <token>` | Melihat daftar transaksi (user melihat miliknya, admin melihat semua) |
| `POST` | `/api/v1/transactions` | `Bearer <token>` + `Idempotency-Key` | Membuat transaksi baru dengan proteksi anti-duplikasi |
| `POST` | `/api/v1/webhooks/payment-callback` | `X-Api-Key`, `X-Timestamp`, `X-Signature`, `Idempotency-Key` | Menerima notifikasi perubahan status pembayaran (`PAID` / `FAILED`) |

---

## Panduan Uji Coba Alur Penting

### 1. Register & Login
Kirim `POST http://localhost:4000/api/v1/auth/register` dengan body JSON:
```json
{
  "name": "Budi Santoso",
  "email": "budi@example.com",
  "password": "password123",
  "role": "admin"
}
```
Simpan nilai `accessToken` dan `refreshToken` dari responsnya.

### 2. Membuat Transaksi dengan `Idempotency-Key`
Kirim `POST http://localhost:4000/api/v1/transactions` dengan header:
- `Authorization: Bearer <accessToken>`
- `Idempotency-Key: trx-unik-001`

Body JSON:
```json
{
  "referenceCode": "INV-2026-001",
  "amount": 150000,
  "currency": "IDR"
}
```
- **Percobaan ke-1:** Server mengembalikan status `201 Created` dan menyimpan data ke tabel `transactions`.
- **Percobaan ke-2 (dengan `Idempotency-Key` & body yang sama):** Server langsung mengembalikan status `201` dari cache beserta header `X-Idempotent-Replay: true` tanpa menambah baris baru di database.
- **Percobaan ke-3 (dengan `Idempotency-Key` sama tapi nominal berbeda):** Server menolak dengan `409 Conflict`.

### 3. Simulasi Webhook Pembayaran (HMAC-SHA256)
Untuk mengetes `POST http://localhost:4000/api/v1/webhooks/payment-callback`, hitung signature terlebih dahulu menggunakan Node.js:

```javascript
const crypto = require('crypto');

const secret = 'whsec_super_secret_hmac_signing_key'; // samakan dengan WEBHOOK_HMAC_SECRET di .env
const timestamp = Math.floor(Date.now() / 1000).toString();
const rawBody = JSON.stringify({ referenceCode: 'INV-2026-001', status: 'PAID' });

const signature = crypto
  .createHmac('sha256', secret)
  .update(`${timestamp}.${rawBody}`)
  .digest('hex');

console.log('X-Timestamp:', timestamp);
console.log('X-Signature:', signature);
```

Lalu kirim `POST` ke `/api/v1/webhooks/payment-callback` dengan menyertakan header `X-Api-Key`, `X-Timestamp`, `X-Signature`, dan `Idempotency-Key` beserta body JSON di atas. Status transaksi `INV-2026-001` akan berubah menjadi `PAID`.

---

## Belajar dari Dasar?

Jika kamu baru mulai belajar membuat REST API dengan Node.js dan Express sebelum masuk ke konsep autentikasi dan keamanan di atas, silakan mulai dari repositori pemula:
👉 **[PoietesDev/node-mysql-kit](https://github.com/PoietesDev/node-mysql-kit)**

---

## Lisensi

MIT — Dibuat oleh **Chevy Tafsir Alamsyach ([PoietesDev](https://github.com/PoietesDev))**.