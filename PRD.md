# **Product Requirements Document (PRD)**

# **Guitar Store Simulator**

**Nama sementara:** Guitar Store Simulator\
**Genre:** Casual, Simulation, Management, Business\
**Platform:** Web-based Game\
**Perspektif:** 3D Isometric / Third Person\
**Target perangkat:** Desktop dan Laptop, dengan dukungan mobile secara bertahap\
**Tech Stack:** Next.js, Three.js, React Three Fiber\
**Versi:** 1.0\
**Status:** Product Planning\
**Mata uang:** Indonesian Rupiah (IDR)

## **1. Product Overview**

Guitar Store Simulator merupakan game simulasi bisnis pertokoan gitar dan perlengkapan musik berbasis website, di mana pemain berperan sebagai pemilik toko gitar yang memulai bisnis dari toko kecil hingga menjadi toko musik besar dan terkenal.

Pemain akan menjalankan seluruh aktivitas bisnis, mulai dari membeli barang, melakukan quality control (QC), menentukan harga jual, melayani pelanggan, mengelola media sosial, memberikan diskon, mengatur stok, hingga merekrut karyawan.

Game menggabungkan elemen **business management, customer simulation, inventory management, dan casual gameplay** dengan lingkungan toko berbasis 3D.

### **Core Experience**

Pemain memulai bisnis secara mandiri dengan modal terbatas, lalu mengembangkan toko melalui strategi pembelian, penjualan, pelayanan, dan pengelolaan keuntungan.

Tidak semua pelanggan akan membeli barang. NPC memiliki kebutuhan, budget, preferensi merek, serta tingkat ketertarikan yang berbeda-beda.

## **2. Tujuan Produk**

- Memberikan pengalaman menjalankan toko gitar secara realistis tetapi tetap casual.
- Mengajarkan dasar pengelolaan bisnis, harga, margin, dan stok.
- Menghadirkan pengalaman visual toko gitar 3D yang interaktif.
- Membuat gameplay yang memiliki progression jangka panjang.
- Memberikan kebebasan kepada pemain dalam menentukan strategi bisnis.
- Menciptakan ekosistem game yang mudah dikembangkan dengan fitur baru.

## **3. Core Gameplay Loop**

Pemain mengulangi siklus tersebut untuk meningkatkan pendapatan, reputasi, level toko, dan kapasitas bisnis.

# **4. Game Progression**

## **4.1 Sistem Level**

Level pemain ditentukan oleh XP yang diperoleh dari aktivitas bisnis seperti penjualan, pelayanan pelanggan, penyelesaian pesanan, dan pencapaian target.

| Level | Fase             | Fitur                                                      |
| ----- | ---------------- | ---------------------------------------------------------- |
| 1     | Merintis         | Toko kecil, jual beli, QC, pelayanan mandiri               |
| 2     | Berkembang       | Lebih banyak produk dan pelanggan                          |
| 3     | Toko Lokal       | Diskon dan promosi sederhana                               |
| 4     | Toko Menengah    | Upgrade kapasitas dan aktivitas media sosial lebih lengkap |
| 5     | Rekrutmen        | Membuka fitur rekrut karyawan                              |
| 6–10  | Toko Profesional | Lebih banyak karyawan, stok dan variasi produk             |
| 11–20 | Toko Besar       | Otomatisasi sebagian operasional dan toko lebih luas       |
| 21+   | Music Store      | Ekspansi bisnis dan fitur lanjutan                         |

Level membuka fitur, tetapi pemain tetap harus memiliki uang yang cukup untuk membelinya.

## **4.2 Kondisi Awal Permainan**

Contoh balancing awal:

- Modal: Rp25.000.000
- Ukuran toko: kecil.
- Karyawan: 0.
- Rak display: terbatas.
- Stok awal: beberapa gitar kelas pemula dan aksesori.
- Seluruh aktivitas dikerjakan oleh pemain.
- Reputasi toko dimulai dari nol.

Nominal modal dan harga produk dapat disesuaikan setelah pengujian ekonomi game.

# **5. Gameplay Features**

## **5.1 Player Controller**

Pemain dapat bergerak dan berinteraksi dengan lingkungan toko menggunakan karakter 3D.

### **Aktivitas pemain**

- Berjalan di dalam toko.
- Berinteraksi dengan pelanggan.
- Membuka komputer toko.
- Menerima dan memeriksa barang.
- Menempatkan produk di display.
- Membuka kasir.
- Berinteraksi dengan objek toko.

### **Kontrol desktop**

| Input | Fungsi              |
| ----- | ------------------- |
| WASD  | Bergerak            |
| Mouse | Mengatur kamera     |
| E     | Interaksi           |
| Shift | Berlari             |
| ESC   | Pause menu          |
| Tab   | Dashboard manajemen |

## **5.2 Sistem Pembelian Barang**

Pemain dapat membeli stok dari dua sumber:

### **A. Supplier resmi**

- Harga grosir.
- Pembelian dalam jumlah besar.
- Kualitas barang lebih konsisten.
- Pengiriman terjadwal.
- Produk tertentu baru terbuka setelah reputasi atau level meningkat.

### **B. Tokopaedi**

Marketplace fiktif untuk pembelian barang secara online.

Fitur Tokopaedi:

- Pencarian produk.
- Berbagai toko dan supplier.
- Perbandingan harga.
- Rating penjual.
- Biaya pengiriman.
- Estimasi kedatangan.
- Promo dan voucher.
- Risiko barang tidak sesuai deskripsi.

Pemain harus memilih antara harga murah dengan risiko lebih tinggi atau supplier terpercaya dengan harga lebih mahal.

### **Alur pembelian**

1. Membuka Tokopaedi atau supplier.
2. Memilih produk.
3. Memeriksa harga dan rating.
4. Menentukan jumlah pembelian.
5. Melakukan pembayaran.
6. Menunggu pengiriman.
7. Menerima paket.
8. Melakukan QC.
9. Menambahkan barang ke inventory.

## **5.3 Quality Control (QC)**

QC merupakan salah satu mekanisme utama dalam game.

Setiap barang yang datang harus diperiksa sebelum dijual.

### **Pemeriksaan gitar**

- Kondisi body.
- Kondisi neck.
- Kondisi fret.
- Kondisi pickup.
- Kondisi tuning machine.
- Elektronik dan output jack.
- Kondisi senar.
- Kelengkapan aksesori.
- Kesesuaian produk dengan pesanan.

### **Pemeriksaan efek gitar**

- Kondisi fisik.
- Fungsi tombol dan knob.
- Input dan output.
- Power supply.
- Kualitas audio.
- Kelengkapan adaptor dan aksesori.

### **Status hasil QC**

| Status       | Tindakan                                           |
| ------------ | -------------------------------------------------- |
| Excellent    | Langsung dijual dengan harga optimal               |
| Good         | Dijual secara normal                               |
| Minor Defect | Dijual dengan diskon atau diperbaiki               |
| Major Defect | Retur, perbaikan, atau dijual sebagai barang rusak |
| Reject       | Tidak layak dijual sebagai barang normal           |

### **Konsekuensi QC**

Jika pemain melewatkan QC dan menjual barang bermasalah:

- Pelanggan dapat melakukan komplain.
- Reputasi toko menurun.
- Risiko retur meningkat.
- Rating toko menurun.
- Pelanggan dapat memberikan ulasan negatif.

Pada level tinggi, QC dapat didelegasikan kepada teknisi.

## **5.4 Sistem Produk dan Merek**

Seluruh merek menggunakan nama fiktif.

| Merek fiktif | Inspirasi |
| ------------ | --------- |
| Fendi        | Fender    |
| Gisbôn       | Gibson    |
| Pieres       | PRS       |
| Ibanex       | Ibanez    |
| Yahema       | Yamaha    |
| Squeer       | Squier    |
| EpiTone      | Epiphone  |
| Valetonix    | Valeton   |
| NUXON        | NUX       |
| Bossin       | Boss      |
| Lino Six     | Line 6    |

### **Contoh katalog gitar**

| Produk                | Tipe            | Harga modal contoh |
| --------------------- | --------------- | ------------------ |
| Fendi Classic 50      | Strat-style     | Rp3.500.000        |
| Fendi Roadcaster      | Tele-style      | Rp5.000.000        |
| Gisbôn Single Cut     | Single cut      | Rp7.500.000        |
| Pieres Custom 24X     | Double cut      | Rp9.000.000        |
| Ibanex RG-X           | Superstrat      | Rp4.500.000        |
| Yahema Pacifica X     | Beginner guitar | Rp2.500.000        |
| Squeer Classic Vibe X | Strat-style     | Rp3.000.000        |

### **Kategori produk**

**Gitar**

- Strat-style
- Tele-style
- Single cut
- Double cut
- Superstrat
- Hollow body
- Acoustic guitar
- Bass guitar

**Efek gitar**

- Overdrive
- Distortion
- Fuzz
- Delay
- Reverb
- Chorus
- Compressor
- Wah
- Multi-effects
- Amp modeler
- Cabinet simulator

**Aksesori**

- Senar
- Pick
- Kabel
- Strap
- Stand
- Tuner
- Capo
- Gig bag
- Hard case
- Power supply

Setiap produk memiliki atribut:

- Nama.
- Merek.
- Kategori.
- Model.
- Warna.
- Harga modal.
- Harga pasar.
- Kondisi.
- Kualitas.
- Kelangkaan.
- Stok.
- Popularitas.
- Deskripsi dan spesifikasi.

Nama fiktif tidak otomatis menghilangkan risiko kemiripan desain, logo, atau model 3D dengan produk asli. Desain aset juga perlu dibuat cukup berbeda.

## **5.5 Sistem Penentuan Harga dan Margin**

Pemain bebas menentukan harga jual setiap produk.

Sistem menampilkan:

- Harga modal.
- Biaya pengiriman.
- Biaya perbaikan.
- Harga pasar.
- Harga jual.
- Margin keuntungan.
- Potensi minat pelanggan.

### **Contoh perhitungan**

### **Simulasi harga jual**

Ubah nominal untuk mencoba mekanisme ekonomi game.Harga modal (Rp)

Ongkos kirim (Rp)

Biaya perbaikan (Rp)

Harga jual (Rp)

Total modal

**Rp3.550.000**

Estimasi keuntungan per unit

# **Rp650.000**

Markup: 18.31%Margin: 15.48%

Harga jual dapat dievaluasi berdasarkan harga pasar dan permintaan NPC.

### **Dampak harga**

- Harga terlalu murah: cepat terjual, tetapi keuntungan kecil.
- Harga kompetitif: penjualan relatif stabil.
- Harga terlalu mahal: pelanggan lebih sering batal membeli.
- Barang langka: toleransi harga pelanggan lebih tinggi.
- Barang cacat: pelanggan mengharapkan harga lebih rendah.

## **5.6 Sistem NPC Customer**

NPC memiliki perilaku, karakteristik, dan kebutuhan masing-masing.

### **Tipe pelanggan**

| NPC                    | Karakteristik                                  |
| ---------------------- | ---------------------------------------------- |
| Beginner               | Budget rendah, membutuhkan rekomendasi         |
| Casual Player          | Membeli berdasarkan kebutuhan sederhana        |
| Professional Guitarist | Memahami spesifikasi dan kualitas              |
| Collector              | Mencari barang premium atau langka             |
| Bargain Hunter         | Sensitif terhadap diskon                       |
| Content Creator        | Tertarik pada produk populer                   |
| Band Member            | Membeli perlengkapan untuk latihan atau tampil |
| Reseller               | Mencari harga grosir                           |

### **Atribut NPC**

- Nama dan avatar.
- Budget.
- Preferensi merek.
- Genre musik favorit.
- Kebutuhan produk.
- Tingkat kesabaran.
- Pengetahuan musik.
- Loyalitas terhadap toko.
- Sensitivitas terhadap harga.

### **Alur NPC datang ke toko**

1. NPC masuk ke toko.
2. NPC melihat display.
3. NPC memilih barang.
4. NPC dapat meminta informasi.
5. NPC mengevaluasi harga, kualitas, dan kebutuhan.
6. NPC memutuskan membeli atau tidak.
7. NPC membayar atau meninggalkan toko.
8. NPC berpotensi memberikan review.

Tidak semua NPC harus menghasilkan transaksi. Beberapa hanya melihat-lihat atau membandingkan harga.

### **Negosiasi**

Pemain dapat:

- Menawarkan diskon.
- Menawarkan produk alternatif.
- Memberikan rekomendasi.
- Menolak tawaran harga.
- Menambahkan bonus aksesori.
- Membuat paket bundling.

Keberhasilan penjualan dipengaruhi oleh kombinasi budget, kebutuhan, harga, kualitas pelayanan, dan reputasi toko.

## **5.7 Sistem Chat Pelanggan**

Chat masuk melalui komputer atau smartphone virtual di dalam game.

### **Jenis chat**

- Menanyakan ketersediaan barang.
- Menanyakan harga.
- Menanyakan spesifikasi.
- Negosiasi harga.
- Memesan barang.
- Meminta rekomendasi.
- Komplain.
- Retur barang.
- Menanyakan status pengiriman.

### **Contoh percakapan**

**Raka — Calon pembeli**

Budget: Rp5.000.000

Kak, Fendi Classic 50 masih ada? Bisa buat main rock nggak?

Masih ada, Kak. Cocok untuk rock juga. Bisa langsung dicoba di toko.

Kalau Rp3.800.000 bisa nggak?

Pilihan respons pemain:

Terima tawaran Rp3.800.000

Tawarkan Rp4.000.000

Bonus kabel tanpa menurunkan harga

Tolak dengan sopan

Sistem chat awal menggunakan template dialog dan branching conversation, tanpa membutuhkan AI generatif.

Pada tahap lanjutan, chat dapat dikembangkan menggunakan sistem dialog dinamis.

## **5.8 Inventory Management**

Inventory merupakan pusat pengelolaan stok toko.

### **Fitur inventory**

- Daftar seluruh produk.
- Filter kategori dan merek.
- Pencarian produk.
- Jumlah stok.
- Status QC.
- Harga modal dan harga jual.
- Lokasi penyimpanan.
- Produk terlaris.
- Produk yang lama tidak terjual.
- Notifikasi stok menipis.
- Riwayat pembelian dan penjualan.

### **Lokasi barang**

- Gudang.
- Display toko.
- Area QC.
- Barang reservasi.
- Barang retur.
- Barang rusak.

Pemain harus mengatur kapasitas gudang dan rak display. Barang di gudang tidak otomatis dapat dilihat oleh pelanggan yang datang ke toko.

## **5.9 Sistem Kasir dan Transaksi**

Pemain atau karyawan dapat memproses transaksi pelanggan.

### **Alur transaksi**

- Memilih produk.
- Menghitung total.
- Menambahkan diskon.
- Menghitung pembayaran.
- Mengeluarkan invoice.
- Mengurangi stok.
- Menambahkan uang ke kas toko.
- Menambahkan XP dan statistik penjualan.

### **Metode pembayaran virtual**

- Cash.
- Transfer bank.
- E-wallet.

Seluruh transaksi menggunakan uang virtual, tanpa transaksi uang asli.

## **5.10 Sistem Diskon dan Promosi**

Pemain dapat mengatur promosi untuk meningkatkan penjualan.

### **Jenis promosi**

- Diskon per produk.
- Diskon kategori.
- Flash sale.
- Diskon akhir pekan.
- Diskon clearance stock.
- Bundling gitar dan aksesori.
- Gratis ongkir.
- Voucher pelanggan.
- Promo hari besar.

### **Risiko promosi**

- Margin keuntungan menurun.
- Stok habis terlalu cepat.
- Pelanggan menjadi terlalu bergantung pada diskon.
- Promosi tidak efektif jika produk tidak diminati.

## **5.11 Social Media Management**

Pemain dapat mengelola media sosial toko melalui komputer virtual.

### **Platform fiktif**

- **InstaTone** — promosi foto dan katalog.
- **TokTik** — video pendek dan promosi produk.
- **Youtune** — review dan demo gitar.
- **FaceTune** — komunitas dan promosi lokal.

### **Aktivitas media sosial**

- Upload foto produk.
- Upload video demo.
- Membuat konten promosi.
- Membalas komentar.
- Membuat iklan berbayar.
- Mengumumkan restock.
- Mengumumkan diskon.

### **Statistik**

- Followers.
- Reach.
- Engagement.
- Jumlah pelanggan dari promosi.
- Biaya iklan.
- Konversi penjualan.

Konten yang berhasil meningkatkan popularitas toko dan peluang pelanggan datang. Promosi tidak menjamin penjualan.

## **5.12 Sistem Rekrut Karyawan**

Fitur terbuka mulai level 5.

Pemain dapat membuka halaman lowongan, melihat kandidat, membandingkan kemampuan, dan merekrut karyawan.

### **Posisi karyawan**

| Posisi             | Tugas utama                          |
| ------------------ | ------------------------------------ |
| Sales Staff        | Melayani dan merekomendasikan produk |
| Cashier            | Memproses transaksi                  |
| Guitar Technician  | QC, setup, dan perbaikan gitar       |
| Warehouse Staff    | Mengatur stok dan menerima barang    |
| Social Media Staff | Mengelola konten dan promosi         |
| Store Manager      | Mengelola sebagian operasional toko  |

### **Skill karyawan**

- Product knowledge.
- Guitar knowledge.
- Audio equipment knowledge.
- Communication.
- Negotiation.
- Repair.
- Quality control.
- Speed.
- Accuracy.
- Marketing.

### **Contoh kandidat**

[The Beautiful Rebellion: Why Sales Enablement Should Chase Joy Over Logic - eLearning](https://images.openai.com/static-rsc-4/O6dSi6ovSegpKrdO0ZWC3puKMQay7bjKnh1PApljgtd9lABt0Zt7TR4x1cV3E0ZtELRqADlZiEuOI0rFRTHWE0GgJqB3gsiUwDIJ808zphbJPiMrGzAEJVVjWy-ZLM0zLVZh1wHKWujC4mh7CiPpVJomu6jmb-3se_WkpHyYA5w?purpose=inline)

**Andi Pratama**

Guitar Technician

Rp2.500.000 / bulan

Guitar knowledge88/100

Quality control82/100

Repair75/100

Communication60/100

Contoh kandidat dan statistik fiktif.

### **Manajemen karyawan**

- Gaji.
- Jadwal kerja.
- Produktivitas.
- Tingkat energi.
- Kepuasan kerja.
- Pelatihan.
- Promosi jabatan.
- Pemutusan kerja.

Karyawan yang tidak digaji atau memiliki kepuasan rendah dapat mengalami penurunan produktivitas atau mengundurkan diri.

## **5.13 Sistem Upgrade Toko**

Pemain dapat mengembangkan toko secara fisik dan fungsional.

[Music Shop Simulator on Steam](https://images.openai.com/static-rsc-4/Rct0xidCKYjjyW6SH7gxFG914B8R7xtwYkjp8qnn5ux2NCa96_whpHHTMfR-k8y20OH1Sti0r04wRB1PXjNwr2On7OSlpDdjGxgfUe_xGRloxWgtKBtY1JKRX0QpN-hdoMEfwBJn5Es5lz6mFzPkrxNt49dpS0kr1Wnn_WdMBVM?purpose=inline)

**Toko level awal**

Ruangan kecil dan rak terbatas.

[乐器行 (Music store) - 乐器与设备资源包 | 3D 工具 | Unity 中国资源商店](https://images.openai.com/static-rsc-4/CrpJFV4SBcyHvDAX5AOUn-RES9M19z5yUgLoAh3BGRmHaCqVNQceJyu0hQ2MDzp9XuQHUOkgmhweSIUoHGeorjt1SODX9rSZ_-KRrT-OixfgKMK-PSick0YN6xoU3ok2gS7gHHaJGv9HfllXcSbW_dvIMCAgphtKFlK-lhKRWdg?purpose=inline)

**Toko level lanjutan**

Showroom luas dan display premium.

### **Upgrade yang tersedia**

- Perluasan bangunan.
- Rak gitar.
- Rak efek gitar.
- Lemari aksesori.
- Kapasitas gudang.
- Meja QC.
- Meja kasir.
- Komputer.
- Ruang karyawan.
- Workshop perbaikan.
- Sound demo area.
- Dekorasi toko.
- Pencahayaan.
- Papan nama toko.
- AC dan fasilitas pendukung.

### **Manfaat upgrade**

- Kapasitas stok meningkat.
- Jumlah pelanggan yang dapat dilayani meningkat.
- Kepuasan pelanggan meningkat.
- Reputasi toko meningkat.
- Aktivitas tertentu menjadi lebih cepat.
- Produk premium lebih menarik untuk dipajang.

## **5.14 Finance Management**

Pemain dapat mengelola keuangan toko melalui dashboard bisnis.

### **Informasi keuangan**

- Saldo kas.
- Omzet harian.
- Omzet mingguan.
- Omzet bulanan.
- Harga pokok penjualan.
- Laba kotor.
- Biaya operasional.
- Gaji karyawan.
- Biaya promosi.
- Biaya pengiriman.
- Biaya perbaikan.
- Laba bersih.
- Nilai inventory.
- Riwayat transaksi.

### **Contoh dashboard keuangan**

Ringkasan bisnis — Bulan 1 (data ilustrasi)

Omzet

# **Rp48 jt**

Laba bersih

# **Rp7,2 jt**

Harga pokok penjualan

Rp32.000.000

Biaya operasional

Rp5.000.000

Promosi

Rp2.000.000

Perbaikan

Rp1.800.000

Laba bersih

Rp7.200.000

Pemain dapat menghasilkan omzet tinggi tetapi tetap mengalami kerugian apabila biaya operasional dan harga modal terlalu besar.

## **5.15 Reputation dan Rating Toko**

Reputasi memengaruhi perkembangan bisnis.

### **Faktor penilaian**

- Kualitas barang.
- Kecepatan pelayanan.
- Harga.
- Kejujuran deskripsi.
- Keberhasilan QC.
- Kebersihan toko.
- Ketersediaan stok.
- Penyelesaian komplain.
- Aktivitas media sosial.

### **Manfaat reputasi tinggi**

- Lebih banyak pelanggan.
- Pelanggan loyal.
- Akses supplier premium.
- Akses produk eksklusif.
- Peluang kolaborasi.
- Meningkatnya kepercayaan pelanggan terhadap harga.

## **5.16 Sistem Waktu**

Game menggunakan waktu simulasi.

Usulan awal:

- 1 hari game = 20 menit waktu nyata.
- 1 minggu game = 7 hari game.
- 1 bulan game = 28 hari game.
- Jam operasional toko: 09.00–21.00.
- Pemain dapat membuka dan menutup toko.
- Waktu berjalan ketika pemain bermain.
- Offline progress dapat dipertimbangkan pada versi lanjutan.

### **Aktivitas berdasarkan waktu**

- Kedatangan pelanggan.
- Pengiriman barang.
- Gaji karyawan.
- Promo.
- Event tertentu.
- Permintaan pasar.
- Laporan penjualan.

# **6. User Interface dan Game Design**

## **6.1 Visual Direction**

[3D model POLYGON - Shops Pack VR / AR / low-poly | CGTrader](https://images.openai.com/static-rsc-4/NBTG2AY353ujAfyvEuOJkPtBDr1hwVR-YZ39JenaFrkOW1Kh9G1UW9jTBKyN0xx9zwobAx_ZrzQNKXtoWXGjCXh9EjYxH-r0ODScbuaujgnkSSzXrASsFEHSnd_f2uoexeggq645ZITRdQFHRhGO_9S_JVJOfkKrjwJGs7vRnLk?purpose=inline)

[Music Shop Simulator on Steam](https://images.openai.com/static-rsc-4/Rct0xidCKYjjyW6SH7gxFG914B8R7xtwYkjp8qnn5ux2NCa96_whpHHTMfR-k8y20OH1Sti0r04wRB1PXjNwr2On7OSlpDdjGxgfUe_xGRloxWgtKBtY1JKRX0QpN-hdoMEfwBJn5Es5lz6mFzPkrxNt49dpS0kr1Wnn_WdMBVM?purpose=inline)

[Steam Community :: Megastore Simulator](https://images.openai.com/static-rsc-4/sZfMFmdvGfSYBEunYxwPieKGfg5NiGZ3FoKFgm71CbMhVmYBDgXIFfdNa1XjAmnRKU1QWJCVbG_qsYwUYY1c7yhKdrwp88dlMN_hQbEiNkOc_XJ2qPtID-yhpbsCZ4V4Rvc_usku4q2BJoFqP5CvVHGAJFygxRMHW8rhfYL02Y8?purpose=inline)

[Double Whammy on Steam](https://images.openai.com/static-rsc-4/q5bzsCksXxmQDcnPVjtK5YfWLwKrw4-8vsMKl1YX1BAVg2qXXKe-AzGUWB51H27wC-qTaX6geMfvuro0XizQ1JxVQEdDNzplpqKT2c8CD1tjiEMHGCApT-m1hYpx69iqGtMhPiQub6BCmbK7VPFGSzIcEB5IkK77kY0soVnBOvg?purpose=inline)

14

Gaya visual yang direkomendasikan adalah **stylized semi-realistic 3D**, bukan photorealistic.

### **Karakteristik visual**

- Bentuk objek jelas dan mudah dikenali.
- Tekstur sederhana tetapi tetap menarik.
- Pencahayaan hangat.
- UI modern dan minimalis.
- Warna utama toko bernuansa kayu, hitam, dan putih.
- Aksen warna hijau untuk profit dan merah untuk kerugian.
- Animasi karakter ringan.
- Detail model disesuaikan dengan performa browser.

Gaya ini dipilih untuk mengurangi beban GPU sekaligus menjaga identitas produk.

## **6.2 HUD Utama**

BRYXY MUSIC STORE

Lv. 3

Saldo toko

**Rp 18.450.000**

Waktu

**Hari 12 · 14.35**

Reputasi

**★★★★☆ 4.2**

Pelanggan hari ini

**8 orang**

Stok

Chat

Belanja

Bisnis

Menu

Informasi yang selalu tersedia:

- Saldo.
- Level dan XP.
- Waktu.
- Status toko.
- Notifikasi.
- Jumlah pelanggan.
- Shortcut menu manajemen.

# **7. Sistem Ekonomi dan Balancing**

## **7.1 Sumber Pendapatan**

- Penjualan gitar.
- Penjualan efek.
- Penjualan aksesori.
- Jasa setup gitar.
- Jasa perbaikan.
- Penjualan produk langka.
- Pesanan online.

## **7.2 Pengeluaran**

- Pembelian stok.
- Ongkos kirim.
- Gaji karyawan.
- Upgrade toko.
- Listrik.
- Sewa toko jika diterapkan.
- Promosi.
- Perbaikan barang.
- Pembelian furnitur.
- Retur dan kompensasi pelanggan.

## **7.3 Kondisi Bisnis**

| Kondisi              | Dampak                          |
| -------------------- | ------------------------------- |
| Profit tinggi        | Perkembangan bisnis lebih cepat |
| Stok terlalu banyak  | Modal tertahan dalam inventory  |
| Harga terlalu tinggi | Penjualan melambat              |
| Pelayanan buruk      | Reputasi menurun                |
| Gaji tidak dibayar   | Produktivitas karyawan menurun  |
| Kas menipis          | Pembelian dan upgrade terbatas  |

Pemain tidak harus langsung game over ketika mengalami kerugian. Pemain dapat melakukan clearance sale, mengurangi pengeluaran, dan membangun kembali bisnis.

# **8. Technical Architecture**

## **8.1 Technology Stack**

| Layer              | Teknologi                                       |
| ------------------ | ----------------------------------------------- |
| Frontend Framework | Next.js                                         |
| UI Framework       | React                                           |
| 3D Engine          | Three.js                                        |
| React 3D Renderer  | React Three Fiber                               |
| 3D Utilities       | React Three Drei                                |
| UI Styling         | Tailwind CSS                                    |
| State Management   | Zustand                                         |
| Database           | PostgreSQL                                      |
| Backend            | NestJS atau Next.js Route Handlers              |
| ORM                | Prisma                                          |
| Authentication     | Supabase Auth atau Auth.js                      |
| 3D Asset           | Blender, GLB/GLTF                               |
| Animation          | Blender Animation / Three.js AnimationMixer     |
| Deployment         | VPS atau layanan hosting yang mendukung Node.js |

### **Rekomendasi arsitektur**

Gunakan Next.js untuk antarmuka dan aplikasi web, sedangkan React Three Fiber menangani scene 3D. Untuk versi awal, backend dapat menggunakan Next.js Route Handlers. Apabila sistem simulasi semakin kompleks, pisahkan game backend ke NestJS.

Tidak perlu langsung menggunakan multiplayer server karena konsep awal merupakan single-player simulation.

## **8.2 System Architecture**

Player BrowserNext.js ApplicationReact UI / DashboardReact Three FiberGame State - ZustandGame APIBusiness Simulation EnginePostgreSQL3D Assets GLBNPC Behavior EngineEconomy EngineInventory EngineTime Engine

## **8.3 Game Engine Modules**

| Module               | Fungsi                                |
| -------------------- | ------------------------------------- |
| PlayerController     | Pergerakan dan interaksi pemain       |
| NPCController        | Perilaku dan keputusan pelanggan      |
| InventorySystem      | Pengelolaan stok                      |
| EconomySystem        | Harga, modal, profit, dan biaya       |
| QualityControlSystem | Pemeriksaan kondisi barang            |
| CustomerSystem       | Kebutuhan dan keputusan pembelian NPC |
| DialogueSystem       | Chat dan percakapan                   |
| ReputationSystem     | Rating dan reputasi                   |
| EmployeeSystem       | Rekrutmen, skill, dan gaji            |
| UpgradeSystem        | Upgrade toko                          |
| TimeSystem           | Waktu dan event                       |
| SaveSystem           | Penyimpanan progres                   |
| NotificationSystem   | Notifikasi game                       |
| SocialMediaSystem    | Konten dan promosi                    |
| OrderSystem          | Pembelian dan pengiriman              |

## **8.4 Contoh Struktur Folder**

```plaintext
guitar-store-simulator/
├── app/
│   ├── game/
│   ├── dashboard/
│   ├── inventory/
│   ├── marketplace/
│   ├── finance/
│   └── api/
├── components/
│   ├── game/
│   │   ├── GameCanvas.tsx
│   │   ├── Player.tsx
│   │   ├── NPC.tsx
│   │   ├── Store.tsx
│   │   ├── Camera.tsx
│   │   └── InteractionSystem.tsx
│   ├── hud/
│   ├── inventory/
│   ├── marketplace/
│   ├── finance/
│   └── dialogs/
├── systems/
│   ├── economy/
│   ├── inventory/
│   ├── customer/
│   ├── quality-control/
│   ├── reputation/
│   ├── employee/
│   ├── time/
│   └── upgrade/
├── stores/
│   ├── gameStore.ts
│   ├── inventoryStore.ts
│   └── playerStore.ts
├── lib/
├── types/
├── prisma/
└── public/
    ├── models/
    ├── textures/
    ├── audio/
    └── animations/
```

# **9. Database Requirements**

## **9.1 Entity Relationship**

USERGAME_SAVEINVENTORY_ITEMCUSTOMEREMPLOYEEORDERTRANSACTIONSTORE_UPGRADEPRODUCTORDER_ITEMCHATownscontainsreceiveshirescreatesrecordspurchasesdefinesincludescontainsmakesreceives

## **9.2 Database Tables**

### **users**

- id
- username
- email
- created_at

### **game_saves**

- id
- user_id
- store_name
- balance
- level
- experience
- reputation
- game_day
- game_time
- store_open
- created_at
- updated_at

### **products**

- id
- name
- brand_id
- category_id
- model
- description
- base_price
- market_price
- rarity
- popularity
- model_url
- specifications (JSON)
- is_active

### **brands**

- id
- name
- logo_url
- reputation

### **categories**

- id
- name
- parent_id

### **inventory_items**

- id
- game_save_id
- product_id
- purchase_price
- shipping_cost
- repair_cost
- selling_price
- condition
- qc_status
- location
- quantity

Barang dengan kondisi atau harga modal berbeda dapat disimpan sebagai batch terpisah.

### **customers**

- id
- game_save_id
- name
- type
- budget
- preferred_brand_id
- patience
- price_sensitivity
- loyalty
- status

### **employees**

- id
- game_save_id
- name
- role
- salary
- energy
- happiness
- skills (JSON)
- status

### **orders**

- id
- game_save_id
- supplier_id
- total_amount
- shipping_cost
- order_status
- arrival_game_time
- created_at

### **transactions**

- id
- game_save_id
- customer_id
- total_amount
- discount
- cost_of_goods
- gross_profit
- payment_method
- transaction_date

### **store_upgrades**

- id
- game_save_id
- upgrade_type
- upgrade_level
- purchase_price
- purchased_at

### **chats**

- id
- game_save_id
- customer_id
- message
- sender
- read_status
- created_at

### **social_posts**

- id
- game_save_id
- platform
- content_type
- engagement
- reach
- conversion
- created_at

# **10. NPC Behavior dan Decision System**

NPC tidak perlu menggunakan AI generatif pada versi awal.

Gunakan kombinasi:

- Finite State Machine.
- Utility AI.
- Weighted Random.
- Rule-based Decision.

### **State NPC**

EnterStoreBrowsingInspectProductLeaveAskPlayerEvaluateNegotiateCheckout

### **Contoh keputusan pembelian**

Skor pembelian dapat dipengaruhi oleh:

- Kesesuaian dengan budget: 35%.
- Kesesuaian kebutuhan: 25%.
- Harga dibanding pasar: 15%.
- Kondisi produk: 10%.
- Reputasi toko: 10%.
- Kualitas pelayanan: 5%.

Bobot tersebut merupakan rancangan awal balancing.

Jika skor melewati ambang batas, NPC berpeluang membeli. Keputusan tetap memiliki variasi acak agar perilaku pelanggan tidak terlalu mudah ditebak.

# **11. Non-Functional Requirements**

## **11.1 Performance**

- Target 60 FPS pada perangkat yang memenuhi spesifikasi.
- Game tetap dapat dimainkan pada 30 FPS.
- Asset 3D menggunakan format GLB/GLTF.
- Tekstur dikompresi.
- Menggunakan instancing untuk objek berulang.
- Menggunakan frustum culling.
- Menggunakan level of detail untuk model kompleks.
- Lazy loading untuk menu dan scene tambahan.
- Batasi jumlah NPC aktif.
- Jangan melakukan update React state setiap frame untuk seluruh objek.
- Gunakan object pooling untuk NPC dan objek berulang.
- Optimalkan draw calls dan material.

## **11.2 Penyimpanan Game**

- Autosave pada interval tertentu.
- Autosave setelah transaksi penting.
- Manual save.
- Load game.
- Beberapa save slot pada versi lanjutan.
- Simpan kondisi ekonomi, stok, waktu, karyawan, dan upgrade.

Saldo dan transaksi harus divalidasi di backend agar tidak bergantung sepenuhnya pada state browser.

## **11.3 Platform**

- Desktop browser sebagai prioritas utama.
- Google Chrome, Edge, dan browser modern yang mendukung WebGL.
- Responsive UI untuk resolusi desktop.
- Mobile support pada tahap berikutnya.
- Opsi pengaturan kualitas grafis Low, Medium, dan High.

# **12. Development Roadmap**

## **Phase 1 — Prototype**

Fokus pada pembuktian gameplay dasar.

- Scene toko 3D sederhana.
- Player movement.
- Kamera.
- Interaksi objek.
- Satu jenis NPC.
- Produk gitar sederhana.
- Pembelian stok.
- Penentuan harga.
- Transaksi.
- Inventory.
- Sistem uang.
- Save dan load.

## **Phase 2 — Core Gameplay**

- Sistem QC.
- Variasi NPC.
- Chat pelanggan.
- Negosiasi.
- Tokopaedi.
- Supplier.
- Pengiriman.
- Reputasi.
- Level dan XP.
- Laporan keuangan.
- Diskon.

## **Phase 3 — Business Expansion**

- Rekrut karyawan.
- Skill karyawan.
- Gaji.
- Penjadwalan kerja.
- Upgrade toko.
- Workshop perbaikan.
- Efek gitar dan aksesori.
- Media sosial.
- Marketing.

## **Phase 4 — Content dan Optimization**

- Lebih banyak merek.
- Lebih banyak model gitar.
- Produk premium dan langka.
- Event musiman.
- Tutorial.
- Achievement.
- Pengaturan grafis.
- Optimasi performa.
- Audio lingkungan.
- Animasi pelanggan.

## **Phase 5 — Future Expansion**

- Cabang toko.
- Multiplayer co-op.
- Kompetisi antar toko.
- Custom guitar builder.
- Marketplace antar pemain.
- Steam release.
- Desktop standalone version.
- Mobile version.

# **13. MVP Requirements**

Untuk versi pertama yang dapat dimainkan, tidak perlu langsung memasukkan seluruh fitur.

### **Fitur wajib MVP**

- Satu toko kecil.
- Satu karakter pemain.
- Tiga tipe NPC.
- 10–15 produk.
- Sistem pembelian barang.
- Sistem inventory.
- Sistem QC sederhana.
- Sistem harga jual.
- Sistem pelanggan membeli atau pergi.
- Sistem kasir.
- Sistem profit.
- Sistem reputasi dasar.
- Sistem waktu.
- Save dan load.
- Upgrade toko sederhana.

### **Fitur ditunda setelah MVP**

- Karyawan.
- Social media.
- Negosiasi kompleks.
- Banyak cabang.
- Multiplayer.
- Perbaikan gitar kompleks.
- AI generatif.
- Ekonomi online antar pemain.

Prioritas MVP adalah memastikan bahwa proses membeli barang, memeriksa kondisi, menjual, dan memperoleh keuntungan sudah menyenangkan sebelum menambahkan fitur yang lebih besar.

# **14. Contoh Skenario Gameplay**

### **Hari pertama**

Pemain memulai dengan modal Rp25.000.000 dan toko kecil.

1. Membeli dua gitar Fendi, satu Ibanex, dan beberapa aksesori.
2. Total pengeluaran Rp11.500.000.
3. Barang datang ke toko.
4. Pemain menemukan salah satu gitar mengalami kerusakan kecil.
5. Pemain memutuskan memperbaiki gitar tersebut.
6. Seluruh barang diberi harga jual.
7. Toko dibuka.
8. Tiga NPC datang.
9. NPC pertama membeli gitar.
10. NPC kedua menawar tetapi batal membeli.
11. NPC ketiga hanya melihat-lihat.
12. Pemain memperoleh keuntungan dari penjualan pertama.
13. Pemain membeli stok baru menggunakan keuntungan tersebut.

### **Hari ke-30**

- Toko sudah mencapai level 5.
- Pemain memiliki beberapa produk premium.
- Reputasi meningkat.
- Pemain merekrut sales staff.
- Pemain merekrut guitar technician.
- Sebagian pekerjaan QC dapat didelegasikan.
- Pemain mulai fokus pada strategi harga, promosi, dan pengembangan toko.

# **15. Key Performance Indicators**

Keberhasilan desain gameplay dapat diukur melalui:

- Rata-rata waktu bermain per sesi.
- Persentase pemain yang menyelesaikan transaksi pertama.
- Persentase pemain yang mencapai level 5.
- Frekuensi pemain melakukan restock.
- Tingkat retensi pemain.
- Rata-rata jumlah hari game yang diselesaikan.
- Tingkat penggunaan fitur QC.
- Distribusi profit dan kerugian pemain.
- Performa FPS.
- Waktu loading awal.

Target angka KPI ditentukan setelah prototype diuji kepada pemain.

# **16. Rekomendasi Arah Pengembangan**

Untuk konsep game ini, pendekatan terbaik adalah menjadikan **simulasi bisnis sebagai inti permainan, sedangkan 3D sebagai lingkungan interaktifnya**.

Artinya, jangan membangun seluruh sistem layaknya game open-world terlebih dahulu. Fokus pada satu toko, satu scene, dan aktivitas bisnis yang benar-benar berfungsi.

Urutan pengembangan yang disarankan:

1. Bangun toko 3D dan player controller.
2. Buat sistem interaksi dengan objek.
3. Buat database produk dan inventory.
4. Buat sistem pembelian dan penerimaan barang.
5. Buat QC.
6. Buat NPC customer.
7. Buat sistem harga dan transaksi.
8. Buat ekonomi dan progression.
9. Tambahkan karyawan dan fitur ekspansi.

**Pembeda utama game ini adalah kombinasi toko gitar 3D, simulasi perilaku pelanggan, quality control, dan manajemen bisnis dalam konteks pasar Indonesia dengan mata uang rupiah.**

Beberapa keputusan yang belum ditentukan secara eksplisit dan digunakan sebagai asumsi dalam PRD ini adalah nama sementara game, perspektif kamera, modal awal, durasi satu hari game, balancing harga, serta model single-player. Semua dapat diubah sebelum implementasi.