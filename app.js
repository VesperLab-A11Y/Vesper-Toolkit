/* Vesper Toolkit : langue (FR/EN) et boutons « Copier le code ».
   Le texte par défaut du HTML est en anglais ; ce script le remplace par la langue choisie.
   Les liens des bookmarklets (href) sont injectés par tools/build-bookmarklets.mjs. */
(function () {
  'use strict';
  var LS = 'vesperlab-toolkit:lang';
  var dicts = {}, lang = 'en';

  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function t(key) { var d = dicts[lang]; return d && d.ui[key] != null ? d.ui[key] : ''; }

  // Applique la langue : textes simples (data-i18n) et blocs HTML maison (data-i18n-html).
  function apply() {
    var ui = dicts[lang].ui;
    document.documentElement.lang = lang;
    Array.prototype.forEach.call(document.querySelectorAll('[data-i18n]'), function (el) {
      var v = ui[el.getAttribute('data-i18n')];
      if (v != null) el.textContent = v;
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-i18n-html]'), function (el) {
      var v = ui[el.getAttribute('data-i18n-html')];
      if (v == null) v = ui['h_' + el.getAttribute('data-i18n-html').replace(/^h_/, '')];
      if (v != null) el.innerHTML = v; // contenu écrit par nous, jamais de saisie
    });
    var c = document.getElementById('compassLink');
    if (c) c.setAttribute('href', 'https://compass.vesperlab.dev/?lang=' + lang);
    if (window.VesperNav) window.VesperNav.setLang(lang);
  }
  function setLang(next) {
    if (!dicts[next]) return;
    lang = next;
    lsSet(LS, next);
    apply();
  }

  // La pastille de langue de l'en-tête : on change la langue sans recharger la page.
  document.addEventListener('vesper-nav:lang', function (e) { e.preventDefault(); setLang(e.detail.lang); });

  // ---- Aides dépliables : bouton + aria-expanded (l'état est annoncé à chaque ouverture ou fermeture)
  Array.prototype.forEach.call(document.querySelectorAll('.tk-disc-btn'), function (btn) {
    var panel = document.getElementById(btn.getAttribute('aria-controls'));
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', String(open));
      panel.hidden = !open;
    });
  });

  // ---- Boutons « Copier le code » : on lit le href du lien voisin (source unique, injectée par le script de build)
  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(ta);
      ta.focus(); ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }
  Array.prototype.forEach.call(document.querySelectorAll('.tk-actions'), function (row) {
    var drag = row.querySelector('.tk-drag');
    if (!drag) return; // la carte Compass n'a rien à glisser
    var copyBtn = row.querySelector('.tk-copy');
    var status = row.parentElement.querySelector('.tk-status');
    // Le lien à glisser ne fait rien au clic : il n'existe que pour être déposé dans la barre de favoris.
    drag.addEventListener('click', function (e) { e.preventDefault(); });
    copyBtn.addEventListener('click', function () {
      var code = drag.getAttribute('href');
      if (!code || code === 'javascript:void 0') { status.textContent = t('copyNoCode'); return; }
      var done = function () { status.textContent = t('copyDone'); };
      var fail = function () { status.textContent = fallbackCopy(code) ? t('copyDone') : t('copyFail'); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(done, fail);
      else fail();
    });
  });

  // ---- Démarrage : ?lang= prime sur le choix enregistré, puis la langue du navigateur
  function load(l) { return fetch('i18n/' + l + '.json').then(function (r) { if (!r.ok) throw new Error(l); return r.json(); }); }
  Promise.all([load('fr'), load('en')]).then(function (res) {
    dicts = { fr: res[0], en: res[1] };
    var m = /[?&]lang=(fr|en)\b/.exec(location.search);
    var want = (m && m[1]) || lsGet(LS) || ((navigator.language || '').toLowerCase().indexOf('fr') === 0 ? 'fr' : 'en');
    setLang(want);
  }).catch(function () { /* sans dictionnaire, le texte anglais du HTML reste affiché */ });
})();
