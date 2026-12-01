/*
  Бенто-коробка Moji: анимация «заказ упакован».
  MojiBento.mount(el) рисует открытую коробку с тортом и возвращает
  { play(done), reset() }. play закрывает крышку, обматывает лентой,
  завязывает бант, клеит наклейку и через ~2,9 с зовёт done.
  Стили в assets/css/bento.css. Облачко берётся из mascot-art.js, если он подключён.
*/
(function () {
  "use strict";
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var uid = 0;
  var STAR = "M0-9Q1.6-1.6 9 0Q1.6 1.6 0 9Q-1.6 1.6-9 0Q-1.6-1.6 0-9Z";
  var SPARKS = [[62, 92, 1], [338, 76, .8], [352, 206, 1.1], [52, 214, .7], [128, 30, .7], [284, 24, 1]];

  function svg(n) {
    var id = function (s) { return "bt" + n + s; };
    var sp = SPARKS.map(function (p, i) {
      return '<g transform="translate(' + p[0] + " " + p[1] + ") scale(" + p[2] + ')"><path class="bt-spark" style="--i:' + i + '" d="' + STAR + '" fill="' + (i % 2 ? "#d4a85a" : "#012cd3") + '"/></g>';
    }).join("");
    return '<svg class="bt" viewBox="40 12 320 290" aria-hidden="true">' +
      "<defs>" +
      '<linearGradient id="' + id("t") + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffdf9"/><stop offset="1" stop-color="#ede3d3"/></linearGradient>' +
      '<linearGradient id="' + id("f") + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eee5d7"/><stop offset="1" stop-color="#ddd0bb"/></linearGradient>' +
      '<linearGradient id="' + id("i") + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfbfa6"/><stop offset=".35" stop-color="#e9dfcf"/><stop offset="1" stop-color="#f3ece1"/></linearGradient>' +
      '<radialGradient id="' + id("c") + '" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#fffdf8"/><stop offset="1" stop-color="#efe3cf"/></radialGradient>' +
      '<linearGradient id="' + id("s") + '" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#d9c6a8"/><stop offset=".5" stop-color="#ecdfca"/><stop offset="1" stop-color="#d2bd9c"/></linearGradient>' +
      "</defs>" +
      '<ellipse class="bt-shadow" cx="200" cy="284" rx="140" ry="12" fill="#16140f" opacity=".14"/>' +
      '<g class="bt-box">' +
        '<path d="M90 222V266Q90 276 100 276H300Q310 276 310 266V222Z" fill="url(#' + id("f") + ')"/>' +
        '<text class="bt-brand" x="142" y="266" text-anchor="middle">moji</text>' +
        '<rect x="90" y="62" width="220" height="166" rx="10" fill="#fbf8f3" stroke="#e2d8c8" stroke-width="1.5"/>' +
        '<rect x="100" y="72" width="200" height="146" rx="6" fill="url(#' + id("i") + ')"/>' +
        '<g class="bt-cake">' +
          '<ellipse cx="200" cy="166" rx="74" ry="50" fill="url(#' + id("s") + ')"/>' +
          '<ellipse cx="200" cy="152" rx="74" ry="50" fill="url(#' + id("c") + ')"/>' +
          '<ellipse cx="200" cy="152" rx="64" ry="42" fill="none" stroke="#012cd3" stroke-width="4.5" stroke-dasharray="0.1 9" stroke-linecap="round"/>' +
          '<text class="bt-word" x="200" y="160" text-anchor="middle" transform="translate(0 40) scale(1 .75)">moji</text>' +
          '<g fill="#b3283f"><circle cx="160" cy="128" r="5"/><circle cx="244" cy="136" r="5"/><circle cx="226" cy="182" r="5"/></g>' +
          '<g fill="#1f2a6b"><circle cx="170" cy="180" r="4.5"/><circle cx="238" cy="120" r="4.5"/></g>' +
          '<g fill="#fff" opacity=".7"><circle cx="158.5" cy="126.5" r="1.5"/><circle cx="242.5" cy="134.5" r="1.5"/><circle cx="224.5" cy="180.5" r="1.5"/></g>' +
        "</g>" +
        '<g class="bt-lid">' +
          '<rect x="90" y="58" width="220" height="172" rx="10" fill="url(#' + id("t") + ')" stroke="#e2d8c8" stroke-width="1.5"/>' +
          '<rect x="99" y="67" width="202" height="154" rx="6" fill="none" stroke="#eadfcf" stroke-width="1.5"/>' +
          '<path d="M90 222V242Q90 248 96 248H304Q310 248 310 242V222Z" fill="#f6f0e6"/>' +
          '<rect x="92" y="248" width="216" height="3" rx="1.5" fill="#16140f" opacity=".07"/>' +
        "</g>" +
        '<circle class="bt-puff bt-puff-l" cx="92" cy="246" r="9" fill="#fff"/><circle class="bt-puff bt-puff-r" cx="308" cy="246" r="9" fill="#fff"/>' +
        '<path class="bt-rib bt-rib-v" d="M200 58V276" pathLength="1"/>' +
        '<path class="bt-rib bt-rib-h" d="M90 140H310" pathLength="1"/>' +
        '<path class="bt-sheen bt-rib-v" d="M195 58V276" pathLength="1"/>' +
        '<path class="bt-sheen bt-rib-h" d="M90 135H310" pathLength="1"/>' +
        '<g transform="translate(200 140)"><g class="bt-bow">' +
          '<path d="M-3 4-20 36-10 37-1 10ZM3 4 20 36 10 37 1 10Z" fill="#0020a3"/>' +
          '<g class="bt-loop bt-loop-l"><path d="M0 0C-12-24-46-28-48-6-50 12-20 12 0 0Z" fill="#0a37e0"/><path d="M-8-6C-18-16-36-18-38-8" fill="none" stroke="#4d6cff" stroke-width="3" stroke-linecap="round" opacity=".7"/></g>' +
          '<g class="bt-loop bt-loop-r"><path d="M0 0C12-24 46-28 48-6 50 12 20 12 0 0Z" fill="#0a37e0"/><path d="M8-6C18-16 36-18 38-8" fill="none" stroke="#4d6cff" stroke-width="3" stroke-linecap="round" opacity=".7"/></g>' +
          '<ellipse rx="9" ry="8" fill="#012cd3"/><ellipse cx="-2" cy="-2.5" rx="3.5" ry="2" fill="#6b85ff" opacity=".6"/>' +
        "</g></g>" +
        '<g transform="translate(262 194) rotate(-8) scale(1 .8)"><g class="bt-sticker">' +
          '<circle r="24" fill="#012cd3"/><circle r="24" fill="none" stroke="#fff" stroke-width="1" opacity=".25"/>' +
          '<svg class="bt-cloud" x="-17" y="-13" width="34" height="26"></svg>' +
        "</g></g>" +
      "</g>" + sp + "</svg>";
  }

  function mount(el) {
    var n = ++uid;
    el.classList.add("bento");
    el.insertAdjacentHTML("afterbegin", svg(n));
    var cloud = el.querySelector(".bt-cloud");
    if (window.MOJI_ART && cloud) {
      var tmp = document.createElement("div"); tmp.innerHTML = window.MOJI_ART.cloud;
      var src = tmp.firstChild; cloud.setAttribute("viewBox", src.getAttribute("viewBox")); cloud.innerHTML = src.innerHTML;
    }
    var timer = 0;
    return {
      play: function (done) {
        clearTimeout(timer);
        el.classList.remove("is-packed"); void el.offsetWidth;   // перезапуск анимации
        el.classList.add("is-packed");
        timer = setTimeout(function () { if (done) done(); }, reduce ? 50 : 2900);
      },
      reset: function () { clearTimeout(timer); el.classList.remove("is-packed"); }
    };
  }
  window.MojiBento = { mount: mount };
})();
