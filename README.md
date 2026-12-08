# Estimasi Usia Memar

Prototype web untuk mengunggah foto memar dan menampilkan estimasi kategori dari model TensorFlow Lite. Hasilnya hanya informasi pendukung, bukan diagnosis atau penentu pasti waktu terjadinya luka.

## Struktur

- `index.html`, `css/`, `js/`: frontend.
- `api/`: FastAPI, label kelas, dan model `model.tflite`.
- `Dockerfile`: menjalankan frontend dan API pada satu layanan.

## Jalankan lokal

Perlu Python 3.11 atau Docker.

Dengan Python:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r api/requirements.txt
uvicorn api.app:app --reload
```

Buka `http://127.0.0.1:8000`. Endpoint pemeriksaan server tersedia di `/health`.

Dengan Docker:

```powershell
docker build -t estimasi-usia-memar .
docker run --rm -p 10000:10000 -e PORT=10000 estimasi-usia-memar
```

Buka `http://localhost:10000`.

## Deploy agar bisa dicoba teman

GitHub menyimpan kode, tetapi GitHub Pages hanya melayani file statis dan tidak menjalankan FastAPI atau model. Deploy repo ini sebagai **Web Service Docker** di layanan hosting yang mendukung container, misalnya Render:

1. Push repo ke GitHub.
2. Buat Web Service baru dan hubungkan repo tersebut.
3. Pilih runtime Docker, gunakan root directory `/` dan `Dockerfile` di root.
4. Deploy; bagikan URL layanan setelah statusnya siap.

Jangan unggah foto pasien atau informasi identitas. Pastikan teman satu tim menyetujui publikasi kode backend dan file model sebelum repository dibuat public; siapa pun dapat mengunduh file model dari repository public.
