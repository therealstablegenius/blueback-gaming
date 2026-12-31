// BB PRESENTED BY — the Grand Lobby's one sponsor slot.
// Howard Rice Media, 2026-12-27: one clean "Presented By" slot on the
// lobby, house-controlled, no ad network, no trackers, no auction.
//
// HOW A SPONSOR GETS HERE: a person edits BB_SPONSOR below, by hand,
// and nothing else changes. There is no admin page, no external call,
// no script from anywhere else. When BB_SPONSOR is null the slot is
// the house's own card — the floor presenting itself — so the lobby
// never shows an empty hole and never invents a sponsor.
//
// DAILY-3 PROTECTION (the standing rule for this layer): this slot is
// an ordinary in-flow section of the page. It never overlays, never
// delays, never gates a game door — a returning player's first taps
// land on games exactly as if the slot were not here.
(function () {
  "use strict";

  /* ================= HOUSE CONFIG — EDIT BY HAND ONLY =================
     No sponsor this season:
       var BB_SPONSOR = null;
     A sponsor, when Howard signs one:
       var BB_SPONSOR = {
         name: "Sponsor Name",
         line: "One line, in the sponsor's own plain words.",
         href: "https://sponsor.example/"   // optional; https only
       };
  ==================================================================== */
  var BB_SPONSOR = null;

  var slot = document.getElementById("presented-by");
  if (!slot) return;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  var card = el("div", "pb-card");
  card.appendChild(el("span", "pb-eyebrow", "PRESENTED BY"));

  if (BB_SPONSOR && typeof BB_SPONSOR.name === "string" && BB_SPONSOR.name) {
    card.appendChild(el("h2", "pb-name", BB_SPONSOR.name));
    if (BB_SPONSOR.line) card.appendChild(el("p", "pb-line", String(BB_SPONSOR.line)));
    if (typeof BB_SPONSOR.href === "string" && /^https:\/\//i.test(BB_SPONSOR.href)) {
      var a = el("a", "pb-link", "Visit " + BB_SPONSOR.name + " ↗");
      a.href = BB_SPONSOR.href;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      card.appendChild(a);
    }
  } else {
    card.appendChild(el("h2", "pb-name", "Howard Rice Media"));
    card.appendChild(el("p", "pb-line",
      "The house presents its own floor — every game here is built, dealt and hosted by Howard Rice Media, Kansas City."));
    var enter = el("a", "pb-link", "Enter the casino floor →");
    enter.href = "/casino-floor/";
    card.appendChild(enter);
  }

  slot.appendChild(card);
})();
