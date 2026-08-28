(function () {
  "use strict";

  const commons = {
    deliana: { url: "./assets/media/deliana.jpg", sourceUrl: "https://commons.wikimedia.org/wiki/File:Eingang_der_Deliana-Schlucht.jpg", author: "Rudolphu", license: "CC BY-SA 4.0" },
    imbros: { url: "./assets/media/imbros.jpg", sourceUrl: "https://commons.wikimedia.org/wiki/File:Imbros_Gorge,_Crete.jpg", author: "Aivin Gast", license: "CC BY-SA 4.0" },
    gialiskari: { url: "./assets/media/gialiskari.jpg", sourceUrl: "https://commons.wikimedia.org/wiki/File:Gialiskari_beach_-_Crete,_Greece_-_panoramio.jpg", author: "G Da", license: "CC BY-SA 3.0" },
    anydri: { url: "./assets/media/anydri.jpg", sourceUrl: "https://commons.wikimedia.org/wiki/File:Anidri-Schlucht,_Kreta.jpg", author: "Rudolphu", license: "CC BY-SA 4.0" },
    theriso: { url: "./assets/media/theriso.jpg", sourceUrl: "https://commons.wikimedia.org/wiki/File:%CE%98%CE%AD%CF%81%CE%B9%CF%83%CE%BF_4462.JPG", author: "C messier", license: "CC BY-SA 3.0" },
    afrata: { url: "./assets/media/afrata.jpg", sourceUrl: "https://commons.wikimedia.org/wiki/File:Road_to_Afrata_village.jpg", author: "Alexey Komarov", license: "CC BY-SA 4.0" },
    komolithi: { url: "./assets/media/komolithi.jpg", sourceUrl: "https://commons.wikimedia.org/wiki/File:%CE%A0%CE%BF%CF%84%CE%B1%CE%BC%CE%AF%CE%B4%CE%B1_%CE%9A%CE%B9%CF%83%CF%83%CE%AC%CE%BC%CE%BF%CF%85_0327.jpg", author: "C messier", license: "CC BY-SA 4.0" },
    loutro: { url: "./assets/media/loutro.jpg", sourceUrl: "https://commons.wikimedia.org/wiki/File:Loutro_(Chania)-01.jpg", author: "Maesi64", license: "CC0" },
    phalasarna: { url: "./assets/media/phalasarna.jpg", sourceUrl: "https://commons.wikimedia.org/wiki/File:Phalasarna_R02.jpg", author: "Marc Ryckaert (MJJR)", license: "CC BY 3.0" },
    typography: { url: "./assets/media/typography.jpg", sourceUrl: "https://commons.wikimedia.org/wiki/File:Telex_and_phototypesetting_machines._Museum_of_typography,_Chania,_Crete.jpg", author: "AEPM from Brussels, Belgium", license: "CC BY-SA 2.0" },
    kissamosMuseum: { url: "./assets/media/kissamosMuseum.jpg", sourceUrl: "https://commons.wikimedia.org/wiki/File:Archaeological_Museum_of_Kissamos_13.jpg", author: "Tomisti", license: "CC BY-SA 4.0" },
    dakos: { url: "./assets/media/dakos.jpg", sourceUrl: "https://commons.wikimedia.org/wiki/File:Plat_de_Dakos_en_Cr%C3%A8te_en_juillet_2021.jpg", author: "Benoît Prieur", license: "CC0" },
    boureki: { url: "./assets/media/boureki.jpg", sourceUrl: "https://commons.wikimedia.org/wiki/File:Restaurant_Heliostasi_(Douliana)_-_Boureki.jpg", author: "Benoît Prieur", license: "CC0" },
    antikristo: { url: "./assets/media/antikristo.jpg", sourceUrl: "https://commons.wikimedia.org/wiki/File:Ofto_(cretan_roast_meat)_or_Antikristo_(cretan_roasted_meat_around_the_fire).jpg", author: "Wagner67", license: "CC BY-SA 4.0" },
    zucchiniFlowers: { url: "./assets/media/zucchiniFlowers.jpg", sourceUrl: "https://commons.wikimedia.org/wiki/File:Dolmas_de_Cr%C3%A8te_%C3%A0_la_fleur_de_courge.jpg", author: "Harmonide", license: "CC BY-SA 4.0" },
    fish: { url: "./assets/media/fish.jpg", sourceUrl: "https://commons.wikimedia.org/wiki/File:Plat_de_rouget_%C3%A0_l%27Almyvita_(Almyrida)_en_juillet_2021.jpg", author: "Benoît Prieur", license: "CC0" },
    bougatsa: { url: "./assets/media/bougatsa.jpg", sourceUrl: "https://commons.wikimedia.org/wiki/File:Bougatsa.jpg", author: "Konstantinos Stampoulis (Geraki)", license: "CC BY-SA 2.5" },
    cheesePlate: { url: "./assets/media/cheesePlate.jpg", sourceUrl: "https://commons.wikimedia.org/wiki/File:Restaurant_Erotokritos_(Almyrida)_-_plateau_de_fromages_(2).jpg", author: "Benoît Prieur", license: "CC0" },
    honeyYogurt: { url: "./assets/media/honeyYogurt.jpg", sourceUrl: "https://commons.wikimedia.org/wiki/File:Un_yaourt_au_miel_(Cr%C3%A8te_-_juillet_2021).jpg", author: "Benoît Prieur", license: "CC0" },
    beehives: { url: "./assets/media/beehives.jpg", sourceUrl: "https://commons.wikimedia.org/wiki/File:Ruches_en_Cr%C3%AAte.JPG", author: "Dinkum", license: "CC0" },
    charma: { url: "./assets/media/charma.jpg", sourceUrl: "https://commons.wikimedia.org/wiki/File:Tavern_Library_(Likotinarea)_-_bi%C3%A8re_Charma.jpg", author: "Benoît Prieur", license: "CC0" },
    oliveGrove: { url: "./assets/media/oliveGrove.jpg", sourceUrl: "https://commons.wikimedia.org/wiki/File:Kreta_(GR),_Asomatos,_Olivenhain_--_2023_--_8521.jpg", author: "Dietmar Rabich", license: "CC BY-SA 4.0" },
    vineyard: { url: "./assets/media/vineyard.jpg", sourceUrl: "https://commons.wikimedia.org/wiki/File:Vineyard_near_Stavros,_Akrotiri,_Crete,_Greece_(approx._GPS_location)_julesvernex2.jpg", author: "Jules Verne Times Two", license: "CC BY-SA 4.0" },
    chaniaMarket: { url: "./assets/media/chaniaMarket.jpg", sourceUrl: "https://commons.wikimedia.org/wiki/File:Chania_-_Markthalle_-_Korb_Schnecken.jpg", author: "Wolfgang Sauber", license: "CC BY-SA 3.0" },
    graviera: { url: "./assets/media/graviera.jpg", sourceUrl: "https://commons.wikimedia.org/wiki/File:Graviera_Kritis_Kraounaki_Rethymnou.jpg", author: "Catlemur", license: "CC BY-SA 4.0" },
    cheeseStorage: { url: "./assets/media/cheeseStorage.jpg", sourceUrl: "https://commons.wikimedia.org/wiki/File:Traditional_Cretan_Cheese_Storage.jpg", author: "Voidomatis Dimitrios", license: "CC BY-SA 4.0" }
  };

  const photo = (key, label) => ({ ...commons[key], label });

  window.GUIDE_MEDIA = {
    "places:deliana-gorge": [photo("deliana", "Вход в ущелье Делияна")],
    "places:imbros-gorge": [photo("imbros", "Ущелье Имброс")],
    "places:anydri-gialiskari": [photo("gialiskari", "Пляж Гиалискари"), photo("anydri", "Ущелье Анидри")],
    "places:theriso-zourva-meskla": [photo("theriso", "Горный район Терисо")],
    "places:afrata-beach": [photo("afrata", "Дорога к деревне Афрата; пляж на фото не показан")],
    "places:komolithi": [photo("komolithi", "Потамида; геологические образования Комолити видны справа вверху")],
    "places:loutro": [photo("loutro", "Посёлок Лутро")],
    "places:ancient-phalasarna": [photo("phalasarna", "Археологическая зона древней Фаласарны")],
    "places:typography-museum": [photo("typography", "Экспонаты Музея типографии в Ханье")],
    "places:kissamos-archaeological-museum": [photo("kissamosMuseum", "Экспозиция Археологического музея Киссамоса")],

    "food:tis-litsas-ta-kamomata": [photo("boureki", "Буреки; иллюстрация блюда, не фотография этого заведения")],
    "food:to-faragi": [photo("dakos", "Дакос; иллюстрация критской кухни, не фотография этого заведения")],
    "food:emilias-tavern": [photo("antikristo", "Антикристо; иллюстрация критской мясной кухни, не фотография этого заведения"), photo("honeyYogurt", "Критский йогурт с мёдом; иллюстрация блюда")],
    "food:ntounias": [photo("antikristo", "Антикристо; иллюстрация традиционной готовки, не фотография этого заведения"), photo("zucchiniFlowers", "Фаршированные цветы кабачка; иллюстрация критской кухни")],
    "food:kypros-koudouris": [photo("antikristo", "Критское жаркое мясо; иллюстрация кухни, не фотография этого заведения")],
    "food:kouzina-epe": [photo("zucchiniFlowers", "Фаршированные цветы кабачка; иллюстрация блюда, не фотография этого заведения"), photo("boureki", "Буреки; иллюстрация блюда")],
    "food:to-maridaki": [photo("fish", "Барабулька; иллюстрация рыбного блюда, не фотография этого заведения")],
    "food:bougatsa-iordanis": [photo("bougatsa", "Бугаца с сыром; иллюстрация блюда, не фотография конкретной порции Iordanis")],
    "food:neratzoula": [photo("cheesePlate", "Критские сыры; иллюстрация кухни, не фотография этого заведения"), photo("boureki", "Буреки; иллюстрация блюда")],
    "food:taverna-stomio": [photo("dakos", "Дакос; иллюстрация критской кухни, не фотография этого заведения"), photo("honeyYogurt", "Критский йогурт с мёдом; иллюстрация блюда")],
    "food:dousakis-honey": [photo("beehives", "Пчелиные ульи на Крите; иллюстрация пасеки, не ульи Dousakis"), photo("honeyYogurt", "Критский мёд с йогуртом; иллюстрация продукта")],
    "food:cretan-brewery": [photo("charma", "Пиво Charma; продукт марки, площадка пивоварни на фото не показана")],
    "food:biolea": [photo("oliveGrove", "Старый оливковый сад на Крите; иллюстрация сырья, не территория Biolea")],
    "food:terra-creta": [photo("oliveGrove", "Старый оливковый сад на Крите; иллюстрация сырья, не территория Terra Creta")],
    "food:pnevmatikakis-winery": [photo("vineyard", "Виноградник на Крите; иллюстрация, не виноградник Pnevmatikakis")],
    "food:chania-laiki": [photo("chaniaMarket", "Корзина улиток на рынке Ханьи; иллюстрация местных продуктов, не расписание laiki")],
    "food:bourdaki-dairy": [photo("graviera", "Критская гравьера; иллюстрация продукта, не продукция конкретной сыроварни"), photo("cheeseStorage", "Традиционное хранение критского сыра; иллюстрация ремесла")]
  };
})();