"""API ringan (TFLite) sekaligus penyaji frontend."""
import io
import json
import threading
from pathlib import Path

import numpy as np
from PIL import Image
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from ai_edge_litert.interpreter import Interpreter

IMG = 224
CONF_THRESHOLD = 0.60   # di bawah ini hasil ditandai "kurang pasti"
API_DIR = Path(__file__).resolve().parent
PROJECT_DIR = API_DIR.parent

interpreter = Interpreter(model_path=str(API_DIR / "model.tflite"))
interpreter.allocate_tensors()
inp_idx = interpreter.get_input_details()[0]["index"]
out_idx = interpreter.get_output_details()[0]["index"]
classes = json.loads((API_DIR / "class_names.json").read_text(encoding="utf-8"))
lock = threading.Lock()

app = FastAPI(title="API Estimasi Umur Memar")
app.mount("/css", StaticFiles(directory=str(PROJECT_DIR / "css")), name="css")
app.mount("/js", StaticFiles(directory=str(PROJECT_DIR / "js")), name="js")


@app.get("/", include_in_schema=False)
def homepage():
    return FileResponse(PROJECT_DIR / "index.html")


@app.get("/health")
def health():
    return {"status": "ok", "classes": classes}


@app.post("/predict")
async def predict(file: UploadFile = File(...)):
    if file.content_type not in ("image/jpeg", "image/png"):
        raise HTTPException(400, "Upload file JPG/PNG")
    try:
        img = Image.open(io.BytesIO(await file.read())).convert("RGB").resize((IMG, IMG))
    except Exception:
        raise HTTPException(400, "File gambar tidak valid")
    x = np.expand_dims(np.array(img, dtype="float32"), 0)   # skala 0-255, normalisasi sudah di dalam model
    with lock:
        interpreter.set_tensor(inp_idx, x)
        interpreter.invoke()
        probs = interpreter.get_tensor(out_idx)[0]
    top = int(np.argmax(probs))
    conf = float(probs[top])
    yakin = conf >= CONF_THRESHOLD
    return {
        "prediksi": classes[top],
        "confidence": round(conf, 4),
        "cukup_yakin": yakin,
        "pesan": ("Estimasi umur memar." if yakin else
                  "Hasil kurang pasti (confidence rendah). Mohon andalkan penilaian dokter forensik."),
        "probabilitas": {c: round(float(p), 4) for c, p in zip(classes, probs)},
        "catatan": "Estimasi pendukung, bukan pengganti penilaian dokter forensik.",
    }
