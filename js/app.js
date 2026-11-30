const STORAGE_KEY = 'pos_agen_trx_v1';
const CFG_KEY = 'pos_agen_cfg_v1';
const LIC_KEY = 'pos_agen_lic_v1';
const DEV_KEY = 'pos_agen_dev_v1';

const LAST_BACKUP_KEY = "pos_agen_last_backup_v1";
const JENIS_KEY = "pos_agen_jenis_v1";
const DEFAULT_JENIS = ["Transfer","Tarik tunai","E Wallet","Token PLN","Pulsa","Paket Data","Aksesoris","Lainnya"];
const selectJenis = document.getElementById("jenis");
const btnAddJenis = document.getElementById("btn-add-jenis");
const getJenisList = () => {
  try {
    const raw = localStorage.getItem(JENIS_KEY);
    if (!raw) return [...DEFAULT_JENIS];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || !parsed.length) return [...DEFAULT_JENIS];
    return [...new Set([...DEFAULT_JENIS, ...parsed.map((x) => String(x || "").trim()).filter(Boolean)])];
  } catch { return [...DEFAULT_JENIS]; }
};
const saveJenisList = (arr) => {
  const clean = [...new Set(arr.map((x) => String(x || "").trim()).filter(Boolean))];
  try { localStorage.setItem(JENIS_KEY, JSON.stringify(clean)); } catch {}
  return clean;
};
const renderJenisOptions = (selectedVal) => {
  if (!selectJenis) return;
  const list = getJenisList();
  selectJenis.innerHTML = list.map((j) => `<option value="${j.replace(/"/g, "&quot;")}">${j}</option>`).join("");
  if (selectedVal && list.includes(selectedVal)) selectJenis.value = selectedVal;
  else if (list.length) selectJenis.value = list[0];
};
renderJenisOptions();
const LIST_TUJUAN_JENIS = {
  "transfer": ["BCA", "BRI", "BNI", "Mandiri", "BSI", "CIMB Niaga", "Permata", "SeaBank", "BTN", "Danamon"],
  "tarik tunai": ["50rb", "100rb", "150rb", "200rb", "250rb", "300rb", "400rb", "500rb", "750rb", "1jt"],
  "e wallet": ["DANA", "OVO", "GoPay", "ShopeePay", "LinkAja", "DOKU"],
  "token pln": ["20rb", "50rb", "100rb", "200rb", "500rb"],
  "pulsa": ["5rb", "10rb", "15rb", "20rb", "25rb", "30rb", "50rb", "100rb"],
  "paket data": ["IM3", "XL", "Tri (3)", "Telkomsel", "Axis", "Smartfren"]
};
const btnListTujuan = document.getElementById("btn-list-tujuan");
const tujuanPopover = document.getElementById("tujuan-popover");
const inputTujuanEl = document.getElementById("tujuan");
const getItemsTujuan = () => {
  const key = String(selectJenis ? selectJenis.value : "").trim().toLowerCase();
  return LIST_TUJUAN_JENIS[key] || [];
};
const syncListTujuanUI = () => {
  const items = getItemsTujuan();
  if (btnListTujuan) btnListTujuan.style.display = items.length ? "inline-block" : "none";
  if (!items.length && tujuanPopover) {
    tujuanPopover.style.display = "none";
    tujuanPopover.innerHTML = "";
  }
};
if (btnListTujuan && tujuanPopover && inputTujuanEl) {
  btnListTujuan.addEventListener("click", () => {
    const items = getItemsTujuan();
    if (!items.length) return;
    const isOpen = tujuanPopover.style.display !== "none";
    if (isOpen) {
      tujuanPopover.style.display = "none";
      return;
    }
    tujuanPopover.innerHTML = items.map((v) => "<button type=\"button\" class=\"tujuan-chip\" data-val=\"" + v.replace(/"/g, "&quot;") + "\">" + v + "</button>").join("");
    tujuanPopover.style.display = "flex";
    if (typeof tujuanPopover.querySelectorAll === "function") {
      Array.from(tujuanPopover.querySelectorAll(".tujuan-chip")).forEach((ch) => {
        ch.addEventListener("click", () => {
          inputTujuanEl.value = ch.dataset.val || "";
          tujuanPopover.style.display = "none";
          inputTujuanEl.focus();
        });
      });
    }
  });
}
if (selectJenis) {
  selectJenis.addEventListener("change", syncListTujuanUI);
}
syncListTujuanUI();
if (btnAddJenis) {
  btnAddJenis.addEventListener("click", () => {
    const nama = prompt("Masukkan nama layanan baru:");
    if (!nama) return;
    const bersih = nama.trim().replace(/s+/g, " ");
    if (!bersih) return;
    const updated = saveJenisList([...getJenisList(), bersih]);
    renderJenisOptions(bersih);
    if (updated.includes(bersih) && selectJenis) selectJenis.value = bersih;
  });
}

const form = document.getElementById('trx-form');
const listEl = document.getElementById('trx-list');
const elMasuk = document.getElementById('total-masuk');
const elLaba = document.getElementById('total-laba');
const elBonAktif = document.getElementById('total-bon-aktif');
const bonWrap = document.getElementById('monitor-bon-wrap');
const bonRingkasan = document.getElementById('bon-ringkasan');
const bonListEl = document.getElementById('monitor-bon-list');
const selisihHariISO = (targetISO, baseISO) => {
  if (!targetISO) return 999;
  const a = new Date(targetISO + "T00:00:00").getTime();
  const b = new Date(baseISO + "T00:00:00").getTime();
  return Math.round((a - b) / 86400000);
};
window.lunasiBon = (id) => {
  const rows = getData();
  const idx = rows.findIndex((x) => String(x.id) === String(id));
  if (idx === -1) return;
  rows[idx].metode = "bon";
  rows[idx].statusBon = "lunas";
  rows[idx].tglLunas = (typeof getTodayISO === "function" ? getTodayISO() : toLocalISO(new Date()));
  saveData(rows);
  render();
};
window.tagihBonWA = (id) => {
  const item = getData().find((x) => String(x.id) === String(id));
  if (!item) return;
  const nama = item.tujuan || "Pelanggan";
  const msg = "Halo " + nama + ", pengingat tagihan " + (item.jenis || "transaksi") + " sebesar " + rupiah(item.jual || 0) + " jatuh tempo " + (item.jatuhTempo || "-") + ". Terima kasih.";
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(msg).catch(() => {});
  const noMatch = String((item.tujuan || "") + " " + (item.ket || "")).match(/08\d{8,13}|628\d{8,13}/);
  if (noMatch) {
    const wa = noMatch[0].startsWith("0") ? "62" + noMatch[0].slice(1) : noMatch[0];
    window.open("https://wa.me/" + wa + "?text=" + encodeURIComponent(msg), "_blank");
  } else {
    alert("Pesan tagihan disalin:\n" + msg);
  }
};
const renderMonitorBon = (allRows) => {
  if (!bonWrap || !bonListEl || !bonRingkasan) return;
  const todayStr = (typeof getTodayISO === "function" ? getTodayISO() : toLocalISO(new Date()));
  const aktif = (allRows || []).filter((r) => r.metode === "bon" && r.statusBon !== "lunas");
  if (!aktif.length) { bonWrap.style.display = "none"; bonListEl.innerHTML = ""; return; }
  bonWrap.style.display = "block";
  const totalPiutang = aktif.reduce((s, r) => s + Number(r.jual || 0), 0);
  bonRingkasan.textContent = aktif.length + " trx • " + rupiah(totalPiutang);
  bonListEl.innerHTML = aktif.map((r) => {
    const diff = selisihHariISO(r.jatuhTempo, todayStr);
    let badge = "<span class=\"bon-badge aman\">Sisa " + diff + " hr</span>";
    if (diff < 0) badge = "<span class=\"bon-badge lewat\">Lewat " + Math.abs(diff) + " hr</span>";
    else if (diff === 0) badge = "<span class=\"bon-badge hari-ini\">Hari Ini</span>";
    const labelPelanggan = [r.tujuan, r.jenis].filter(Boolean).join(" • ") || "Bon";
    return "<div class=\"bon-item\"><div><div><strong>" + labelPelanggan + "</strong>" + badge + "</div><small>" + rupiah(r.jual || 0) + " • Tempo: " + (r.jatuhTempo || "-") + "</small></div><div class=\"bon-aksi\"><button type=\"button\" class=\"bon-btn-lunas\" onclick=\"lunasiBon('" + r.id + "')\">Lunas</button><button type=\"button\" class=\"bon-btn-wa\" onclick=\"tagihBonWA('" + r.id + "')\">WA</button></div></div>";
  }).join("");
};
const elTrx = document.getElementById('total-trx');
const elTgl = document.getElementById('tanggal-hari');
const btnReset = document.getElementById('btn-reset');
const btnCsv = document.getElementById('btn-csv');
const btnLihatRiwayat = document.getElementById('btn-lihat-riwayat');
const riwayatTglWrap = document.getElementById('riwayat-tgl-wrap');
const tglStripBulan = document.getElementById('tgl-strip-bulan');
const tglStripList = document.getElementById('tgl-strip-list');
const btnTglHariIni = document.getElementById('btn-tgl-hari-ini');
let riwayatFilterAktif = false;
let tanggalDipilihISO = "";
const BULAN_PANJANG = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
const HARI_PENDEK = ["Min","Sen","Sel","Rab","Kam","Jum","Sab"];
const toLocalISO = (d) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const t = String(d.getDate()).padStart(2, "0");
  return y + "-" + m + "-" + t;
};
const renderTglStrip = (rows) => {
  if (!riwayatTglWrap || !tglStripList || !tglStripBulan) return;
  const todayStr = (typeof getTodayISO === "function" ? getTodayISO() : toLocalISO(new Date()));
  if (!tanggalDipilihISO) tanggalDipilihISO = todayStr;
  const setTgl = new Set([todayStr, tanggalDipilihISO]);
  (rows || []).forEach((r) => { const d = normTrxDate(r); if (d) setTgl.add(d); });
  const base = new Date(tanggalDipilihISO + "T00:00:00");
  const start = new Date(base); start.setDate(base.getDate() - 10);
  const end = new Date(base); end.setDate(base.getDate() + 10);
  for (let cur = new Date(start); cur <= end; cur.setDate(cur.getDate() + 1)) {
    setTgl.add(toLocalISO(cur));
  }
  const listSorted = Array.from(setTgl).sort();
  const p = /^(\d{4})-(\d{2})-(\d{2})$/.exec(tanggalDipilihISO) || [null, "2026", "11", "26"];
  tglStripBulan.textContent = (BULAN_PANJANG[Number(p[2]) - 1] || "") + " " + p[1];
  tglStripList.innerHTML = listSorted.map((iso) => {
    const dt = new Date(iso + "T00:00:00");
    const aktif = iso === tanggalDipilihISO ? " aktif" : "";
    return "<button type=\"button\" class=\"tgl-item" + aktif + "\" data-iso=\"" + iso + "\"><span class=\"tgl-bulat\">" + dt.getDate() + "</span><span class=\"tgl-hari\">" + HARI_PENDEK[dt.getDay()] + "</span></button>";
  }).join("");
  const aktifEl = tglStripList.querySelector(".tgl-item.aktif");
  if (aktifEl && typeof aktifEl.scrollIntoView === "function") {
    requestAnimationFrame(() => aktifEl.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" }));
  }
  tglStripList.querySelectorAll(".tgl-item").forEach((el) => {
    el.addEventListener("click", () => {
      tanggalDipilihISO = el.dataset.iso;
      render();
    });
  });
};
const inputCari = document.getElementById('cari-trx');
let filterMetodeTrx = "semua";
(typeof document.querySelectorAll === "function" ? Array.from(document.querySelectorAll(".btn-filter-trx")) : []).forEach((btn) => {
  btn.addEventListener("click", () => {
    filterMetodeTrx = btn.dataset.filter || "semua";
    (typeof document.querySelectorAll === "function" ? Array.from(document.querySelectorAll(".btn-filter-trx")) : []).forEach((b) => b.classList.toggle("aktif", b === btn));
    if (typeof render === "function") render();
  });
});

const inputJual = document.getElementById('jual');
const inputModal = document.getElementById('modal');
const labaPreview = document.getElementById('laba-preview');
const inputMetode = document.getElementById('metode-bayar');
const wrapJatuhTempo = document.getElementById('wrap-jatuh-tempo');
const inputJatuhTempo = document.getElementById('jatuh-tempo');
const getPlusHariISO = (hari) => {
  const d = new Date();
  d.setDate(d.getDate() + (Number(hari) || 0));
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const t = String(d.getDate()).padStart(2, "0");
  return y + "-" + m + "-" + t;
};
const syncMetodeUI = () => {
  const isBon = inputMetode && inputMetode.value === "bon";
  if (wrapJatuhTempo) wrapJatuhTempo.style.display = isBon ? "block" : "none";
  if (isBon && inputJatuhTempo && !inputJatuhTempo.value) {
    inputJatuhTempo.value = getPlusHariISO(3);
  }
};
if (inputMetode) {
  inputMetode.addEventListener("change", syncMetodeUI);
}

const btnToggleCfg = document.getElementById('btn-toggle-cfg');
const cfgBox = document.getElementById('cfg-box');
const cfgForm = document.getElementById('cfg-form');
const cfgNama = document.getElementById('cfg-nama');
const cfgAlamat = document.getElementById('cfg-alamat');
const judulToko = document.getElementById('nama-toko-judul');
const subToko = document.getElementById('sub-toko');
const btnBackup = document.getElementById('btn-backup');
const btnRestore = document.getElementById('btn-restore');
const fileRestore = document.getElementById('file-restore');

const rp = (n) => 'Rp' + Number(n || 0).toLocaleString('id-ID');

elTgl.textContent = new Date().toLocaleDateString('id-ID', {
  weekday: 'short', day: '2-digit', month: 'short', year: 'numeric'
});

const hitungLaba = () => {
  const jual = parseInt(inputJual.value, 10) || 0;
  const modal = parseInt(inputModal.value, 10) || 0;
  const laba = jual - modal;
  labaPreview.value = (laba < 0 ? '-' : '') + rp(Math.abs(laba));
  labaPreview.style.color = laba < 0 ? '#f87171' : '#4ade80';
  return laba;
};

inputJual.addEventListener('input', hitungLaba);
inputModal.addEventListener('input', hitungLaba);

const getCfg = () => {
  try { return JSON.parse(localStorage.getItem(CFG_KEY)) || { nama: 'POS KONTER & AGEN', alamat: '' }; }
  catch { return { nama: 'POS KONTER & AGEN', alamat: '' }; }
};

const applyCfg = () => {
  const c = getCfg();
  judulToko.textContent = c.nama || 'POS KONTER & AGEN';
  subToko.textContent = c.alamat || '';
  cfgNama.value = c.nama || '';
  cfgAlamat.value = c.alamat || '';
};

const normRowItem = (item, idx) => {
  const obj = (item && typeof item === "object") ? Object.assign({}, item) : {};
  if (!obj.id) obj.id = Date.now() + idx;
  const jual = Number(obj.jual ?? ((Number(obj.modal) || 0) + (Number(obj.laba) || 0))) || 0;
  const modal = Number(obj.modal) || 0;
  const laba = (obj.laba !== undefined && obj.laba !== null && obj.laba !== "") ? (Number(obj.laba) || 0) : (jual - modal);
  obj.jual = jual;
  obj.modal = modal;
  obj.laba = laba;
  obj.metode = obj.metode === "bon" ? "bon" : "tunai";
  obj.statusBon = obj.metode === "bon" ? (obj.statusBon === "lunas" ? "lunas" : "belum") : "lunas";
  if (!obj.jatuhTempo) obj.jatuhTempo = "";
  if (!obj.tglISO && typeof getTodayISO === "function") obj.tglISO = getTodayISO();
  return obj;
};

const getData = () => {
  let lsRows = null;
  let ckRows = null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) lsRows = parsed;
    }
  } catch {}
  try {
    const m = document.cookie.match(new RegExp("(?:^|; )" + STORAGE_KEY + "=([^;]*)"));
    if (m && m[1]) {
      const parsed = JSON.parse(decodeURIComponent(m[1]));
      if (Array.isArray(parsed)) ckRows = parsed;
    }
  } catch {}
  const chosen = (Array.isArray(lsRows) && lsRows.length) ? lsRows : ((Array.isArray(ckRows) && ckRows.length) ? ckRows : (lsRows || ckRows || []));
  const normalized = chosen.map(normRowItem);
  if ((!Array.isArray(lsRows) || !lsRows.length) && normalized.length) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized)); } catch {}
  }
  return normalized;
};

const saveData = (rows) => {
  const json = JSON.stringify(rows || []);
  try { localStorage.setItem(STORAGE_KEY, json); } catch {}
  try {
    if (json.length < 3800) {
      document.cookie = STORAGE_KEY + "=" + encodeURIComponent(json) + "; max-age=315360000; path=/; SameSite=Lax";
    }
  } catch {}
};

const copyStruk = (item) => {
  const c = getCfg();
  const jual = Number(item.jual ?? ((Number(item.modal) || 0) + (Number(item.laba) || 0)));
  const lines = [
    `*${(c.nama || 'POS KONTER & AGEN').toUpperCase()}*`,
    ...(c.alamat ? [c.alamat] : []),
    '------------------------------',
    `Waktu  : ${item.jam}`,
    `Layanan: ${item.jenis}`,
    `Tujuan : ${item.tujuan || "-"}`,
    `Ket    : ${item.ket || "-"}`,
    `Total  : ${rp(jual)}`,
    '------------------------------',
    'Terima kasih!'
  ];
  const teks = lines.join('\n');

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(teks).then(() => alert('Struk berhasil disalin!')).catch(() => prompt('Salin struk:', teks));
  } else {
    prompt('Salin struk:', teks);
  }
};

const hapusItem = (id) => {
  if (!confirm('Hapus transaksi ini?')) return;
  saveData(getData().filter((x) => x.id !== id));
  render();
};

const render = () => {
  const allRows = getData();
  try { renderMonitorBon(allRows); } catch (e) { console.error(e); }
  try { if (riwayatFilterAktif) renderTglStrip(allRows); } catch (e) { console.error(e); }
  const q = (inputCari ? inputCari.value : '').trim().toLowerCase();
  const rows = allRows.filter((item) => {
    const matchTgl = !riwayatFilterAktif || normTrxDate(item) === tanggalDipilihISO;
    if (!matchTgl) return false;
    const metodeItem = (item.metode || "tunai").toLowerCase();
    if (filterMetodeTrx !== "semua" && metodeItem !== filterMetodeTrx) return false;
    if (!q) return true;
    return (
      String(item.jenis || '').toLowerCase().includes(q) ||
      String(item.tujuan || '').toLowerCase().includes(q) ||
      String(item.ket || '').toLowerCase().includes(q) ||
      String(item.jam || '').toLowerCase().includes(q)
    );
  });

  let totalMasuk = 0;
  let totalLabaTunai = 0;
  let totalBonAktif = 0;

  listEl.innerHTML = '';
  if (!rows.length) {
    listEl.innerHTML = `<li class="trx-item"><small>${(q || filterMetodeTrx !== 'semua') ? 'Transaksi tidak ditemukan.' : 'Belum ada transaksi hari ini.'}</small></li>`;
  }

  rows.forEach((item) => {
    const modal = Number(item.modal) || 0;
    const jual = Number(item.jual ?? (modal + (Number(item.laba) || 0)));
    const laba = Number(item.laba ?? (jual - modal));
    const isBonAktif = item.metode === "bon" && item.statusBon !== "lunas";
    totalMasuk += jual;
    if (isBonAktif) {
      totalBonAktif += jual;
    } else {
      totalLabaTunai += laba;
    }

    const li = document.createElement('li');
    li.className = 'trx-item';
    li.innerHTML = `
      <div class="trx-meta">
        <strong>${item.jenis}</strong>
        <small>${[item.tujuan, item.ket, item.metode === "bon" ? "<span class=\"bon-tag-merah\">" + (item.statusBon === "lunas" ? "[BON LUNAS]" : "[BON • Tempo " + (item.jatuhTempo || "-") + "]") + "</span>" : ""].filter(Boolean).join(" • ")} • ${fmtJamTglPendek(item)}</small>
      </div>
      <div class="trx-amount">
        <span class="bayar">${rp(jual)}</span>
        <span class="untung" style="color:${laba < 0 ? '#f87171' : '#4ade80'}">${laba < 0 ? '-' : '+'}${rp(Math.abs(laba))}</span>
        <div style="margin-top:6px;display:flex;gap:6px;justify-content:flex-end">
          <button type="button" onclick="copyStruk(${item.id})" style="background:#3a86ff;color:#fff;border:none;padding:4px 8px;border-radius:5px;font-size:.7rem;cursor:pointer">Struk</button>
          <button type="button" onclick="hapusItem(${item.id})" style="background:#ef233c;color:#fff;border:none;padding:4px 8px;border-radius:5px;font-size:.7rem;cursor:pointer">Hapus</button>
        </div>
      </div>`;
    listEl.appendChild(li);
  });

  elMasuk.textContent = rp(totalMasuk);
  elLaba.textContent = (totalLabaTunai < 0 ? '-' : '') + rp(Math.abs(totalLabaTunai));
  if (elBonAktif) elBonAktif.textContent = rp(totalBonAktif);
  elTrx.textContent = rows.length;
};

if (inputCari) inputCari.addEventListener('input', render);

window.copyStruk = (id) => {
  const found = getData().find((x) => x.id === id);
  if (found) copyStruk(found);
};
window.hapusItem = hapusItem;

btnToggleCfg.addEventListener('click', () => {
  cfgBox.style.display = cfgBox.style.display === 'none' ? 'block' : 'none';
});

cfgForm.addEventListener('submit', (e) => {
  e.preventDefault();
  localStorage.setItem(CFG_KEY, JSON.stringify({
    nama: cfgNama.value.trim() || 'POS KONTER & AGEN',
    alamat: cfgAlamat.value.trim()
  }));
  applyCfg();
  cfgBox.style.display = 'none';
  alert('Profil toko tersimpan!');
});

const syncBackupReminderUI = () => {
  const el = document.getElementById("info-status-backup");
  if (!el) return;
  const last = getStoreVal(LAST_BACKUP_KEY);
  const today = (typeof getTodayISO === "function" ? getTodayISO() : toLocalISO(new Date()));
  const statusTeks = last
    ? (last === today ? "Backup terakhir: Hari ini (aman)." : "Backup terakhir: " + last + " — disarankan backup ke HP hari ini.")
    : "Belum ada catatan backup — disarankan segera backup ke HP sekarang.";
  el.innerHTML = "<strong>Penting:</strong> Backup rutin ke penyimpanan HP atau Google Drive agar data transaksi & bon tidak hilang. File disimpan sebagai <code>backup-pos-agen.json</code> agar mudah menimpa cadangan lama tanpa menumpuk file.<br><span style=\"color:" + (last === today ? "#34d399" : "#fbbf24") + "\">" + statusTeks + "</span>";
};
if (btnBackup) {
  btnBackup.addEventListener("click", () => {
    const payload = {
      app: "pos-agen",
      version: 1,
      exportedAt: new Date().toISOString(),
      cfg: getCfg(),
      jenis: getJenisList(),
      transaksi: getData()
    };
    const tgl = (typeof getTodayISO === "function" ? getTodayISO() : toLocalISO(new Date()));
    const ok = downloadFile(JSON.stringify(payload, null, 2), "backup-pos-agen.json", "application/json;charset=utf-8");
    if (ok) {
      setStoreVal(LAST_BACKUP_KEY, tgl);
      syncBackupReminderUI();
alert("Backup ke HP (backup-pos-agen.json) berhasil disimpan ke folder Download HP. Anda juga bisa menimpanya di Google Drive agar tidak menumpuk file.");
    }
  });
}

if (btnRestore && fileRestore) {
  btnRestore.addEventListener("click", () => {
    fileRestore.value = "";
    fileRestore.click();
  });
  fileRestore.addEventListener("change", (ev) => {
    const file = ev.target && ev.target.files && ev.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || "{}"));
        const rows = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.transaksi) ? parsed.transaksi : null);
        if (!rows) {
          alert("File backup tidak sesuai.");
          return;
        }
        const infoTgl = (parsed && !Array.isArray(parsed) && parsed.exportedAt) ? (" (dibuat: " + String(parsed.exportedAt).slice(0, 10) + ")") : "";
        if (!confirm("Pulihkan " + rows.length + " transaksi" + infoTgl + "? Data saat ini di perangkat akan diganti.")) return;
        saveData(rows);
        if (parsed && !Array.isArray(parsed)) {
          if (parsed.cfg && typeof parsed.cfg === "object") {
            setStoreVal(CFG_KEY, JSON.stringify(parsed.cfg));
            applyCfg();
          }
          if (Array.isArray(parsed.jenis) && parsed.jenis.length) {
            saveJenisList(parsed.jenis);
            renderJenisOptions(selectJenis ? selectJenis.value : undefined);
          }
        }
        render();
        alert("Data POS Agen berhasil dipulihkan (" + rows.length + " transaksi).");
      } catch (e) {
        alert("Gagal membaca file backup.");
      }
    };
    reader.readAsText(file);
  });
}

btnCsv.addEventListener('click', () => {
  const rows = getData();
  if (!rows.length) {
    alert('Belum ada transaksi untuk di-export.');
    return;
  }
  const header = ['Tanggal', 'Jam', 'Layanan', 'Keterangan', 'Harga Jual', 'Modal', 'Laba'];
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [
    'sep=;',
    header.map(esc).join(';'),
    ...rows.map((r) => {
      const modal = Number(r.modal) || 0;
      const jual = Number(r.jual ?? (modal + (Number(r.laba) || 0)));
      const laba = Number(r.laba ?? (jual - modal));
      const metode = r.metode === "bon" ? "bon" : "tunai";
      const statusBon = metode === "bon" ? (r.statusBon === "lunas" ? "lunas" : "belum") : "lunas";
      const jatuhTempo = metode === "bon" ? (r.jatuhTempo || "") : "";
      return [normTrxDate(r), r.jam || '', r.jenis || '', r.tujuan || '', r.ket || '', jual, modal, laba, metode, statusBon, jatuhTempo].map(esc).join(';');
    })
  ];
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `rekap-pos-agen-${getTodayISO()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
});

// === MODAL AKTIVASI SAAT SIMPAN TRANSAKSI (v69) ===
let pendingTrxDraft = null;
const isLicenseValidNow = () => {
  if (typeof getDevId !== "function" || typeof makeKeyForDev !== "function") return true;
  const expected = makeKeyForDev(getDevId());
  const saved = (typeof getStoreVal === "function" ? getStoreVal(LIC_KEY) : "").trim().toUpperCase();
  return Boolean(saved && saved === expected);
};
const commitTrxDraft = (draft) => {
  const rows = getData();
  rows.unshift(draft);
  saveData(rows);
  form.reset();
  if (inputJatuhTempo) inputJatuhTempo.value = "";
  syncMetodeUI();
  hitungLaba();
  render();
};
const syncActWaLink = () => {
  const waEl = document.getElementById("btn-act-wa");
  if (!waEl || typeof getDevId !== "function") return;
  const devId = getDevId();
  const paketEl = document.getElementById("act-modal-paket");
  const paket = paketEl ? paketEl.value : "Paket 1 Perangkat (Sekali Beli)";
  const namaToko = (cfgNama && cfgNama.value) ? cfgNama.value.trim() : "";
  const msg = "Halo PazzelCode, saya ingin registrasi & aktivasi POS Konter & Agen.\nID Perangkat: " + devId + "\nPaket: " + paket + (namaToko ? "\nNama Konter: " + namaToko : "");
  waEl.href = "https://wa.me/6285759695969?text=" + encodeURIComponent(msg);
};
const closeActivationModal = () => {
  const modal = document.getElementById("modal-aktivasi-pos");
  if (modal) {
    modal.classList.remove("is-open");
    closeActivationModal();
  }
  pendingTrxDraft = null;
};
const openActivationModal = (draft) => {
  if (draft) pendingTrxDraft = draft;
  const modal = document.getElementById("modal-aktivasi-pos");
  if (!modal) return;
  const devEl = document.getElementById("act-modal-dev-id");
  const msgEl = document.getElementById("act-modal-pesan");
  const kodeEl = document.getElementById("act-modal-kode");
  if (devEl && typeof getDevId === "function") devEl.textContent = getDevId();
  if (msgEl) msgEl.textContent = "";
  if (kodeEl) kodeEl.value = "";
  syncActWaLink();
  modal.classList.add("is-open"); modal.style.display = "flex";
};
const initActivationModal = () => {
  const modal = document.getElementById("modal-aktivasi-pos");
  if (!modal || modal.dataset.bound) return;
  modal.dataset.bound = "1";
  const btnClose = document.getElementById("btn-tutup-modal-act");
  const btnSalin = document.getElementById("btn-act-salin-id");
  const paketEl = document.getElementById("act-modal-paket");
  const kodeEl = document.getElementById("act-modal-kode");
  const msgEl = document.getElementById("act-modal-pesan");
  const btnOk = document.getElementById("btn-act-konfirmasi");
  if (btnClose) btnClose.addEventListener("click", () => { modal.style.display = "none"; });
  if (paketEl) paketEl.addEventListener("change", syncActWaLink);
  if (btnSalin) btnSalin.addEventListener("click", () => {
    const devId = typeof getDevId === "function" ? getDevId() : "";
    if (!devId) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(devId).then(() => { if (msgEl) msgEl.textContent = "ID Perangkat disalin: " + devId; }).catch(() => prompt("Salin ID Perangkat:", devId));
    } else {
      prompt("Salin ID Perangkat:", devId);
    }
  });
  if (btnOk) btnOk.addEventListener("click", () => {
    const inputCode = (kodeEl ? kodeEl.value : "").trim().toUpperCase();
    const expected = (typeof getDevId === "function" && typeof makeKeyForDev === "function") ? makeKeyForDev(getDevId()) : inputCode;
    if (!inputCode || inputCode !== expected) {
      if (msgEl) msgEl.textContent = "Kode aktivasi belum valid. Periksa kembali kode untuk ID Perangkat ini.";
      return;
    }
    if (typeof setStoreVal === "function") setStoreVal(LIC_KEY, expected);
    modal.style.display = "none";
    if (pendingTrxDraft) {
      const d = pendingTrxDraft;
      pendingTrxDraft = null;
      commitTrxDraft(d);
    }
    alert("Aktivasi berhasil! Lisensi aktif di perangkat ini.");
  });
};
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const jenis = document.getElementById('jenis').value;
  const tujuanEl = document.getElementById('tujuan');
  const tujuan = tujuanEl ? tujuanEl.value.trim() : '';
  const ket = document.getElementById('ket').value.trim();
  const jual = parseInt(inputJual.value, 10) || 0;
  const modal = parseInt(inputModal.value, 10) || 0;
  const laba = jual - modal;

  const jam = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  const metode = (inputMetode && inputMetode.value === "bon") ? "bon" : "tunai";
  const statusBon = metode === "bon" ? "belum" : "lunas";
  const jatuhTempo = metode === "bon" ? ((inputJatuhTempo && inputJatuhTempo.value) || getPlusHariISO(3)) : "";
  const draftTrx = { id: Date.now(), jenis, tujuan, ket, jual, modal, laba, jam, tglISO: getTodayISO(), metode, statusBon, jatuhTempo };
  if (!isLicenseValidNow()) {
    openActivationModal(draftTrx);
    return;
  }
  commitTrxDraft(draftTrx);
  form.reset();
  if (inputJatuhTempo) inputJatuhTempo.value = "";
  syncMetodeUI();
  hitungLaba();
  render();
});

btnReset.addEventListener('click', () => {
  const today = (typeof getTodayISO === "function" ? getTodayISO() : toLocalISO(new Date()));
  const rows = getData();
  const hariIni = rows.filter((r) => normTrxDate(r) === today);
  if (!hariIni.length) {
    alert("Tidak ada transaksi pada tanggal hari ini (" + today + ").");
    return;
  }
  const omzetHariIni = hariIni.reduce((s, r) => s + (Number(r.jual) || 0), 0);
  if (!confirm("Reset " + hariIni.length + " transaksi hari ini (" + today + ", total " + rp(omzetHariIni) + ")? Riwayat tanggal lain tetap aman.")) return;
  saveData(rows.filter((r) => normTrxDate(r) !== today));
  render();
});

const setStoreVal = (key, val) => {
  try { localStorage.setItem(key, val); } catch {}
  try { document.cookie = key + "=" + encodeURIComponent(val) + "; max-age=315360000; path=/; SameSite=Lax"; } catch {}
};

const getStoreVal = (key) => {
  try {
    const ls = localStorage.getItem(key);
    if (ls) return ls;
  } catch {}
  try {
    const m = document.cookie.match(new RegExp("(?:^|; )" + key + "=([^;]*)"));
    if (m && m[1]) {
      const v = decodeURIComponent(m[1]);
      try { localStorage.setItem(key, v); } catch {}
      return v;
    }
  } catch {}
  return "";
};

const getDevId = () => {
  let id = getStoreVal(DEV_KEY);
  if (!id) {
    id = "POS-" + Math.random().toString(36).substring(2, 8).toUpperCase();
  }
  setStoreVal(DEV_KEY, id);
  return id;
};

const makeKeyForDev = (devId) => {
  let hash = 2166136261;
  const seed = String(devId || "").trim().toUpperCase() + "|POS-AGEN-PRO-2026";
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return "ACT-" + (hash >>> 0).toString(36).toUpperCase().padStart(6, "0").slice(-6);
};

const getTodayISO = () => {
  const d = new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
};

const BULAN_PEND = ["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"];
const fmtJamTglPendek = (item) => {
  const jamRaw = String((item && item.jam) || "").trim();
  const jamFmt = jamRaw ? jamRaw.replace(/:/g, ".") : "00.00";
  const iso = normTrxDate(item || {});
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return jamFmt;
  const thn2 = m[1].slice(-2);
  const bln = BULAN_PEND[Math.max(0, Math.min(11, Number(m[2]) - 1))];
  const tgl = String(Number(m[3]));
  return jamFmt + " | " + tgl + " " + bln + " " + thn2;
};
const normTrxDate = (t) => {
  if (t && /^\d{4}-\d{2}-\d{2}$/.test(t.tglISO || "")) return t.tglISO;
  return getTodayISO();
};

const filterAuditTrx = (dari, sampai) => {
  return getData().filter((t) => {
    const d = normTrxDate(t);
    if (dari && d < dari) return false;
    if (sampai && d > sampai) return false;
    return true;
  });
};

const downloadFile = (content, filename, mime) => {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const initAuditUI = () => {
  const bulanEl = document.getElementById("audit-bulan");
  const dariEl = document.getElementById("audit-dari");
  const sampaiEl = document.getElementById("audit-sampai");
  const ringkasEl = document.getElementById("audit-ringkasan");
  const btnCsv = document.getElementById("btn-audit-csv");
  const btnJson = document.getElementById("btn-audit-json");
  if (!dariEl || !sampaiEl || !ringkasEl) return;

  const fmtRp = (n) => String(rp(n) || "0").replace(/^Rp\s*/i, "").trim() || "0";
  const getPerJenis = (list) => {
    const map = new Map();
    list.forEach((r) => {
      const k = (r.jenis || "Lainnya").trim() || "Lainnya";
      const cur = map.get(k) || { jenis: k, cnt: 0, modal: 0, jual: 0, laba: 0 };
      cur.cnt += 1; cur.modal += Number(r.modal || 0); cur.jual += Number(r.jual || 0); cur.laba += Number(r.laba || 0);
      map.set(k, cur);
    });
    return Array.from(map.values()).sort((a, b) => b.laba - a.laba || b.jual - a.jual);
  };

  const updateSummary = () => {
    const list = filterAuditTrx(dariEl.value, sampaiEl.value);
    const omzet = list.reduce((a, b) => a + Number(b.jual || 0), 0);
    const modal = list.reduce((a, b) => a + Number(b.modal || 0), 0);
    const laba = list.reduce((a, b) => a + Number(b.laba || 0), 0);
    ringkasEl.textContent = list.length + " trx | Modal Rp" + fmtRp(modal) + " | Omzet Rp" + fmtRp(omzet) + " | Laba Rp" + fmtRp(laba);
    let box = document.getElementById("audit-rincian-layanan");
    if (!box && ringkasEl.parentNode) {
      box = document.createElement("div");
      box.id = "audit-rincian-layanan";
      box.style.cssText = "margin-top:8px;padding:8px 10px;border-radius:8px;background:rgba(15,23,42,.75);border:1px solid rgba(148,163,184,.22);font-size:.74rem;line-height:1.5;color:#cbd5e1";
      ringkasEl.insertAdjacentElement("afterend", box);
    }
    if (box) {
      const perJenis = getPerJenis(list);
      const cleanRp = (v) => String(rp(v) || "0").replace(/^Rp\s*/i, "").trim();
      box.innerHTML = perJenis.length
        ? "<strong>Laba & Omzet per Layanan:</strong><br>" + perJenis.map((x) => x.jenis + " (" + x.cnt + "x): Omzet Rp" + cleanRp(x.jual) + " | Laba <strong>Rp" + cleanRp(x.laba) + "</strong>").join("<br>")
        : "Belum ada rincian layanan pada rentang tanggal ini.";
    }
  };

  if (bulanEl && !bulanEl.dataset.bound) {
    bulanEl.dataset.bound = "1";
    bulanEl.addEventListener("change", () => {
      if (!bulanEl.value) return;
      const [y, m] = bulanEl.value.split("-").map(Number);
      const lastDay = new Date(y, m, 0).getDate();
      dariEl.value = bulanEl.value + "-01";
      sampaiEl.value = bulanEl.value + "-" + String(lastDay).padStart(2, "0");
      updateSummary();
    });
  }

  [dariEl, sampaiEl].forEach((el) => {
    if (el && !el.dataset.bound) {
      el.dataset.bound = "1";
      el.addEventListener("change", updateSummary);
    }
  });

  if (btnCsv && !btnCsv.dataset.bound) {
    btnCsv.dataset.bound = "1";
    btnCsv.addEventListener("click", () => {
      const list = filterAuditTrx(dariEl.value, sampaiEl.value);
      const omzet = list.reduce((a, b) => a + Number(b.jual || 0), 0);
      const modal = list.reduce((a, b) => a + Number(b.modal || 0), 0);
      const laba = list.reduce((a, b) => a + Number(b.laba || 0), 0);
      const escCell = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"';
      const perJenisRows = getPerJenis(list).map((x) => [x.jenis, x.cnt, x.modal, x.jual, x.laba].map(escCell).join(","));
      const rows = [
        ["Tanggal", "Jam", "Layanan", "Keterangan", "Modal", "Harga Jual", "Laba"],
        ...list.map((t) => {
          const m = Number(t.modal) || 0;
          const j = Number(t.jual ?? (m + (Number(t.laba) || 0)));
          const l = Number(t.laba ?? (j - m));
          return [normTrxDate(t), t.jam || "", t.jenis || t.kat || "", t.tujuan || "", t.ket || "", m, j, l];
        }),
        [],
        ["REKAP AUDIT", dariEl.value || "AWAL", "s/d", sampaiEl.value || "AKHIR", modal, omzet, laba]
      ];
      const csvBody = ["sep=;", ...rows.map((r) => r.map(escCell).join(";"))].join("\r\n");
      downloadFile("\uFEFF" + csvBody, "audit-pos-" + (dariEl.value || "all") + "-to-" + (sampaiEl.value || "all") + ".csv", "text/csv;charset=utf-8;");
    });
  }

  updateSummary();
};

const syncDevIdUI = () => {
  const devId = getDevId();
  const el = document.getElementById("info-dev-id");
  if (el) el.textContent = devId;
  const btn = document.getElementById("btn-salin-id");
  if (btn && !btn.dataset.bound) {
    btn.dataset.bound = "1";
    btn.addEventListener("click", () => {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(devId).then(() => alert("ID Perangkat disalin: " + devId)).catch(() => prompt("Salin ID Perangkat:", devId));
      } else {
        prompt("Salin ID Perangkat:", devId);
      }
    });
  }
};

const enforceLicense = () => {
  const devId = getDevId();
  const expected = makeKeyForDev(devId);
  const saved = getStoreVal(LIC_KEY).trim().toUpperCase();
  if (saved === expected) {
    setStoreVal(LIC_KEY, expected);
    return;
  }

  const input = prompt(
    "Aplikasi POS Konter & Agen belum teraktivasi.\n\nID Perangkat Anda: " + devId + "\nKirim ID Perangkat ini ke penjual untuk mendapatkan Kode Aktivasi:\n(Masukkan Kode Aktivasi di bawah)"
  );

  if (input && input.trim().toUpperCase() === expected) {
    setStoreVal(LIC_KEY, expected);
    alert("Aktivasi berhasil! Selamat menggunakan POS Konter & Agen.");
  } else {
    alert("Kode aktivasi belum valid.\nID Perangkat Anda: " + devId);
    document.querySelector("main").style.opacity = "0.25";
    document.querySelector("main").style.pointerEvents = "none";
  }
};

syncDevIdUI();
syncBackupReminderUI();
initAuditUI();
applyCfg();
hitungLaba();
// Popup startup dihapus: halaman terbuka langsung, aktivasi dicek saat Simpan Transaksi
// === TOMBOL RESET LISENSI (v70) ===
const initResetLicenseBtn = () => {
  const btn = document.getElementById("btn-reset-lisensi");
  if (!btn || btn.dataset.bound) return;
  btn.dataset.bound = "1";
  btn.addEventListener("click", () => {
    if (!confirm("Hapus lisensi aktif di perangkat ini agar bisa menguji ulang alur aktivasi?")) return;
    try { localStorage.removeItem(LIC_KEY); } catch {}
    try { document.cookie = LIC_KEY + "=; max-age=0; path=/; SameSite=Lax"; } catch {}
    alert("Lisensi aktif telah dihapus. Coba klik Simpan Transaksi untuk menguji modal aktivasi.");
  });
};
// === KUNCI PIN LOKAL (v76) ===
const PIN_HASH_KEY = "pos_agen_pin_hash_v1";
const PIN_LOCKED_KEY = "pos_agen_pin_locked_v1";
const PIN_FAIL_KEY = "pos_agen_pin_fail_v1";
const PIN_AUTH_KEY = "pos_agen_pin_auth_v1";
const fastPinHash = (raw) => {
  let h = 2166136261;
  const s = String(raw || "");
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
};
const computePinDigest = async (pin, salt) => {
  const payload = String(salt || "") + "::" + String(pin || "");
  if (typeof crypto !== "undefined" && crypto.subtle && typeof TextEncoder !== "undefined") {
    try {
      const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(payload));
      return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
    } catch {}
  }
  return fastPinHash(payload) + fastPinHash(payload.split("").reverse().join(""));
};
const getPinRecord = () => {
  const raw = typeof getStoreVal === "function" ? getStoreVal(PIN_HASH_KEY) : "";
  if (!raw) return null;
  try { const p = JSON.parse(raw); return (p && p.hash && p.salt) ? p : null; } catch { return null; }
};
const hasPinConfigured = () => Boolean(getPinRecord());
const setPinLockedFlag = (locked) => {
  if (typeof setStoreVal === "function") setStoreVal(PIN_LOCKED_KEY, locked ? "1" : "0");
};
const isPinLockedNow = () => {
  if (!hasPinConfigured()) return false;
  const v = typeof getStoreVal === "function" ? getStoreVal(PIN_LOCKED_KEY) : "";
  return v === "1";
};
const syncPinLockModal = () => {
  if (typeof document === "undefined" || typeof document.getElementById !== "function") return;
  const modal = document.getElementById("modal-pin-lock");
  const statusEl = document.getElementById("pin-status-teks");
  if (statusEl) {
    statusEl.textContent = hasPinConfigured()
      ? (isPinLockedNow() ? "Status: PIN Aktif (Terkunci)" : "Status: PIN Aktif (Terbuka)")
      : "Status: PIN Belum Diatur";
  }
  if (!modal) return;
  if (isPinLockedNow()) {
    modal.classList.add("is-open");
    modal.style.display = "flex";
  } else {
    modal.classList.remove("is-open");
    modal.style.display = "none";
  }
};
const saveNewPinValue = async (pin) => {
  const clean = String(pin || "").trim();
  if (!/^\d{4,6}$/.test(clean)) return { ok: false, msg: "PIN harus 4 sampai 6 digit angka." };
  const salt = (typeof getDevId === "function" ? getDevId() : "POS") + "-" + Math.random().toString(36).slice(2, 8);
  const digest = await computePinDigest(clean, salt);
  if (typeof setStoreVal === "function") {
    setStoreVal(PIN_HASH_KEY, JSON.stringify({ salt, hash: digest }));
    setStoreVal(PIN_FAIL_KEY, JSON.stringify({ count: 0, until: 0 }));
  }
  setPinLockedFlag(false);
  syncPinLockModal();
  return { ok: true, msg: "PIN lokal berhasil disimpan." };
};
const lockPinScreen = () => {
  if (!hasPinConfigured()) return false;
  setPinLockedFlag(true);
  syncPinLockModal();
  return true;
};
const unlockPinScreen = async (pin) => {
  const rec = getPinRecord();
  if (!rec) { setPinLockedFlag(false); syncPinLockModal(); return { ok: true }; }
  let failState = { count: 0, until: 0 };
  try { failState = JSON.parse((typeof getStoreVal === "function" ? getStoreVal(PIN_FAIL_KEY) : "") || "{}") || failState; } catch {}
  const now = Date.now();
  if (Number(failState.until || 0) > now) {
    const sisaDetik = Math.ceil((Number(failState.until) - now) / 1000);
    return { ok: false, msg: "Terlalu banyak percobaan salah. Tunggu " + sisaDetik + " detik." };
  }
  const clean = String(pin || "").trim();
  const digest = await computePinDigest(clean, rec.salt);
  if (digest === rec.hash) {
    if (typeof setStoreVal === "function") setStoreVal(PIN_FAIL_KEY, JSON.stringify({ count: 0, until: 0 }));
    setPinLockedFlag(false);
    syncPinLockModal();
    return { ok: true };
  }
  const nextCount = (Number(failState.count) || 0) + 1;
  const nextUntil = nextCount >= 5 ? now + 30000 : 0;
  if (typeof setStoreVal === "function") setStoreVal(PIN_FAIL_KEY, JSON.stringify({ count: nextCount, until: nextUntil }));
  return {
    ok: false,
    msg: nextUntil ? "PIN salah 5x. Dikunci sementara 30 detik." : "PIN salah (percobaan ke-" + nextCount + ")."
  };
};
const recoverPinViaLogin = async (akun, sandi, pinBaru) => {
  const acc = String(akun || "").trim();
  const pwd = String(sandi || "").trim();
  if (!acc || pwd.length < 4) return { ok: false, msg: "Isi akun pemilik dan kata sandi (min. 4 karakter)." };
  const savedAuth = typeof getStoreVal === "function" ? getStoreVal(PIN_AUTH_KEY) : "";
  const authDigest = await computePinDigest(acc.toLowerCase() + "::" + pwd, "AUTH-SALT-V1");
  if (savedAuth && savedAuth !== authDigest) {
    return { ok: false, msg: "Akun atau kata sandi tidak cocok dengan kredensial tersimpan." };
  }
  const pinRes = await saveNewPinValue(pinBaru);
  if (!pinRes.ok) return pinRes;
  if (!savedAuth && typeof setStoreVal === "function") setStoreVal(PIN_AUTH_KEY, authDigest);
  return { ok: true, msg: "Login terverifikasi! PIN baru telah aktif." };
};
const initPinFeature = () => {
  if (typeof document === "undefined" || typeof document.getElementById !== "function") return;
  if (hasPinConfigured()) setPinLockedFlag(true);
  syncPinLockModal();
  const btnSimpan = document.getElementById("btn-simpan-pin");
  const inpBaru = document.getElementById("input-pin-baru");
  const inpKonf = document.getElementById("input-pin-konfirmasi");
  const panelMsg = document.getElementById("pin-panel-pesan");
  const btnKunci = document.getElementById("btn-kunci-sekarang");
  const btnOpenLupa1 = document.getElementById("btn-buka-lupa-pin");
  const btnOpenLupa2 = document.getElementById("btn-lock-lupa-pin");
  const lupaModal = document.getElementById("modal-lupa-pin-login");
  const btnCloseLupa = document.getElementById("btn-tutup-lupa-pin");
  const btnConfirmLupa = document.getElementById("btn-konfirmasi-lupa-pin");
  const lupaMsg = document.getElementById("lupa-pin-pesan");
  const unlockInp = document.getElementById("pin-unlock-input");
  const unlockMsg = document.getElementById("pin-lock-pesan");
  const btnMasuk = document.getElementById("btn-pin-masuk");
  const btnClear = document.getElementById("btn-pin-clear");
  if (btnSimpan && !btnSimpan.dataset.bound) {
    btnSimpan.dataset.bound = "1";
    btnSimpan.addEventListener("click", async () => {
      const p1 = inpBaru ? inpBaru.value.trim() : "";
      const p2 = inpKonf ? inpKonf.value.trim() : "";
      if (p1 !== p2) { if (panelMsg) panelMsg.textContent = "Konfirmasi PIN tidak sama."; return; }
      const res = await saveNewPinValue(p1);
      if (panelMsg) panelMsg.textContent = res.msg;
      if (res.ok) { if (inpBaru) inpBaru.value = ""; if (inpKonf) inpKonf.value = ""; }
    });
  }
  if (btnKunci && !btnKunci.dataset.bound) {
    btnKunci.dataset.bound = "1";
    btnKunci.addEventListener("click", () => {
      if (!lockPinScreen()) alert("Atur PIN 4-6 digit terlebih dahulu sebelum mengunci layar.");
    });
  }
  const openLupa = () => {
    if (lupaMsg) lupaMsg.textContent = "";
    if (lupaModal) { lupaModal.classList.add("is-open"); lupaModal.style.display = "flex"; }
  };
  const closeLupa = () => {
    if (lupaModal) { lupaModal.classList.remove("is-open"); lupaModal.style.display = "none"; }
  };
  if (btnOpenLupa1 && !btnOpenLupa1.dataset.bound) { btnOpenLupa1.dataset.bound = "1"; btnOpenLupa1.addEventListener("click", openLupa); }
  if (btnOpenLupa2 && !btnOpenLupa2.dataset.bound) { btnOpenLupa2.dataset.bound = "1"; btnOpenLupa2.addEventListener("click", openLupa); }
  if (btnCloseLupa && !btnCloseLupa.dataset.bound) { btnCloseLupa.dataset.bound = "1"; btnCloseLupa.addEventListener("click", closeLupa); }
  if (btnConfirmLupa && !btnConfirmLupa.dataset.bound) {
    btnConfirmLupa.dataset.bound = "1";
    btnConfirmLupa.addEventListener("click", async () => {
      const ak = document.getElementById("lupa-pin-akun") ? document.getElementById("lupa-pin-akun").value : "";
      const sd = document.getElementById("lupa-pin-sandi") ? document.getElementById("lupa-pin-sandi").value : "";
      const pb = document.getElementById("lupa-pin-baru") ? document.getElementById("lupa-pin-baru").value : "";
      const res = await recoverPinViaLogin(ak, sd, pb);
      if (lupaMsg) lupaMsg.textContent = res.msg;
      if (res.ok) {
        closeLupa();
        if (unlockMsg) unlockMsg.textContent = "";
        if (unlockInp) unlockInp.value = "";
      }
    });
  }
  if (typeof document.querySelectorAll === "function") {
    document.querySelectorAll(".pin-key[data-pin-digit]").forEach((k) => {
      if (k.dataset.bound) return;
      k.dataset.bound = "1";
      k.addEventListener("click", () => {
        if (!unlockInp) return;
        if (unlockInp.value.length < 6) unlockInp.value += k.getAttribute("data-pin-digit") || "";
      });
    });
  }
  if (btnClear && !btnClear.dataset.bound) {
    btnClear.dataset.bound = "1";
    btnClear.addEventListener("click", () => { if (unlockInp) unlockInp.value = ""; });
  }
  if (btnMasuk && !btnMasuk.dataset.bound) {
    btnMasuk.dataset.bound = "1";
    btnMasuk.addEventListener("click", async () => {
      const val = unlockInp ? unlockInp.value : "";
      const res = await unlockPinScreen(val);
      if (unlockMsg) unlockMsg.textContent = res.ok ? "" : (res.msg || "PIN salah.");
      if (unlockInp) unlockInp.value = "";
    });
  }
  if (typeof document.addEventListener === "function") {
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && hasPinConfigured()) lockPinScreen();
    });
  }
};
initActivationModal();
initPinFeature();
initResetLicenseBtn();
render();

if (btnLihatRiwayat) {
  btnLihatRiwayat.addEventListener("click", () => {
    riwayatFilterAktif = !riwayatFilterAktif;
    if (riwayatFilterAktif) tanggalDipilihISO = (typeof getTodayISO === "function" ? getTodayISO() : toLocalISO(new Date()));
    if (riwayatTglWrap) riwayatTglWrap.style.display = riwayatFilterAktif ? "block" : "none";
    btnLihatRiwayat.classList.toggle("aktif", riwayatFilterAktif);
    render();
  });
}
if (btnTglHariIni) {
  btnTglHariIni.addEventListener("click", () => {
    tanggalDipilihISO = (typeof getTodayISO === "function" ? getTodayISO() : toLocalISO(new Date()));
    render();
  });
}

const GAS_URL_KEY = "pos_agen_gas_url_v1";
const readGasUrl = () => {
  try { return (typeof getStoreVal === "function" ? getStoreVal(GAS_URL_KEY) : localStorage.getItem(GAS_URL_KEY)) || ""; } catch { return ""; }
};
const writeGasUrl = (v) => {
  const val = String(v || "").trim();
  try { if (typeof setStoreVal === "function") setStoreVal(GAS_URL_KEY, val); else localStorage.setItem(GAS_URL_KEY, val); } catch {}
};
const gasInput = document.getElementById("cfg-gas-url");
const btnDrive = document.getElementById("btn-kirim-drive");
if (gasInput) {
  gasInput.value = readGasUrl();
  gasInput.addEventListener("change", () => writeGasUrl(gasInput.value));
}
if (btnDrive) {
  btnDrive.addEventListener("click", async () => {
    const url = ((gasInput && gasInput.value) || readGasUrl() || "").trim();
    if (!url) { alert("Isi URL Google Apps Script terlebih dahulu atau gunakan Backup ke HP ke HP."); return; }
    writeGasUrl(url);
    const payload = { app: "pos-agen", version: 1, exportedAt: new Date().toISOString(), cfg: getCfg(), jenis: getJenisList(), transaksi: getData() };
    try {
      btnDrive.disabled = true; btnDrive.textContent = "Mengirim ke Drive...";
      await fetch(url, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ filename: "backup-pos-agen.json", content: JSON.stringify(payload, null, 2) }) });
      const tgl = (typeof getTodayISO === "function" ? getTodayISO() : toLocalISO(new Date()));
      if (typeof setStoreVal === "function") setStoreVal(LAST_BACKUP_KEY, tgl);
      if (typeof syncBackupReminderUI === "function") syncBackupReminderUI();
      alert("Permintaan kirim backup-pos-agen.json ke Google Drive telah dikirim.");
    } catch (e) {
      alert("Gagal mengirim ke Drive. Cek koneksi atau URL Apps Script.");
    } finally {
      btnDrive.disabled = false; btnDrive.textContent = "Kirim ke Drive (Timpa backup-pos-agen.json)";
    }
  });
}

// === DELEGASI TUTUP MODAL AKTIVASI (v73) ===
if (typeof document !== "undefined" && typeof document.addEventListener === "function") document.addEventListener("click", (ev) => {
  const modal = document.getElementById("modal-aktivasi-pos");
  if (!modal || !modal.classList.contains("is-open")) return;
  const closeBtn = ev.target && ev.target.closest ? ev.target.closest("#btn-tutup-modal-act, [data-close-act-modal=\"1\"]") : null;
  if (closeBtn || ev.target === modal) {
    ev.preventDefault();
    closeActivationModal();
  }
});
if (typeof document !== "undefined" && typeof document.addEventListener === "function") document.addEventListener("keydown", (ev) => {
  if (ev.key === "Escape") closeActivationModal();
});

// === PERBAIKAN TOMBOL BUKA & KEYPAD PIN (v77) ===
const handlePinUnlockSubmit = async () => {
  if (typeof document === "undefined" || typeof document.getElementById !== "function") return;
  const unlockInp = document.getElementById("pin-unlock-input");
  const unlockMsg = document.getElementById("pin-lock-pesan");
  const val = unlockInp ? String(unlockInp.value || "").trim() : "";
  if (!val) {
    if (unlockMsg) unlockMsg.textContent = "Masukkan PIN terlebih dahulu.";
    return;
  }
  const res = typeof unlockPinScreen === "function" ? await unlockPinScreen(val) : { ok: true };
  if (res && res.ok) {
    if (unlockMsg) unlockMsg.textContent = "";
    if (unlockInp) unlockInp.value = "";
    const modal = document.getElementById("modal-pin-lock");
    if (modal) {
      modal.classList.remove("is-open");
      modal.style.display = "none";
    }
  } else {
    if (unlockMsg) unlockMsg.textContent = (res && res.msg) ? res.msg : "PIN salah.";
    if (unlockInp) { unlockInp.value = ""; try { unlockInp.focus(); } catch {} }
  }
};
if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
  document.addEventListener("click", (ev) => {
    const target = ev.target;
    if (!target || !target.closest) return;
    const modal = document.getElementById("modal-pin-lock");
    if (!modal || !modal.classList.contains("is-open")) return;
    const unlockInp = document.getElementById("pin-unlock-input");
    const btnMasuk = target.closest("#btn-pin-masuk");
    if (btnMasuk) {
      ev.preventDefault();
      ev.stopPropagation();
      handlePinUnlockSubmit();
      return;
    }
    const btnClear = target.closest("#btn-pin-clear");
    if (btnClear) {
      ev.preventDefault();
      ev.stopPropagation();
      if (unlockInp) { unlockInp.value = ""; try { unlockInp.focus(); } catch {} }
      return;
    }
    const digitBtn = target.closest(".pin-key[data-pin-digit]");
    if (digitBtn) {
      ev.preventDefault();
      ev.stopPropagation();
      if (unlockInp && unlockInp.value.length < 6) {
        unlockInp.value += digitBtn.getAttribute("data-pin-digit") || "";
      }
    }
  }, true);
  document.addEventListener("keydown", (ev) => {
    const modal = document.getElementById("modal-pin-lock");
    if (!modal || !modal.classList.contains("is-open")) return;
    if (ev.key === "Enter") {
      const activeId = document.activeElement && document.activeElement.id;
      if (activeId === "pin-unlock-input" || activeId === "btn-pin-masuk") {
        ev.preventDefault();
        handlePinUnlockSubmit();
      }
    }
  }, true);
}

// === PERBAIKAN LUPA PIN & WAJIB PIN SAAT BUKA ULANG (v78) ===
const enforcePinLockOnOpen = () => {
  if (typeof hasPinConfigured === "function" && hasPinConfigured()) {
    if (typeof setPinLockedFlag === "function") setPinLockedFlag(true);
    if (typeof syncPinLockModal === "function") syncPinLockModal();
  }
};
const openLupaPinModalV78 = () => {
  if (typeof document === "undefined" || typeof document.getElementById !== "function") return;
  const lupaModal = document.getElementById("modal-lupa-pin-login");
  const lupaMsg = document.getElementById("lupa-pin-pesan");
  if (lupaMsg) lupaMsg.textContent = "";
  if (lupaModal) {
    lupaModal.classList.add("is-open");
    lupaModal.style.display = "flex";
  }
};
const closeLupaPinModalV78 = () => {
  if (typeof document === "undefined" || typeof document.getElementById !== "function") return;
  const lupaModal = document.getElementById("modal-lupa-pin-login");
  if (lupaModal) {
    lupaModal.classList.remove("is-open");
    lupaModal.style.display = "none";
  }
};
const submitLupaPinModalV78 = async () => {
  if (typeof document === "undefined" || typeof document.getElementById !== "function") return;
  const ak = document.getElementById("lupa-pin-akun") ? document.getElementById("lupa-pin-akun").value : "";
  const sd = document.getElementById("lupa-pin-sandi") ? document.getElementById("lupa-pin-sandi").value : "";
  const pb = document.getElementById("lupa-pin-baru") ? document.getElementById("lupa-pin-baru").value : "";
  const lupaMsg = document.getElementById("lupa-pin-pesan");
  const unlockMsg = document.getElementById("pin-lock-pesan");
  const unlockInp = document.getElementById("pin-unlock-input");
  if (typeof recoverPinViaLogin !== "function") return;
  const res = await recoverPinViaLogin(ak, sd, pb);
  if (lupaMsg) lupaMsg.textContent = res.msg;
  if (res && res.ok) {
    closeLupaPinModalV78();
    if (unlockMsg) unlockMsg.textContent = "";
    if (unlockInp) unlockInp.value = "";
  }
};
if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
  document.addEventListener("click", (ev) => {
    const t = ev.target;
    if (!t || !t.closest) return;
    if (t.closest("#btn-buka-lupa-pin, #btn-lock-lupa-pin")) {
      ev.preventDefault();
      ev.stopPropagation();
      openLupaPinModalV78();
      return;
    }
    if (t.closest("#btn-tutup-lupa-pin")) {
      ev.preventDefault();
      ev.stopPropagation();
      closeLupaPinModalV78();
      return;
    }
    if (t.closest("#btn-konfirmasi-lupa-pin")) {
      ev.preventDefault();
      ev.stopPropagation();
      submitLupaPinModalV78();
    }
  }, true);
  document.addEventListener("DOMContentLoaded", enforcePinLockOnOpen);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) enforcePinLockOnOpen();
    else enforcePinLockOnOpen();
  });
}
if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
  window.addEventListener("pageshow", enforcePinLockOnOpen);
  window.addEventListener("load", enforcePinLockOnOpen);
}
enforcePinLockOnOpen();

// === AKUN, STATUS BAYAR & LUPA PIN TERVALIDASI (v79) ===
const ACC_USERS_KEY = "pos_agen_acc_users_v1";
const ACC_SESSION_KEY = "pos_agen_acc_session_v1";
const readAccountUsers = () => {
  const raw = typeof getStoreVal === "function" ? getStoreVal(ACC_USERS_KEY) : "";
  if (!raw) return {};
  try { const obj = JSON.parse(raw); return (obj && typeof obj === "object") ? obj : {}; } catch { return {}; }
};
const writeAccountUsers = (users) => {
  if (typeof setStoreVal === "function") setStoreVal(ACC_USERS_KEY, JSON.stringify(users || {}));
};
const getActiveAccountSession = () => {
  const raw = typeof getStoreVal === "function" ? getStoreVal(ACC_SESSION_KEY) : "";
  if (!raw) return null;
  try { const s = JSON.parse(raw); return (s && s.email) ? s : null; } catch { return null; }
};
const setActiveAccountSession = (sess) => {
  if (typeof setStoreVal === "function") setStoreVal(ACC_SESSION_KEY, sess ? JSON.stringify(sess) : "");
};
const syncAccountBillingUI = () => {
  if (typeof document === "undefined" || typeof document.getElementById !== "function") return;
  const stEl = document.getElementById("acc-status-teks");
  if (!stEl) return;
  const sess = getActiveAccountSession();
  const users = readAccountUsers();
  const u = sess && users[sess.email] ? users[sess.email] : null;
  if (!u) {
    stEl.textContent = "Status: Belum Login / Belum Terdaftar";
    return;
  }
  const bayarLabel = u.paid ? "SUDAH BAYAR (" + (u.paket || "Paket") + ")" : "BELUM BAYAR";
  stEl.textContent = "Akun: " + u.email + " | Status: " + bayarLabel;
};
const registerCustomerAccount = async (email, pass, toko, paket) => {
  const em = String(email || "").trim().toLowerCase();
  const pw = String(pass || "").trim();
  if (!em || !em.includes("@") || pw.length < 4) {
    return { ok: false, msg: "Masukkan email valid dan kata sandi minimal 4 karakter." };
  }
  const users = readAccountUsers();
  if (users[em]) return { ok: false, msg: "Email sudah terdaftar. Silakan klik Masuk Akun." };
  const passHash = typeof computePinDigest === "function" ? await computePinDigest(pw, "ACC-PWD-V1") : pw;
  users[em] = {
    email: em,
    passHash,
    toko: String(toko || "").trim() || "POS KONTER & AGEN",
    paket: String(paket || "Paket 1 Perangkat (Sekali Beli)"),
    paid: false,
    paidAt: ""
  };
  writeAccountUsers(users);
  setActiveAccountSession({ email: em });
  syncAccountBillingUI();
  return { ok: true, msg: "Akun terdaftar. Selesaikan pembayaran paket agar fitur penuh & reset PIN aktif." };
};
const loginCustomerAccount = async (email, pass) => {
  const em = String(email || "").trim().toLowerCase();
  const pw = String(pass || "").trim();
  const users = readAccountUsers();
  const u = users[em];
  if (!u) return { ok: false, msg: "Akun belum terdaftar. Klik Daftar Akun terlebih dahulu." };
  const passHash = typeof computePinDigest === "function" ? await computePinDigest(pw, "ACC-PWD-V1") : pw;
  if (u.passHash !== passHash) return { ok: false, msg: "Kata sandi akun salah." };
  setActiveAccountSession({ email: em });
  syncAccountBillingUI();
  return { ok: true, msg: u.paid ? "Login berhasil. Akun aktif & sudah terbayar." : "Login berhasil, namun status pembayaran masih BELUM BAYAR." };
};
const confirmAccountPayment = (email, paket) => {
  const sess = getActiveAccountSession();
  const em = String(email || (sess && sess.email) || "").trim().toLowerCase();
  const users = readAccountUsers();
  if (!em || !users[em]) return { ok: false, msg: "Daftar atau login akun pelanggan terlebih dahulu." };
  users[em].paid = true;
  if (paket) users[em].paket = paket;
  users[em].paidAt = new Date().toISOString();
  writeAccountUsers(users);
  setActiveAccountSession({ email: em });
  if (typeof getDevId === "function" && typeof makeKeyForDev === "function" && typeof setStoreVal === "function") {
    setStoreVal(LIC_KEY, makeKeyForDev(getDevId()));
  }
  syncAccountBillingUI();
  return { ok: true, msg: "Pembayaran paket terkonfirmasi untuk " + em + ". Akun aktif & siap reset PIN." };
};
const recoverPinViaPaidAccount = async (email, pass, pinBaru) => {
  const em = String(email || "").trim().toLowerCase();
  const pw = String(pass || "").trim();
  const users = readAccountUsers();
  const u = users[em];
  if (!u) return { ok: false, msg: "Akun belum terdaftar. Reset PIN hanya untuk akun terdaftar & sudah membayar." };
  const passHash = typeof computePinDigest === "function" ? await computePinDigest(pw, "ACC-PWD-V1") : pw;
  if (u.passHash !== passHash) return { ok: false, msg: "Email atau kata sandi akun tidak valid." };
  if (!u.paid) return { ok: false, msg: "Pembayaran paket belum terkonfirmasi. Selesaikan pembayaran akun terlebih dahulu." };
  if (typeof saveNewPinValue !== "function") return { ok: false, msg: "Fungsi simpan PIN belum tersedia." };
  const pinRes = await saveNewPinValue(pinBaru);
  if (!pinRes.ok) return pinRes;
  setActiveAccountSession({ email: em });
  syncAccountBillingUI();
  return { ok: true, msg: "Akun terverifikasi & sudah membayar. PIN baru aktif." };
};
if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
  document.addEventListener("click", async (ev) => {
    const t = ev.target;
    if (!t || !t.closest) return;
    const msgEl = document.getElementById("acc-panel-pesan");
    const emVal = document.getElementById("acc-input-email") ? document.getElementById("acc-input-email").value : "";
    const pwVal = document.getElementById("acc-input-pass") ? document.getElementById("acc-input-pass").value : "";
    const tkVal = document.getElementById("acc-input-toko") ? document.getElementById("acc-input-toko").value : "";
    const pkVal = document.getElementById("acc-select-paket") ? document.getElementById("acc-select-paket").value : "";
    if (t.closest("#btn-acc-register")) {
      ev.preventDefault();
      const r = await registerCustomerAccount(emVal, pwVal, tkVal, pkVal);
      if (msgEl) msgEl.textContent = r.msg;
      return;
    }
    if (t.closest("#btn-acc-login")) {
      ev.preventDefault();
      const r = await loginCustomerAccount(emVal, pwVal);
      if (msgEl) msgEl.textContent = r.msg;
      return;
    }
    if (t.closest("#btn-acc-pay")) {
      ev.preventDefault();
      const r = confirmAccountPayment(emVal, pkVal);
      if (msgEl) msgEl.textContent = r.msg;
      return;
    }
    if (t.closest("#btn-acc-logout")) {
      ev.preventDefault();
      setActiveAccountSession(null);
      syncAccountBillingUI();
      if (msgEl) msgEl.textContent = "Sesi akun keluar.";
      return;
    }
    if (t.closest("#btn-konfirmasi-lupa-pin")) {
      ev.preventDefault();
      ev.stopPropagation();
      const ak = document.getElementById("lupa-pin-akun") ? document.getElementById("lupa-pin-akun").value : "";
      const sd = document.getElementById("lupa-pin-sandi") ? document.getElementById("lupa-pin-sandi").value : "";
      const pb = document.getElementById("lupa-pin-baru") ? document.getElementById("lupa-pin-baru").value : "";
      const lupaMsg = document.getElementById("lupa-pin-pesan");
      const unlockMsg = document.getElementById("pin-lock-pesan");
      const unlockInp = document.getElementById("pin-unlock-input");
      const res = await recoverPinViaPaidAccount(ak, sd, pb);
      if (lupaMsg) lupaMsg.textContent = res.msg;
      if (res && res.ok) {
        if (typeof closeLupaPinModalV78 === "function") closeLupaPinModalV78();
        if (unlockMsg) unlockMsg.textContent = "";
        if (unlockInp) unlockInp.value = "";
      }
    }
  }, true);
  document.addEventListener("DOMContentLoaded", syncAccountBillingUI);
}
syncAccountBillingUI();
