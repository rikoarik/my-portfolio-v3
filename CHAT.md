# Asisten portofolio Arik

Tombol **Tanya AI** di kanan bawah membuka percakapan dalam bahasa situs. Pilihan EN atau ID disimpan di browser. Hanya di pengembangan dan preview lokal tanpa konfigurasi model, chat menjawab pertanyaan umum dari profil lokal dengan label **FAQ lokal**.

## Mengatur chat produksi

1. Buka [admin produksi](https://arklabs.my.id/admin) dan masukkan kata sandi produksi. Pilih **AI Chat**. Sesi berlaku selama empat jam.
2. Isi **Base URL** HTTPS sampai versi API, **Model**, dan **API key**. Kolom kunci kosong mempertahankan kunci lama. Untuk berpindah penyedia, masukkan kunci baru atau pilih hapus kunci.
3. Buka **Rules** atau **Knowledge** dan pilih bagian yang ingin diedit. Gunakan **Markdown lengkap** untuk menambah atau mengganti judul bagian. Pilih **Simpan AI**. Pengaturan berlaku untuk pertanyaan berikutnya tanpa deploy ulang. Jika ada konflik versi, salin dulu perubahan, muat ulang dan terapkan kembali.
4. Keluar dari admin. Coba chat di halaman publik. Label **AI** menandakan jawaban dari penyedia. Jika AI tidak tersedia, pertanyaan tetap di kolom pesan untuk dikirim ulang.

Koneksi dan kedua teks Markdown disimpan sebagai satu berkas terenkripsi AES-256-GCM di Vercel Blob privat. Sebelum penyimpanan pertama, server menggunakan environment dan Markdown bawaan. Sesudahnya admin produksi menjadi sumber data untuk kelima pengaturan, termasuk kunci yang sengaja dihapus. Berkas dalam Git tetap menjadi acuan awal. Pengaturan lokal dan produksi berdiri sendiri.

### Konfigurasi server

Gunakan environment **Production** di proyek Vercel. Hubungkan satu Blob store privat untuk `BLOB_READ_WRITE_TOKEN`. Simpan `CMS_CONFIG_KEY` (32 byte acak dalam base64url) dan `CMS_PASSWORD_HASH` sebagai secret. Jangan memakai awalan `VITE_`. Pertahankan kunci enkripsi selama berkas masih dipakai. Kunci yang hilang membuat pengaturan lama tidak bisa dibaca.

Untuk mengganti kata sandi, buat kata sandi acak di pengelola kata sandi dan masukkan ke perintah berikut di zsh. Salin hanya hasil hash ke `CMS_PASSWORD_HASH`, lalu deploy ulang. Sesi pada deployment baru otomatis memakai hash baru.

```sh
read -rs 'password?Kata sandi produksi baru '
printf %s "$password" | node -e 'const c=require("node:crypto"),s=c.randomBytes(16),p=require("node:fs").readFileSync(0);if(p.length<16)process.exit(1);console.log(s.toString("base64url")+"."+c.scryptSync(p,s,32).toString("base64url"))'
unset password
```

Endpoint admin membatasi percobaan login per IP pada setiap instans. Sesi memakai cookie Secure, HttpOnly dan SameSite Strict. Kunci API yang sudah tersimpan tidak dikembalikan ke browser. Untuk menguji produksi dibutuhkan Vercel Functions. Preview lokal tidak membuka akses ke penyimpanan produksi.

## Mengatur lewat admin lokal

1. Jalankan `npm run dev`, buka [admin lokal](http://127.0.0.1:5173/admin), lalu masuk dengan kata sandi CMS.
2. Buka **AI Chat**. Isi **Base URL**, **Model**, dan **API key**. Gunakan tab **Rules** atau **Knowledge** untuk mengubah isi Markdown.
3. Tekan **Save AI Chat**, **Save all**, atau ⌘S/Ctrl+S. Pertanyaan berikutnya di dev atau preview lokal menggunakan perubahan terbaru. Status konfigurasi lengkap berarti kolom sudah terisi. Koneksi baru terbukti berhasil saat jawaban memiliki label **AI**.

Koneksi lokal disimpan di `~/.config/arik-portfolio/<id-folder>/ai.json`. ID mengikuti lokasi folder proyek. File teks ini hanya dapat dibaca dan ditulis oleh pemiliknya (mode 0600). Jangan bagikan file tersebut. Kunci tersimpan tidak dikirim kembali ke browser. Kolom kosong mempertahankan kunci lama. Centang opsi hapus untuk menonaktifkan kunci lokal. Saat mengganti URL penyedia, masukkan kunci baru atau hapus kunci lama.

Admin menyimpan aturan dan pengetahuan ke dua file Markdown di dalam proyek. Perubahan ini memperbarui dokumen bawaan saat deploy ulang. Pengaturan koneksi lokal berada di luar proyek dan berlaku lebih dahulu dari environment lokal. Jika belum ada pengaturan lokal, koneksi memakai environment. Menghapus kunci lewat CMS tidak mengubah isi `.env.local` atau environment produksi.

## Mengaktifkan model lewat environment

Isi variabel berikut di `.env.local` untuk pengembangan. Pada Vercel, gunakan pengaturan environment untuk target deployment yang sesuai. Jangan menaruh kunci dalam berkas konten, Markdown, variabel `VITE_*`, atau kode frontend.

```dotenv
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_MODEL=
OPENAI_API_KEY=
```

Isi nama model dan kunci milik penyedia yang dipilih. Untuk penyedia lain, ganti alamat dasar dengan URL API yang mendukung Chat Completions. Server menambahkan `/chat/completions` dan mengirim token Bearer. Gunakan HTTPS, kecuali untuk penyedia lokal di localhost atau 127.0.0.1.

Jalankan ulang `npm run dev` setelah mengubah konfigurasi. Untuk pratinjau produksi lokal, jalankan `npm run build` dan `npm run preview`. Untuk produksi, sertakan fungsi `api/chat.ts`, `api/admin.ts`, folder `server` dan folder `content` sesuai `vercel.json`. Menyalin folder `dist` saja tidak menyediakan endpoint chat.

## Mengubah jawaban

- [Aturan](content/chat/rules.md) mengatur bahasa, nada, batas topik, dan cara menjawab ketika fakta belum tersedia. Asisten menyebut Arik sebagai orang ketiga, membedakan kontribusi dari fitur produk, dan tidak menjanjikan harga atau ketersediaan.
- [Pengetahuan](content/chat/knowledge.md) memuat klarifikasi peran dan FAQ. Untuk memperbarui jawaban lokal, pertahankan judul `###` beserta nama topik dan format satu baris `- id — ...` serta `- en — ...`. Kunci topik proyek memakai slug dari portofolio. Pencocokan pertanyaan umum ada di `topics` pada [handler](api/chat.ts).
- Di produksi, chat membaca profil, pendidikan, pengalaman, proyek, dan layanan yang sudah disimpan lewat [CMS](CMS.md). Data awalnya berasal dari [profile.json](content/profile.json), [projects.json](content/projects.json), dan [services.json](content/services.json). Isi hanya dengan informasi publik. Fakta ini dan kedua berkas Markdown ikut dikirim ke penyedia saat AI aktif.
- [Kamus Indonesia](content/id.json) memakai teks Inggris sebagai kunci. Saat mengubah teks Inggris, sesuaikan kuncinya juga. Jika belum ada terjemahan, situs menampilkan teks Inggris.
- Saran awal chat diatur di [PortfolioChat.tsx](src/components/PortfolioChat.tsx). Saran dipisahkan dari sumber fakta agar pertanyaan tertentu bisa dihapus tanpa menghilangkan riwayat proyek.

## Privasi dan pengujian

Percakapan berada dalam memori tab selama dialog terbuka. Menutup dialog atau menekan tombol hapus membersihkan riwayat pada antarmuka. Server mengirim paling banyak tiga pasang percakapan terakhir dan pertanyaan baru ke penyedia. Aplikasi ini tidak membuat basis data percakapan. Penyedia dapat memiliki kebijakan retensi sendiri.

Batas saat ini adalah 600 karakter per pertanyaan dan 12 permintaan per menit per alamat IP pada setiap proses server. Batas ini tidak dibagi antarinstans. Atur kuota biaya di penyedia dan pembatasan di sisi hosting untuk pemakaian publik.

Jalankan `npm run test:chat` untuk menguji endpoint dengan server simulasi lokal, tanpa panggilan berbayar. Jalankan `npm run test:e2e` sesudah build untuk memeriksa tampilan. Setelah mengatur penyedia, kirim pertanyaan singkat dan pastikan label jawaban **AI** muncul. Di produksi, konfigurasi kosong, permintaan gagal, respons kosong, atau batas waktu 35 detik menghasilkan pesan kesalahan tanpa penggantian jawaban dari FAQ.
