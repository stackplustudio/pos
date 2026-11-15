# 📋 Template PRD — Stack Plus Studio

> **Status Template**: Active Blueprint · **Terakhir Diperbarui**: 16 November 2026  
> **Panduan Junior**: Duplikasi file ini menjadi `PRD.md` di root folder proyek baru. Isi tabel dan poin bernilai (value-focused), hindari paragraf panjang yang tidak teruji. Format di bawah sudah menyertakan contoh isian nyata (Modul LMS / Client Portal) agar kamu tinggal menyesuaikan.

---

# PRD — [Nama Proyek, Contoh: LMS Client Portal]

| Parameter | Data Proyek |
|---|---|
| **Klien / Partner** | PT Solusi Digital Indonesia |
| **Versi PRD** | v1.0 |
| **Status** | Disetujui (Approved) |
| **Lead Developer** | Budi Cahyono (Senior Architect) |
| **Junior / Implementer** | [Nama Developer] |
| **Target Tanggal Rilis** | 30 Desember 2026 |

---

## 1. Value & Tujuan Bisnis (Why & Value)

*Fokus pada nilai yang dihasilkan untuk klien, bukan penjelasan teknis rumit.*

* **Problem Statement**: Klien kesulitan mengelola pendaftaran kursus dan materi pelatihan secara manual melalui spreadsheet, yang memicu human-error dan kebocoran data.
* **Solusi**: Membangun portal web tersentralisasi dengan manajemen peran (Admin vs Siswa), verifikasi akses materi berbasis JWT, dan audit log pendaftaran.
* **Business Metric (Target Keberhasilan)**:
  * Waktu inisiasi pendaftaran berkurang dari 15 menit menjadi < 1 menit.
  * 100% data akun terlindungi dengan enkripsi kata sandi dan Role-Based Access Control.
* **Tipe Tampilan**: Dashboard Web App (`apps/web` App Router + Tailwind v4 + Inter Font).

---

## 2. Matriks Pengguna & Hak Akses (RBAC)

*Matriks ini langsung menjadi acuan pembuatan `@Roles('ADMIN')` dan guard backend.*

| Peran (Role) | Deskripsi | Akses Route Frontend | Hak Akses Data Backend |
|---|---|---|---|
| **ADMIN** | Super user / Manajemen Klien | `/dashboard/*`, `/dashboard/users/*`, `/dashboard/courses/*` | Full CRUD seluruh entitas |
| **USER** | Siswa / Pengguna Reguler | `/dashboard`, `/dashboard/my-courses` | Read publik & Update data profil milik sendiri (`assertSelfOrAdmin`) |
| **GUEST** | Pengunjung publik belum login | `/`, `/login` | Read-only landing page, POST login |

---

## 3. Ruang Lingkup (Scope Boundary)

### In-Scope (Wajib Dikerjakan)
1. **Autentikasi & Sesi**: Login email + password, dual token (Access Token JWT + Refresh Token HttpOnly).
2. **Manajemen Akun (CRUD User)**: Tambah, lihat, ubah, dan nonaktifkan user oleh Admin.
3. **Modul Utama [Contoh: Courses]**:
   - Admin: Buat modul materi, publish status, upload thumbnail.
   - User: Menjelajah daftar kursus, klaim kursus, lihat progres.
4. **Proteksi & Keamanan**: Enkripsi password bcrypt, Helmet HTTP headers, rate limit login 5 req/menit.

### Out-of-Scope (Fase Berikutnya / Tidak Dikerjakan Sekarang)
* Integrasi payment gateway otomatis (masih menggunakan verifikasi manual).
* Fitur live streaming video interaktif.
* Aplikasi mobile native (iOS / Android).

---

## 4. Spesifikasi Fitur & Acceptance Criteria (BDD)

*Setiap fitur WAJIB memiliki kriteria penerimaan terukur dengan format **Given - When - Then**.*

### FR-001: Autentikasi Pengguna
* **Prioritas**: Must Have (P0)
* **Kriteria Pengujian (Acceptance Criteria)**:
  * **Skenario 1 (Sukses)**:
    * *Given* user memasukkan email `admin@stackplus.studio` dan password yang benar.
    * *When* tombol "Login" ditekan.
    * *Then* backend mengembalikan HTTP 200, menyetel cookie `refresh_token` (HttpOnly, Secure), mengembalikan `access_token`, dan frontend mengarahkan ke `/dashboard`.
  * **Skenario 2 (Gagal - Proteksi Brute Force)**:
    * *Given* IP penyerang mengirimkan request login salah > 5 kali dalam 1 menit.
    * *When* request ke-6 dikirimkan.
    * *Then* backend menolak dengan HTTP 429 Too Many Requests (`ThrottlerGuard`).

### FR-002: Manajemen User (CRUD)
* **Prioritas**: Must Have (P0)
* **Kriteria Pengujian**:
  * *Given* user login dengan role `USER`.
  * *When* mencoba mengakses endpoint `GET /users` atau `POST /users`.
  * *Then* sistem menolak dengan HTTP 403 Forbidden (`RolesGuard`).
  * *Given* user login dengan role `USER` dengan ID `usr_123`.
  * *When* mencoba mengubah data ID `usr_999` (`PATCH /users/usr_999`).
  * *Then* sistem menolak dengan HTTP 403 Forbidden (IDOR Prevention `assertSelfOrAdmin`).

### FR-003: [Nama Fitur Bisnis Baru, Contoh: Modul Kursus]
* **Prioritas**: Should Have (P1)
* **Kriteria Pengujian**:
  * *Given* Admin mengisi form nama kursus dan deskripsi.
  * *When* menekan simpan.
  * *Then* API menyimpan entitas di PostgreSQL via Prisma, menampilkan feedback toast hijau `"Kursus berhasil dibuat"`, dan data muncul di tabel frontend.

---

## 5. Rancangan Entitas Data (Prisma Schema Preview)

*Sertakan rancangan model Prisma yang akan ditambahkan ke `packages/database/prisma/schema.prisma`.*

```prisma
// Contoh penambahan model untuk fitur baru
model Course {
  id          String   @id @default(cuid())
  title       String
  slug        String   @unique
  description String?
  price       Int      @default(0) // Rupiah bulat
  isPublished Boolean  @default(false)
  authorId    String
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@index([authorId])
  @@index([slug])
}
```

---

## 6. Standar Non-Fungsional (NFR)

* **Keamanan**: Wajib lolos `pnpm test:e2e` (SQLi, IDOR, Mass Assignment) dan `pnpm lint`.
* **Testing Coverage**: Unit tests wajib mencapai minimal **> 70%** line coverage (`pnpm test:cov`).
* **Performa**: Waktu respon API p95 < 300 ms pada pengujian beban k6 (`pnpm perf:smoke`).
* **UI**: Mengikuti token `docs/ui.md`, font Inter, tombol rounded pill, feedback `react-hot-toast` (tanpa `alert()`).

---

## 7. Rencana Rilis & Milestone

| Milestone | Deliverable | Estimasi | Check Validasi |
|---|---|---|---|
| **M1: Inisiasi & DB** | Schema Prisma + migration + seed data | Hari ke-2 | `pnpm db:push && pnpm db:generate` |
| **M2: Backend API** | Modul NestJS, DTO, guard RBAC, unit test | Hari ke-5 | `pnpm test:cov > 70%` |
| **M3: Frontend UI** | Halaman dashboard, Axios integration, toast | Hari ke-8 | `pnpm build && pnpm typecheck` |
| **M4: QA & Handover** | Playwright test, security check, deploy staging | Hari ke-10 | CI GitHub Actions Green ✅ |
