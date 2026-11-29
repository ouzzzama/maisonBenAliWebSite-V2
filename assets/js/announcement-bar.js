/* Maison Benali — bandeau d'annonce piloté par le CRM.
 *
 * Le HTML livre un bandeau complet ; ce script le remplace par le contenu
 * saisi dans CRM → Bandeau du site (/api/public/announcement). Sans réseau ou
 * sans CRM joignable, le bandeau d'origine reste affiché tel quel.
 */
(function () {
  "use strict";

  var HOLD = 10; /* secondes d'affichage d'un message */
  var SLIDE = 1.4; /* durée du glissement vers le message suivant */

  function crmBase() {
    return String(
      window.MB_CRM_URL || document.documentElement.getAttribute("data-crm-url") || ""
    ).replace(/\/$/, "");
  }

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* Le rythme du carrousel dépend du nombre de messages : on regénère la
     keyframe pour que chaque slide s'arrête puis glisse, quel que soit le
     nombre de messages saisi dans le CRM. */
  function schedule(track, count) {
    var step = HOLD + SLIDE;
    var total = (count + 1) * step;
    var rules = ["0%{transform:translateX(0)}"];

    for (var i = 0; i <= count; i += 1) {
      var holdEnd = ((i * step + HOLD) / total) * 100;
      rules.push(holdEnd.toFixed(4) + "%{transform:translateX(-" + i * 100 + "%)}");
      if (i < count) {
        var slideEnd = (((i + 1) * step) / total) * 100;
        rules.push(slideEnd.toFixed(4) + "%{transform:translateX(-" + (i + 1) * 100 + "%)}");
      }
    }

    var style = document.getElementById("mb-announce-keyframes");
    if (!style) {
      style = document.createElement("style");
      style.id = "mb-announce-keyframes";
      document.head.appendChild(style);
    }
    style.textContent = "@keyframes mbAnnounceTicker{" + rules.join("") + "}";

    track.style.animation = "none";
    void track.offsetWidth; /* force le redémarrage de l'animation */
    track.style.animation = "mbAnnounceTicker " + total + "s linear infinite";
  }

  function render(bar, data) {
    if (!data) return;

    if (data.active === false) {
      bar.style.display = "none";
      return;
    }

    var badge = bar.querySelector(".announce-badge");
    if (badge && data.badge) {
      badge.innerHTML =
        '<span class="announce-label" style="animation:none;opacity:1">' + esc(data.badge) + "</span>";
    }

    var cta = bar.querySelector(".announce-cta");
    if (cta) {
      if (data.ctaLabel) {
        cta.innerHTML = esc(data.ctaLabel) + ' <i class="far fa-arrow-right"></i>';
      }
      if (data.ctaHref) cta.setAttribute("href", data.ctaHref);
    }

    var items = (data.items || []).filter(function (item) {
      return item && (item.title || item.detail);
    });
    if (!items.length) return;

    var track = bar.querySelector(".announce-track");
    if (!track) return;

    var html = "";
    var slides = items.slice();
    /* une copie du premier message ferme la boucle, comme dans le HTML d'origine */
    if (items.length > 1) slides.push(items[0]);

    for (var i = 0; i < slides.length; i += 1) {
      html +=
        '<span class="announce-item"' +
        (i === slides.length - 1 && items.length > 1 ? ' aria-hidden="true"' : "") +
        "><strong>" +
        esc(slides[i].title) +
        '</strong><span class="announce-sep">·</span><span>' +
        esc(slides[i].detail) +
        "</span></span>";
    }
    track.innerHTML = html;

    if (items.length > 1) schedule(track, items.length);
    else track.style.animation = "none";
  }

  function init() {
    var bar = document.querySelector(".hero-announce-bar");
    var base = crmBase();
    if (!bar || !base) return;

    fetch(base + "/api/public/announcement", { cache: "no-store" })
      .then(function (response) {
        if (!response.ok) throw new Error("HTTP " + response.status);
        return response.json();
      })
      .then(function (data) {
        render(bar, data);
      })
      .catch(function () {
        /* le contenu livré dans le HTML reste en place */
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
