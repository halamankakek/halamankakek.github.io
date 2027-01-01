// ===== Bersama: dipakai Index, Backend, Admin, Kasir, Laporan =====
const API = "https://script.google.com/macros/s/AKfycbztycJL_nVoCHQ0eoumyOMVkt24qMDNQOLVqL1Xjxu3Kdb8a5QDFMHnJvRWDxG0aXIDUg/exec";
const QRIS_STATIS = "00020101021126570011ID.DANA.WWW011893600915303853634902090385363490303UMI51440014ID.CO.QRIS.WWW0215ID10266777679430303UMI5204581253033605802ID5922Halaman Kakek, Makanan6011Tasikmalaya61054611563048BCC";

const el = id => document.getElementById(id);
const rp = n => "Rp" + Number(n).toLocaleString("id-ID");
const pad = n => String(n).padStart(2, "0");
function rpSingkat(n){
  n = Number(n || 0);// ===== Bersama: dipakai Index, Backend, Admin, Kasir, Laporan =====
const API = "https://script.google.com/macros/s/AKfycbztycJL_nVoCHQ0eoumyOMVkt24qMDNQOLVqL1Xjxu3Kdb8a5QDFMHnJvRWDxG0aXIDUg/exec";
const QRIS_STATIS = "00020101021126570011ID.DANA.WWW011893600915303853634902090385363490303UMI51440014ID.CO.QRIS.WWW0215ID10266777679430303UMI5204581253033605802ID5922Halaman Kakek, Makanan6011Tasikmalaya61054611563048BCC";

const el = id => document.getElementById(id);
const rp = n => "Rp" + Number(n).toLocaleString("id-ID");
const pad = n => String(n).padStart(2, "0");
function rpSingkat(n){
  n = Number(n || 0);
  if(n >= 1000000)
    return "Rp" + (n / 1000000).toFixed(1).replace(".", ",").replace(",0", "") + "jt";
  if(n >= 1000)
    return "Rp" + Math.round(n / 1000) + "rb";
  return rp(n);
}
function tglStr(d){
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
}

const tiketAdmin = () => sessionStorage.getItem("tiketAdmin") || "";
const tiketKasir = () => sessionStorage.getItem("tiketKasir") || "";
const tiketAktif = () => tiketKasir() || tiketAdmin();
function kembaliKeAdmin(){
  sessionStorage.removeItem("tiketAdmin");
  sessionStorage.removeItem("adminLogin");
  location.replace("admin.html");
}
async function kirimServer(data){
  const res = await fetch(API, {
    method: "POST",
    headers: { "Content-Type": "text/plain" },
    body: JSON.stringify(data)
  });
  return res.json();
}
async function ambilJson(url){
  const batal = new AbortController();
  const timer = setTimeout(() => batal.abort(), 15000);
  try{
    const res = await fetch(url, { signal: batal.signal });
    return await res.json();
  }finally{ clearTimeout(timer); }
}

// ===== Penyamaran PIN: tampil titik-titik di semua browser =====
// Kolomnya teks biasa, bukan password, supaya Chrome tidak menganggapnya
// sandi dan tidak memunculkan peringatan sandi bocor. Nilai asli disimpan
// di belakang layar, kolom hanya menampilkan titik-titik.
const samaranPin = new WeakMap();
function tampilSamaran(input){
  const data = samaranPin.get(input);
  if(data) input.value = "•".repeat(data.nilai.length);
}
function pasangSamaran(input){
  if(!input || samaranPin.has(input)) return;
  const data = { nilai: "" };
  samaranPin.set(input, data);
  input.type = "text";
  input.autocomplete = "off";
  input.setAttribute("autocapitalize", "off");
  input.setAttribute("autocorrect", "off");
  input.spellcheck = false;
  const sisip = teks => {
    const awal = input.selectionStart ?? data.nilai.length;
    const akhir = input.selectionEnd ?? awal;
    data.nilai = data.nilai.slice(0, awal) + teks + data.nilai.slice(akhir);
    tampilSamaran(input);
    const posisi = awal + teks.length;
    input.setSelectionRange(posisi, posisi);
  };
  const hapus = maju => {
    let awal = input.selectionStart ?? data.nilai.length;
    let akhir = input.selectionEnd ?? awal;
    if(awal === akhir){
      if(maju) akhir = Math.min(data.nilai.length, akhir + 1);
      else awal = Math.max(0, awal - 1);
    }
    data.nilai = data.nilai.slice(0, awal) + data.nilai.slice(akhir);
    tampilSamaran(input);
    input.setSelectionRange(awal, awal);
  };
  input.addEventListener("beforeinput", e => {
    if(e.inputType.startsWith("insert")){
      const teks = e.data ??
        (e.dataTransfer ? e.dataTransfer.getData("text") : null);
      if(teks === null) return;
      e.preventDefault();
      sisip(teks);
    }else if(e.inputType === "deleteContentBackward" ||
             e.inputType === "deleteByCut"){
      e.preventDefault();
      hapus(false);
    }else if(e.inputType === "deleteContentForward"){
      e.preventDefault();
      hapus(true);
    }
  });
  input.addEventListener("paste", e => {
    e.preventDefault();
    sisip((e.clipboardData || window.clipboardData).getData("text"));
  });
  input.addEventListener("input", () => {
    // Cadangan kalau browser tidak mengirim beforeinput:
    // tampilan yang bukan titik-titik dianggap ketikan asli
    if(/[^•]/.test(input.value)){
      data.nilai = input.value.replace(/•/g, "");
      tampilSamaran(input);
    }
  });
}
function nilaiSamaran(input){
  const data = samaranPin.get(input);
  return data ? data.nilai : input.value;
}
function kosongkanSamaran(input){
  const data = samaranPin.get(input);
  if(data) data.nilai = "";
  input.value = "";
}

// ===== Cek PIN dan modal password =====
let pesanPinTerakhir = "";
async function cekPinJenis(jenis, pin){
  try{
    const hasil = await kirimServer(
      { action: "cekPin", jenis, pin: String(pin || "") });
    pesanPinTerakhir = hasil.pesan || "";
    return hasil.ok === true;
  }catch(e){ pesanPinTerakhir = "Gagal terhubung, coba lagi"; return false; }
}
const cekPinKasir = pin => cekPinJenis("kasir", pin);
const cekPinAdmin = pin => cekPinJenis("admin", pin);
function mintaPassword(judul){
  if(!el("modalPw")){
    document.body.insertAdjacentHTML("beforeend", `
    <div id="modalPw" class="modalTengah no-print"><div class="kotakPw">
      <div class="ikonPw">🔒</div><h3>Password</h3><p id="pwJudul"></p>
      <input id="pwInput" type="text" inputmode="numeric" placeholder="••••••">
      <div class="tombolPw"><button id="pwBatal">Batal</button><button id="pwOke">Oke</button></div>
    </div></div>`);
  }
  return new Promise(resolve => {
    const modal = el("modalPw"), input = el("pwInput");
    pasangSamaran(input);
    el("pwJudul").textContent = judul;
    kosongkanSamaran(input);
    modal.style.display = "flex";
    setTimeout(() => input.focus(), 50);
    const selesai = nilai => {
      modal.style.display = "none";
      el("pwOke").onclick = el("pwBatal").onclick = input.onkeydown = null;
      resolve(nilai);
    };
    el("pwOke").onclick = () => selesai(nilaiSamaran(input));
    el("pwBatal").onclick = () => selesai(null);
    input.onkeydown = e => { if(e.key === "Enter") selesai(nilaiSamaran(input)); };
  });
}
async function mintaPinKasir(judul){
  const pin = await mintaPassword(judul);
  if(pin === null) return false;
  if(!(await cekPinKasir(pin))){ info(pesanPinTerakhir || "Password salah"); return false; }
  return true;
}
async function mintaPinAdmin(judul, pesanSalah){
  const pin = await mintaPassword(judul);
  if(pin === null) return false;
  if(!(await cekPinAdmin(pin))){
    info(pesanPinTerakhir || pesanSalah || "PIN admin salah");
    return false;
  }
  return true;
}

// ===== Modal tanya dan info =====
function tanya(teks, opsi){
  opsi = opsi || {};
  if(!el("modalTanya")){
    document.body.insertAdjacentHTML("beforeend", `
    <div id="modalTanya" class="modalTengah no-print"><div class="kotakTanya">
      <div class="ikonTanya" id="tanyaIkon">⚠️</div>
      <h3 id="tanyaJudul">Yakin?</h3><p id="tanyaTeks"></p>
      <div class="tombolTanya"><button id="tanyaBatal">Batal</button><button id="tanyaOke">Oke</button></div>
    </div></div>`);
  }
  return new Promise(resolve => {
    const modal = el("modalTanya");
    el("tanyaIkon").textContent = opsi.ikon || "⚠️";
    el("tanyaJudul").textContent = opsi.judul || "Yakin?";
    el("tanyaTeks").textContent = teks;
    const oke = el("tanyaOke"), batal = el("tanyaBatal");
    oke.textContent = opsi.oke || "Oke";
    batal.textContent = opsi.batal || "Batal";
    oke.classList.toggle("aman", !opsi.bahaya);
    batal.style.display = opsi.satuTombol ? "none" : "block";
    modal.style.display = "flex";
    const selesai = nilai => {
      modal.style.display = "none";
      oke.onclick = batal.onclick = null;
      resolve(nilai);
    };
    oke.onclick = () => selesai(true);
    batal.onclick = () => selesai(false);
  });
}
function info(teks){
  return tanya(teks, { ikon: "ℹ️", judul: "Perhatian", satuTombol: true });
}

// ===== Popup hasil simpan dan hapus =====
function popupTersimpan(teks){
  return tanya(teks || "Data berhasil disimpan.",
    { ikon: "✅", judul: "Data Tersimpan", oke: "OK", satuTombol: true });
}
function popupTerhapus(teks){
  return tanya(teks || "Data berhasil dihapus.",
    { ikon: "✅", judul: "Berhasil Dihapus", oke: "OK", satuTombol: true });
}
function popupGagal(teks, judul){
  return tanya(teks || "Gagal menyimpan, coba lagi",
    { ikon: "❌", judul: judul || "Gagal Menyimpan", oke: "OK", bahaya: true, satuTombol: true });
}

// ===== Popup sentuh, layar penuh, layar tetap menyala =====
let sudahSentuh = false;
let tanpaFullscreen = false;
async function jagaLayar(){ try{ await navigator.wakeLock.request("screen"); }catch(e){} }
function masukFullscreen(){
  if(tanpaFullscreen) return;
  if(!document.fullscreenElement && document.documentElement.requestFullscreen)
    document.documentElement.requestFullscreen().catch(() => {});
}
function aktifkanSentuh(){
  sudahSentuh = true;
  el("popupSentuh").style.display = "none";
  masukFullscreen();
  jagaLayar();
  if(window.saatSentuh) window.saatSentuh();
}
document.addEventListener("pointerdown", () => {
  if(sudahSentuh) masukFullscreen();
  if(window.saatPointerDown) window.saatPointerDown();
});
document.addEventListener("visibilitychange", () => {
  if(document.visibilityState === "visible" && sudahSentuh) jagaLayar();
});
function siapkanSentuh(opsi){
  opsi = opsi || {};
  document.body.insertAdjacentHTML("afterbegin", `
  <div id="popupSentuh" class="no-print" onclick="aktifkanSentuh()"><div class="kotakSentuh">
    <span class="ikonSentuh">👆</span><b>Sentuh Layar</b>
    <p>${opsi.teks || "Sentuh layar untuk layar penuh dan layar tetap menyala"}</p>
  </div></div>`);
  if(opsi.tanpaPopup){
    sudahSentuh = true;
    tanpaFullscreen = true;
    el("popupSentuh").style.display = "none";
    jagaLayar();
  }
}

// ===== QRIS =====
const isQris = p => String(p.metode).toUpperCase().includes("QRIS");
function crc16(teks){
  let crc = 0xFFFF;
  for(let i = 0; i < teks.length; i++){
    crc ^= teks.charCodeAt(i) << 8;
    for(let j = 0; j < 8; j++)
      crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) : (crc << 1);
    crc &= 0xFFFF;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}
function qrisDinamis(total){
  const nominal = String(Math.round(Number(total) || 0));
  let kode = QRIS_STATIS.replace("010211", "010212").slice(0, -8);
  const posisi = kode.indexOf("scope") >= 0 ? 0 : kode.indexOf("5802ID");
  kode = kode.slice(0, posisi) + "54" + String(nominal.length).padStart(2, "0") +
    nominal + kode.slice(posisi) + "6304";
  return kode + crc16(kode);
}
function diskonDari(p){
  const pr = String(p.catatan || "").match(
    /Diskon\s+(\d+)%:\s*[−-]\s*Rp([\d.]+)\s+dari\s+Rp([\d.]+)/);
  if(!pr) return null;
  return {
    persen: Number(pr[1]),
    potongan: Number(pr[2].replace(/\./g, "")),
    subtotal: Number(pr[3].replace(/\./g, ""))
  };
}

// ===== Best Seller =====
function peringkatBestSeller(menuBestSeller, m){
  return menuBestSeller.findIndex(b =>
    typeof b === "string" ? b === m.nama
      : b.nama === m.nama && (!b.kategori || b.kategori === m.kategori));
}
function badgeBestSeller(menuBestSeller, m, kelas){
  const peringkat = peringkatBestSeller(menuBestSeller, m);
  if(peringkat < 0 || peringkat > 2) return "";
  return `<span class="${kelas}">${"⭐".repeat(3 - peringkat)} Best Seller ${peringkat + 1}</span>`;
}

// ===== Logo di semua halaman =====
function pasangLogo(){
  const diIndex = document.body.classList.contains("halaman-index");
  const lebar = diIndex ? 280 : 200;
  document.querySelectorAll("#login, .wrap").forEach(wadah => {
    if(wadah.querySelector(".logoHK")) return;
    const img = document.createElement("img");
    img.src = "logo.png";
    img.alt = "Logo Halaman Kakek Coffee";
    img.className = "logoHK";
    img.style.cssText = "width:" + lebar + "px;height:auto;display:block;margin:0 auto 10px;clip-path:inset(0 3% 0 3%)";
    const kepala = wadah.querySelector(".kepala");
    if(kepala && diIndex) kepala.insertBefore(img, kepala.firstChild);
    else if(kepala) wadah.insertBefore(img, kepala);
    else wadah.insertBefore(img, wadah.firstChild);
  });
}

// ===== Kredit di semua halaman =====
function pasangKredit(){
  document.querySelectorAll("#login, .wrap").forEach(wadah => {
    if(wadah.querySelector(".kreditAthena")) return;
    const kredit = document.createElement("div");
    kredit.className = "kreditAthena no-print";
    kredit.style.cssText = "width:fit-content;text-align:center;margin:36px 0 0 auto";
    kredit.innerHTML = `
      <span style="display:block;font-size:10px;font-weight:700;letter-spacing:3px;color:#8a9682;margin-bottom:2px">CRAFTED BY</span>
      <img src="athena-tulisan.jpg" alt="Athena Digital Solutions" style="width:150px!important;height:auto;display:block;margin:0 auto">`;
    wadah.appendChild(kredit);
  });
}
function pasangLogoKredit(){
  pasangLogo();
  pasangKredit();
}
if(document.readyState === "loading")
  document.addEventListener("DOMContentLoaded", pasangLogoKredit);
else pasangLogoKredit();
  if(n >= 1000000)
    return "Rp" + (n / 1000000).toFixed(1).replace(".", ",").replace(",0", "") + "jt";
  if(n >= 1000)
    return "Rp" + Math.round(n / 1000) + "rb";
  return rp(n);
}
function tglStr(d){
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
}

const tiketAdmin = () => sessionStorage.getItem("tiketAdmin") || "";
const tiketKasir = () => sessionStorage.getItem("tiketKasir") || "";
const tiketAktif = () => tiketKasir() || tiketAdmin();
function kembaliKeAdmin(){
  sessionStorage.removeItem("tiketAdmin");
  sessionStorage.removeItem("adminLogin");
  location.replace("admin.html");
}
async function kirimServer(data){
  const res = await fetch(API, {
    method: "POST",
    headers: { "Content-Type": "text/plain" },
    body: JSON.stringify(data)
  });
  return res.json();
}
async function ambilJson(url){
  const batal = new AbortController();
  const timer = setTimeout(() => batal.abort(), 15000);
  try{
    const res = await fetch(url, { signal: batal.signal });
    return await res.json();
  }finally{ clearTimeout(timer); }
}

// ===== Penyamaran PIN: tampil titik-titik di semua browser =====
// Kolomnya teks biasa, bukan password, supaya Chrome tidak menganggapnya
// sandi dan tidak memunculkan peringatan sandi bocor. Nilai asli disimpan
// di belakang layar, kolom hanya menampilkan titik-titik.
const samaranPin = new WeakMap();
function tampilSamaran(input){
  const data = samaranPin.get(input);
  if(data) input.value = "•".repeat(data.nilai.length);
}
function pasangSamaran(input){
  if(!input || samaranPin.has(input)) return;
  const data = { nilai: "" };
  samaranPin.set(input, data);
  input.type = "text";
  input.autocomplete = "off";
  input.setAttribute("autocapitalize", "off");
  input.setAttribute("autocorrect", "off");
  input.spellcheck = false;
  const sisip = teks => {
    const awal = input.selectionStart ?? data.nilai.length;
    const akhir = input.selectionEnd ?? awal;
    data.nilai = data.nilai.slice(0, awal) + teks + data.nilai.slice(akhir);
    tampilSamaran(input);
    const posisi = awal + teks.length;
    input.setSelectionRange(posisi, posisi);
  };
  const hapus = maju => {
    let awal = input.selectionStart ?? data.nilai.length;
    let akhir = input.selectionEnd ?? awal;
    if(awal === akhir){
      if(maju) akhir = Math.min(data.nilai.length, akhir + 1);
      else awal = Math.max(0, awal - 1);
    }
    data.nilai = data.nilai.slice(0, awal) + data.nilai.slice(akhir);
    tampilSamaran(input);
    input.setSelectionRange(awal, awal);
  };
  input.addEventListener("beforeinput", e => {
    if(e.inputType.startsWith("insert")){
      const teks = e.data ??
        (e.dataTransfer ? e.dataTransfer.getData("text") : null);
      if(teks === null) return;
      e.preventDefault();
      sisip(teks);
    }else if(e.inputType === "deleteContentBackward" ||
             e.inputType === "deleteByCut"){
      e.preventDefault();
      hapus(false);
    }else if(e.inputType === "deleteContentForward"){
      e.preventDefault();
      hapus(true);
    }
  });
  input.addEventListener("paste", e => {
    e.preventDefault();
    sisip((e.clipboardData || window.clipboardData).getData("text"));
  });
  input.addEventListener("input", () => {
    // Cadangan kalau browser tidak mengirim beforeinput:
    // tampilan yang bukan titik-titik dianggap ketikan asli
    if(/[^•]/.test(input.value)){
      data.nilai = input.value.replace(/•/g, "");
      tampilSamaran(input);
    }
  });
}
function nilaiSamaran(input){
  const data = samaranPin.get(input);
  return data ? data.nilai : input.value;
}
function kosongkanSamaran(input){
  const data = samaranPin.get(input);
  if(data) data.nilai = "";
  input.value = "";
}

// ===== Cek PIN dan modal password =====
let pesanPinTerakhir = "";
async function cekPinJenis(jenis, pin){
  try{
    const hasil = await kirimServer(
      { action: "cekPin", jenis, pin: String(pin || "") });
    pesanPinTerakhir = hasil.pesan || "";
    return hasil.ok === true;
  }catch(e){ pesanPinTerakhir = "Gagal terhubung, coba lagi"; return false; }
}
const cekPinKasir = pin => cekPinJenis("kasir", pin);
const cekPinAdmin = pin => cekPinJenis("admin", pin);
function mintaPassword(judul){
  if(!el("modalPw")){
    document.body.insertAdjacentHTML("beforeend", `
    <div id="modalPw" class="modalTengah no-print"><div class="kotakPw">
      <div class="ikonPw">🔒</div><h3>Password</h3><p id="pwJudul"></p>
      <input id="pwInput" type="text" inputmode="numeric" placeholder="••••••">
      <div class="tombolPw"><button id="pwBatal">Batal</button><button id="pwOke">Oke</button></div>
    </div></div>`);
  }
  return new Promise(resolve => {
    const modal = el("modalPw"), input = el("pwInput");
    pasangSamaran(input);
    el("pwJudul").textContent = judul;
    kosongkanSamaran(input);
    modal.style.display = "flex";
    setTimeout(() => input.focus(), 50);
    const selesai = nilai => {
      modal.style.display = "none";
      el("pwOke").onclick = el("pwBatal").onclick = input.onkeydown = null;
      resolve(nilai);
    };
    el("pwOke").onclick = () => selesai(nilaiSamaran(input));
    el("pwBatal").onclick = () => selesai(null);
    input.onkeydown = e => { if(e.key === "Enter") selesai(nilaiSamaran(input)); };
  });
}
async function mintaPinKasir(judul){
  const pin = await mintaPassword(judul);
  if(pin === null) return false;
  if(!(await cekPinKasir(pin))){ info(pesanPinTerakhir || "Password salah"); return false; }
  return true;
}
async function mintaPinAdmin(judul, pesanSalah){
  const pin = await mintaPassword(judul);
  if(pin === null) return false;
  if(!(await cekPinAdmin(pin))){
    info(pesanPinTerakhir || pesanSalah || "PIN admin salah");
    return false;
  }
  return true;
}

// ===== Modal tanya dan info =====
function tanya(teks, opsi){
  opsi = opsi || {};
  if(!el("modalTanya")){
    document.body.insertAdjacentHTML("beforeend", `
    <div id="modalTanya" class="modalTengah no-print"><div class="kotakTanya">
      <div class="ikonTanya" id="tanyaIkon">⚠️</div>
      <h3 id="tanyaJudul">Yakin?</h3><p id="tanyaTeks"></p>
      <div class="tombolTanya"><button id="tanyaBatal">Batal</button><button id="tanyaOke">Oke</button></div>
    </div></div>`);
  }
  return new Promise(resolve => {
    const modal = el("modalTanya");
    el("tanyaIkon").textContent = opsi.ikon || "⚠️";
    el("tanyaJudul").textContent = opsi.judul || "Yakin?";
    el("tanyaTeks").textContent = teks;
    const oke = el("tanyaOke"), batal = el("tanyaBatal");
    oke.textContent = opsi.oke || "Oke";
    batal.textContent = opsi.batal || "Batal";
    oke.classList.toggle("aman", !opsi.bahaya);
    batal.style.display = opsi.satuTombol ? "none" : "block";
    modal.style.display = "flex";
    const selesai = nilai => {
      modal.style.display = "none";
      oke.onclick = batal.onclick = null;
      resolve(nilai);
    };
    oke.onclick = () => selesai(true);
    batal.onclick = () => selesai(false);
  });
}
function info(teks){
  return tanya(teks, { ikon: "ℹ️", judul: "Perhatian", satuTombol: true });
}

// ===== Popup hasil simpan dan hapus =====
function popupTersimpan(teks){
  return tanya(teks || "Data berhasil disimpan.",
    { ikon: "✅", judul: "Data Tersimpan", oke: "OK", satuTombol: true });
}
function popupTerhapus(teks){
  return tanya(teks || "Data berhasil dihapus.",
    { ikon: "✅", judul: "Berhasil Dihapus", oke: "OK", satuTombol: true });
}
function popupGagal(teks, judul){
  return tanya(teks || "Gagal menyimpan, coba lagi",
    { ikon: "❌", judul: judul || "Gagal Menyimpan", oke: "OK", bahaya: true, satuTombol: true });
}

// ===== Popup sentuh, layar penuh, layar tetap menyala =====
let sudahSentuh = false;
let tanpaFullscreen = false;
async function jagaLayar(){ try{ await navigator.wakeLock.request("screen"); }catch(e){} }
function masukFullscreen(){
  if(tanpaFullscreen) return;
  if(!document.fullscreenElement && document.documentElement.requestFullscreen)
    document.documentElement.requestFullscreen().catch(() => {});
}
function aktifkanSentuh(){
  sudahSentuh = true;
  el("popupSentuh").style.display = "none";
  masukFullscreen();
  jagaLayar();
  if(window.saatSentuh) window.saatSentuh();
}
document.addEventListener("pointerdown", () => {
  if(sudahSentuh) masukFullscreen();
  if(window.saatPointerDown) window.saatPointerDown();
});
document.addEventListener("visibilitychange", () => {
  if(document.visibilityState === "visible" && sudahSentuh) jagaLayar();
});
function siapkanSentuh(opsi){
  opsi = opsi || {};
  document.body.insertAdjacentHTML("afterbegin", `
  <div id="popupSentuh" class="no-print" onclick="aktifkanSentuh()"><div class="kotakSentuh">
    <span class="ikonSentuh">👆</span><b>Sentuh Layar</b>
    <p>${opsi.teks || "Sentuh layar untuk layar penuh dan layar tetap menyala"}</p>
  </div></div>`);
  if(opsi.tanpaPopup){
    sudahSentuh = true;
    tanpaFullscreen = true;
    el("popupSentuh").style.display = "none";
    jagaLayar();
  }
}

// ===== QRIS =====
const isQris = p => String(p.metode).toUpperCase().includes("QRIS");
function crc16(teks){
  let crc = 0xFFFF;
  for(let i = 0; i < teks.length; i++){
    crc ^= teks.charCodeAt(i) << 8;
    for(let j = 0; j < 8; j++)
      crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) : (crc << 1);
    crc &= 0xFFFF;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}
function qrisDinamis(total){
  const nominal = String(Math.round(Number(total) || 0));
  let kode = QRIS_STATIS.replace("010211", "010212").slice(0, -8);
  const posisi = kode.indexOf("scope") >= 0 ? 0 : kode.indexOf("5802ID");
  kode = kode.slice(0, posisi) + "54" + String(nominal.length).padStart(2, "0") +
    nominal + kode.slice(posisi) + "6304";
  return kode + crc16(kode);
}
function diskonDari(p){
  const pr = String(p.catatan || "").match(
    /Diskon\s+(\d+)%:\s*[−-]\s*Rp([\d.]+)\s+dari\s+Rp([\d.]+)/);
  if(!pr) return null;
  return {
    persen: Number(pr[1]),
    potongan: Number(pr[2].replace(/\./g, "")),
    subtotal: Number(pr[3].replace(/\./g, ""))
  };
}

// ===== Best Seller =====
function peringkatBestSeller(menuBestSeller, m){
  return menuBestSeller.findIndex(b =>
    typeof b === "string" ? b === m.nama
      : b.nama === m.nama && (!b.kategori || b.kategori === m.kategori));
}
function badgeBestSeller(menuBestSeller, m, kelas){
  const peringkat = peringkatBestSeller(menuBestSeller, m);
  if(peringkat < 0 || peringkat > 2) return "";
  return `<span class="${kelas}">${"⭐".repeat(3 - peringkat)} Best Seller ${peringkat + 1}</span>`;
}

// ===== Logo di semua halaman =====
function pasangLogo(){
  const diIndex = document.body.classList.contains("halaman-index");
  const lebar = diIndex ? 280 : 200;
  document.querySelectorAll("#login, .wrap").forEach(wadah => {
    if(wadah.querySelector(".logoHK")) return;
    const img = document.createElement("img");
    img.src = "logo.png";
    img.alt = "Logo Halaman Kakek Coffee";
    img.className = "logoHK";
    img.style.cssText = "width:" + lebar + "px;height:auto;display:block;margin:0 auto 10px;clip-path:inset(0 3% 0 3%)";
    const kepala = wadah.querySelector(".kepala");
    if(kepala && diIndex) kepala.insertBefore(img, kepala.firstChild);
    else if(kepala) wadah.insertBefore(img, kepala);
    else wadah.insertBefore(img, wadah.firstChild);
  });
}

// ===== Kredit di semua halaman =====
function pasangKredit(){
  document.querySelectorAll("#login, .wrap").forEach(wadah => {
    if(wadah.querySelector(".kreditAthena")) return;
    const kredit = document.createElement("div");
    kredit.className = "kreditAthena no-print";
    kredit.style.cssText = "width:fit-content;text-align:center;margin:36px 0 0 auto";
    kredit.innerHTML = `
      <span style="display:block;font-size:10px;font-weight:700;letter-spacing:3px;color:#8a9682;margin-bottom:2px">CRAFTED BY</span>
      <img src="athena-baru.jpg" alt="Athena Digital Solutions" style="width:64px!important;height:auto;display:block;margin:0 auto;mix-blend-mode:multiply">`;
    wadah.appendChild(kredit);
  });
}
function pasangLogoKredit(){
  pasangLogo();
  pasangKredit();
}
if(document.readyState === "loading")
  document.addEventListener("DOMContentLoaded", pasangLogoKredit);
else pasangLogoKredit();
