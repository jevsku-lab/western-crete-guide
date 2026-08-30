(function () {
  "use strict";
  const variants = {
    "agia-irini-sougia": { separate: true, note: "Линейный поход: карта ведёт к входу. До выезда согласуйте автобус или такси обратно к машине." },
    "lissos-from-sougia": { separate: true, note: "Карта ведёт в Сугию. Пеший участок и обратную лодку согласуйте отдельно: это не автомобильный круг." },
    "easy-nearby-west": { stops: ["vouves-biolea", "biolea", "afrata-beach", "ravdoucha-beach"], defaults: ["vouves-biolea", "biolea", "afrata-beach"], groups: [["afrata-beach", "ravdoucha-beach"]], note: "Выберите одну бухту. Вувес и Biolea — две отдельные остановки; тур Biolea нужно согласовать." },
    "botanical-inland": { defaults: ["botanical-park", "agia-lake"], groups: [["agia-lake", "theriso-zourva-meskla"]], note: "После парка выберите озеро или горную поездку. Продолжительность зависит от выбранного варианта." },
    "chania-no-parking-stress": { defaults: ["chania-archaeological-museum", "kouzina-epe", "chania-old-town"], groups: [["kouzina-epe", "to-maridaki"]], note: "Выберите одно место для обеда. В старом городе оставьте машину и продолжайте пешком: автомобильная карта не заменяет выбор парковки." },
    "elafonisi-kedrodasos": { defaults: ["elafonisi", "kedrodasos", "taverna-stomio"], groups: [["taverna-stomio", "komolithi"]], note: "На обратном пути выберите одну остановку. Кедродасос можно снять при усталости." },
    "one-big-gorge": { defaults: ["samaria-gorge"], groups: [["samaria-gorge", "imbros-gorge"]], note: "Самария и Имброс — альтернативы. Карта показывает только подъезд к началу: обратный транспорт нужно согласовать отдельно.", separate: true }
  };
  function mapQuery(url) {
    try { const p = new URL(url).searchParams; return p.get("destination") || p.get("query") || p.get("q") || p.get("coordinate") || ""; } catch (_) { return ""; }
  }
  function prepare(route, byId) {
    const config = variants[route.id] || {};
    const ids = config.stops || route.stops;
    route.routeConfig = config;
    route.stopLinks = ids.map((id) => {
      const item = byId.get(id);
      return { id, key: item?._key, name: id === "vouves-biolea" ? "Вувес: древняя олива и музей" : item?.name || id, mapUrl: item?.mapUrl || "", mapQuery: mapQuery(item?.mapUrl), item };
    });
    route.stops = route.stopLinks.map((s) => s.name);
    route.defaultStops = config.defaults || ids;
    route.mapUrl = "";
  }
  function cleanSelection(route, selection) {
    const known = new Set(route.stopLinks.map((s) => s.id));
    const result = [];
    for (const id of selection) {
      if (!known.has(id) || result.includes(id)) continue;
      if ((route.routeConfig.groups || []).some((g) => g.includes(id) && result.some((other) => g.includes(other)))) continue;
      result.push(id);
    }
    return result;
  }
  function selected(route, saved) {
    const ids = Object.hasOwn(saved.routeStops, route._key) ? saved.routeStops[route._key] : route.defaultStops;
    return cleanSelection(route, ids).map((id) => route.stopLinks.find((s) => s.id === id));
  }
  function toggle(route, saved, id, enabled) {
    let ids = selected(route, saved).map((s) => s.id).filter((value) => value !== id);
    if (enabled) {
      const group = (route.routeConfig.groups || []).find((g) => g.includes(id));
      if (group) ids = ids.filter((value) => !group.includes(value));
      // Restore the original editorial position when enabling a stop.
      const index = route.stopLinks.findIndex((s) => s.id === id);
      const before = ids.findIndex((value) => route.stopLinks.findIndex((s) => s.id === value) > index);
      ids.splice(before < 0 ? ids.length : before, 0, id);
    }
    saved.routeStops[route._key] = ids;
  }
  function directions(origin, destination, waypoints = []) {
    const p = new URLSearchParams({ api: "1", origin, destination, travelmode: "driving" });
    if (waypoints.length) p.set("waypoints", waypoints.join("|"));
    return "https://www.google.com/maps/dir/?" + p.toString();
  }
  function segments(points) {
    const list = points.filter(Boolean);
    if (!list.length) return [];
    const full = ["Tavronitis, Crete", ...list, "Tavronitis, Crete"];
    const result = [];
    // Mobile Maps URLs support at most three intermediate waypoints.
    for (let start = 0; start < full.length - 1; start += 4) {
      const end = Math.min(start + 4, full.length - 1);
      result.push({ url: directions(full[start], full[end], full.slice(start + 1, end)), from: full[start], to: full[end] });
    }
    return result;
  }
  function renderMapLinks(points, escape) {
    const links = segments(points);
    return links.map((link, i) => `<a class="button button--sea" href="${escape(link.url)}" target="_blank" rel="noopener noreferrer">${links.length === 1 ? "Открыть автопуть в Google Maps" : `Автопуть: часть ${i + 1} из ${links.length}`}</a>`).join("");
  }
  function editor(route, saved, escape) {
    const stops = selected(route, saved);
    const ids = stops.map((s) => s.id);
    return `<section class="detail-section route-editor" data-route-key="${escape(route._key)}"><h3>Ваши остановки</h3><p>${escape(route.routeConfig.note || "Снимите ненужные остановки и измените порядок. Изменения сохраняются только в вашем журнале.")}</p>
      <div class="route-options">${route.stopLinks.map((s) => `<label><input type="checkbox" data-route-stop="${escape(s.id)}" ${ids.includes(s.id) ? "checked" : ""}>${escape(s.name)}</label>`).join("")}</div>
      <ol class="chosen-stops">${stops.map((s, i) => `<li><button class="text-button" data-open-item="${escape(s.key)}">${escape(s.name)}</button><span class="reorder"><button type="button" data-route-move="${escape(s.id)}" data-delta="-1" aria-label="Выше: ${escape(s.name)}" ${i === 0 ? "disabled" : ""}>↑</button><button type="button" data-route-move="${escape(s.id)}" data-delta="1" aria-label="Ниже: ${escape(s.name)}" ${i === stops.length - 1 ? "disabled" : ""}>↓</button><a href="${escape(s.mapUrl)}" target="_blank" rel="noopener noreferrer">Карта ↗</a></span></li>`).join("")}</ol>
      ${!stops.length ? "<p>Выберите хотя бы одну остановку.</p>" : ""}
      <div class="detail-links">${route.routeConfig.separate ? "" : renderMapLinks(stops.map((s) => s.mapQuery), escape)}</div>
      <p class="muted">Карты показывают подъезд. Парковки, пешие и морские участки проверяйте в карточках. Время пересчитывается в Google Maps; здесь порядок меняете вы.</p>
    </section>`;
  }
  window.GuideRoutes = { prepare, cleanSelection, selected, toggle, mapQuery, directions, segments, renderMapLinks, editor };
})();
