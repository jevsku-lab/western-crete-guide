(function () {
  "use strict";
  // Navigation details use the already researched destinations; no new opening-hours claims.
  const data = window.GUIDE_DATA;
  const balos = data.places.find((item) => item.id === "balos-gramvousa");
  balos.booking.url = balos.sources.find((source) => source.url.includes("cretandailycruises.com")).url;
  balos.bookingLabel = "Круиз: оператор и билеты";
  const samaria = data.places.find((item) => item.id === "samaria-gorge");
  samaria.booking.url = "https://samaria-tickets.necca.gov.gr/";
  samaria.bookingLabel = "Билет в Самарию";
  const market = data.events.find((item) => item.id === "chania-laiki-vacation-week");
  const queryUrl = (query) => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(query);
  market.dateMaps = {
    "2026-09-19": queryUrl("Minoos Street, Chania"),
    "2026-09-21": queryUrl("Markopoulou camp, Chania"),
    "2026-09-22": queryUrl("Mournies, Chania"),
    "2026-09-23": queryUrl("Therisou 1, Chania")
  };
  market.verify = ["Адрес рынка зависит от дня; карта — поисковый ориентир. Перед выездом подтвердите точное расположение по муниципальному расписанию."];
})();
