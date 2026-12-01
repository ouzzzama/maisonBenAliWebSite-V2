/* ==========================================================================
   MODE SOMBRE — bascule + mémorisation
   Le thème est appliqué avant le premier rendu par un script inline dans le
   <head> ; ce fichier gère la bascule (dock flottant), la mémoire locale et le
   suivi du réglage système. Aucun bouton n'est ajouté à l'en-tête.
   ========================================================================== */
(function () {
  "use strict";

  var KEY = "mb-theme";
  var root = document.documentElement;
  var media = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;

  /* Pages Benali Cars : le mode sombre ne s'y applique pas du tout, ni le
     contenu ni l'en-tête ni le dock — elles restent en thème clair. */
  var CARS_PAGES = /(^|\/)(benali-cars|voiture-details)(\.html)?\/?$/i;

  function isCarsPage() {
    if (root.hasAttribute("data-cars-page")) return true;
    if (CARS_PAGES.test(window.location.pathname)) return true;
    return !!(document.body && document.body.classList.contains("cars-page"));
  }

  function isDark() {
    return root.getAttribute("data-theme") === "dark" || root.getAttribute("data-chrome") === "dark";
  }

  function stored() {
    try {
      return localStorage.getItem(KEY);
    } catch (error) {
      return null;
    }
  }

  function save(value) {
    try {
      localStorage.setItem(KEY, value);
    } catch (error) {
      /* navigation privée : le thème reste actif pour la session */
    }
  }

  function apply(theme, animate) {
    var cars = isCarsPage();
    var dark = theme === "dark" && !cars;

    root.removeAttribute("data-theme");
    root.removeAttribute("data-chrome");

    if (cars) {
      root.setAttribute("data-cars-page", "");
    } else if (dark) {
      root.setAttribute("data-theme", "dark");
    }
    if (animate) {
      root.classList.add("mb-theme-anim");
      window.setTimeout(function () {
        root.classList.remove("mb-theme-anim");
      }, 600);
    }
    swapLogos(dark);
  }

  /* Le logo existe en deux versions : encre foncée / blanche. */
  function swapLogos(dark) {
    var logos = document.querySelectorAll(".brand-logo img, .site-branding img");
    for (var i = 0; i < logos.length; i += 1) {
      var img = logos[i];
      /* les panneaux déjà foncés (menu mobile, offcanvas) gardent leur logo */
      if (img.closest(".theme-nav-menu, .offcanvas, .mobile-menu, .mb-mega")) continue;
      var src = img.getAttribute("src");
      if (!src || !/logo.*\.svg$/i.test(src)) continue;
      /* la version de base est toujours celle à encre foncée */
      var base = src.replace(/-white\.svg$/i, ".svg");
      if (!img.getAttribute("data-mb-logo-orig")) img.setAttribute("data-mb-logo-orig", base);
      var original = img.getAttribute("data-mb-logo-orig").replace(/-white\.svg$/i, ".svg");
      var white = original.replace(/\.svg$/i, "-white.svg");
      var next = dark ? white : original;
      if (img.getAttribute("src") !== next) img.setAttribute("src", next);
    }
  }

  function toggle() {
    var next = isDark() ? "light" : "dark";
    save(next);
    apply(next, true);
  }

  if (stored() === null && media && media.addEventListener) {
    media.addEventListener("change", function (event) {
      if (stored() !== null) return;
      apply(event.matches ? "dark" : "light", true);
    });
  }

  function boot() {
    swapLogos(isDark());
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }

  /* Les logos peuvent être réécrits par les menus reconstruits. */
  var observer = new MutationObserver(function () {
    swapLogos(isDark());
  });
  document.addEventListener("DOMContentLoaded", function () {
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["src"],
    });
  });

  window.MBTheme = { apply: apply, toggle: toggle };
})();
