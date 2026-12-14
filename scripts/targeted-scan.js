// AC Targeted Scan
// Comme AC Scan, mais restreint à un sélecteur CSS précis (voir 🦇 CSS Selector pour l'obtenir).
// Tous les éléments qui correspondent au sélecteur sont scannés, pas seulement le premier.
// Le panneau est commun avec AC Scan : source unique dans tools/axe-panel/axe-panel.js.
(function () {
  'use strict';
  try {
//@include tools/axe-panel/axe-panel.js
    vesperAxePanel({ title: 'AC Targeted Scan', slug: 'ac-targeted-scan', withSelector: true, autorun: false });
  } catch (e) {
    alert('Error: ' + e.message);
  }
})();
