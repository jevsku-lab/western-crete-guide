(function () {
  "use strict";
  const START = "2026-09-16", END = "2026-09-23";
  const dates = Array.from({ length: 8 }, (_, i) => `2026-09-${16 + i}`);
  const labels = { none: "Добавить", wishlist: "Хочу увидеть", planned: "В планах", visited: "Посещено" };
  function today() {
    const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Athens", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
    const value = (type) => parts.find((p) => p.type === type).value;
    return `${value("year")}-${value("month")}-${value("day")}`;
  }
  function dateLabel(date) {
    return new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "short", weekday: "short", timeZone: "Europe/Athens" }).format(new Date(`${date}T12:00:00+03:00`));
  }
  function allowedDates(item) {
    if (item._type !== "events") return dates;
    if (item.id === "chania-laiki-vacation-week") return dates.filter((d) => [19, 21, 22, 23].includes(Number(d.slice(-2))));
    return dates.filter((d) => d >= item.dateStart && d <= item.dateEnd);
  }
  function sanitize(input, data) {
    input = input && typeof input === "object" ? input : {};
    const items = [...data.places, ...data.food, ...data.events, ...data.routes];
    const byKey = new Map(items.map((i) => [i._key, i]));
    const output = { version: 2, statuses: {}, notes: {}, plans: {}, routeStops: {}, checklist: {}, checklistDate: today() };
    const entries = (object) => object && typeof object === "object" && !Array.isArray(object) ? Object.entries(object) : [];
    for (const [key, value] of entries(input.statuses)) if (byKey.has(key) && Object.hasOwn(labels, value) && value !== "none") output.statuses[key] = value;
    for (const [key, value] of entries(input.notes)) if (byKey.has(key) && typeof value === "string") output.notes[key] = value.slice(0, 20000);
    for (const [key, value] of entries(input.plans)) {
      const item = byKey.get(key);
      if (item && value && allowedDates(item).includes(value.date) && ["planned", "visited"].includes(output.statuses[key])) {
        output.plans[key] = { date: value.date, order: Number.isFinite(value.order) ? Math.max(0, Math.min(1000, value.order)) : 0 };
      }
    }
    for (const [key, value] of entries(input.routeStops)) {
      const item = byKey.get(key);
      if (item?._type === "routes" && Array.isArray(value)) output.routeStops[key] = window.GuideRoutes.cleanSelection(item, value);
    }
    if (input.checklistDate === today()) {
      const ids = new Set(data.checklist.map((i) => i.id));
      for (const [key, value] of entries(input.checklist)) if (ids.has(key) && typeof value === "boolean") output.checklist[key] = value;
    }
    return output;
  }
  function assign(saved, item, date) {
    if (!date) { delete saved.plans[item._key]; return true; }
    if (!allowedDates(item).includes(date)) return false;
    const previous = saved.plans[item._key];
    const order = previous?.date === date ? previous.order : Math.max(-1, ...Object.values(saved.plans).filter((p) => p.date === date).map((p) => p.order)) + 1;
    saved.plans[item._key] = { date, order };
    if (saved.statuses[item._key] !== "visited") saved.statuses[item._key] = "planned";
    return true;
  }
  function refreshChecklist(saved) {
    if (saved.checklistDate !== today()) { saved.checklist = {}; saved.checklistDate = today(); }
  }
  function merge(current, incoming, data) {
    const result = { ...incoming, ...current };
    for (const key of ["statuses", "notes", "plans", "routeStops"]) result[key] = { ...incoming[key], ...current[key] };
    result.checklist = { ...incoming.checklist, ...current.checklist };
    return sanitize(result, data);
  }
  window.TripState = { START, END, dates, labels, today, dateLabel, allowedDates, sanitize, assign, refreshChecklist, merge };
})();
