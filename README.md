# Undangan Digital Gratis

Web untuk membuat undangan pernikahan digital tanpa biaya, tanpa daftar akun, tanpa iklan, dan tanpa watermark. Jasa undangan digital biasanya memungut Rp50.000 sampai Rp300.000 per undangan dan menghapus undangan setelah masa aktifnya habis. Di sini semua fitur gratis dan undangan tidak pernah kedaluwarsa.

Buka: **https://khaidir16.github.io/undangan-digital/**

## Fitur

- 50 template dalam delapan kategori: Elegan, Floral, Minimalis, Rustic & Boho, Modern, Nusantara, Islami, dan Pastel. Galeri di halaman pembuat menampilkan contoh setiap template dengan nama mempelai yang sedang diisi.
- 90 pilihan font dari Google Fonts (38 skrip, 25 serif, 21 sans-serif, dan 6 dekoratif). Font nama mempelai, judul, dan teks bisa diganti sendiri-sendiri di template mana pun.
- Tombol "Beri saran desain" memilihkan template acak dengan pasangan font skrip, serif, dan sans-serif.
- Formulir kritik dan saran yang mengirim masukan ke WhatsApp pengembang.
- Salam pembuka dan penutup untuk Islam, Kristen, Katolik, Hindu, Buddha, Konghucu, atau umum.
- Isi undangan dalam Bahasa Indonesia atau Inggris.
- Sampul dengan nama tamu ("Kepada Yth. Bapak Budi") dan animasi gerbang saat tamu menekan "Buka Undangan". Kelopak, daun, atau titik cahaya jatuh sesuai gaya template. Saat halaman digulir, setiap elemen memudar masuk, naik, bergeser, atau membesar, dan animasinya berulang setiap kali elemen itu masuk layar. Semua animasi dimatikan untuk pengguna yang memilih gerak minimal di perangkatnya.
- 12 lagu yang bisa didengarkan dan dipilih di formulir, atau lagu sendiri dari tautan MP3.
- Profil kedua mempelai dan orang tua dengan foto dan akun Instagram, kutipan, serta foto berdua.
- Kisah perjalanan, galeri hingga 10 foto, warna busana tamu, tautan siaran langsung, dan daftar turut mengundang.
- Sampai empat acara, masing-masing dengan hitung mundur, peta Google Maps, dan tombol simpan ke Google Calendar atau berkas `.ics`.
- Konfirmasi kehadiran (RSVP) yang terkirim ke WhatsApp mempelai.
- Amplop digital dengan tombol salin nomor rekening, kode QRIS yang dibaca dari gambar, dan alamat pengiriman kado.
- Kode QR check-in untuk setiap tamu, serta halaman penerima tamu (`tamu.html`) yang memindai kode itu dan mencatat kehadiran.
- Pembuat tautan massal: tempel daftar nama tamu beserta nomor WhatsApp, lalu setiap tamu mendapat tautan, pesan siap kirim, dan tombol "Kirim WA". Tamu yang sudah dikirimi ditandai, dan daftarnya bisa diunduh sebagai CSV.
- Gambar 1080 x 1920 untuk story, kode QR undangan untuk dicetak, dan berkas cadangan.
- Pratinjau langsung saat mengisi formulir, dan draf tersimpan otomatis di peramban.

## Cara pakai

1. Buka halaman pembuat, isi nama mempelai, acara, dan bagian lain yang diperlukan. Tombol "Isi dengan contoh" mengisi formulir dengan data contoh.
2. Pilih template di galeri. Saring galeri per kategori, tekan "Beri saran desain" bila bingung, atau buka "Ganti font" untuk mengganti font bawaan template.
3. Periksa tampilan di panel pratinjau. Di HP, tekan tombol "Lihat pratinjau".
4. Di bagian "Bagikan undangan", tempel daftar nama tamu, satu nama per baris.
5. Kirim tautan ke setiap tamu dengan tombol "Kirim WA", atau salin pesannya.

Untuk mencatat kehadiran di lokasi acara, aktifkan kode check-in di formulir, lalu salin tautan penerima tamu dan kirim ke petugas. Petugas memindai kode QR tamu, mencari nama, atau menambah tamu di luar daftar. Catatan hadir tersimpan di peramban petugas dan tidak tersinkron antarperangkat, jadi gabungkan berkas CSV bila memakai lebih dari satu HP.

Untuk mengubah undangan yang sudah dibagikan, tempel tautannya di "Ubah undangan yang sudah pernah dibuat". Tautan berubah setiap kali isi undangan berubah, jadi bagikan ulang tautan yang baru.

## Cara kerjanya tanpa server

Seluruh isi undangan dikompres (deflate) lalu disimpan di bagian tautan setelah tanda `#`:

```text
https://khaidir16.github.io/undangan-digital/undangan.html#d=z...&to=Bapak%20Budi
```

Peramban tidak mengirim bagian setelah `#` ke server, sehingga GitHub Pages hanya menyajikan berkas statis dan tidak pernah menerima data undangan. Konsekuensinya:

- Tidak ada basis data yang perlu dibayar, jadi layanan ini bisa gratis selamanya.
- Undangan tidak bisa dihapus oleh pihak lain, tetapi juga tidak bisa ditarik kembali setelah tautannya tersebar.
- Siapa pun yang memegang tautan bisa membaca isinya, termasuk nomor rekening di amplop digital.
- Ucapan tamu tidak bisa tampil bersama di undangan karena butuh basis data. Ucapan masuk ke WhatsApp mempelai.
- Foto dan lagu sendiri tidak disimpan di tautan. Unggah foto ke layanan gambar gratis seperti postimages.org dan tempel tautan langsungnya (berakhiran `.jpg` atau `.png`).

## Keamanan

Data dari tautan selalu diperiksa ulang (`js/lib/schema.js`) sebelum ditampilkan: panjang teks dibatasi, hanya tautan `https` yang diterima, dan semua teks dimasukkan sebagai teks biasa, bukan HTML. Halaman memakai Content Security Policy yang hanya mengizinkan skrip dari situs ini sendiri. Ukuran data terkompresi dan hasil dekompresinya juga dibatasi supaya tautan rusak atau jahat tidak membuat peramban macet.

## Pengembangan

Proyek ini berupa HTML, CSS, dan JavaScript modul tanpa langkah build dan tanpa paket npm. Dua pustaka disertakan langsung di `js/vendor/`: qrcode.js untuk membuat kode QR dan jsQR untuk membacanya.

```bash
# Jalankan tes (Node.js 20 atau lebih baru)
npm test

# Jalankan secara lokal
python3 -m http.server 8000
# lalu buka http://localhost:8000/
```

Struktur berkas:

| Berkas | Isi |
| --- | --- |
| `index.html`, `js/editor*.js`, `css/editor*.css`, `css/landing.css` | Halaman pembuat undangan dan galeri template |
| `undangan.html`, `js/undangan*.js`, `js/pembuka.js`, `css/undangan*.css`, `css/animasi.css` | Halaman undangan yang dibuka tamu |
| `tamu.html`, `js/tamu.js`, `js/pemindai.js`, `css/tamu.css` | Halaman penerima tamu |
| `js/lib/templat.js`, `css/templat.css`, `assets/` | Daftar 50 template, 90 font, serta ornamen SVG |
| `js/lib/codec.js` | Kompresi data ke tautan dan sebaliknya |
| `js/lib/schema.js` | Validasi dan pembersihan data undangan |
| `js/lib/format.js` | Format tanggal, jam, kalender, peta, dan pesan WhatsApp |
| `js/lib/bahasa.js` | Teks undangan dalam Bahasa Indonesia dan Inggris |
| `js/lib/lagu.js`, `assets/lagu/` | Daftar lagu dan rekamannya |
| `js/lib/qris.js`, `js/lib/tiket.js`, `js/lib/hadir.js` | QRIS, kode check-in, dan catatan hadir |
| `js/vendor/` | Pustaka kode QR beserta lisensinya |
| `tests/` | Tes unit untuk `js/lib/` |

## Desain template

Arah gaya template mengacu pada tren undangan pernikahan yang populer di Canva dan layanan undangan digital Indonesia, seperti palet sage, terakota, dusty blue, dan emas, serta motif adat. Semua tata letak, ornamen SVG, dan palet warna dibuat sendiri untuk proyek ini tanpa menyalin desain dari sumber tersebut. Font memakai lisensi terbuka (SIL OFL atau Apache) dari Google Fonts.

## Lagu dan foto contoh

Rekaman lagu berlisensi bebas (domain publik, CC0, CC BY, atau CC BY-SA), dan satu lagu suling dibuat dengan sintesis. Sumber dan lisensi setiap lagu tercatat di [assets/lagu/KREDIT.md](assets/lagu/KREDIT.md). Foto pada undangan contoh berlisensi CC0, dengan sumber di [assets/contoh/KREDIT.md](assets/contoh/KREDIT.md).

## Lisensi

Kode berlisensi MIT, lihat [LICENSE](LICENSE). Rekaman lagu dan pustaka di `js/vendor/` mengikuti lisensinya masing-masing.
