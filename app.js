(function () {
  "use strict";

  const STORAGE_KEY = "western-crete-journal-v1";
  const STATUS_LABELS = TripState.labels;
  const CATEGORY_LABELS = {
    experience: "впечатление", beach: "пляж", hike: "поход", nature: "природа",
    history: "история", town: "город и деревня", culture: "культура"
  };
  const VIEW_COPY = {
    places: ["Атлас мест", "Что зовёт сегодня?"],
    food: ["Критский стол", "Где есть по-настоящему?"],
    events: ["Афиша отпуска", "Что происходит рядом?"],
    routes: ["Дни в пути", "Готовые маршруты"],
    plan: ["16–23 сентября", "Мой план поездки"]
  };

  const dom = {};
  const data = normalizeGuide(window.GUIDE_DATA || {});
  let saved = loadSavedState();
  let view = "places";
  let filters = { query: "", eventDate: "", category: "", priority: "", drive: "", difficulty: "", tag: "", hiddenGem: false, hideVisited: false, sort: "recommended" };
  let toastTimer;
  let currentDetail = null, pendingImport = null, detailPushed = false;

  document.addEventListener("DOMContentLoaded", init);

  function init() {
    ["myPlanCount", "planPanel", "driveField", "eventDateField", "eventDateFilter", "checklistDate", "importPreview", "totalCount", "plannedCount", "visitedCount", "placesTabCount", "foodTabCount", "eventsTabCount", "routesTabCount", "resultKicker", "catalogTitle", "resultCount", "searchInput", "sortSelect", "filterToggle", "filterPanel", "activeFilterCount", "categoryFilter", "priorityFilter", "driveFilter", "difficultyField", "difficultyLabel", "difficultyFilter", "tagFilter", "hiddenGemField", "hiddenGemFilter", "hideVisited", "resetFilters", "activeChips", "cardGrid", "emptyState", "emptyMessage", "emptyReset", "detailDialog", "detailContent", "closeDetail", "checklistDialog", "morningList", "openChecklist", "resetChecklist", "dataDialog", "openDataTools", "exportData", "importFile", "importStatus", "toast", "editionLabel", "guideIntro", "researchStamp"].forEach((id) => { dom[id] = document.getElementById(id); });

    GuidePlanner.init({ data, getSaved: () => saved, escapeHtml, safeUrl, persist, renderApp: render, showToast, setStatus, statusFor, openDetail, setView, refreshDetail });
    dom.eventDateFilter.innerHTML += TripState.dates.map((d) => `<option value="${d}">${escapeHtml(TripState.dateLabel(d))}</option>`).join("");
    applyMeta();
    fillFilterOptions();
    bindEvents();
    renderChecklist();
    const preparation = document.getElementById("preparationList");
    preparation.innerHTML = asArray(window.GUIDE_DATA.checklists?.beforeTrip).map((item) => `<li>${escapeHtml(item)}</li>`).join("");
    render();
    registerServiceWorker();
    openFromHash();
    window.addEventListener("popstate", openFromHash);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) renderChecklist(); });
  }

  function normalizeGuide(raw) {
    const normalizeItem = (item, type, index) => {
      const id = String(item.id || item.slug || `${type}-${index + 1}`);
      const driveValue = item.driveMinutes ?? item.driveTimeMinutes ?? item.logistics?.driveMinutes ?? item.travel?.minutes;
      const supplementalImages = window.GUIDE_MEDIA?.[`${type}:${id}`];
      const images = asArray(item.images?.length ? item.images : (item.image || supplementalImages)).map((image) => typeof image === "string" ? { src: image, alt: item.nameRu || item.name || item.title || "", credit: "", creditUrl: "" } : {
        src: image.src || image.url || image.path || "",
        alt: image.alt || item.nameRu || item.name || item.title || "",
        credit: [image.credit || image.author || image.attribution, image.label, image.license].filter(Boolean).join(" · "),
        creditUrl: image.creditUrl || image.sourceUrl || image.link || ""
      }).filter((image) => image.src);
      const rawSources = item.sources || item.links || [];
      const sources = asArray(rawSources).map((source) => typeof source === "string" ? { label: source, url: source } : { label: source.label || source.title || source.name || "Источник", url: source.url || source.href || "" }).filter((source) => source.url);
      const stopItems = asArray(item.stops || item.places || item.items).map((stop) => typeof stop === "string" ? stop : stop.name || stop.title || stop.label || "").filter(Boolean);
      const logistics = item.logistics || {};
      const bookingObject = item.booking && typeof item.booking === "object" ? item.booking : null;
      const logisticsFacts = [
        logistics.road && `Дорога: ${valueToText(logistics.road)}`,
        logistics.parking && `Парковка: ${valueToText(logistics.parking)}`,
        logistics.walk && `Пешком: ${valueToText(logistics.walk)}`,
        logistics.shade && `Тень: ${valueToText(logistics.shade)}`,
        logistics.facilities && `Удобства: ${valueToText(logistics.facilities)}`
      ].filter(Boolean);
      return {
        ...item,
        _type: type,
        _key: `${type}:${id}`,
        id,
        name: item.nameRu || item.name || item.title || "Без названия",
        nameEn: item.nameEn || item.englishName || item.subtitle || "",
        category: CATEGORY_LABELS[item.category] || item.category || item.type || (type === "food" ? "Таверна" : type === "routes" ? "Маршрут" : "Место"),
        priority: Number(item.priority || item.rank || 3),
        driveMinutes: numberOrNull(driveValue),
        distanceKm: numberOrNull(item.distanceKm ?? item.logistics?.distanceKm ?? item.travel?.distanceKm),
        difficulty: item.difficulty || item.effort || "",
        tags: [...asArray(item.tags || item.features), ...asArray(item.weatherFit)].map(String),
        hiddenGem: Number(item.hiddenGem ?? item.isHiddenGem ?? item.localFavorite) || 0,
        area: item.area || item.locationName || "",
        summary: item.summary || item.shortDescription || item.description || item.whyGo || "",
        description: item.description || item.details || item.summary || "",
        practical: [...asTextList(item.practical || item.tips || item.confirmed || logistics.notes), ...logisticsFacts],
        highlights: [...asTextList(item.highlights), ...asTextList(item.try).map((text) => `Попробовать: ${text}`)],
        warnings: [...asTextList(item.warnings || item.cautions || item.recheck || logistics.warnings), ...asTextList(item.verify).map((text) => `Перепроверить: ${text}`)],
        booking: bookingObject ? (bookingObject.details || bookingObject.note || (bookingObject.required ? "Требуется заранее" : "Не требуется")) : item.booking || item.reservation || item.advanceBooking || "",
        bookingRequired: bookingObject ? Boolean(bookingObject.required) : false,
        bookingUrl: bookingObject?.url || "",
        bookingLabel: item.bookingLabel || "",
        price: item.price || item.cost || item.priceLevel || "",
        hours: item.hours || item.openingHours || "",
        bestTime: item.bestTime || "",
        visitDuration: item.visitDuration || "",
        mapUrl: item.mapUrl || item.mapsUrl || item.googleMapsUrl || item.location?.mapUrl || makeMapUrl(item.coordinates || item.location),
        images,
        sources,
        stops: stopItems,
        duration: item.visitDuration || item.duration || item.totalTime || item.durationHours || "",
        dateStart: item.dateStart || item.startDate || "",
        dateEnd: item.dateEnd || item.endDate || item.dateStart || item.startDate || "",
        dateLabel: item.dateLabel || "",
        time: item.time || item.startTime || "",
        venue: item.venue || item.locationName || item.area || "",
        confirmation: item.confirmation || item.confidence || ""
      };
    };

    const places = asArray(raw.places).map((item, i) => normalizeItem(item, "places", i));
    const food = asArray(raw.food).map((item, i) => normalizeItem(item, "food", i));
    const events = asArray(raw.events).map((item, i) => normalizeItem(item, "events", i));
    const geoById = new Map([...places, ...food, ...events].map((item) => [item.id, item]));
    const routes = asArray(raw.routes).map((item, i) => normalizeItem(item, "routes", i));
    routes.forEach((route) => GuideRoutes.prepare(route, geoById));
    const checklistSource = Array.isArray(raw.checklists) ? raw.checklists : raw.checklists?.morning || raw.checklists?.items || [];
    const checklist = asArray(checklistSource).map((item, i) => typeof item === "string" ? { id: `check-${i + 1}`, label: item, detail: "", url: "" } : {
      id: String(item.id || `check-${i + 1}`),
      label: item.label || item.title || item.name || "Проверить",
      detail: item.detail || item.description || item.note || "",
      url: item.url || item.link || ""
    });
    return { meta: raw.meta || {}, places, food, events, routes, checklist };
  }

  function asArray(value) { return value == null ? [] : Array.isArray(value) ? value : [value]; }
  function asTextList(value) { return asArray(value).map((v) => typeof v === "string" ? v : v.text || v.label || v.description || "").filter(Boolean); }
  function valueToText(value) { return typeof value === "string" || typeof value === "number" ? String(value) : Array.isArray(value) ? value.map(valueToText).filter(Boolean).join(", ") : asTextList(value).join(", "); }
  function numberOrNull(value) { const found = String(value ?? "").match(/\d+(?:[.,]\d+)?/); return found ? Number(found[0].replace(",", ".")) : null; }
  function makeMapUrl(location) {
    if (!location) return "";
    const lat = location.lat ?? location.latitude;
    const lng = location.lng ?? location.lon ?? location.longitude;
    return lat != null && lng != null ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lat},${lng}`)}` : "";
  }

  function loadSavedState() {
    try { return TripState.sanitize(JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}"), data); }
    catch (_) { return TripState.sanitize({}, data); }
  }
  function sanitizeSavedState(input) { return TripState.sanitize(input, data); }

  function persist() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(saved)); return true; } catch (_) { showToast("Не удалось сохранить: изменение останется только до закрытия страницы. Скачайте журнал."); return false; }
  }

  function applyMeta() {
    const meta = data.meta;
    if (meta.title) document.title = meta.title;
    const researchDate = meta.researchedAt || meta.updated;
    if (meta.edition || researchDate) dom.editionLabel.textContent = [meta.edition || "Личная экспедиция", researchDate && `проверено ${researchDate}`].filter(Boolean).join(" · ");
    if (meta.intro || meta.description || meta.subtitle) dom.guideIntro.textContent = meta.intro || meta.description || meta.subtitle;
    if (meta.disclaimer || researchDate) dom.researchStamp.textContent = meta.disclaimer || `Исследование обновлено: ${researchDate}. Часы, ветер и дороги всё равно стоит проверить перед выездом.`;
    dom.placesTabCount.textContent = data.places.length;
    dom.foodTabCount.textContent = data.food.length;
    dom.eventsTabCount.textContent = data.events.length;
    dom.routesTabCount.textContent = data.routes.length;
  }

  function fillFilterOptions() {
    if (view === "plan") return;
    const items = data[view];
    dom.driveField.hidden = view === "routes";
    dom.sortSelect.querySelector('[value="nearby"]').disabled = view === "routes";
    dom.sortSelect.querySelector('[value="recommended"]').textContent = view === "events" ? "По дате и времени" : "Сначала рекомендуемые";
    if (view === "routes") { filters.drive = ""; dom.driveFilter.value = ""; if (filters.sort === "nearby") { filters.sort = "recommended"; dom.sortSelect.value = "recommended"; } }
    const categories = unique(items.map((item) => item.category));
    const difficulties = unique(items.map((item) => view === "events" ? eventConfirmationLabel(item.confirmation) : item.difficulty));
    const tags = unique(items.flatMap((item) => item.tags));
    filters.category = categories.includes(filters.category) ? filters.category : "";
    filters.difficulty = difficulties.includes(filters.difficulty) ? filters.difficulty : "";
    filters.tag = tags.includes(filters.tag) ? filters.tag : "";
    fillSelect(dom.categoryFilter, categories, "Все категории");
    fillSelect(dom.difficultyFilter, difficulties, "Любая");
    fillSelect(dom.tagFilter, tags, "Любой");
    dom.categoryFilter.value = filters.category;
    dom.difficultyFilter.value = filters.difficulty;
    dom.tagFilter.value = filters.tag;
    dom.difficultyField.hidden = difficulties.length === 0;
    dom.difficultyLabel.textContent = view === "events" ? "Статус афиши" : "Сложность";
    dom.hiddenGemField.hidden = view === "events";
    if (view === "events" && filters.hiddenGem) {
      filters.hiddenGem = false;
      dom.hiddenGemFilter.checked = false;
    }
  }

  function unique(values) { return [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b, "ru")); }
  function fillSelect(select, values, firstLabel) {
    select.innerHTML = `<option value="">${escapeHtml(firstLabel)}</option>` + values.map((value) => `<option value="${escapeAttr(value)}">${escapeHtml(value)}</option>`).join("");
  }

  function bindEvents() {
    document.querySelectorAll(".section-tab").forEach((button) => button.addEventListener("click", () => setView(button.dataset.view)));
    dom.eventDateFilter.addEventListener("change", () => { filters.eventDate = dom.eventDateFilter.value; render(); });
    dom.detailContent.addEventListener("change", (event) => {
      if (event.target.matches("[data-plan-date]")) GuidePlanner.changeDate(event.target);
      if (event.target.matches("[data-route-stop]") && currentDetail) {
        GuideRoutes.toggle(currentDetail, saved, event.target.dataset.routeStop, event.target.checked);
        persist(); render(); refreshDetail();
      }
    });
    dom.detailDialog.addEventListener("close", () => {
      currentDetail = null;
      if (location.hash.startsWith("#item=")) {
        if (detailPushed) { detailPushed = false; history.back(); }
        else history.replaceState(null, "", location.pathname + location.search);
      }
    });
    document.getElementById("downloadOffline").addEventListener("click", GuideOffline.download);
    document.getElementById("mergeImport").addEventListener("click", () => applyImport(false));
    document.getElementById("replaceImport").addEventListener("click", () => applyImport(true));
    document.getElementById("cancelImport").addEventListener("click", () => { pendingImport = null; dom.importPreview.hidden = true; dom.importStatus.textContent = "Импорт отменён."; });
    document.getElementById("downloadBackup").addEventListener("click", () => {
      try { const backup = JSON.parse(localStorage.getItem(STORAGE_KEY + "-before-import")); if (backup) downloadState(backup, "backup"); } catch (_) { showToast("Копия недоступна"); }
    });
    try { document.getElementById("downloadBackup").hidden = !localStorage.getItem(STORAGE_KEY + "-before-import"); } catch (_) {}
    dom.searchInput.addEventListener("input", () => { filters.query = dom.searchInput.value.trim(); render(); });
    dom.sortSelect.addEventListener("change", () => { filters.sort = dom.sortSelect.value; render(); });
    [[dom.categoryFilter, "category"], [dom.priorityFilter, "priority"], [dom.driveFilter, "drive"], [dom.difficultyFilter, "difficulty"], [dom.tagFilter, "tag"]].forEach(([element, key]) => element.addEventListener("change", () => { filters[key] = element.value; render(); }));
    [[dom.hiddenGemFilter, "hiddenGem"], [dom.hideVisited, "hideVisited"]].forEach(([element, key]) => element.addEventListener("change", () => { filters[key] = element.checked; render(); }));
    dom.filterToggle.addEventListener("click", () => { const open = dom.filterPanel.hidden; dom.filterPanel.hidden = !open; dom.filterToggle.setAttribute("aria-expanded", String(open)); });
    dom.resetFilters.addEventListener("click", resetFilters);
    dom.emptyReset.addEventListener("click", resetFilters);
    dom.activeChips.addEventListener("click", (event) => { const button = event.target.closest("button[data-clear]"); if (button) clearFilter(button.dataset.clear); });
    dom.cardGrid.addEventListener("click", handleCardClick);
    dom.cardGrid.addEventListener("error", handleImageError, true);
    dom.closeDetail.addEventListener("click", () => dom.detailDialog.close());
    dom.detailContent.addEventListener("click", handleDetailClick);
    dom.detailContent.addEventListener("input", (event) => { if (event.target.matches("[data-note-for]")) { saved.notes[event.target.dataset.noteFor] = event.target.value; persist(); } });
    dom.detailContent.addEventListener("error", handleImageError, true);
    dom.openChecklist.addEventListener("click", () => { renderChecklist(); dom.checklistDialog.showModal(); });
    dom.openDataTools.addEventListener("click", () => dom.dataDialog.showModal());
    document.querySelectorAll("[data-close-dialog]").forEach((button) => button.addEventListener("click", () => button.closest("dialog").close()));
    [dom.detailDialog, dom.checklistDialog, dom.dataDialog].forEach((dialog) => dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); }));
    dom.morningList.addEventListener("change", (event) => { if (event.target.matches("input[data-check-id]")) { TripState.refreshChecklist(saved); saved.checklist[event.target.dataset.checkId] = event.target.checked; persist(); } });
    dom.resetChecklist.addEventListener("click", () => { saved.checklist = {}; persist(); renderChecklist(); });
    dom.exportData.addEventListener("click", exportState);
    dom.importFile.addEventListener("change", importState);
  }

  function render() {
    const isPlan = view === "plan";
    dom.planPanel.hidden = !isPlan;
    document.querySelector(".toolbar").hidden = isPlan;
    dom.filterPanel.hidden = isPlan || dom.filterToggle.getAttribute("aria-expanded") !== "true";
    dom.eventDateField.hidden = view !== "events";
    dom.activeChips.hidden = isPlan;
    const copy = VIEW_COPY[view];
    dom.resultKicker.textContent = copy[0];
    dom.catalogTitle.textContent = copy[1];
    if (isPlan) { dom.cardGrid.hidden = true; dom.emptyState.hidden = true; renderStats(); GuidePlanner.render(); return; }
    const items = filteredItems();
    dom.cardGrid.innerHTML = items.map(renderCard).join("");
    dom.resultCount.textContent = plural(items.length, ["вариант", "варианта", "вариантов"]);
    dom.emptyState.hidden = items.length > 0;
    dom.cardGrid.hidden = items.length === 0;
    dom.emptyMessage.textContent = !window.GUIDE_DATA ? "Файл исследования ещё не подключён. Интерфейс готов и заполнится из data/guide-data.js." : "Измените поиск или снимите часть фильтров.";
    renderStats();
    renderFilterState();
  }

  function filteredItems() {
    const query = normalizeSearch(filters.query);
    return [...data[view]].filter((item) => {
      const haystack = normalizeSearch([item.name, item.nameEn, item.area, item.venue, item.dateLabel, item.time, item.category, item.summary, item.description, item.difficulty, item.highlights.join(" "), item.tags.join(" "), item.stops.join(" ")].join(" "));
      return (!query || haystack.includes(query))
        && (view !== "events" || !filters.eventDate || TripState.allowedDates(item).includes(filters.eventDate))
        && (!filters.category || item.category === filters.category)
        && (!filters.priority || item.priority === Number(filters.priority))
        && (!filters.drive || (item.driveMinutes != null && item.driveMinutes <= Number(filters.drive)))
        && (!filters.difficulty || (view === "events" ? eventConfirmationLabel(item.confirmation) : item.difficulty) === filters.difficulty)
        && (!filters.tag || item.tags.includes(filters.tag))
        && (!filters.hiddenGem || item.hiddenGem >= 2)
        && (!filters.hideVisited || statusFor(item) !== "visited");
    }).sort(sortItems);
  }

  function sortItems(a, b) {
    if (filters.sort === "nearby") return (a.driveMinutes ?? 9999) - (b.driveMinutes ?? 9999) || a.priority - b.priority;
    if (filters.sort === "name") return a.name.localeCompare(b.name, "ru");
    if (filters.sort === "unvisited") return Number(statusFor(a) === "visited") - Number(statusFor(b) === "visited") || a.priority - b.priority;
    if (view === "events") return String(a.dateStart).localeCompare(String(b.dateStart)) || eventStartMinutes(a) - eventStartMinutes(b) || a.priority - b.priority;
    return a.priority - b.priority || Number(b.hiddenGem) - Number(a.hiddenGem) || (a.driveMinutes ?? 9999) - (b.driveMinutes ?? 9999);
  }

  function renderCard(item, index) {
    const status = statusFor(item);
    const selectedStops = item._type === "routes" ? GuideRoutes.selected(item, saved) : [];
    const maps = item._type === "routes" && !item.routeConfig.separate ? GuideRoutes.segments(selectedStops.map((stop) => stop.mapQuery)) : [];
    const cardMap = item._type === "routes" ? (maps.length === 1 ? maps[0].url : "") : GuidePlanner.mapForDate(item, saved.plans[item._key]?.date);
    const media = item._type === "events" && !item.images.length ? renderEventPoster(item) : item._type === "routes" && !item.images.length ? `<div class="route-map" aria-hidden="true"><span>${escapeHtml(String(selectedStops.length || "→"))}</span></div>` : renderImage(item.images[0], item.name);
    const facts = item._type === "events" ? [item.dateLabel, item.time, item.venue, item.driveMinutes != null ? `${formatMinutes(item.driveMinutes)} от дома` : ""].filter(Boolean) : [item.category, item.area, item.driveMinutes != null ? `${formatMinutes(item.driveMinutes)} от дома` : "", item.difficulty].filter(Boolean);
    return `<article class="journal-card ${item._type === "routes" ? "route-card" : ""} ${item._type === "events" ? "event-card" : ""} ${status === "visited" ? "is-visited" : ""}" style="--i:${index}" data-key="${escapeAttr(item._key)}">
      <div class="card-media">${media}${item.priority === 1 ? `<span class="card-badge">выбор редакции</span>` : ""}${item.hiddenGem >= 2 ? `<span class="card-badge card-badge--gem">тихая находка</span>` : ""}${item._type === "events" ? `<span class="card-badge card-badge--event-state card-badge--${escapeAttr(item.confirmation)}">${escapeHtml(eventConfirmationLabel(item.confirmation))}</span>` : ""}</div>
      <div class="card-body">
        <div class="card-overline">${facts.map((fact) => `<span>${escapeHtml(fact)}</span>`).join("")}</div>
        <h3>${escapeHtml(item.name)}${item.nameEn ? `<span>${escapeHtml(item.nameEn)}</span>` : ""}</h3>
        ${item.summary ? `<p class="card-summary">${escapeHtml(item.summary)}</p>` : ""}
        ${item._type === "routes" ? `<p class="route-duration">${escapeHtml(item.duration)} · ориентир</p><ol class="stop-list">${selectedStops.map((stop) => `<li><button class="text-button" data-open-item="${escapeAttr(stop.key)}">${escapeHtml(stop.name)}</button></li>`).join("")}</ol>` : ""}
        ${saved.plans[item._key] ? `<p class="scheduled-date">В плане: ${escapeHtml(TripState.dateLabel(saved.plans[item._key].date))}</p>` : ""}
        ${item.tags.length ? `<div class="card-tags">${item.tags.slice(0, 3).map((tag) => `<span>${escapeHtml(tag)}</span>`).join("")}</div>` : ""}
        <div class="card-actions"><button class="status-button" type="button" data-action="cycle-status" data-status="${escapeAttr(status)}" aria-label="Статус: ${escapeAttr(STATUS_LABELS[status])}. Изменить">${escapeHtml(STATUS_LABELS[status])}</button>${safeUrl(cardMap) ? `<a class="map-button" href="${escapeAttr(safeUrl(cardMap))}" target="_blank" rel="noopener noreferrer">${item._type === "routes" ? "Автопуть" : "Карта"} ↗</a>` : ""}<button class="details-button" type="button" data-action="details" aria-label="Подробнее о ${escapeAttr(item.name)}">${item._type === "routes" ? "Настроить →" : "Подробнее →"}</button></div>
      </div>
    </article>`;
  }

  function renderEventPoster(item) {
    const parsed = item.dateStart ? new Date(`${item.dateStart}T12:00:00`) : null;
    const day = parsed && !Number.isNaN(parsed.getTime()) ? new Intl.DateTimeFormat("ru-RU", { day: "2-digit" }).format(parsed) : "•";
    const month = parsed && !Number.isNaN(parsed.getTime()) ? new Intl.DateTimeFormat("ru-RU", { month: "short" }).format(parsed).replace(".", "") : "событие";
    return `<div class="event-poster" aria-hidden="true"><span>${escapeHtml(day)}</span><small>${escapeHtml(month)}</small><em>${escapeHtml(item.time || "афиша")}</em></div>`;
  }

  function eventConfirmationLabel(value) {
    return ({ confirmed: "подтверждено", "details-pending": "детали ожидаются", recheck: "перепроверить" })[value] || "проверить";
  }

  function eventStartMinutes(item) {
    const match = String(item.time || "").match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
    if (match) return Number(match[1]) * 60 + Number(match[2]);
    if (/утром/i.test(item.time || "")) return 8 * 60;
    if (/днём/i.test(item.time || "")) return 13 * 60;
    if (/вечером/i.test(item.time || "")) return 19 * 60;
    return 24 * 60;
  }

  function renderImage(image, name) {
    if (!image) return `<div class="image-fallback" aria-hidden="true">∿</div>`;
    const credit = image.credit ? (safeUrl(image.creditUrl) ? `<a class="image-credit" href="${escapeAttr(safeUrl(image.creditUrl))}" target="_blank" rel="noopener noreferrer">Фото: ${escapeHtml(image.credit)}</a>` : `<span class="image-credit">Фото: ${escapeHtml(image.credit)}</span>`) : "";
    return `<img src="${escapeAttr(image.src)}" alt="${escapeAttr(image.alt || name)}" loading="lazy" decoding="async">${credit}`;
  }

  function handleImageError(event) {
    if (event.target.tagName !== "IMG") return;
    const fallback = document.createElement("div");
    fallback.className = "image-fallback";
    fallback.setAttribute("aria-hidden", "true");
    fallback.textContent = "∿";
    event.target.replaceWith(fallback);
  }

  function handleCardClick(event) {
    const open = event.target.closest("[data-open-item]");
    if (open) { openDetail(findItem(open.dataset.openItem)); return; }
    const card = event.target.closest("[data-key]");
    if (!card) return;
    const item = findItem(card.dataset.key);
    if (!item) return;
    if (event.target.closest('[data-action="cycle-status"]')) {
      if (statusFor(item) === "none") setStatus(item, "wishlist");
      else openDetail(item);
    } else if (event.target.closest('[data-action="details"]')) openDetail(item);
  }

  function openDetail(item, push = true) {
    if (!item) return;
    currentDetail = item;
    if (push) {
      const hash = "#item=" + encodeURIComponent(item._key);
      if (location.hash !== hash) {
        if (dom.detailDialog.open) history.replaceState(null, "", hash);
        else { history.pushState(null, "", hash); detailPushed = true; }
      }
    }
    const status = statusFor(item);
    const image = item.images[0];
    const advanceUrl = safeUrl(item.bookingUrl);
    const detailMap = GuidePlanner.mapForDate(item, saved.plans[item._key]?.date);
    const list = (values) => values.length ? `<ul>${values.map((value) => `<li>${escapeHtml(value)}</li>`).join("")}</ul>` : "";
    const detailFacts = item._type === "events" ? [
      { value: item.dateLabel || "—", label: "дата" },
      { value: item.time || "уточнить", label: "время" },
      { value: item.price || "уточнить", label: "вход" }
    ] : [
      { value: item.driveMinutes != null ? formatMinutes(item.driveMinutes) : "—", label: "на машине" },
      { value: item.distanceKm != null ? `${item.distanceKm} км` : item.duration || "—", label: item.distanceKm != null ? "от Тавронитиса" : "продолжительность" },
      { value: item.difficulty || item.price || `приоритет ${item.priority}`, label: item.difficulty ? "сложность" : item.price ? "цена" : "оценка" }
    ];
    dom.detailContent.innerHTML = `
      <div class="detail-hero card-media">${item._type === "events" && !image ? renderEventPoster(item) : renderImage(image, item.name)}</div>
      <div class="detail-copy">
        <p class="eyebrow">${escapeHtml(item.category)}${item.hiddenGem >= 2 ? " · тихая находка" : ""}</p>
        <h2 id="detailTitle">${escapeHtml(item.name)}${item.nameEn ? `<small>${escapeHtml(item.nameEn)}</small>` : ""}</h2>
        ${item.summary ? `<p class="detail-lead">${escapeHtml(item.summary)}</p>` : ""}
        <div class="detail-facts">${detailFacts.map((fact) => `<div><strong>${escapeHtml(fact.value)}</strong><span>${escapeHtml(fact.label)}</span></div>`).join("")}</div>
        <section class="detail-section plan-assignment"><h3>Добавить в мой план</h3>${GuidePlanner.dateControl(item)}<p class="muted">Дата — ваш выбор, не бронь. Часы работы и доступность нужно подтвердить.</p></section>
        <p class="verification-stamp">${escapeHtml(item.lastVerified ? "Проверка карточки: " + item.lastVerified : "Общее исследование: " + data.meta.researchedAt)}. Это не оперативный статус.</p>
        ${item._type !== "routes" ? `<div class="detail-links quick-links">${safeUrl(detailMap) ? `<a class="button button--sea" href="${escapeAttr(safeUrl(detailMap))}" target="_blank" rel="noopener noreferrer">${item.dateMaps ? (saved.plans[item._key] ? "Карта на выбранный день" : "Карта: субботний рынок") : "Открыть Google Maps"}</a>` : ""}${advanceUrl ? `<a class="button button--outline" href="${escapeAttr(advanceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.bookingLabel || "Оператор / бронирование")}</a>` : ""}</div>` : ""}
        ${item.images.length > 1 ? `<div class="detail-gallery">${item.images.slice(1).map((galleryImage) => `<figure>${renderImage(galleryImage, item.name)}</figure>`).join("")}</div>` : ""}
        ${item.description && item.description !== item.summary ? `<section class="detail-section"><h3>Зачем ехать</h3><p>${escapeHtml(item.description)}</p></section>` : ""}
        ${item.highlights.length ? `<section class="detail-section"><h3>Что здесь особенно хорошо</h3>${list(item.highlights)}</section>` : ""}
        ${item._type === "routes" ? GuideRoutes.editor(item, saved, escapeAttr) : ""}
        ${item.practical.length || item.hours || item.price || item.booking || item.bestTime || item.visitDuration || item.venue ? `<section class="detail-section"><h3>Практика</h3>${list([item._type === "events" && `Статус афиши: ${eventConfirmationLabel(item.confirmation)}`, item.venue && `Место: ${item.venue}`, item.hours && `Часы: ${item.hours}`, item.price && `Цена: ${item.price}`, item.bestTime && `Лучшее время: ${item.bestTime}`, item.visitDuration && `На месте: ${item.visitDuration}`, item.booking && `${item.bookingRequired ? "Нужно заранее" : "Бронирование"}: ${item.booking}`, ...item.practical].filter(Boolean))}</section>` : ""}
        ${item.warnings.length ? `<section class="detail-section warning-box"><h3>Обратите внимание</h3>${list(item.warnings)}</section>` : ""}
        ${item.sources.length ? `<section class="detail-section"><h3>Проверенные источники</h3><div class="source-list">${item.sources.map((source) => `<a href="${escapeAttr(safeUrl(source.url))}" target="_blank" rel="noopener noreferrer">${escapeHtml(source.label)} ↗</a>`).join("")}</div></section>` : ""}
        <section class="detail-section"><h3>Моя отметка</h3><div class="status-picker">${Object.entries(STATUS_LABELS).map(([key, label]) => `<button type="button" data-set-status="${key}" data-key="${escapeAttr(item._key)}" aria-pressed="${status === key}">${key === "none" ? "Снять отметку" : label}</button>`).join("")}</div>
          <label class="note-label">Личная заметка<textarea data-note-for="${escapeAttr(item._key)}" placeholder="Что запомнить, заказать или взять с собой…">${escapeHtml(saved.notes[item._key] || "")}</textarea></label>
        </section>
        <button class="text-button" type="button" data-copy-link>Скопировать ссылку на карточку</button>
      </div>`;
    if (!dom.detailDialog.open) dom.detailDialog.showModal();
  }

  function handleDetailClick(event) {
    const link = event.target.closest("[data-open-item]");
    if (link) { openDetail(findItem(link.dataset.openItem)); dom.detailDialog.scrollTop = 0; return; }
    const move = event.target.closest("[data-route-move]");
    if (move && currentDetail?._type === "routes") {
      const ids = GuideRoutes.selected(currentDetail, saved).map((s) => s.id), index = ids.indexOf(move.dataset.routeMove), to = index + Number(move.dataset.delta);
      if (to >= 0 && to < ids.length) { [ids[index], ids[to]] = [ids[to], ids[index]]; saved.routeStops[currentDetail._key] = ids; persist(); render(); refreshDetail(); }
      return;
    }
    if (event.target.closest("[data-copy-link]")) {
      navigator.clipboard?.writeText(location.href).then(() => showToast("Ссылка скопирована; личные заметки в неё не входят")).catch(() => showToast("Скопируйте адрес из строки браузера"));
      return;
    }
    const button = event.target.closest("[data-set-status]");
    if (!button) return;
    const item = findItem(button.dataset.key);
    if (!item) return;
    setStatus(item, button.dataset.setStatus);
    refreshDetail();
  }

  function statusFor(item) {
    const status = saved.statuses[item._key];
    return Object.hasOwn(STATUS_LABELS, status) ? status : "none";
  }
  function setStatus(item, status) {
    if (!item || !Object.hasOwn(STATUS_LABELS, status)) return;
    if (status === "none") delete saved.statuses[item._key]; else saved.statuses[item._key] = status;
    if (status === "none" || status === "wishlist") delete saved.plans[item._key];
    if (persist()) showToast(`${item.name}: ${status === "none" ? "отметка снята, заметка сохранена" : STATUS_LABELS[status].toLowerCase()}`);
    render();
  }

  function allItems() { return [...data.places, ...data.food, ...data.events, ...data.routes]; }
  function findItem(key) { return allItems().find((item) => item._key === key); }

  function renderStats() {
    const all = allItems();
    dom.myPlanCount.textContent = all.filter((item) => ["wishlist", "planned"].includes(statusFor(item))).length;
    dom.totalCount.textContent = all.length;
    dom.plannedCount.textContent = all.filter((item) => statusFor(item) === "planned").length;
    dom.visitedCount.textContent = all.filter((item) => statusFor(item) === "visited").length;
  }

  function renderFilterState() {
    const active = [];
    if (view === "events" && filters.eventDate) active.push(["eventDate", TripState.dateLabel(filters.eventDate)]);
    if (filters.query) active.push(["query", `Поиск: ${filters.query}`]);
    if (filters.category) active.push(["category", filters.category]);
    if (filters.priority) active.push(["priority", `Приоритет ${filters.priority}`]);
    if (filters.drive) active.push(["drive", `До ${filters.drive} мин`]);
    if (filters.difficulty) active.push(["difficulty", filters.difficulty]);
    if (filters.tag) active.push(["tag", filters.tag]);
    if (filters.hiddenGem) active.push(["hiddenGem", "Тихие находки"]);
    if (filters.hideVisited) active.push(["hideVisited", "Без посещённых"]);
    dom.activeChips.innerHTML = active.map(([key, label]) => `<span class="chip">${escapeHtml(label)}<button type="button" data-clear="${key}" aria-label="Убрать фильтр ${escapeAttr(label)}">×</button></span>`).join("");
    dom.activeFilterCount.hidden = active.length === 0;
    dom.activeFilterCount.textContent = active.length;
  }

  function clearFilter(key) {
    if (key === "eventDate") { filters.eventDate = ""; dom.eventDateFilter.value = ""; }
    else if (key === "query") { filters.query = ""; dom.searchInput.value = ""; }
    else if (["hiddenGem", "hideVisited"].includes(key)) { filters[key] = false; dom[key === "hiddenGem" ? "hiddenGemFilter" : "hideVisited"].checked = false; }
    else { filters[key] = ""; const map = { category: "categoryFilter", priority: "priorityFilter", drive: "driveFilter", difficulty: "difficultyFilter", tag: "tagFilter" }; dom[map[key]].value = ""; }
    render();
  }

  function resetFilters() {
    filters = { query: "", eventDate: "", category: "", priority: "", drive: "", difficulty: "", tag: "", hiddenGem: false, hideVisited: false, sort: "recommended" };
    dom.eventDateFilter.value = "";
    dom.searchInput.value = "";
    dom.sortSelect.value = "recommended";
    [dom.categoryFilter, dom.priorityFilter, dom.driveFilter, dom.difficultyFilter, dom.tagFilter].forEach((select) => { select.value = ""; });
    [dom.hiddenGemFilter, dom.hideVisited].forEach((checkbox) => { checkbox.checked = false; });
    render();
  }

  function renderChecklist() {
    TripState.refreshChecklist(saved);
    dom.checklistDate.textContent = "Сегодня: " + TripState.dateLabel(TripState.today());
    if (!data.checklist.length) {
      dom.morningList.innerHTML = `<p>Пункты появятся из раздела <code>checklists</code> файла исследования.</p>`;
      return;
    }
    dom.morningList.innerHTML = data.checklist.map((item) => `<div class="check-item"><input id="check-${escapeAttr(item.id)}" data-check-id="${escapeAttr(item.id)}" type="checkbox" ${saved.checklist[item.id] ? "checked" : ""}><label for="check-${escapeAttr(item.id)}">${escapeHtml(item.label)}${item.detail ? `<small>${escapeHtml(item.detail)}</small>` : ""}</label>${safeUrl(item.url) ? `<a href="${escapeAttr(safeUrl(item.url))}" target="_blank" rel="noopener noreferrer">открыть ↗</a>` : ""}</div>`).join("");
  }

  function downloadState(state, suffix = "") {
    const payload = { app: "western-crete-journal", exportedAt: new Date().toISOString(), version: 2, data: state };
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url; link.download = `western-crete-journal-${TripState.today()}${suffix ? "-" + suffix : ""}.json`;
    link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function exportState() { downloadState(saved); }
  async function importState(event) {
    const file = event.target.files?.[0]; if (!file) return;
    pendingImport = null; dom.importPreview.hidden = true;
    try {
      if (file.size > 2 * 1024 * 1024) throw new Error("too-large");
      const parsed = JSON.parse(await file.text()), incoming = parsed.data || parsed;
      if (parsed.app && parsed.app !== "western-crete-journal") throw new Error("invalid");
      if (Number(parsed.version || 1) > 2 || Number(incoming.version || 1) > 2) throw new Error("new-version");
      if (!incoming || typeof incoming !== "object" || Array.isArray(incoming) || !incoming.statuses || typeof incoming.statuses !== "object" || Array.isArray(incoming.statuses)) throw new Error("invalid");
      pendingImport = sanitizeSavedState(incoming);
      dom.importStatus.textContent = `В файле: ${Object.keys(pendingImport.statuses).length} отметок, ${Object.keys(pendingImport.notes).length} заметок, ${Object.keys(pendingImport.plans).length} дат. Выберите действие.`;
      dom.importPreview.hidden = false;
    } catch (error) {
      dom.importStatus.textContent = error.message === "too-large" ? "Максимальный размер файла — 2 МБ." : error.message === "new-version" ? "Этот журнал из более новой версии. Обновите сайт перед импортом." : "Не удалось прочитать файл. Нужен журнал, экспортированный с этого сайта.";
    } finally { event.target.value = ""; }
  }
  function applyImport(replace) {
    if (!pendingImport) return;
    const next = replace ? pendingImport : TripState.merge(saved, pendingImport, data);
    try {
      localStorage.setItem(STORAGE_KEY + "-before-import", JSON.stringify(saved));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch (_) { dom.importStatus.textContent = "Не удалось сохранить резервную копию и новый журнал. Текущий журнал не изменён."; return; }
    saved = next; pendingImport = null; dom.importPreview.hidden = true;
    document.getElementById("downloadBackup").hidden = false;
    render(); renderChecklist();
    dom.importStatus.textContent = replace ? "Журнал восстановлен. Копия предыдущего журнала доступна ниже." : "Журналы объединены. Ваши текущие записи сохранены при совпадении.";
  }
  function setView(next) {
    if (!VIEW_COPY[next]) return;
    view = next;
    document.querySelectorAll(".section-tab").forEach((tab) => {
      const active = tab.dataset.view === view;
      tab.classList.toggle("is-active", active);
      if (active) tab.setAttribute("aria-current", "page"); else tab.removeAttribute("aria-current");
    });
    fillFilterOptions(); render();
    if (window.scrollY > document.getElementById("catalog").offsetTop) document.getElementById("catalog").scrollIntoView({ block: "start", behavior: "instant" });
  }
  function refreshDetail() {
    if (!currentDetail || !dom.detailDialog.open) return;
    const scroll = dom.detailDialog.scrollTop;
    const focused = document.activeElement;
    const focusAttr = ["data-plan-date", "data-route-stop", "data-route-move"].find((a) => focused?.hasAttribute(a));
    const focusValue = focusAttr ? focused.getAttribute(focusAttr) : "";
    const delta = focused?.getAttribute("data-delta");
    openDetail(currentDetail, false);
    dom.detailDialog.scrollTop = scroll;
    if (focusAttr) dom.detailContent.querySelector(`[${focusAttr}="${CSS.escape(focusValue)}"]${delta ? `[data-delta="${delta}"]` : ""}`)?.focus({ preventScroll: true });
  }
  function openFromHash() {
    if (location.hash.startsWith("#item=")) {
      try { const item = findItem(decodeURIComponent(location.hash.slice(6))); if (item) { openDetail(item, false); return; } } catch (_) {}
    }
    detailPushed = false;
    if (dom.detailDialog.open) dom.detailDialog.close();
  }

  function showToast(message) {
    clearTimeout(toastTimer);
    dom.toast.textContent = message;
    dom.toast.classList.add("is-visible");
    toastTimer = setTimeout(() => dom.toast.classList.remove("is-visible"), 2400);
  }

  function formatMinutes(minutes) {
    if (minutes < 60) return `${minutes} мин`;
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    return rest ? `${hours} ч ${rest} мин` : `${hours} ч`;
  }

  function plural(number, forms) {
    const mod10 = number % 10, mod100 = number % 100;
    const form = mod10 === 1 && mod100 !== 11 ? forms[0] : mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14) ? forms[1] : forms[2];
    return `${number} ${form}`;
  }

  function normalizeSearch(value) { return String(value || "").toLocaleLowerCase("ru").normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }
  function escapeHtml(value) { return String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[char])); }
  function escapeAttr(value) { return escapeHtml(value).replace(/`/g, "&#096;"); }
  function safeUrl(value) {
    if (!value) return "";
    try { const url = new URL(value, window.location.href); return ["http:", "https:"].includes(url.protocol) ? url.href : ""; } catch (_) { return ""; }
  }

  function registerServiceWorker() {
    if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
})();
