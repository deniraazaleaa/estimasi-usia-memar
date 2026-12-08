const API_URL = "/predict";

const $ = (id) => document.getElementById(id);
const fileInput = $("file");
const cameraInput = $("camera-file");
const drop = $("drop");
const btn = $("btn");
const preview = $("preview");
const defaultDropContent = $("drop-content").innerHTML;
let selected = null;
let previewUrl = null;

function showError(msg) {
  const error = $("error");
  error.textContent = msg;
  error.style.display = "block";
}

function clearFile() {
  selected = null;
  fileInput.value = "";
  cameraInput.value = "";
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = null;
  preview.removeAttribute("src");
  preview.style.display = "none";
  $("drop-content").innerHTML = defaultDropContent;
  $("home-options").style.display = "grid";
  drop.classList.remove("has-image");
  $("file-details").style.display = "none";
  $("file-name").textContent = "";
  btn.disabled = true;
}

function setFile(file) {
  if (!file) return;
  if (!["image/jpeg", "image/png"].includes(file.type)) {
    showError("Format file harus JPG atau PNG.");
    fileInput.value = "";
    cameraInput.value = "";
    return;
  }
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  selected = file;
  fileInput.value = "";
  cameraInput.value = "";
  previewUrl = URL.createObjectURL(file);
  preview.src = previewUrl;
  preview.style.display = "block";
  $("home-options").style.display = "none";
  drop.classList.add("has-image");
  $("drop-content").style.display = "none";
  $("file-name").textContent = file.name;
  $("file-details").style.display = "flex";
  $("error").style.display = "none";
  $("result").style.display = "none";
  btn.disabled = false;
}

$("choose-photo").addEventListener("click", () => fileInput.click());
$("take-photo").addEventListener("click", () => cameraInput.click());
drop.addEventListener("click", () => fileInput.click());
drop.addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    fileInput.click();
  }
});
fileInput.addEventListener("change", () => setFile(fileInput.files[0]));
cameraInput.addEventListener("change", () => setFile(cameraInput.files[0]));
$("remove-file").addEventListener("click", () => {
  clearFile();
  $("result").style.display = "none";
  $("error").style.display = "none";
});
drop.addEventListener("dragover", (event) => {
  event.preventDefault();
  drop.classList.add("over");
});
drop.addEventListener("dragleave", () => drop.classList.remove("over"));
drop.addEventListener("drop", (event) => {
  event.preventDefault();
  drop.classList.remove("over");
  setFile(event.dataTransfer.files[0]);
});

async function kirimFoto(file) {
  const form = new FormData();
  form.append("file", file);
  const response = await fetch(API_URL, { method: "POST", body: form });
  if (!response.ok) throw new Error("Server gagal memproses foto (HTTP " + response.status + ").");
  return response.json();
}

function validasiHasil(data) {
  if (!data || typeof data.prediksi !== "string" || !data.prediksi.trim()) return false;
  if (!Number.isFinite(data.confidence) || data.confidence < 0 || data.confidence > 1) return false;
  if (!data.probabilitas || typeof data.probabilitas !== "object" || Array.isArray(data.probabilitas)) return false;
  return Object.values(data.probabilitas).every((value) =>
    Number.isFinite(value) && value >= 0 && value <= 1
  );
}

function tampilkan(data) {
  if (!validasiHasil(data)) throw new Error("Format hasil dari server tidak sesuai. Silakan coba lagi.");
  $("prediksi").textContent = data.prediksi;
  $("conf").textContent = (data.confidence * 100).toFixed(1) + "%";
  $("catatan").textContent = data.catatan || "Perkiraan dari foto perlu dipertimbangkan bersama hasil pemeriksaan klinis.";

  const warning = $("warn");
  if (data.cukup_yakin === false) {
    warning.textContent = "Perhatian: " + (data.pesan || "Model kurang yakin dengan hasil ini.");
    warning.style.display = "block";
  } else {
    warning.style.display = "none";
  }

  const bars = $("bars");
  bars.replaceChildren();
  Object.entries(data.probabilitas).forEach(([label, probability]) => {
    const row = document.createElement("div");
    row.className = "row" + (label === data.prediksi ? " top" : "");
    const name = document.createElement("span");
    name.textContent = label;
    const bar = document.createElement("div");
    bar.className = "bar";
    const fill = document.createElement("span");
    bar.appendChild(fill);
    const percent = document.createElement("span");
    percent.className = "pct";
    percent.textContent = (probability * 100).toFixed(0) + "%";
    row.append(name, bar, percent);
    bars.appendChild(row);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      fill.style.width = (probability * 100) + "%";
    }));
  });
  $("result").style.display = "block";
  $("result").scrollIntoView({ behavior: "smooth", block: "start" });
}

btn.addEventListener("click", async () => {
  if (!selected) return;
  $("error").style.display = "none";
  $("result").style.display = "none";
  $("loading").style.display = "block";
  btn.disabled = true;
  try {
    tampilkan(await kirimFoto(selected));
  } catch (error) {
    showError(error instanceof TypeError
      ? "Tidak dapat menghubungi server analisis. Periksa koneksi atau konfigurasi backend."
      : error.message);
  } finally {
    $("loading").style.display = "none";
    btn.disabled = !selected;
  }
});
