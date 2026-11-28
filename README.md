# Cashual

Aplikasi manajemen keuangan pribadi berbasis web \u2014 catat pemasukan, pengeluaran, dan transfer lintas banyak dompet, kendalikan anggaran, kejar target tabungan, dan baca laporan visual. Dibangun dengan **Next.js 15 (App Router) + Supabase**, antarmuka Bahasa Indonesia dengan mata uang **IDR** dan zona waktu **Asia/Jakarta**.

## Fitur

- **Autentikasi penuh** \u2014 daftar, masuk, lupa & atur ulang kata sandi (Supabase Auth + cookie session SSR).
- **7 jenis dompet** \u2014 Tunai, Bank, E-Wallet, Kartu Kredit, Tabungan, Investasi, Lainnya; saldo dihitung otomatis dari ledger (`wallet_balances` view).
- **Transaksi** \u2014 pengeluaran, pemasukan, dan **transfer atomik antar dompet** (RPC `transfer_funds`, termasuk biaya transfer); keypad numerik, 21 kategori bawaan + kategori kustom, merchant, catatan.
- **Struk (receipt)** \u2014 unggah gambar ke Storage privat (`receipts`), tampil via signed URL, otomatis terhapus bersama transaksi.
- **Input suara** \u2014 catatan via Web Speech API berbahasa Indonesia.
- **Anggaran bulanan** \u2014 per kategori atau keseluruhan, bilah progres dengan peringatan 75% / 90% / 100%.
- **Target tabungan** \u2014 progres cincin, setoran berkala, status otomatis tercapai.
- **Pengingat tagihan** \u2014 jatuh tempo, pengulangan (sekali/mingguan/bulanan/tahunan), tombol \u201cBayar\u201d langsung membuat transaksi pengeluaran.
- **Transaksi rutin** \u2014 harian/mingguan/bulanan/tahunan dengan interval, posting otomatis saat jatuh tempo atau manual.
- **Laporan 5 tab** \u2014 Ringkasan (statistik + garis harian), Kategori (donut + rincian), Tren 6 bulan (bar masuk vs keluar), Dompet (saldo & arus per dompet), Kalender finansial interaktif; cetak/simpan PDF via tombol cetak.
- **Impor/Ekspor** \u2014 CSV transaksi (format fleksibel berbahasa Indonesia/Inggris), backup JSON semua tabel + pemulihan.
- **Mode gelap/terang/sistem**, opsi sembunyikan saldo, judul animasi hitung naik, navigasi bawah mengapung dengan tombol tengah neon-lime.

## Teknologi

| Lapisan | Teknologi |
| --- | --- |
| Framework | Next.js 15 (App Router, TypeScript strict) |
| UI | Tailwind CSS 3.4, lucide-react, framer-motion, Recharts |
| Backend | Supabase (Postgres, Auth, Storage, RLS, RPC) |
| State/data | React hooks + `@supabase/ssr` (browser & server client) |

## Struktur Proyek

```
app/
  layout.tsx              # Root layout, font, ThemeProvider, Toaster
  page.tsx                # Redirect berdasarkan sesi
  globals.css             # Token warna neon-lime, terang & gelap
  icon.svg                # Favicon
  (auth)/                 # Halaman publik: login, register, forgot/reset password
  (app)/                  # Halaman terproteksi (auth di layout + middleware)
    dashboard/            # Beranda: saldo animasi, dompet, wawasan, tagihan
    wallets/              # CRUD dompet + arsip
    transactions/         # Riwayat: bulan, filter, pencarian, detail, struk
    add/                  # Tambah transaksi (keypad, kategori, transfer, suara)
    reports/              # Laporan 5 tab + cetak PDF
    budgets/  goals/  bills/  recurring/  settings/
  auth/callback/route.ts  # exchangeCodeForSession
components/
  ui/                     # Primitif: button, input, dialog (bottom-sheet), tabs, ...
  app/                    # Komponen fitur: bottom-nav, tx-item, charts, keypad, ...
  theme-provider.tsx
hooks/
  use-cashual.ts          # Data hooks (profil, dompet, transaksi, anggaran, ...)
  use-voice.ts            # Speech-to-text id-ID
lib/
  supabase/               # client.ts, server.ts, middleware.ts (session refresh)
  api.ts                  # Seluruh CRUD + RPC transfer_funds + storage struk
  types.ts  utils.ts  constants.ts  insights.ts  recurring.ts
  export.ts  import-csv.ts  toast.ts
supabase/migrations/
  20260101000000_init_cashual.sql   # Skema lengkap (12 tabel, RLS, view, RPC, trigger, seed)
```

## Mulai Cepat

### 1. Siapkan proyek Supabase

1. Buat proyek di [supabase.com](https://supabase.com) (gratis cukup).
2. Buka **SQL Editor \u2192 New query**, tempel seluruh isi `supabase/migrations/20260101000000_init_cashual.sql`, lalu **Run**. Migration ini idempotent (aman dijalankan ulang) dan membuat:
   - 12 tabel dengan **RLS aktif** (semua baris terikat `auth.uid()`),
   - view `wallet_balances`, fungsi `transfer_funds`, trigger profil/saldo/kategori awal, bucket privat `receipts` & `avatars`,
   - 21 kategori bawaan (13 pengeluaran + 8 pemasukan) per pengguna baru.
3. Catat **Project URL** dan **anon/public key** di *Project Settings \u2192 API*.

### 2. Konfigurasi environment

```bash
cp .env.example .env.local
```

Isi `.env.local` (file ini sengaja tidak di-commit \u2014 lihat `.gitignore`):

```env
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon/publishable-key>
```

> Gunakan **anon key** saja di frontend. `service_role`/secret key tidak pernah dibutuhkan aplikasi ini dan tidak boleh masuk repo.

### 3. Jalankan

```bash
npm install
npm run dev
```

Buka `http://localhost:3000`, daftar akun, dan aplikasi langsung mengisi profil, dompet \u201cTunai\u201d, serta kategori bawaan.

> Jika konfirmasi email aktif di proyek Supabase, pengguna baru diminta klik tautan di email sebelum masuk. Redirect `emailRedirectTo` mengarah ke `/auth/callback`.

## Deploy ke Vercel

1. Push repo ini ke GitHub, lalu *Import Project* di [Vercel](https://vercel.com).
2. Tambahkan environment variables yang sama dengan `.env.local`.
3. Deploy \u2014 tanpa konfigurasi tambahan (standar Next.js).

## Catatan Keamanan

- **RLS di semua tabel**; klien hanya memakai anon key, sehingga pengguna hanya bisa membaca/menulis datanya sendiri.
- `.env*` dikecualikan di `.gitignore`; hanya `.env.example` (tanpa nilai) yang di-commit.
- Bucket Storage privat dengan policy per-folder pengguna (`{uid}/...`).
- Callback auth hanya menerima redirect path internal.

## Ekspor & Impor

- **CSV**: kolom `Tanggal, Jenis, Kategori, Dompet, Dompet Tujuan, Jumlah, Keterangan, Merchant`. Saat impor, nama kolom fleksibel (`tanggal/date`, `jenis/type`, `jumlah/nominal`, ...), tanggal menerima `yyyy-mm-dd` atau `dd/mm/yyyy`.
- **JSON backup**: seluruh tabel milik pengguna; pemulihan mengganti data saat ini (ada konfirmasi ganda).

## Lisensi

Penggunaan pribadi. \u00a9 2026 Irsyad Ramdhani Pasha.
