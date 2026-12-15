// Ekspor darurat data Kasir Migi dari browser perangkat.
// Jalankan di Console DevTools saat tab https://kopimigi.my.id terbuka.
// Hanya MEMBACA data, tidak mengubah apa pun.
(async () => {
  const out = { exportedAt: new Date().toISOString(), origin: location.origin, userAgent: navigator.userAgent, localStorage: {}, indexedDB: {} };
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    const v = localStorage.getItem(k);
    try { out.localStorage[k] = JSON.parse(v); } catch { out.localStorage[k] = v; }
  }
  try {
    out.indexedDB.transactions = await new Promise((resolve, reject) => {
      const req = indexedDB.open("kasir-migi-offline");
      req.onerror = () => reject(req.error);
      req.onsuccess = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains("transactions")) return resolve([]);
        const all = db.transaction("transactions", "readonly").objectStore("transactions").getAll();
        all.onsuccess = () => resolve(all.result);
        all.onerror = () => reject(all.error);
      };
    });
  } catch (e) { out.indexedDB.error = String(e); }

  const h = out.localStorage["kopishop-pos-history"] || [];
  const dates = h.map((t) => t.createdAt).filter(Boolean).sort();
  console.log(`Transaksi: ${h.length} | Rentang: ${dates[0]} s/d ${dates[dates.length - 1]}`);
  console.log(`Pengeluaran: ${(out.localStorage["kopishop-pos-cashflow-expenses"] || []).length}`);

  const blob = new Blob([JSON.stringify(out, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `migi-export-${(out.localStorage["kasir-migi-device-id"] || "device")}-${Date.now()}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
})();
