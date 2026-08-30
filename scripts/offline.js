(function () {
  "use strict";
  async function download() {
    const button = document.getElementById("downloadOffline"), status = document.getElementById("offlineStatus");
    if (!('serviceWorker' in navigator) || !window.isSecureContext) { status.textContent = "Для офлайн-загрузки откройте опубликованный сайт через HTTPS."; return; }
    button.disabled = true;
    try {
      status.textContent = "Подготовка офлайн-режима…";
      let timer;
      try { await Promise.race([navigator.serviceWorker.ready, new Promise((_, reject) => { timer = setTimeout(() => reject(new Error("worker")), 12000); })]); }
      finally { clearTimeout(timer); }
      const cache = await caches.open(window.GUIDE_CACHE);
      const assets = window.GUIDE_ASSETS, failed = [];
      let next = 0, complete = 0;
      const worker = async () => {
        while (next < assets.length) {
          const asset = assets[next++];
          try {
            if (!await cache.match(asset)) {
              const response = await fetch(asset, { cache: "reload", signal: AbortSignal.timeout(15000) });
              if (!response.ok) throw new Error("download");
              await cache.put(asset, response);
            }
          } catch (_) { failed.push(asset); }
          complete++;
          status.textContent = `Проверено ${complete} из ${assets.length} файлов…`;
        }
      };
      await Promise.all(Array.from({ length: 4 }, worker));
      const missing = (await Promise.all(assets.map(async (url) => await cache.match(url) ? null : url))).filter(Boolean);
      status.textContent = missing.length ? `Не скачано ${missing.length} файлов. Подключитесь к сети и повторите: готовые файлы сохранятся.` : `Готово: ${assets.length} файлов проверены. Тексты и фотографии доступны без сети. Карты, билеты и внешние сайты требуют отдельной загрузки или интернета.`;
      button.textContent = missing.length ? "Повторить загрузку" : "Проверить офлайн-копию";
    } catch (_) {
      status.textContent = "Не удалось подготовить офлайн-копию. Проверьте подключение и свободное место, затем повторите.";
    } finally { button.disabled = false; }
  }
  window.GuideOffline = { download };
})();
