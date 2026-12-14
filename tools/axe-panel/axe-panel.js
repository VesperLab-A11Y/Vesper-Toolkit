// axe-panel.js, Vesper Toolkit
//
// Panneau commun d'AC Scan et d'AC Targeted Scan. Source UNIQUE : ce fichier, inclus dans
// scripts/full-scan.js et scripts/targeted-scan.js par la directive //@include (voir
// tools/build-bookmarklets.mjs). Il remplace les anciens alert() et prompt() par un panneau :
// champ de sélecteur (Targeted Scan), zone d'état annoncée (role="status"), résumé du résultat,
// boutons Copier et Télécharger le JSON.
//
// axe-core est chargé depuis le Toolkit (assets/vendor/axe-4.10.0.min.js), pas depuis un CDN tiers.
// Contraintes du build : ES5, un commentaire est toujours SEUL sur sa ligne, pas de chaîne
// sur plusieurs lignes.

function vesperAxePanel(opts) {
  var AXE_SRC = 'https://toolkit.vesperlab.dev/assets/vendor/axe-4.10.0.min.js';
  var ROOT_ID = 'vl-axe-root';
  var C = {
    bg: 'oklch(0.145 0.008 150)', surface: 'oklch(0.195 0.01 150)', ink: 'oklch(0.93 0.018 85)',
    muted: 'oklch(0.72 0.02 85)', accent: 'oklch(0.83 0.055 128)', danger: '#F0A9A2',
    line: 'rgba(233,223,200,0.16)'
  };

  // Un second clic sur le favori ferme le panneau.
  var existing = document.getElementById(ROOT_ID);
  if (existing) {
    existing.remove();
    return;
  }

  var lastResult = null;
  var scannedCount = 0;

  var root = document.createElement('div');
  root.id = ROOT_ID;
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-label', opts.title);
  root.style.cssText = 'position:fixed;top:24px;right:24px;width:min(420px,92vw);max-height:86vh;z-index:2147483647;' +
    'background:' + C.bg + ';border:1px solid ' + C.accent + ';border-radius:12px;box-shadow:0 18px 48px rgba(0,0,0,.55);' +
    'display:flex;flex-direction:column;overflow:hidden;font:14px/1.5 system-ui,Arial,sans-serif;color:' + C.ink;

  function btn(label, extra) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.style.cssText = 'background:transparent;border:1px solid ' + C.accent + ';color:' + C.accent + ';border-radius:6px;' +
      'padding:0 10px;height:30px;font:700 12px/1 system-ui,Arial,sans-serif;cursor:pointer;' + (extra || '');
    return b;
  }

  var bar = document.createElement('div');
  bar.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 10px;' +
    'background:' + C.surface + ';border-bottom:1px solid ' + C.line;
  var heading = document.createElement('span');
  heading.style.cssText = 'font-weight:700;letter-spacing:.04em';
  heading.textContent = opts.title.toUpperCase();
  var closeBtn = btn('×', 'width:30px;padding:0;font-size:16px;color:' + C.danger + ';border-color:rgba(233,223,200,.3)');
  closeBtn.setAttribute('aria-label', 'Close ' + opts.title);
  bar.appendChild(heading);
  bar.appendChild(closeBtn);
  root.appendChild(bar);

  var body = document.createElement('div');
  body.style.cssText = 'padding:12px;overflow:auto;flex:1';
  root.appendChild(body);

  var input = null;
  if (opts.withSelector) {
    var label = document.createElement('label');
    label.setAttribute('for', 'vl-axe-selector');
    label.style.cssText = 'display:block;font-size:.82rem;margin-bottom:4px';
    label.textContent = 'CSS selector for the area to scan (leave empty for the whole page)';
    input = document.createElement('input');
    input.type = 'text';
    input.id = 'vl-axe-selector';
    input.setAttribute('autocomplete', 'off');
    input.setAttribute('spellcheck', 'false');
    input.style.cssText = 'box-sizing:border-box;width:100%;margin-bottom:8px;padding:7px 9px;border-radius:6px;' +
      'border:1px solid ' + C.line + ';background:' + C.surface + ';color:' + C.ink + ';font:13px ui-monospace,Menlo,Consolas,monospace';
    body.appendChild(label);
    body.appendChild(input);
  }

  var runBtn = btn('Run scan', 'margin-bottom:10px');
  body.appendChild(runBtn);

  var status = document.createElement('div');
  status.setAttribute('role', 'status');
  status.style.cssText = 'font-size:.86rem;min-height:1.4em;margin-bottom:8px';
  body.appendChild(status);

  var results = document.createElement('div');
  body.appendChild(results);

  var foot = document.createElement('div');
  foot.style.cssText = 'padding:8px 12px;border-top:1px solid ' + C.line + ';background:' + C.surface + ';display:flex;gap:8px;flex-wrap:wrap';
  var copyBtn = btn('Copy JSON');
  var dlBtn = btn('Download JSON');
  copyBtn.disabled = true;
  dlBtn.disabled = true;
  copyBtn.style.opacity = dlBtn.style.opacity = '.5';
  foot.appendChild(copyBtn);
  foot.appendChild(dlBtn);
  root.appendChild(foot);

  function say(msg, bad) {
    status.style.color = bad ? C.danger : C.ink;
    status.textContent = msg;
  }

  function enableExport(on) {
    copyBtn.disabled = dlBtn.disabled = !on;
    copyBtn.style.opacity = dlBtn.style.opacity = on ? '1' : '.5';
  }

  // Charge axe-core depuis le Toolkit s'il n'est pas déjà sur la page.
  function ensureAxe() {
    return new Promise(function (resolve, reject) {
      if (typeof window.axe !== 'undefined') { resolve(); return; }
      var s = document.createElement('script');
      s.src = AXE_SRC;
      s.onload = function () { resolve(); };
      s.onerror = function () {
        reject(new Error('Could not load axe-core from toolkit.vesperlab.dev. Check your connection. The site may also block external scripts (CSP).'));
      };
      document.head.appendChild(s);
    });
  }

  // Zone à scanner : toute la page, ou tous les éléments qui correspondent au sélecteur.
  // Un élément contenu dans un autre n'est pas compté deux fois.
  function findTargets() {
    var sel = input ? input.value.trim() : '';
    if (!sel) { return { include: null, count: 0 }; }
    var found;
    try {
      found = document.querySelectorAll(sel);
    } catch (e) {
      return { error: 'That is not a valid CSS selector: ' + sel };
    }
    if (!found.length) { return { error: 'No element found for that selector.' }; }
    var top = Array.prototype.filter.call(found, function (el) {
      return !Array.prototype.some.call(found, function (other) { return other !== el && other.contains(el); });
    });
    return { include: top, count: top.length };
  }

  function showResults(r) {
    results.textContent = '';
    var impacts = ['critical', 'serious', 'moderate', 'minor'];
    var counts = { critical: 0, serious: 0, moderate: 0, minor: 0 };
    r.violations.forEach(function (v) { if (counts[v.impact] !== undefined) { counts[v.impact]++; } });
    var sum = document.createElement('p');
    sum.style.cssText = 'margin:0 0 8px;font-size:.9rem';
    sum.textContent = r.violations.length + ' violation(s): ' + impacts.map(function (k) { return counts[k] + ' ' + k; }).join(', ') +
      '. ' + r.incomplete.length + ' to review manually, ' + r.passes.length + ' rules passed.';
    results.appendChild(sum);
    if (!r.violations.length) { return; }
    var list = document.createElement('ul');
    list.style.cssText = 'margin:0;padding-left:18px;font-size:.84rem';
    r.violations.forEach(function (v) {
      var li = document.createElement('li');
      li.style.marginBottom = '3px';
      li.textContent = v.id + ' (' + (v.impact || 'n/a') + '), ' + v.nodes.length + ' element(s)';
      list.appendChild(li);
    });
    results.appendChild(list);
  }

  function run() {
    enableExport(false);
    results.textContent = '';
    var t = findTargets();
    if (t.error) { say(t.error, true); return; }
    scannedCount = t.count;
    runBtn.disabled = true;
    say('Scanning…');
    ensureAxe().then(function () {
      var context = { exclude: [['#' + ROOT_ID]] };
      if (t.include) { context.include = t.include; }
      return window.axe.run(context, {});
    }).then(function (r) {
      lastResult = r;
      if (window.console) { console.log(r); }
      showResults(r);
      enableExport(true);
      say('Scan done' + (scannedCount ? ' in ' + scannedCount + ' element(s) matching the selector' : '') + '. Copy or download the JSON, then paste or open it in the Vesper Axe-Core Viewer.');
    }).catch(function (e) {
      say('Scan failed: ' + e.message, true);
    }).then(function () {
      runBtn.disabled = false;
      // Le bouton désactivé pendant le scan a fait perdre le focus : on le rend au bouton.
      if (document.activeElement === document.body || document.activeElement === null) { runBtn.focus(); }
    });
  }

  function fallbackCopy(text, done, fail) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      if (ok) { done(); } else { fail(); }
    } catch (e) { fail(); }
  }

  copyBtn.onclick = function () {
    if (!lastResult) { return; }
    var text = JSON.stringify(lastResult);
    var done = function () { say('JSON copied to the clipboard.'); };
    var fail = function () { say('Copy failed. Use Download JSON instead.', true); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text, done, fail); });
    } else {
      fallbackCopy(text, done, fail);
    }
  };

  dlBtn.onclick = function () {
    if (!lastResult) { return; }
    var url = URL.createObjectURL(new Blob([JSON.stringify(lastResult, null, 2)], { type: 'application/json' }));
    var a = document.createElement('a');
    a.href = url;
    a.download = opts.slug + '-' + location.hostname.replace(/[^a-z0-9.-]/gi, '-') + '-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
    say('JSON downloaded.');
  };

  function teardown() {
    root.remove();
    document.removeEventListener('keydown', onKey, true);
  }
  function onKey(e) {
    if (e.key === 'Escape') { teardown(); }
  }
  closeBtn.onclick = teardown;
  runBtn.onclick = run;
  if (input) {
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); run(); }
    });
  }
  document.addEventListener('keydown', onKey, true);

  document.body.appendChild(root);
  if (opts.autorun) {
    runBtn.focus();
    run();
  } else if (input) {
    input.focus();
  } else {
    runBtn.focus();
  }
}
