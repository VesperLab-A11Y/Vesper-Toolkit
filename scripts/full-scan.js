// AC Scan
// Ouvre un panneau, lance axe-core sur toute la page et permet de copier ou télécharger le résultat JSON.
// axe-core est servi par le Toolkit (assets/vendor/axe-4.10.0.min.js). Le panneau est commun avec
// AC Targeted Scan : source unique dans tools/axe-panel/axe-panel.js, incluse au build.
(function () {
  'use strict';
  try {
//@include tools/axe-panel/axe-panel.js
    vesperAxePanel({ title: 'AC Scan', slug: 'ac-scan', withSelector: false, autorun: true });
  } catch (e) {
    alert('Error: ' + e.message);
  }
})();
