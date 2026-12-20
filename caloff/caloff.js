/* CalOff site behaviour, shared by every page under /caloff/.
   Everything here is an enhancement: each page reads and works with it off. */
(function () {
  'use strict';

  // Old links from the App Store listing point at /caloff/#privacy and
  // /caloff/#terms, from when the legal pages lived inside the home page.
  var legacy = { '#privacy': 'privacy/', '#terms': 'terms/', '#support': 'support/' };
  if (/^\/caloff\/?$/.test(location.pathname) && legacy[location.hash]) {
    location.replace('/caloff/' + legacy[location.hash]);
    return;
  }

  // The hairline under the bar appears only once content scrolls beneath it.
  var bar = document.querySelector('.bar');
  var dock = document.querySelector('.dock');
  var hero = document.querySelector('[data-hero]');
  function onScroll() {
    if (bar) bar.classList.toggle('is-stuck', window.scrollY > 4);
    if (dock) {
      var past = hero ? hero.getBoundingClientRect().bottom < 0 : window.scrollY > 520;
      var nearEnd = (window.innerHeight + window.scrollY) > (document.body.scrollHeight - 260);
      dock.classList.toggle('show', past && !nearEnd);
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Prices: US dollars by default, pesos for visitors in the Philippines,
  // because those are the two storefronts CalOff is priced for.
  var ph = false;
  try {
    ph = Intl.DateTimeFormat().resolvedOptions().timeZone === 'Asia/Manila' ||
         /-PH$/i.test(navigator.language || '');
  } catch (e) {}
  if (ph) {
    document.documentElement.classList.add('in-ph');
    Array.prototype.forEach.call(document.querySelectorAll('[data-php]'), function (el) {
      el.textContent = el.getAttribute('data-php');
    });
  }

  // Dish pages: calories for any number of pieces, bowls or grams.
  var portion = document.querySelector('[data-portion]');
  if (portion) {
    var unitG = +portion.getAttribute('data-unit-g');
    var unitV = portion.getAttribute('data-unit-v').split(',').map(Number);
    var per100 = portion.getAttribute('data-per100').split(',').map(Number);
    var qty = portion.querySelector('input');
    var unit = portion.querySelector('select');
    var out = portion.querySelector('output');
    var one = function (v) { return (Math.round(v * 10) / 10).toLocaleString('en-US'); };
    var show = function () {
      var n = parseFloat(qty.value.replace(',', '.'));
      if (!(n > 0) || n > 100000) { out.innerHTML = '<b>&ndash;</b><span>Type an amount above zero.</span>'; return; }
      var v = (unit.value === 'g' ? per100 : unitV).map(function (x) { return x * (unit.value === 'g' ? n / 100 : n); });
      out.innerHTML = '<b>' + Math.round(v[0]).toLocaleString('en-US') + ' kcal</b><span>' + one(v[1]) + ' g protein &middot; ' + one(v[2]) + ' g carbs &middot; ' + one(v[3]) + ' g fat</span>';
    };
    portion.addEventListener('submit', function (e) { e.preventDefault(); show(); });
    qty.addEventListener('input', show);
    unit.addEventListener('change', function () {
      var n = parseFloat(qty.value.replace(',', '.'));
      if (n > 0) qty.value = Math.round((unit.value === 'g' ? n * unitG : n / unitG) * 10) / 10 || 1;
      show();
    });
    show();
  }
})();
