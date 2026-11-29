/* ==========================================================================
   NAVBAR OVERLAY MENU
   Adds a left-hand hamburger to the white header pill. Clicking it unfolds
   the bar into a full menu: big titles + subtitles on the left, and a media
   panel on the right whose image changes as you hover the titles.
   A round orange X sits at the bottom centre of the panel to close it; on
   mobile the same control closes the orange panel and the hamburger returns.
   ========================================================================== */
(function () {
  "use strict";

  var nav = document.querySelector(".header-area .header-navigation");
  var primary = nav && nav.querySelector(".primary-menu");
  if (!nav || !primary || nav.querySelector(".mb-mega")) return;

  var header = nav.closest(".header-area");

  var ITEMS = [
    {
      href: "/",
      title: "Accueil",
      sub: "L'excellence immobilière à Agadir",
      img: "assets/images/gallery/agadir-bay-residence.webp"
    },
    {
      href: "a-propos",
      title: "À propos",
      sub: "11 ans d'expertise, une éthique rigoureuse",
      img: "assets/images/home-one/about/about-agadir-bay-pool.webp"
    },
    {
      href: "ecosysteme-360",
      title: "L'Écosystème 360°",
      sub: "Transaction, conciergerie VIP, Benali Cars",
      img: "assets/images/gallery/agadir-bay-plaza.jpg"
    },
    {
      href: "benali-cars",
      title: "Benali Cars",
      sub: "Location de voitures, livrée à l'aéroport d'Agadir",
      img: "assets/images/innerpage/cars/benali-cars-bg.webp"
    },
    {
      href: "proprietes-projets",
      title: "Propriétés & Projets",
      sub: "Villas, résidences et VEFA à Agadir",
      img: "assets/images/featured-projects/featured-1.jpg"
    },
    {
      href: "blog",
      title: "Blog",
      sub: "Guides, conseils et actualités immobilières",
      img: "assets/images/stock/blog-guide-mre.jpg"
    },
    {
      href: "contact",
      title: "Contact",
      sub: "Estimation gratuite, réponse sous 24 h",
      img: "assets/images/innerpage/contact/agence-maison-benali.webp"
    }
  ];

  /* ---- hamburger button (left side of the pill) ---- */
  var btn = document.createElement("button");
  btn.type = "button";
  btn.className = "mb-menu-toggle";
  btn.setAttribute("aria-expanded", "false");
  btn.setAttribute("aria-controls", "mbMegaMenu");
  btn.setAttribute("aria-label", "Ouvrir le menu");
  btn.innerHTML =
    '<span class="mb-menu-toggle__bars"><i></i><i></i><i></i></span>' +
    '<span class="mb-menu-toggle__txt">Menu</span>';

  var brand = primary.querySelector(".site-branding");
  primary.insertBefore(btn, primary.firstElementChild || brand);

  /* ---- overlay panel ---- */
  var mega = document.createElement("div");
  mega.className = "mb-mega";
  mega.id = "mbMegaMenu";
  mega.setAttribute("aria-hidden", "true");

  var items = ITEMS.map(function (it, i) {
    return (
      '<li class="mb-mega__item" data-index="' + i + '">' +
        '<a href="' + it.href + '">' +
          '<span class="mb-mega__num">' + ("0" + (i + 1)).slice(-2) + "</span>" +
          '<span class="mb-mega__text">' +
            "<strong>" + it.title + "</strong>" +
            "<em>" + it.sub + "</em>" +
          "</span>" +
          '<i class="far fa-arrow-right" aria-hidden="true"></i>' +
        "</a>" +
      "</li>"
    );
  }).join("");

  mega.innerHTML =
    '<div class="mb-mega__clip">' +
      '<div class="mb-mega__grid">' +
        '<ul class="mb-mega__list">' + items + "</ul>" +
        '<div class="mb-mega__media">' +
          '<img class="is-active" alt="" src="' + ITEMS[0].img + '" />' +
          "<img alt=\"\" />" +
          '<div class="mb-mega__caption">' +
            '<span class="mb-mega__caption-title">' + ITEMS[0].title + "</span>" +
            '<span class="mb-mega__caption-sub">' + ITEMS[0].sub + "</span>" +
          "</div>" +
        "</div>" +
      "</div>" +
    "</div>";

  nav.appendChild(mega);

  /* ---- image crossfade ---- */
  var layers = mega.querySelectorAll(".mb-mega__media img");
  var layerA = layers[0];
  var layerB = layers[1];
  var front = layerA;
  var captionTitle = mega.querySelector(".mb-mega__caption-title");
  var captionSub = mega.querySelector(".mb-mega__caption-sub");

  function showItem(index) {
    var data = ITEMS[index];
    if (!data) return;
    if (captionTitle) captionTitle.textContent = data.title;
    if (captionSub) captionSub.textContent = data.sub;
    if (front.getAttribute("src") === data.img) return;
    var back = front === layerA ? layerB : layerA;
    back.setAttribute("src", data.img);
    back.classList.add("is-active");
    front.classList.remove("is-active");
    front = back;
  }

  mega.querySelectorAll(".mb-mega__item").forEach(function (li) {
    var i = parseInt(li.getAttribute("data-index"), 10) || 0;
    li.addEventListener("mouseenter", function () { showItem(i); });
    li.addEventListener("focusin", function () { showItem(i); });
  });

  /* ---- open / close ---- */
  function setOpen(open) {
    header.classList.toggle("is-menu-open", open);
    mega.classList.toggle("is-open", open);
    mega.setAttribute("aria-hidden", String(!open));
    btn.classList.toggle("is-active", open);
    btn.setAttribute("aria-expanded", String(open));
    btn.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");
  }

  btn.addEventListener("click", function (event) {
    event.stopPropagation();
    setOpen(!mega.classList.contains("is-open"));
  });

  document.addEventListener("click", function (event) {
    if (mega.classList.contains("is-open") && !mega.contains(event.target) && !btn.contains(event.target)) {
      setOpen(false);
    }
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") setOpen(false);
  });

  window.addEventListener("scroll", function () {
    if (mega.classList.contains("is-open") && (window.scrollY || document.documentElement.scrollTop) > 30) {
      setOpen(false);
    }
  }, { passive: true });

  window.addEventListener("resize", function () {
    if (window.innerWidth < 1200) setOpen(false);
  });

  /* ---- mobile: numbered rows like the desktop overlay, burger closes ---- */
  var mobileMenu = document.querySelector(".header-area .theme-nav-menu");

  if (mobileMenu) {
    var mobileLinks = mobileMenu.querySelectorAll(".main-menu > ul > li > a");

    Array.prototype.forEach.call(mobileLinks, function (a, i) {
      if (a.querySelector(".mb-mob__num")) return;

      var label = a.textContent.trim();
      var path = "";
      try { path = new URL(a.getAttribute("href") || "#", window.location.href).pathname; } catch (e) {}

      var sub = "";
      ITEMS.forEach(function (item) {
        var candidate = "";
        try { candidate = new URL(item.href, window.location.href).pathname; } catch (e) {}
        if (candidate === path) sub = item.sub;
      });

      a.innerHTML =
        '<span class="mb-mob__num">' + ("0" + (i + 1)).slice(-2) + "</span>" +
        '<span class="mb-mob__text">' +
          "<strong>" + label + "</strong>" +
          (sub ? "<em>" + sub + "</em>" : "") +
        "</span>" +
        '<i class="far fa-arrow-right mb-mob__arrow" aria-hidden="true"></i>';
      a.classList.add("mb-mob__link");
    });
  }
})();


/* -------------------------------------------------------------------------
   The bottom blur needs no guard: its layer is transparent, so it blurs
   whatever section, hero or footer happens to be behind it.
   ------------------------------------------------------------------------- */


/* -------------------------------------------------------------------------
   Logo contrast guard — on small screens the header sits transparent over the
   page, so the wordmark flips to its white artwork whenever the surface
   behind it is dark (navy heroes, dark sections), and back on light pages.
   ------------------------------------------------------------------------- */
(function () {
  var header = document.querySelector(".header-area");
  if (!header) return;
  var logo = header.querySelector(".brand-logo img");
  if (!logo) return;

  var LIGHT_SRC = logo.getAttribute("src");
  var DARK_SRC = "assets/images/home-one/logo/maison-benali-logo-white.svg";
  var isDark = null;

  function parse(color) {
    var nums = String(color).match(/[0-9.]+/g);
    if (!nums || nums.length < 3) return null;
    var r = parseFloat(nums[0]);
    var g = parseFloat(nums[1]);
    var b = parseFloat(nums[2]);
    if (isNaN(r) || isNaN(g) || isNaN(b)) return null;
    var a = nums.length > 3 ? parseFloat(nums[3]) : 1;
    return { r: r, g: g, b: b, a: isNaN(a) ? 1 : a };
  }

  /* The header is see-through on phones, so read the colour that is actually
     painted behind it: the first opaque layer under the logo, and as a fallback
     the top centre of the viewport. */
  function surfaceIsDark() {
    var rect = logo.getBoundingClientRect();
    var x = Math.max(Math.min(rect.left + rect.width / 2, window.innerWidth - 8), 8);
    var y = Math.max(Math.min(rect.top + rect.height / 2, window.innerHeight - 8), 8);
    var points = [[x, y], [Math.round(window.innerWidth / 2), 40]];
    for (var i = 0; i < points.length; i++) {
      var stack = document.elementsFromPoint(points[i][0], points[i][1]);
      for (var j = 0; j < stack.length; j++) {
        var el = stack[j];
        if (header.contains(el)) continue;
        var c = parse(getComputedStyle(el).backgroundColor);
        if (!c || c.a < 0.55) continue;
        var lum = (0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b) / 255;
        return lum < 0.45;
      }
    }
    return null;
  }

  function set(dark) {
    if (dark === isDark) return;
    isDark = dark;
    header.classList.toggle("is-on-dark", !!dark);
    var next = dark ? DARK_SRC : LIGHT_SRC;
    if (logo.getAttribute("src") !== next) logo.setAttribute("src", next);
  }

  function update() {
    if (window.innerWidth > 1199.98) { set(false); return; }
    var dark = surfaceIsDark();
    if (dark !== null) set(dark);
  }

  var timer = null;
  function schedule() {
    if (timer) return;
    /* plain timer: requestAnimationFrame is paused while the tab is hidden */
    timer = setTimeout(function () { timer = null; update(); }, 80);
  }

  update();
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);
  window.addEventListener("load", schedule);
  [250, 800, 1600, 2600].forEach(function (delay) {
    setTimeout(update, delay);
  });
})();
