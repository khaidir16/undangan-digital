# Undangan Digital Gratis

Web untuk membuat undangan pernikahan digital tanpa biaya, tanpa daftar akun, tanpa iklan, dan tanpa watermark. Jasa undangan digital biasanya memungut Rp50.000 sampai Rp300.000 per undangan dan menghapus undangan setelah masa aktifnya habis. Di sini semua fitur gratis dan undangan tidak pernah kedaluwarsa.

Buka: **https://khaidir16.github.io/undangan-digital/**

## Fitur

- 50 template dalam delapan kategori: Elegan, Floral, Minimalis, Rustic & Boho, Modern, Nusantara, Islami, dan Pastel. Galeri di halaman pembuat menampilkan contoh setiap template dengan nama mempelai yang sedang diisi.
- 90 pilihan font dari Google Fonts (38 skrip, 25 serif, 21 sans-serif, dan 6 dekoratif). Font nama mempelai, judul, dan teks bisa diganti sendiri-sendiri di template mana pun.
- Tombol "Beri saran desain" memilihkan template acak dengan pasangan font skrip, serif, dan sans-serif.
- Formulir kritik dan saran yang mengirim masukan ke WhatsApp pengembang.
- Salam pembuka dan penutup untuk Islam, Kristen, Katolik, Hindu, Buddha, Konghucu, atau umum.
- Sampul dengan nama tamu ("Kepada Yth. Bapak Budi") dan tombol "Buka Undangan".
- Profil kedua mempelai dan orang tua, kutipan, serta foto berdua.
- Sampai empat acara, masing-masing dengan hitung mundur, peta Google Maps, dan tombol "Simpan ke Kalender".
- Konfirmasi kehadiran (RSVP) yang terkirim ke WhatsApp mempelai.
- Amplop digital dengan tombol salin nomor rekening.
- Musik latar dari tautan MP3.
- Pembuat tautan massal: tempel daftar nama tamu, lalu setiap tamu mendapat tautan, pesan siap kirim, dan tombol "Kirim WA".
- Pratinjau langsung saat mengisi formulir, dan draf tersimpan otomatis di peramban.

## Cara pakai

1. Buka halaman pembuat, isi nama mempelai, acara, dan bagian lain yang diperlukan. Tombol "Isi dengan contoh" mengisi formulir dengan data contoh.
2. Pilih template di galeri. Saring galeri per kategori, tekan "Beri saran desain" bila bingung, atau buka "Ganti font" untuk mengganti font bawaan template.
3. Periksa tampilan di panel pratinjau. Di HP, tekan tombol "Lihat pratinjau".
4. Di bagian "Bagikan undangan", tempel daftar nama tamu, satu nama per baris.
5. Kirim tautan ke setiap tamu dengan tombol "Kirim WA", atau salin pesannya.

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
- Foto dan musik tidak disimpan di tautan. Unggah foto ke layanan gambar gratis seperti postimages.org dan tempel tautan langsungnya (berakhiran `.jpg` atau `.png`).

## Keamanan

Data dari tautan selalu diperiksa ulang (`js/lib/schema.js`) sebelum ditampilkan: panjang teks dibatasi, hanya tautan `https` yang diterima, dan semua teks dimasukkan sebagai teks biasa, bukan HTML. Halaman memakai Content Security Policy yang hanya mengizinkan skrip dari situs ini sendiri. Ukuran data terkompresi dan hasil dekompresinya juga dibatasi supaya tautan rusak atau jahat tidak membuat peramban macet.

## Pengembangan

Proyek ini berupa HTML, CSS, dan JavaScript modul tanpa langkah build dan tanpa dependensi.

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
| `index.html`, `js/editor.js`, `css/editor.css`, `css/landing.css` | Halaman pembuat undangan dan galeri template |
| `undangan.html`, `js/undangan.js`, `css/undangan.css` | Halaman undangan yang dibuka tamu |
| `js/lib/templat.js`, `css/templat.css`, `assets/` | Daftar 50 template, 90 font, serta ornamen SVG |
| `js/lib/codec.js` | Kompresi data ke tautan dan sebaliknya |
| `js/lib/schema.js` | Validasi dan pembersihan data undangan |
| `js/lib/format.js` | Format tanggal, jam, kalender, peta, dan pesan WhatsApp |
| `tests/` | Tes unit untuk `js/lib/` |

## Desain template

Arah gaya template mengacu pada tren undangan pernikahan yang populer di Canva dan layanan undangan digital Indonesia, seperti palet sage, terakota, dusty blue, dan emas, serta motif adat. Semua tata letak, ornamen SVG, dan palet warna dibuat sendiri untuk proyek ini tanpa menyalin desain dari sumber tersebut. Font memakai lisensi terbuka (SIL OFL atau Apache) dari Google Fonts.

## Lisensi

MIT. Lihat [LICENSE](LICENSE).
