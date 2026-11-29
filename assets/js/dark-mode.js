/* ==========================================================================
   MODE SOMBRE — bascule + mémorisation
   Le thème est appliqué avant le premier rendu par un script inline dans le
   <head> ; ce fichier ajoute le bouton (soleil / lune) dans l'en-tête,
   gère le clic, la mémoire locale et le suivi du réglage système.
   ========================================================================== */
(function () {
  "use strict";

  var KEY = "mb-theme";
  var root = document.documentElement;
  var media = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;

  /* Pages Benali Cars : le contenu reste celui du mode clair, seuls l'en-tête
     et le dock flottant passent en sombre (attribut data-chrome). */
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
    var dark = theme === "dark";
    var chromeOnly = dark && isCarsPage();

    root.removeAttribute("data-theme");
    root.removeAttribute("data-chrome");

    if (chromeOnly) {
      root.setAttribute("data-chrome", "dark");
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
    sync();
  }

  var toggles = [];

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

  function sync() {
    var dark = isDark();
    toggles.forEach(function (button) {
      button.setAttribute("aria-pressed", dark ? "true" : "false");
      button.setAttribute("aria-label", dark ? "Passer au mode clair" : "Passer au mode sombre");
      button.setAttribute("title", dark ? "Mode clair" : "Mode sombre");
    });
  }

  function toggle() {
    var next = isDark() ? "light" : "dark";
    save(next);
    apply(next, true);
  }

  var SUN =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">' +
    '<circle cx="12" cy="12" r="4.2"/>' +
    '<path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.4 5.4l1.6 1.6M17 17l1.6 1.6M18.6 5.4L17 7M7 17l-1.6 1.6"/>' +
    "</svg>";

  var MOON =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M20.5 14.4A8.6 8.6 0 0 1 9.6 3.5 8.9 8.9 0 1 0 20.5 14.4Z"/>' +
    "</svg>";

  function mount() {
    if (document.querySelector(".mb-theme-toggle")) return;
    var host = document.querySelector(".header-area .nav-right-item");
    if (!host) host = document.querySelector(".nav-right-item");
    if (!host) return;

    var button = document.createElement("button");
    button.type = "button";
    button.className = "mb-theme-toggle";
    button.innerHTML =
      '<span class="mb-theme-toggle__icon mb-theme-toggle__icon--sun">' + SUN + "</span>" +
      '<span class="mb-theme-toggle__icon mb-theme-toggle__icon--moon">' + MOON + "</span>";
    button.addEventListener("click", toggle);
    host.insertBefore(button, host.firstChild);
    toggles.push(button);
    sync();
  }

  if (stored() === null && media && media.addEventListener) {
    media.addEventListener("change", function (event) {
      if (stored() !== null) return;
      apply(event.matches ? "dark" : "light", true);
    });
  }

  function boot() {
    mount();
    swapLogos(isDark());
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }

  /* Les menus reconstruits (overlay, navigation) peuvent retirer le bouton. */
  var observer = new MutationObserver(function () {
    if (!document.querySelector(".mb-theme-toggle")) mount();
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
