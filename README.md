# Donasi Platform — Starter Project

Struktur ini berisi backend API siap pakai (Node.js + TypeScript + Express + Prisma + PostgreSQL)
sesuai blueprint. Frontend belum di-scaffold penuh — lihat bagian "Struktur Frontend" di bawah
untuk cara membuatnya dengan Next.js.

## Struktur Folder

```
donasi-platform/
└── apps/
    └── api/
        ├── prisma/
        │   └── schema.prisma       <- skema database (users, donations, wallets, dll)
        ├── src/
        │   ├── index.ts            <- entry point server
        │   ├── app.ts              <- setup express + routing
        │   ├── realtime.ts         <- websocket untuk overlay OBS
        │   ├── routes/
        │   │   ├── auth.routes.ts
        │   │   ├── pages.routes.ts
        │   │   ├── donations.routes.ts
        │   │   └── webhooks.routes.ts   <- callback dari Midtrans
        │   ├── middlewares/
        │   │   └── auth.middleware.ts
        │   └── utils/
        │       ├── prisma.ts
        │       └── fee.ts
        ├── package.json
        ├── tsconfig.json
        └── .env.example
```

## Cara Menjalankan Backend

1. **Install PostgreSQL** (bisa via Docker):
   ```bash
   docker run --name donasi-db -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=donasi_db -p 5432:5432 -d postgres
   ```

2. **Masuk ke folder API dan install dependency:**
   ```bash
   cd apps/api
   npm install
   ```

3. **Copy environment variable:**
   ```bash
   cp .env.example .env
   ```
   Lalu isi `DATABASE_URL`, `JWT_SECRET`, dan kredensial sandbox dari
   [dashboard.midtrans.com](https://dashboard.midtrans.com) (daftar dulu, gratis, mode Sandbox).

4. **Generate tabel database dari schema Prisma:**
   ```bash
   npm run prisma:migrate
   ```
   Ini otomatis membuat semua tabel (`users`, `donations`, `wallets`, dst) di PostgreSQL sesuai
   `schema.prisma`.

5. **Jalankan server dalam mode development:**
   ```bash
   npm run dev
   ```
   API akan hidup di `http://localhost:4000`. Cek dengan buka `http://localhost:4000/health`.

6. **Cek isi database secara visual (opsional):**
   ```bash
   npm run prisma:studio
   ```

## Test API Cepat (pakai curl)

```bash
# Daftar akun kreator
curl -X POST http://localhost:4000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"budi","email":"budi@mail.com","password":"password123","displayName":"Budi Streamer"}'

# Lihat halaman donasi publik
curl http://localhost:4000/api/pages/budi

# Buat donasi (akan return link pembayaran Midtrans sandbox)
curl -X POST http://localhost:4000/api/donations \
  -H "Content-Type: application/json" \
  -d '{"username":"budi","donorName":"Fan Setia","isAnonymous":false,"amount":10000,"message":"Semangat!"}'
```

Untuk webhook Midtrans supaya sampai ke `localhost` saat development, pakai **ngrok**:
```bash
ngrok http 4000
```
Lalu set URL notifikasi di dashboard Midtrans ke `https://<subdomain-ngrok>.ngrok.io/api/webhooks/midtrans`.

## Frontend (Next.js + Tailwind) — Sudah Jadi

Tema visual: nuansa **kwitansi/struk donasi** (kertas krem, aksen merah stempel "LUNAS", nominal
bergaya angka kasir monospace). Responsif dari mobile sampai desktop.

```
apps/web/
└── app/
    ├── page.tsx                    <- landing page
    ├── login/page.tsx
    ├── register/page.tsx
    ├── [username]/page.tsx         <- halaman publik donasi (fitur inti)
    ├── dashboard/
    │   ├── page.tsx                <- ringkasan saldo & riwayat donasi
    │   └── withdrawals/page.tsx    <- form tarik saldo
    └── overlay/[username]/page.tsx <- halaman transparan utk OBS, realtime via websocket
```

### Cara Menjalankan Frontend

```bash
cd apps/web
npm install
cp .env.example .env.local
npm run dev
```

Buka `http://localhost:3000`. Pastikan backend (`apps/api`) sudah jalan di port 4000 dulu.

### Cara Pakai Overlay di OBS

1. Login ke dashboard, buka `http://localhost:3000/overlay/<username-kamu>`.
2. Di OBS: tambah **Browser Source**, isi URL di atas, centang "Shutdown source when not visible"
   dimatikan supaya tetap connect. Background otomatis transparan.
3. Setiap donasi sukses (webhook Midtrans masuk), alert otomatis muncul di overlay ini.

## Fitur Streamer — Sudah Jadi

Empat fitur baru untuk kebutuhan kreator/streamer:

1. **Overlay OBS dengan link custom** — tiap kreator dapat link unik `/overlay/<token>` (bukan
   `/overlay/<username>` lagi, supaya tidak mudah ditebak orang lain). Bisa buat ulang link kalau
   bocor, dan atur durasi alert muncul. Kelola di `/dashboard/overlay-settings`.
2. **Milestone bertingkat** — kreator bisa bikin target seperti "Rp500rb: main horror game", tampil
   otomatis di halaman donasi publik dan otomatis "terbuka" saat total terkumpul mencapainya. Kelola
   di `/dashboard/milestones`.
3. **Voice note dari donatur** — donatur bisa rekam pesan suara langsung dari browser (pakai
   MediaRecorder API), disimpan sebagai file `.webm` di server, dan otomatis diputar di overlay saat
   alert muncul.
4. **Video request (YouTube)** — donatur bisa tempel link YouTube saat donasi, videonya otomatis
   ter-embed dan autoplay di overlay OBS.

### Perubahan Database

Ada penambahan field baru di schema (`overlayToken`, `alertDuration` di `DonationPage`;
`voiceNoteUrl`, `mediaUrl` di `Donation`; model baru `Milestone`). Kalau kamu sudah pernah migrate
sebelumnya, jalankan lagi:

```bash
cd apps/api
npm run prisma:migrate
```

Prisma akan minta nama migration baru — isi bebas, mis. `add-streamer-features`.

### Voice Note — Catatan Penting

Voice note disimpan di disk lokal server (`apps/api/uploads/voice-notes/`), disajikan lewat
`express.static`. Ini cukup untuk development, tapi **untuk production sebaiknya pindah ke S3 atau
Cloudflare R2** supaya file tidak hilang saat server di-restart/redeploy dan supaya beban serving
file tidak membebani server API.

### Cara Pasang Overlay Baru di OBS

Link overlay sekarang beda dari sebelumnya (pakai token, bukan username). Kalau kamu sudah pernah
pasang link lama di OBS, ambil link baru dari `/dashboard/overlay-settings` dan update Browser
Source-nya.

```
apps/web/app/admin/
├── page.tsx                 <- ringkasan: total kreator, total donasi, penarikan menunggu
├── users/page.tsx           <- daftar kreator, cari, tangguhkan/aktifkan akun
└── withdrawals/page.tsx     <- daftar permintaan penarikan, setujui/tolak
```

Backend-nya di `apps/api/src/routes/admin.routes.ts`, semua endpoint di bawah `/api/admin/*` dan
dilindungi middleware `requireAuth` + `requireAdmin` (role harus `ADMIN`).

### Cara Membuat Akun Admin Pertama

Endpoint register publik selalu membuat akun dengan role `CREATOR`, jadi akun admin dibuat lewat
seed script:

```bash
cd apps/api
npm run prisma:seed
```

Ini membuat akun `admin@kirimi.id` / password `admin12345` (bisa dioverride lewat env
`ADMIN_EMAIL` dan `ADMIN_PASSWORD` sebelum menjalankan perintah di atas). **Segera ganti password
setelah login pertama kali** — belum ada fitur ganti password di starter ini, jadi ubah manual
lewat `npm run prisma:studio` (hash dengan bcrypt) atau tambahkan endpoint ganti password sendiri.

Login di `/login` dengan akun admin tersebut — sistem otomatis mengarahkan ke `/admin` karena
role-nya `ADMIN`.

### Yang Bisa Dilakukan Admin

- **Menangguhkan kreator**: akun yang ditangguhkan tidak bisa login, dan halaman donasi publiknya
  otomatis hilang dari akses (berguna untuk kasus penyalahgunaan atau penipuan).
- **Menyetujui/menolak penarikan dana**: saat "Tandai selesai" ditekan, status berubah jadi
  `COMPLETED` — di dunia nyata ini adalah titik di mana kamu transfer manual atau panggil API
  disbursement Midtrans/Xendit. Kalau ditolak, saldo otomatis dikembalikan ke wallet kreator.

## Urutan Mengerjakan (disarankan)

1. Jalankan backend, pastikan register/login/donations jalan lewat curl atau Postman.
2. Jalankan frontend, coba alur lengkap: daftar akun → buka halaman publik → coba donasi (sandbox
   Midtrans) → cek dashboard saldo bertambah.
3. Uji overlay dengan OBS atau cukup buka halaman overlay di 2 tab browser sambil trigger donasi test.
4. Jalankan `npm run prisma:seed` untuk buat akun admin, lalu jelajahi `/admin`.
