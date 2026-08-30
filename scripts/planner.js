(function () {
  "use strict";
  let ctx, dayFilter = "", statusFilter = "active";
  const all = () => [...ctx.data.places, ...ctx.data.food, ...ctx.data.events, ...ctx.data.routes];
  const e = (text) => ctx.escapeHtml(text);
  function dateControl(item) {
    const date = ctx.getSaved().plans[item._key]?.date || "";
    return `<label class="plan-date">Дата посещения<select data-plan-date="${e(item._key)}" aria-label="Дата: ${e(item.name)}"><option value="">Без даты</option>${TripState.allowedDates(item).map((d) => `<option value="${d}" ${d === date ? "selected" : ""}>${e(TripState.dateLabel(d))}</option>`).join("")}</select></label>`;
  }
  function init(context) {
    ctx = context;
    document.getElementById("planPanel").addEventListener("change", (event) => {
      if (event.target.id === "planDayFilter") { dayFilter = event.target.value; render(); }
      if (event.target.id === "planStatusFilter") { statusFilter = event.target.value; render(); }
      if (event.target.matches("[data-plan-date]")) changeDate(event.target);
    });
    document.getElementById("planPanel").addEventListener("click", (event) => {
      const button = event.target.closest("button");
      if (!button) return;
      if (button.dataset.openItem) ctx.openDetail(all().find((i) => i._key === button.dataset.openItem));
      if (button.dataset.planMove) move(button.dataset.planMove, Number(button.dataset.delta));
      if (button.dataset.planStatus) ctx.setStatus(all().find((i) => i._key === button.dataset.key), button.dataset.planStatus);
      if (button.id === "planToday") { dayFilter = TripState.dates.includes(TripState.today()) ? TripState.today() : TripState.START; render(); }
      if (button.id === "planBrowse") ctx.setView("places");
    });
  }
  function changeDate(select) {
    const item = all().find((i) => i._key === select.dataset.planDate);
    if (!item || !TripState.assign(ctx.getSaved(), item, select.value)) return;
    const persisted = ctx.persist(); ctx.renderApp();
    if (persisted) ctx.showToast(select.value ? `Запланировано: ${TripState.dateLabel(select.value)}` : "Дата снята; отметка сохранена");
    ctx.refreshDetail?.();
  }
  function move(key, delta) {
    const saved = ctx.getSaved(), plan = saved.plans[key];
    if (!plan) return;
    const items = all().filter((i) => saved.plans[i._key]?.date === plan.date && visible(i)).sort((a, b) => saved.plans[a._key].order - saved.plans[b._key].order);
    const index = items.findIndex((i) => i._key === key), target = index + delta;
    if (target < 0 || target >= items.length) return;
    [items[index], items[target]] = [items[target], items[index]];
    items.forEach((item, order) => { saved.plans[item._key].order = order; });
    ctx.persist(); render();
    document.querySelector(`[data-plan-move="${CSS.escape(key)}"][data-delta="${delta}"]`)?.focus();
  }
  function visible(item) {
    const status = ctx.statusFor(item);
    return statusFilter === "active" ? ["wishlist", "planned"].includes(status) : status === statusFilter;
  }
  function mapForDate(item, date) {
    return item.dateMaps?.[date] || item.mapUrl;
  }
  function dayMaps(items, date) {
    if (!date || statusFilter === "visited") return "";
    const selected = items.filter((i) => ctx.statusFor(i) === "planned");
    if (selected.some((i) => i.routeConfig?.separate || ["samaria-gorge", "imbros-gorge", "agia-irini-gorge", "ancient-lissos", "loutro"].includes(i.id))) return '<p class="muted">В этом дне есть поход или водный транспорт. Используйте отдельные карты карточек и проверьте возвращение.</p>';
    const points = selected.flatMap((i) => i._type === "routes" ? GuideRoutes.selected(i, ctx.getSaved()).map((s) => s.mapQuery) : [GuideRoutes.mapQuery(mapForDate(i, date))]).filter(Boolean).filter((p, i, list) => i === 0 || p !== list[i - 1]);
    if (!points.length) return "";
    return `<div class="day-maps">${GuideRoutes.renderMapLinks(points, e)}</div><p class="muted">Порядок выбран вами. Карта — автопуть от Тавронитиса и обратно; пешие участки, парковки и время уточняйте отдельно.</p>`;
  }
  function row(item, index, count, date) {
    const saved = ctx.getSaved(), status = ctx.statusFor(item);
    const kind = { places: "Место", food: "Еда", events: "Событие", routes: "Маршрут" }[item._type];
    const meta = [kind, item._type === "events" ? item.time : item.duration || (item.driveMinutes != null ? `${item.driveMinutes} мин от базы` : ""), TripState.labels[status]].filter(Boolean);
    const note = saved.notes[item._key];
    const mapUrl = ctx.safeUrl(mapForDate(item, date));
    return `<article class="plan-row" data-plan-key="${e(item._key)}"><div class="plan-row-main"><p class="card-overline">${e(meta.join(" · "))}</p><h4><button data-open-item="${e(item._key)}">${e(item.name)}</button></h4>${item._type === "events" && item.confirmation !== "confirmed" ? '<p class="plan-warning">Уточните афишу и наличие мест перед выездом.</p>' : ""}${note ? `<p class="plan-note">${e(note.slice(0, 250))}${note.length > 250 ? "…" : ""}</p>` : ""}</div>
      <div class="plan-row-controls">${dateControl(item)}<div class="plan-row-actions">${date ? `<span class="reorder"><button data-plan-move="${e(item._key)}" data-delta="-1" aria-label="Выше: ${e(item.name)}" ${index === 0 ? "disabled" : ""}>↑</button><button data-plan-move="${e(item._key)}" data-delta="1" aria-label="Ниже: ${e(item.name)}" ${index === count - 1 ? "disabled" : ""}>↓</button></span>` : ""}${item._type !== "routes" && mapUrl ? `<a class="map-button" href="${e(mapUrl)}" target="_blank" rel="noopener noreferrer">Карта ↗</a>` : ""}<button class="text-button" data-plan-status="${status === "visited" ? "planned" : "visited"}" data-key="${e(item._key)}">${status === "visited" ? "Вернуть в план" : "Посещено"}</button><button class="text-button" data-plan-status="none" data-key="${e(item._key)}">Убрать</button></div></div></article>`;
  }
  function render() {
    const panel = document.getElementById("planPanel"), saved = ctx.getSaved();
    const items = all().filter(visible);
    const groups = [...TripState.dates, ""].filter((date) => !dayFilter || (dayFilter === "undated" ? !date : date === dayFilter));
    const groupsHtml = groups.map((date) => {
      const rows = items.filter((i) => (saved.plans[i._key]?.date || "") === date).sort((a, b) => (saved.plans[a._key]?.order || 0) - (saved.plans[b._key]?.order || 0));
      if (!rows.length && !dayFilter) return "";
      return `<section class="plan-day"><h3>${date ? e(TripState.dateLabel(date)) : "Пока без даты"}<span>${rows.length}</span></h3>${date === TripState.START || date === TripState.END ? '<p class="muted">День прилёта или вылета: учитывайте время рейса и дорогу в аэропорт.</p>' : ""}${rows.length ? rows.map((i, n) => row(i, n, rows.length, date)).join("") : '<p class="muted">На этот день пока ничего не выбрано.</p>'}${dayMaps(rows, date)}</section>`;
    }).join("");
    panel.innerHTML = `<div class="plan-intro"><p>Выберите места в каталоге, назначьте даты и расставьте остановки стрелками. План хранится в этом браузере; для другого устройства скачайте журнал.</p><p class="muted">16–23 сентября 2026 · время Крита. Назначение даты не является бронированием и не подтверждает часы работы.</p></div><div class="plan-filters"><label>День<select id="planDayFilter"><option value="">Все дни</option><option value="undated" ${dayFilter === "undated" ? "selected" : ""}>Без даты</option>${TripState.dates.map((d) => `<option value="${d}" ${d === dayFilter ? "selected" : ""}>${e(TripState.dateLabel(d))}</option>`).join("")}</select></label><label>Показать<select id="planStatusFilter">${[["active", "Хочу и в планах"], ["wishlist", "Хочу увидеть"], ["planned", "В планах"], ["visited", "Посещено"]].map(([value, text]) => `<option value="${value}" ${value === statusFilter ? "selected" : ""}>${text}</option>`).join("")}</select></label><button class="button button--outline" id="planToday">${TripState.dates.includes(TripState.today()) ? "Сегодня" : "Первый день"}</button></div>${groupsHtml || '<div class="plan-empty"><h3>Ваш выбор появится здесь</h3><p>Откройте место, еду, событие или маршрут и выберите дату. Можно сначала просто отметить «Хочу увидеть».</p><button class="button button--sea" id="planBrowse">Выбрать места</button></div>'}`;
    document.getElementById("resultCount").textContent = `${items.filter((i) => !dayFilter || (saved.plans[i._key]?.date || "undated") === dayFilter).length} в списке`;
  }
  window.GuidePlanner = { init, render, dateControl, changeDate, mapForDate };
})();
