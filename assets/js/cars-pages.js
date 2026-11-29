/* Benali Cars — rendu du marché et de la fiche véhicule.
   S'appuie sur assets/js/cars-data.js (window.BENALI_CARS). */
(function () {
  "use strict";

  var cars = window.BENALI_CARS || [];
  var services = window.BENALI_CARS_SERVICES || [];
  var WHATSAPP = "https://wa.me/212661191787";
  var RESERVATION = "reservation";

  /* Tarifs : source = CRM (grille saisie dans Cars → Tarifs). Sans réseau ou
     sans tarif saisi, chaque véhicule garde « Tarif sur demande ». */
  function crmBase() {
    return String(
      window.MB_CRM_URL || document.documentElement.getAttribute("data-crm-url") || ""
    ).replace(/\/$/, "");
  }

  function mad(value) {
    var number = Number(value);
    if (!isFinite(number) || number <= 0) return "";
    return new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(number) + " MAD";
  }

  function rates(car) {
    return car.rates || {};
  }

  function rateRows(car) {
    var r = rates(car);
    var rows = [];
    if (r.daily) rows.push({ label: "Journée", value: mad(r.daily) });
    if (r.weekly) rows.push({ label: "Semaine", value: mad(r.weekly) });
    if (r.high) rows.push({ label: "Haute saison", value: mad(r.high) + " / jour" });
    return rows;
  }

  /* Ligne de prix courte pour les cartes du marché. */
  function priceLabel(car) {
    var r = rates(car);
    if (r.daily) return { main: "À partir de " + mad(r.daily), unit: "/ jour" };
    if (r.weekly) return { main: mad(r.weekly), unit: "/ semaine" };
    return { main: "Tarif sur demande", unit: "" };
  }

  function loadRates() {
    var base = crmBase();
    if (!base) return Promise.resolve(false);
    return fetch(base + "/api/public/cars", { cache: "no-store" })
      .then(function (response) {
        if (!response.ok) throw new Error("HTTP " + response.status);
        return response.json();
      })
      .then(function (body) {
        var list = (body && body.cars) || [];
        var changed = false;
        for (var i = 0; i < list.length; i++) {
          var car = findCar(list[i].slug);
          if (!car) continue;
          car.rates = {
            daily: list[i].dailyRate,
            weekly: list[i].weeklyRate,
            high: list[i].highSeasonRate,
            note: list[i].seasonNote,
            deposit: list[i].deposit
          };
          changed = true;
        }
        return changed;
      })
      .catch(function () {
        return false;
      });
  }

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function findCar(slug) {
    for (var i = 0; i < cars.length; i++) {
      if (cars[i].slug === slug) return cars[i];
    }
    return null;
  }

  function bookingHref(car) {
    return RESERVATION + "?car=" + encodeURIComponent(car.name);
  }

  function waHref(car) {
    return (
      WHATSAPP +
      "?text=" +
      encodeURIComponent(
        "Bonjour Maison Benali, je souhaite réserver la " + car.name + " (Benali Cars) à Agadir."
      )
    );
  }

  function card(car) {
    return (
      '<a class="car-card" href="voiture-details?car=' + encodeURIComponent(car.slug) + '">' +
      '<span class="car-card__media">' +
      '<img src="' + esc(car.image) + '" alt="' + esc(car.alt) + '" loading="lazy" decoding="async">' +
      '<span class="car-card__badge">' + esc(car.badge) + "</span>" +
      "</span>" +
      '<span class="car-card__body">' +
      '<span class="car-card__category">' + esc(car.category) + "</span>" +
      '<span class="car-card__name">' + esc(car.name) + "</span>" +
      '<span class="car-card__tagline">' + esc(car.tagline) + "</span>" +
      '<span class="car-card__foot">' +
      '<span class="car-card__price">' +
      esc(priceLabel(car).main) +
      (priceLabel(car).unit ? '<small>' + esc(priceLabel(car).unit) + "</small>" : "") +
      "</span>" +
      '<span class="car-card__arrow"><i class="far fa-arrow-right"></i></span>' +
      "</span>" +
      "</span>" +
      "</a>"
    );
  }

  /* Pagination de la flotte : quatre rangées de 3 cartes sur desktop (12
     véhicules), 4 rangées de 2 sur tablette et une carte par ligne sur mobile
     (3 par page), avec navigation numérotée sous la grille. */
  var WIDE = typeof window.matchMedia === "function" && window.matchMedia("(min-width: 768px)").matches;
  var DESKTOP = typeof window.matchMedia === "function" && window.matchMedia("(min-width: 1024px)").matches;
  var PAGE_SIZE = DESKTOP ? 12 : WIDE ? 8 : 3;
  var page = 1;

  function pageCount() {
    return Math.max(1, Math.ceil(cars.length / PAGE_SIZE));
  }

  function renderPagination(total) {
    var host = document.getElementById("carsPagination");
    if (!host) return;

    if (total <= 1) {
      host.innerHTML = "";
      host.hidden = true;
      return;
    }

    host.hidden = false;
    var items = [
      '<button type="button" class="cars-page__btn" data-page="prev" aria-label="Page précédente"' +
        (page === 1 ? " disabled" : "") +
        '><i class="far fa-chevron-left"></i></button>',
    ];

    for (var i = 1; i <= total; i++) {
      var active = i === page;
      items.push(
        '<button type="button" class="cars-page__btn' +
          (active ? " is-active" : "") +
          '" data-page="' +
          i +
          '"' +
          (active ? ' aria-current="page"' : "") +
          ">" +
          i +
          "</button>"
      );
    }

    items.push(
      '<button type="button" class="cars-page__btn" data-page="next" aria-label="Page suivante"' +
        (page === total ? " disabled" : "") +
        '><i class="far fa-chevron-right"></i></button>'
    );

    host.innerHTML = items.join("");
  }

  function renderListing() {
    var grid = document.getElementById("carsGrid");
    if (!grid || !cars.length) return;

    var total = pageCount();
    if (page > total) page = total;

    var start = (page - 1) * PAGE_SIZE;
    grid.innerHTML = cars
      .slice(start, start + PAGE_SIZE)
      .map(card)
      .join("");

    renderPagination(total);
  }

  function bindPagination() {
    var host = document.getElementById("carsPagination");
    if (!host || host.dataset.bound) return;
    host.dataset.bound = "1";

    host.addEventListener("click", function (event) {
      var button = event.target.closest("[data-page]");
      if (!button || button.disabled) return;

      var value = button.getAttribute("data-page");
      var total = pageCount();
      var next =
        value === "prev" ? page - 1 : value === "next" ? page + 1 : parseInt(value, 10);

      if (!next || next < 1 || next > total || next === page) return;

      page = next;
      renderListing();

      var grid = document.getElementById("carsGrid");
      if (grid) grid.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }

  /* Fiche véhicule — mêmes composants que la page produit immobilière :
     hero scindé (photo + colonne d'infos), bandeau d'engagements numérotés,
     onglets « Découvrir » avec image et panneau de caractéristiques, puis
     carte de livraison. Même donnée et mêmes liens que la flotte. */
  function miniIcon(name) {
    return window.mbMinimalIcon ? window.mbMinimalIcon(name, 24) : '<i class="far fa-circle"></i>';
  }

  function priceMain(car) {
    var r = rates(car);
    if (r.daily) return "À partir de " + mad(r.daily);
    if (r.weekly) return mad(r.weekly);
    return "Tarif sur demande";
  }

  function priceUnit(car) {
    var r = rates(car);
    if (r.daily) return "par jour";
    if (r.weekly) return "par semaine";
    return "sur devis";
  }

  function tabSpecsHtml(tab) {
    return tab.specs
      .map(function (row) {
        return '<div class="bp-spec"><span>' + esc(row[0]) + "</span><strong>" + esc(row[1]) + "</strong></div>";
      })
      .join("");
  }

  function renderDetail() {
    var root = document.getElementById("carDetail");
    if (!root || !cars.length) return;

    var params = new URLSearchParams(window.location.search);
    var car = findCar(params.get("car")) || cars[0];
    var r = rates(car);
    document.title = car.name + " — Location à Agadir | Benali Cars";

    /* Galerie de la fiche : le véhicule, la remise des clés à l'aéroport et le
       pack villa + voiture, les trois visuels déjà utilisés par la page. */
    var photos = [
      { src: car.image, alt: car.alt, label: "Le véhicule" },
      { src: "assets/images/gallery/agadir-bay-plaza.jpg", alt: "Agadir, remise des clés", label: "Livraison aéroport" },
      { src: "assets/images/stock/villa-piscine-founty.webp", alt: "Villa avec piscine à Founty", label: "Pack villa" }
    ];

    var specs = [
      { icon: "fas fa-car-side", value: car.category, label: "catégorie" },
      { icon: "fas fa-tag", value: r.daily ? mad(r.daily) : "Sur devis", label: "tarif journée" },
      { icon: "fas fa-calendar-alt", value: r.weekly ? mad(r.weekly) : "Sur devis", label: "tarif semaine" },
      { icon: "fas fa-key", value: r.deposit ? mad(r.deposit) : "Sur devis", label: "caution" }
    ];

    var facts = [
      {
        label: "Catégorie",
        value: car.category,
        icon: "car",
        phrase: "gamme du véhicule dans la flotte Benali Cars."
      },
      {
        label: "Tarif journée",
        value: r.daily ? mad(r.daily) + " / jour" : "Sur devis",
        icon: "tag",
        phrase: "devis selon la durée et la saison, confirmé par écrit."
      },
      {
        label: "Tarif semaine",
        value: r.weekly ? mad(r.weekly) + " / semaine" : "Sur devis",
        icon: "calendar",
        phrase: "forfait dégressif pour les séjours longs."
      },
      {
        label: "Haute saison",
        value: r.high ? mad(r.high) + " / jour" : "Sur devis",
        icon: "ruler",
        phrase: r.note || "juillet, août et fêtes de fin d'année."
      },
      {
        label: "Caution",
        value: r.deposit ? mad(r.deposit) : "Sur devis",
        icon: "key",
        phrase: "dépôt de garantie précisé sur le devis."
      },
      {
        label: "Livraison",
        value: "Aéroport Al Massira",
        icon: "home",
        phrase: "ou remise des clés à votre résidence à Agadir."
      }
    ];

    var tabs = [
      {
        label: "Le véhicule",
        image: car.image,
        title: car.name,
        text: car.description,
        specs: [
          ["Catégorie", car.category],
          ["Tarif journée", r.daily ? mad(r.daily) : "Sur devis"],
          ["Tarif semaine", r.weekly ? mad(r.weekly) : "Sur devis"],
          ["Haute saison", r.high ? mad(r.high) + " / jour" : "Sur devis"],
          ["Caution", r.deposit ? mad(r.deposit) : "Sur devis"]
        ],
        href: bookingHref(car),
        cta: "Réserver ce véhicule"
      },
      {
        label: "Livraison",
        image: "assets/images/gallery/agadir-bay-plaza.jpg",
        title: "Livraison & remise des clés",
        text:
          "Remise des clés à l'aéroport Agadir Al Massira ou à votre résidence, après validation des dates par l'équipe Benali Cars.",
        specs: [
          ["Aéroport", "Agadir Al Massira"],
          ["Résidence", "Agadir & Taghazout"],
          ["Remise des clés", "Sur rendez-vous"],
          ["Carburant", "Plein au départ"],
          ["Retour", "Lieu convenu à la réservation"]
        ],
        href: waHref(car),
        cta: "Demander la disponibilité",
        external: true
      },
      {
        label: "Pack villa + voiture",
        image: "assets/images/stock/villa-piscine-founty.webp",
        title: "Pack villa + voiture",
        text:
          "Séjournez dans une villa Maison Benali et gardez la voiture sur place : une seule réservation, une seule remise des clés.",
        specs: [
          ["Villas", "Founty, Marina, Taghazout"],
          ["Véhicule", car.name],
          ["Conciergerie", "Sur demande"],
          ["Réservation", "Contact direct"]
        ],
        href: "contact",
        cta: "Composer mon séjour"
      }
    ];

    var slidesHtml = photos
      .map(function (photo, i) {
        return (
          '<img src="' + esc(photo.src) + '" alt="' + esc(car.name + " — " + photo.label) + '"' +
          ' class="' + (i === 0 ? "is-active" : "") + '" data-car-slide="' + i + '">'
        );
      })
      .join("");

    var dotsHtml = photos
      .map(function (photo, i) {
        return (
          '<button type="button" class="bp-lead-dot' + (i === 0 ? " is-active" : "") + '" data-car-slide="' + i + '"' +
          ' aria-label="Photo ' + (i + 1) + " sur " + photos.length + '" aria-current="' + (i === 0) + '"></button>'
        );
      })
      .join("");

    var specsHtml = specs
      .map(function (spec) {
        return (
          '<li><span class="bp-spec-badge"><i class="' + esc(spec.icon) + '" aria-hidden="true"></i></span>' +
          '<span class="bp-spec-copy"><strong>' + esc(spec.value) + "</strong><small>" + esc(spec.label) + "</small></span></li>"
        );
      })
      .join("");

    var factsHtml = facts
      .map(function (f, i) {
        return (
          '<article class="bp-value">' +
          '<div class="bp-value-copy">' +
          '<span class="bp-value-num">0' + (i + 1) + "</span>" +
          "<h3>" + esc(f.label) + "</h3>" +
          "<p><strong>" + esc(f.value) + "</strong>" + (f.phrase ? " — " + esc(f.phrase) : "") + "</p>" +
          "</div>" +
          '<span class="bp-value-icon">' + miniIcon(f.icon) + "</span>" +
          "</article>"
        );
      })
      .join("");

    var tabsHtml = tabs
      .map(function (tab, i) {
        return (
          '<button type="button" class="bp-plan-tab' + (i === 0 ? " is-active" : "") + '" data-index="' + i + '" role="tab">' +
          '<img src="' + esc(tab.image) + '" alt="" loading="lazy">' +
          "<span>" + esc(tab.label) + "</span>" +
          "</button>"
        );
      })
      .join("");

    root.innerHTML =
      '<div class="bp-page bp-page--car">' +
      '<section class="bp-bento-sec"><div class="container">' +
      '<nav class="car-breadcrumb" aria-label="Fil d\'Ariane">' +
      '<a href="/">Accueil</a><i class="far fa-angle-right"></i>' +
      '<a href="benali-cars">Benali Cars</a><i class="far fa-angle-right"></i>' +
      '<span id="carCrumb">' + esc(car.name) + "</span>" +
      "</nav>" +
      '<div class="bp-bento-grid bp-bento-grid--car">' +
      '<article class="bp-card bp-card--lead" id="carLeadCard" tabindex="0" role="group"' +
      ' aria-roledescription="carrousel" aria-label="Galerie du véhicule">' +
      '<div class="bp-lead-media">' + slidesHtml + "</div>" +
      '<div class="bp-lead-bottom">' +
      '<p class="bp-lead-caption" aria-live="polite">' +
      '<span class="bp-lead-caption__dot" aria-hidden="true"></span>' +
      '<span data-car-caption>' + esc(photos[0].label) + "</span>" +
      "</p>" +
      '<div class="bp-lead-dots" role="group" aria-label="Photos du véhicule">' + dotsHtml + "</div>" +
      '<div class="bp-lead-nav">' +
      '<button type="button" class="bp-lead-arrow bp-lead-expand" data-car-fullscreen aria-label="Voir la photo en plein écran" aria-haspopup="dialog">' +
      '<i class="fas fa-expand" aria-hidden="true"></i></button>' +
      '<button type="button" class="bp-lead-arrow" data-car-step="-1" aria-label="Photo précédente">' +
      '<i class="fas fa-chevron-left" aria-hidden="true"></i></button>' +
      '<button type="button" class="bp-lead-arrow" data-car-step="1" aria-label="Photo suivante">' +
      '<i class="fas fa-chevron-right" aria-hidden="true"></i></button>' +
      "</div>" +
      "</div>" +
      "</article>" +
      '<article class="bp-card bp-card--info" aria-labelledby="carName">' +
      '<span class="bp-card__kicker">Le véhicule</span>' +
      '<h1 class="bp-info-title" id="carName">' + esc(car.name) + "</h1>" +
      '<p class="bp-info-loc"><i class="fas fa-map-marker-alt" aria-hidden="true"></i>Agadir · Aéroport Al Massira</p>' +
      '<p class="bp-info-text">' + esc(car.tagline + " " + car.description) + "</p>" +
      '<div class="bp-info-foot">' +
      '<div class="bp-info-actions" role="group" aria-label="Partage">' +
      '<button type="button" class="bp-quick" data-car-share aria-label="Partager ce véhicule">' +
      '<i class="fas fa-share-alt" aria-hidden="true"></i><span data-car-share-label>Partager</span></button>' +
      '<a class="bp-quick" href="' + esc(waHref(car)) + '" target="_blank" rel="noopener" aria-label="Demander la disponibilité sur WhatsApp">' +
      '<i class="fab fa-whatsapp" aria-hidden="true"></i>WhatsApp</a>' +
      "</div>" +
      '<a class="bp-btn bp-btn--coral bp-info-cta" id="carBook" href="' + esc(bookingHref(car)) + '">' +
      'Réserver<i class="fas fa-arrow-right" aria-hidden="true"></i></a>' +
      "</div>" +
      "</article>" +
      '<section class="bp-specs" aria-label="Fiche technique du véhicule">' +
      '<ul class="bp-specs-list">' + specsHtml + "</ul>" +
      "</section>" +
      "</div>" +
      "</div></section>" +
      '<section class="bp-values-sec"><div class="container">' +
      '<div class="bp-head">' +
      '<span class="bp-kicker">Nos engagements</span>' +
      "<h2>Une flotte entretenue, un tarif lisible, une remise des clés sans attente</h2>" +
      "</div>" +
      '<div class="bp-values-grid">' + factsHtml + "</div>" +
      "</div></section>" +
      '<section class="bp-plans-sec"><div class="container">' +
      '<div class="bp-head">' +
      '<span class="bp-kicker">Découvrir</span>' +
      "<h2>Tout ce qu'il faut savoir avant de prendre le volant</h2>" +
      "</div>" +
      '<div class="bp-plan-tabs" role="tablist">' + tabsHtml + "</div>" +
      '<div class="bp-plan-body">' +
      '<figure class="bp-plan-media"><img id="carTabImage" src="' + esc(tabs[0].image) + '" alt="' + esc(car.name) + '"></figure>' +
      '<aside class="bp-plan-panel">' +
      '<h3 id="carTabTitle">' + esc(tabs[0].title) + "</h3>" +
      '<p id="carTabText">' + esc(tabs[0].text) + "</p>" +
      '<div class="bp-specs" id="carTabSpecs">' + tabSpecsHtml(tabs[0]) + "</div>" +
      '<a class="bp-plan-cta" id="carTabCta" href="' + esc(tabs[0].href) + '">' + esc(tabs[0].cta) +
      ' <i class="far fa-arrow-right" aria-hidden="true"></i></a>' +
      "</aside>" +
      "</div>" +
      "</div></section>" +
      "</div>";
    /* La carte est posée directement sous <main> : elle garde ainsi l'arche
       douce et la jointure avec le footer de la page contact. */
    var pageMain = document.querySelector("main.main-field");
    if (pageMain) {
      var oldMap = pageMain.querySelector(".contact-map-sec");
      if (oldMap) oldMap.parentNode.removeChild(oldMap);
      var mapSection = document.createElement("section");
      mapSection.className = "contact-map-sec";
      mapSection.innerHTML =
        '<div class="map-box">' +
        '<div class="mb-map" data-brand-map data-lat="30.3251" data-lng="-9.4131" data-zoom="12" ' +
        'data-title="Benali Cars — remise des clés" data-address="Aéroport Agadir Al Massira, Maroc"></div>' +
        "</div>";
      pageMain.appendChild(mapSection);
    }

    var tabImage = document.getElementById("carTabImage");
    var tabTitle = document.getElementById("carTabTitle");
    var tabText = document.getElementById("carTabText");
    var tabSpecs = document.getElementById("carTabSpecs");
    var tabCta = document.getElementById("carTabCta");

    root.querySelectorAll(".bp-plan-tab").forEach(function (tab) {
      tab.addEventListener("click", function () {
        root.querySelectorAll(".bp-plan-tab").forEach(function (t) {
          t.classList.remove("is-active");
        });
        tab.classList.add("is-active");
        var item = tabs[parseInt(tab.getAttribute("data-index"), 10) || 0] || tabs[0];
        tabImage.src = item.image;
        tabTitle.textContent = item.title;
        tabText.textContent = item.text;
        tabSpecs.innerHTML = tabSpecsHtml(item);
        tabCta.href = item.href;
        tabCta.innerHTML = esc(item.cta) + ' <i class="far fa-arrow-right" aria-hidden="true"></i>';
        if (item.external) {
          tabCta.setAttribute("target", "_blank");
          tabCta.setAttribute("rel", "noopener");
        } else {
          tabCta.removeAttribute("target");
          tabCta.removeAttribute("rel");
        }
      });
    });

    wireCarGallery(root, car, photos);

    var shareBtn = root.querySelector("[data-car-share]");
    if (shareBtn) {
      shareBtn.addEventListener("click", function () {
        shareCar(shareBtn, car);
      });
    }

    if (window.mbBrandMapInit) window.mbBrandMapInit(root);
  }
  /* Carrousel de la fiche véhicule : mêmes gestes que la fiche bien (flèches,
     pastilles, clavier, balayage, plein écran). */
  function wireCarGallery(root, car, photos) {
    var lead = root.querySelector("#carLeadCard");
    if (!lead) return;

    var imgs = lead.querySelectorAll(".bp-lead-media img");
    var dots = lead.querySelectorAll(".bp-lead-dot");
    var caption = lead.querySelector("[data-car-caption]");
    var index = 0;
    var timer = null;
    var touchX = null;
    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function show(target) {
      index = (target + imgs.length) % imgs.length;
      Array.prototype.forEach.call(imgs, function (img, i) {
        img.classList.toggle("is-active", i === index);
      });
      Array.prototype.forEach.call(dots, function (dot, i) {
        dot.classList.toggle("is-active", i === index);
        dot.setAttribute("aria-current", String(i === index));
      });
      if (caption) caption.textContent = photos[index].label;
    }

    function stop() {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    }

    function start() {
      if (reduced || timer) return;
      timer = setInterval(function () {
        show(index + 1);
      }, 7000);
    }

    function step(delta) {
      show(index + delta);
      stop();
      start();
    }

    Array.prototype.forEach.call(dots, function (dot) {
      dot.addEventListener("click", function () {
        show(parseInt(dot.getAttribute("data-car-slide"), 10) || 0);
        stop();
        start();
      });
    });

    Array.prototype.forEach.call(lead.querySelectorAll("[data-car-step]"), function (arrow) {
      arrow.addEventListener("click", function () {
        step(parseInt(arrow.getAttribute("data-car-step"), 10) || 1);
      });
    });

    lead.addEventListener("keydown", function (event) {
      if (event.key === "ArrowRight") {
        event.preventDefault();
        step(1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        step(-1);
      }
    });

    lead.addEventListener("mouseenter", stop);
    lead.addEventListener("mouseleave", start);
    lead.addEventListener("focusin", stop);
    lead.addEventListener("focusout", start);

    lead.addEventListener("touchstart", function (event) {
      touchX = event.changedTouches[0].clientX;
    }, { passive: true });
    lead.addEventListener("touchend", function (event) {
      if (touchX === null) return;
      var delta = event.changedTouches[0].clientX - touchX;
      touchX = null;
      if (Math.abs(delta) > 45) step(delta < 0 ? 1 : -1);
    }, { passive: true });

    var expand = lead.querySelector("[data-car-fullscreen]");
    if (expand) {
      expand.addEventListener("click", function () {
        openCarLightbox(car, photos, index);
      });
    }

    start();
  }

  function openCarLightbox(car, photos, startIndex) {
    var index = (startIndex + photos.length) % photos.length;
    var lastFocus = document.activeElement;

    var overlay = document.createElement("div");
    overlay.className = "bp-lightbox is-open";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "Photo en plein écran");
    overlay.innerHTML =
      '<button type="button" class="bp-lightbox-close" aria-label="Fermer la photo en plein écran">' +
      '<i class="fas fa-times" aria-hidden="true"></i></button>' +
      '<button type="button" class="bp-lightbox-arrow bp-lightbox-prev" aria-label="Photo précédente">' +
      '<i class="fas fa-chevron-left" aria-hidden="true"></i></button>' +
      '<figure class="bp-lightbox-figure"><img class="bp-lightbox-img" alt="">' +
      '<figcaption class="bp-lightbox-count" aria-live="polite"></figcaption></figure>' +
      '<button type="button" class="bp-lightbox-arrow bp-lightbox-next" aria-label="Photo suivante">' +
      '<i class="fas fa-chevron-right" aria-hidden="true"></i></button>';
    document.body.appendChild(overlay);
    document.documentElement.classList.add("bp-lightbox-open");

    var view = overlay.querySelector(".bp-lightbox-img");
    var counter = overlay.querySelector(".bp-lightbox-count");
    var closeBtn = overlay.querySelector(".bp-lightbox-close");

    function render() {
      index = (index + photos.length) % photos.length;
      view.setAttribute("src", photos[index].src);
      view.setAttribute("alt", car.name + " — " + photos[index].label);
      counter.textContent = photos[index].label + " · " + (index + 1) + " / " + photos.length;
    }

    function onKey(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        index += 1;
        render();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        index -= 1;
        render();
      }
    }

    function close() {
      document.removeEventListener("keydown", onKey);
      document.documentElement.classList.remove("bp-lightbox-open");
      overlay.classList.remove("is-open");
      window.setTimeout(function () {
        if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
      }, 240);
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    closeBtn.addEventListener("click", close);
    overlay.querySelector(".bp-lightbox-prev").addEventListener("click", function () {
      index -= 1;
      render();
    });
    overlay.querySelector(".bp-lightbox-next").addEventListener("click", function () {
      index += 1;
      render();
    });
    overlay.addEventListener("click", function (event) {
      if (event.target === overlay) close();
    });
    document.addEventListener("keydown", onKey);

    render();
    closeBtn.focus();
  }

  function shareCar(button, car) {
    var url = window.location.href;
    var shareTitle = car.name + " — Benali Cars";
    var text = "Louez « " + car.name + " » à Agadir avec Benali Cars";

    if (navigator.share) {
      navigator.share({ title: shareTitle, text: text, url: url }).catch(function () {});
      return;
    }

    var label = button.querySelector("[data-car-share-label]") || button;
    var previous = label.textContent;
    function confirmCopy() {
      label.textContent = "Lien copié";
      setTimeout(function () {
        label.textContent = previous;
      }, 2200);
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(confirmCopy, function () {
        window.prompt("Copiez le lien du véhicule :", url);
      });
      return;
    }

    window.prompt("Copiez le lien du véhicule :", url);
  }

  /* Le formulaire de réservation reçoit ?car=Dacia Duster : on présélectionne. */
  function preselectReservation() {
    var select = document.querySelector('[data-reserve-type="car"] select[name="car"]');
    if (!select) return;
    var wanted = new URLSearchParams(window.location.search).get("car");
    if (!wanted) return;
    var target = wanted.trim().toLowerCase();
    for (var i = 0; i < select.options.length; i++) {
      if (select.options[i].textContent.trim().toLowerCase() === target) {
        select.selectedIndex = i;
        break;
      }
    }
  }

  function renderAll() {
    renderListing();
    renderDetail();
  }

  function boot() {
    renderAll();
    bindPagination();
    preselectReservation();
    /* Les tarifs arrivent du CRM : on redessine dès qu'ils sont là, sans
       bloquer l'affichage si le CRM est injoignable. */
    loadRates().then(function (changed) {
      if (changed) renderAll();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
