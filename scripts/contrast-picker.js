// Contrast
// Clique sur un élément de texte, puis sur un élément de fond : calcule le ratio de contraste
// WCAG entre les deux et donne le verdict AA/AAA, en tenant compte de la taille détectée du texte.
(function () {
  'use strict';
  try {
    // Noyau commun des annexes (source unique : tools/annexe/annexe-core.js), inclus au build.
//@include tools/annexe/annexe-core.js
    var VA = vesperAnnexeFactory();

    // Évite d'activer l'outil deux fois de suite si on reclique sur le favori pendant qu'il tourne déjà.
    if (window.__vlPicking) {
      return;
    }
    // Un second clic sur le favori pendant que le résultat est affiché referme le panneau.
    var existingPanel = document.getElementById('vl-contrast-panel');
    if (existingPanel) {
      existingPanel.remove();
      return;
    }

    var overlay, badge, prevCursor;

    // getComputedStyle peut renvoyer n'importe quel espace de couleur CSS moderne (oklch(),
    // lab(), hsl()...), pas seulement rgb()/rgba(), les palettes Vesper Lab elles-mêmes sont
    // en oklch(). Relire la chaîne fillStyle après coup ne suffit pas : certains moteurs la
    // renvoient telle quelle sans la convertir (ex. "oklch(...)" reste "oklch(...)"). Il faut
    // vraiment dessiner un pixel avec cette couleur et relire sa valeur RVB effective.
    var vlColorCanvasCtx = null;
    function parseColor(str) {
      if (!str) return null;
      if (!vlColorCanvasCtx) {
        var c = document.createElement('canvas');
        c.width = c.height = 1;
        vlColorCanvasCtx = c.getContext('2d', { willReadFrequently: true });
      }
      vlColorCanvasCtx.clearRect(0, 0, 1, 1);
      try { vlColorCanvasCtx.fillStyle = str; } catch (e) { return null; }
      vlColorCanvasCtx.fillRect(0, 0, 1, 1);
      var d = vlColorCanvasCtx.getImageData(0, 0, 1, 1).data;
      return { r: d[0], g: d[1], b: d[2], a: d[3] / 255 };
    }

    // Le fond réel d'un élément n'est pas forcément le sien : s'il est transparent, il faut
    // composer avec les fonds de ses parents (en partant de la racine, blanc par défaut).
    function effectiveBackground(el) {
      var chain = [];
      var node = el;
      while (node) {
        var bg = parseColor(getComputedStyle(node).backgroundColor);
        if (bg && bg.a > 0) chain.unshift(bg);
        node = node.parentElement;
      }
      var result = { r: 255, g: 255, b: 255 };
      for (var i = 0; i < chain.length; i++) {
        var c = chain[i];
        result = {
          r: c.r * c.a + result.r * (1 - c.a),
          g: c.g * c.a + result.g * (1 - c.a),
          b: c.b * c.a + result.b * (1 - c.a)
        };
      }
      return result;
    }

    function luminance(rgb) {
      var chans = [rgb.r, rgb.g, rgb.b].map(function (c) {
        c = c / 255;
        return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * chans[0] + 0.7152 * chans[1] + 0.0722 * chans[2];
    }

    function contrastRatio(rgb1, rgb2) {
      var l1 = luminance(rgb1), l2 = luminance(rgb2);
      var lighter = Math.max(l1, l2), darker = Math.min(l1, l2);
      return (lighter + 0.05) / (darker + 0.05);
    }

    function verdictRow(label, pass) {
      return '<span style="color:' + (pass ? 'oklch(0.83 0.055 128)' : '#F0A9A2') + '">' +
        (pass ? '✓ PASS' : '✗ FAIL') + '</span> ' + label;
    }

    // Un clic peut tomber dans le padding d'un conteneur (ex. un <blockquote> autour d'un
    // <p>) : e.target renvoie alors le conteneur, dont le color hérité n'a souvent rien à voir
    // avec le texte visible qu'on voulait mesurer. hasDirectText() détecte ce cas pour le
    // rejeter à l'étape TEXTE plutôt que de lire une couleur qui n'est pas celle des lettres.
    function hasDirectText(el) {
      for (var i = 0; i < el.childNodes.length; i++) {
        var n = el.childNodes[i];
        if (n.nodeType === 3 && n.textContent.trim().length > 0) return true;
      }
      return false;
    }

    function describeEl(el) {
      var cls = (typeof el.className === 'string' && el.className.trim())
        ? '.' + el.className.trim().split(/\s+/).join('.') : '';
      return el.tagName.toLowerCase() + cls;
    }

    function esc(v) {
      return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
      });
    }

    // Couleur RVB (0 à 255, éventuellement décimale) en code hexadécimal #RRGGBB.
    function hexOf(rgb) {
      function h(n) { var v = Math.max(0, Math.min(255, Math.round(n))).toString(16); return v.length < 2 ? '0' + v : v; }
      return ('#' + h(rgb.r) + h(rgb.g) + h(rgb.b)).toUpperCase();
    }

    // Sélecteur CSS lisible pour retrouver l'élément (id unique, sinon chemin avec nth-of-type).
    function selectorOf(el) {
      var parts = [];
      var node = el;
      while (node && node.nodeType === 1 && node !== document.documentElement) {
        if (node.id && document.querySelectorAll('#' + CSS.escape(node.id)).length === 1) {
          parts.unshift('#' + CSS.escape(node.id));
          break;
        }
        var part = node.tagName.toLowerCase();
        var sibs = Array.prototype.filter.call(node.parentElement.children, function (c) { return c.tagName === node.tagName; });
        if (sibs.length > 1) part += ':nth-of-type(' + (Array.prototype.indexOf.call(sibs, node) + 1) + ')';
        parts.unshift(part);
        node = node.parentElement;
      }
      return parts.join(' > ');
    }

    // Les paires mesurées s'accumulent tant que la page reste ouverte, pour produire une seule annexe.
    window.__vlContrastPairs = window.__vlContrastPairs || [];
    var pairs = window.__vlContrastPairs;

    function buildAnnex() {
      var rows = pairs.map(function (p) {
        var need = p.isLarge ? 3 : 4.5;
        var status = p.ratio >= need ? 'pass' : 'fail';
        return { status: status, cells: {
          fg: { hex: p.fg },
          bg: { hex: p.bg },
          ratio: p.ratio,
          size: p.size,
          aa: p.aa ? 'Pass' : 'Fail',
          aaa: p.aaa ? 'Pass' : 'Fail',
          wcag: '1.4.3, 1.4.6',
          textEl: p.textSel,
          bgEl: p.bgSel
        } };
      });
      var failing = rows.filter(function (r) { return r.status === 'fail'; }).length;
      return VA.create({
        lang: 'en',
        tool: { slug: 'contrast-picker', name: 'Contrast', url: 'https://toolkit.vesperlab.dev/#tool-contrast', build: '2026-12' },
        page: { url: location.href, title: document.title, lang: document.documentElement.lang || '', scannedAt: new Date().toISOString() },
        title: 'Contrast: ' + location.hostname,
        summary: [
          { id: 'pairs', label: 'pairs measured', value: rows.length },
          { id: 'fail', label: 'below AA', value: failing, status: failing ? 'fail' : undefined }
        ],
        tables: [{ id: 'pairs', title: 'Colour pairs (' + rows.length + ')', columns: [
          { id: 'fg', label: 'Text colour', type: 'color' },
          { id: 'bg', label: 'Background', type: 'color' },
          { id: 'ratio', label: 'Ratio', type: 'number', digits: 2 },
          { id: 'size', label: 'Text size', type: 'text' },
          { id: 'aa', label: 'AA', type: 'text' },
          { id: 'aaa', label: 'AAA', type: 'text' },
          { id: 'wcag', label: 'WCAG', type: 'wcag' },
          { id: 'textEl', label: 'Text element', type: 'code' },
          { id: 'bgEl', label: 'Background element', type: 'code' }
        ], rows: rows }],
        notes: ['Ratios use the WCAG 2.x formula. The AA result uses the 3:1 threshold for large text and 4.5:1 for normal text, from the size detected on the page. For a UI component or an icon, the threshold is 3:1 (criterion 1.4.11).']
      });
    }

    function save(text, type, ext) {
      var url = URL.createObjectURL(new Blob([text], { type: type }));
      var a = document.createElement('a');
      a.href = url;
      a.download = 'annexe-contrast-' + location.hostname.replace(/[^a-z0-9.-]/gi, '-') + '-' + new Date().toISOString().slice(0, 10) + ext;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
    }

    function swatch(rgb) {
      return '<span style="display:inline-block;width:10px;height:10px;border-radius:2px;' +
        'border:1px solid rgba(237,231,218,.3);background:rgb(' + Math.round(rgb.r) + ',' +
        Math.round(rgb.g) + ',' + Math.round(rgb.b) + ');vertical-align:-1px;margin-right:5px"></span>';
    }

    // Panneau de résultat, sur le modèle visuel d'ARIA Reader / Headings.
    function buildPanel(textEl, bgEl) {
      var textColor = parseColor(getComputedStyle(textEl).color);
      var bgColor = effectiveBackground(bgEl);
      // Un texte semi-transparent se compose sur le fond avant de mesurer.
      if (textColor && textColor.a < 1) {
        textColor = {
          r: textColor.r * textColor.a + bgColor.r * (1 - textColor.a),
          g: textColor.g * textColor.a + bgColor.g * (1 - textColor.a),
          b: textColor.b * textColor.a + bgColor.b * (1 - textColor.a)
        };
      }
      var ratio = contrastRatio(textColor, bgColor);

      var fontSizePx = parseFloat(getComputedStyle(textEl).fontSize) || 0;
      var weight = getComputedStyle(textEl).fontWeight;
      var isBold = weight === 'bold' || parseInt(weight, 10) >= 700;
      var isLarge = fontSizePx >= 24 || (isBold && fontSizePx >= 18.66);

      var aaNormal = ratio >= 4.5, aaaNormal = ratio >= 7;
      var aaLarge = ratio >= 3, aaaLarge = ratio >= 4.5;

      var panel = document.createElement('div');
      panel.id = 'vl-contrast-panel';
      panel.setAttribute('role', 'dialog');
      panel.setAttribute('aria-label', 'Contrast result');
      panel.style.cssText = 'position:fixed;top:24px;right:24px;width:min(400px,92vw);' +
        'max-height:86vh;z-index:2147483647;background:oklch(0.145 0.008 150);border:1px solid oklch(0.83 0.055 128);' +
        'border-radius:12px;box-shadow:0 18px 48px rgba(0,0,0,.55);display:flex;flex-direction:column;' +
        'overflow:hidden;font:14px/1.5 system-ui,Arial,sans-serif;color:oklch(0.93 0.018 85)';

      var bar = document.createElement('div');
      bar.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:12px;' +
        'padding:8px 10px;background:oklch(0.195 0.01 150);border-bottom:1px solid rgba(237,231,218,.16)';
      bar.innerHTML = '<span style="font-weight:700;letter-spacing:.04em">CONTRAST</span>';
      var closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.textContent = '×';
      closeBtn.setAttribute('aria-label', 'Close');
      closeBtn.style.cssText = 'background:transparent;border:1px solid rgba(237,231,218,.3);color:#F0A9A2;' +
        'border-radius:6px;width:28px;height:28px;font-size:16px;cursor:pointer';
      closeBtn.onclick = teardown;
      bar.appendChild(closeBtn);

      var body = document.createElement('div');
      body.style.cssText = 'padding:14px;overflow:auto';

      function row(label, value) {
        var d = document.createElement('div');
        d.style.cssText = 'margin-bottom:10px';
        d.innerHTML = '<div style="font-size:.74rem;text-transform:uppercase;letter-spacing:.07em;' +
          'color:oklch(0.83 0.055 128);margin-bottom:2px">' + label + '</div><div style="font-size:.92rem">' + value + '</div>';
        return d;
      }

      var ratioBox = document.createElement('div');
      ratioBox.style.cssText = 'margin-bottom:12px;padding:10px 12px;background:oklch(0.195 0.01 150);border-radius:8px;' +
        'border:1px solid rgba(237,231,218,.14);text-align:center';
      ratioBox.innerHTML = '<div style="font-size:1.6rem;font-weight:700;color:oklch(0.83 0.055 128)">' +
        ratio.toFixed(2) + ':1</div><div style="font-size:.78rem;opacity:.7">contrast ratio</div>';
      body.appendChild(ratioBox);

      body.appendChild(row('Picked elements',
        swatch(textColor) + 'Text: ' + esc(describeEl(textEl)) + ' <code>' + hexOf(textColor) + '</code><br>' +
        swatch(bgColor) + 'Background: ' + esc(describeEl(bgEl)) + ' <code>' + hexOf(bgColor) + '</code>'));

      body.appendChild(row('Detected text size', fontSizePx.toFixed(1) + 'px' + (isBold ? ' bold' : '') +
        ', treated as ' + (isLarge ? 'LARGE' : 'normal') + ' text'));

      body.appendChild(row('Normal text',
        verdictRow('AA (4.5:1)', aaNormal) + '<br>' + verdictRow('AAA (7:1)', aaaNormal)));
      body.appendChild(row('Large text',
        verdictRow('AA (3:1)', aaLarge) + '<br>' + verdictRow('AAA (4.5:1)', aaaLarge)));

      var note = document.createElement('div');
      note.style.cssText = 'font-size:.78rem;opacity:.6;margin-top:2px';
      note.textContent = 'Criteria 1.4.3 / 1.4.6. If what you picked was a UI component border or ' +
        'icon rather than text, the relevant threshold is 3:1 regardless of size (criterion 1.4.11).';
      body.appendChild(note);

      // Enregistre la paire (une seule fois si on mesure deux fois la même).
      var pair = {
        fg: hexOf(textColor), bg: hexOf(bgColor), ratio: ratio, isLarge: isLarge,
        size: fontSizePx.toFixed(1) + ' px' + (isBold ? ' bold' : '') + (isLarge ? ', large text' : ', normal text'),
        aa: isLarge ? aaLarge : aaNormal, aaa: isLarge ? aaaLarge : aaaNormal,
        textSel: selectorOf(textEl), bgSel: selectorOf(bgEl)
      };
      var known = pairs.some(function (q) { return q.fg === pair.fg && q.bg === pair.bg && q.textSel === pair.textSel && q.bgSel === pair.bgSel; });
      if (!known) { pairs.push(pair); }

      var pickAgain = document.createElement('button');
      pickAgain.type = 'button';
      pickAgain.textContent = 'Pick again';
      pickAgain.style.cssText = 'margin-top:12px;width:100%;background:transparent;border:1px solid oklch(0.83 0.055 128);' +
        'color:oklch(0.83 0.055 128);border-radius:8px;padding:9px;font:700 .85rem/1 system-ui,Arial,sans-serif;cursor:pointer';
      pickAgain.onclick = function () {
        panel.remove();
        startPicking();
      };
      body.appendChild(pickAgain);

      // Export : toutes les paires mesurées depuis le chargement de la page.
      var exportBox = document.createElement('div');
      exportBox.style.cssText = 'margin-top:12px;padding-top:10px;border-top:1px solid rgba(237,231,218,.16)';
      var count = document.createElement('div');
      count.style.cssText = 'font-size:.8rem;opacity:.8;margin-bottom:6px';
      count.textContent = pairs.length + ' pair(s) measured on this page.';
      var exportRow = document.createElement('div');
      exportRow.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap';
      var exportStatus = document.createElement('div');
      exportStatus.setAttribute('role', 'status');
      exportStatus.style.cssText = 'font-size:.8rem;margin-top:6px;min-height:1.2em';
      function exportBtn(label, fn) {
        var b = document.createElement('button');
        b.type = 'button';
        b.textContent = label;
        b.style.cssText = 'background:transparent;border:1px solid oklch(0.83 0.055 128);color:oklch(0.83 0.055 128);border-radius:6px;' +
          'padding:0 10px;height:28px;font:700 12px/1 system-ui,Arial,sans-serif;cursor:pointer';
        b.onclick = fn;
        exportRow.appendChild(b);
      }
      exportBtn('Appendix (HTML)', function () {
        save(VA.toDocument(buildAnnex()), 'text/html;charset=utf-8', '.html');
        exportStatus.textContent = 'Appendix downloaded (HTML). Add it to your audit in Vesper Auditor, Annexes tab.';
      });
      exportBtn('Appendix (JSON, for Auditor)', function () {
        save(JSON.stringify(buildAnnex(), null, 2), 'application/json', '.vesper-annexe.json');
        exportStatus.textContent = 'Appendix downloaded (JSON, vesper-annexe format).';
      });
      exportBtn('Clear pairs', function () {
        pairs.length = 0;
        count.textContent = '0 pair(s) measured on this page.';
        exportStatus.textContent = 'Pairs cleared.';
      });
      exportBox.appendChild(count);
      exportBox.appendChild(exportRow);
      exportBox.appendChild(exportStatus);
      body.appendChild(exportBox);

      panel.appendChild(bar);
      panel.appendChild(body);
      document.body.appendChild(panel);
      closeBtn.focus();

      function onKey(e) {
        if (e.key === 'Escape') teardown();
      }
      document.addEventListener('keydown', onKey);
      function teardown() {
        panel.remove();
        document.removeEventListener('keydown', onKey);
      }
    }

    function startPicking() {
      window.__vlPicking = true;

      // step 1 = on attend le clic sur le texte, step 2 = on attend le clic sur le fond
      var step = 1;
      var textEl = null;

      overlay = document.createElement('div');
      overlay.style.cssText = 'position:fixed;pointer-events:none;z-index:2147483647;' +
        'border:2px solid oklch(0.83 0.055 128);background:rgba(166,202,147,0.18);display:none;';
      document.body.appendChild(overlay);

      badge = document.createElement('div');
      badge.style.cssText = 'position:fixed;pointer-events:none;z-index:2147483647;' +
        'background:oklch(0.145 0.008 150);color:oklch(0.93 0.018 85);font:12px monospace;padding:4px 8px;border-radius:4px;' +
        'display:none;max-width:80vw;white-space:nowrap;';
      document.body.appendChild(badge);

      // Bannière fixe, toujours visible dès l'activation : sans elle, tant que la souris n'a pas
      // bougé sur la page (ex. juste après un clic depuis la barre de favoris), rien à l'écran ne
      // montre que l'outil est armé, seul le curseur change, ce qui passe facilement inaperçu.
      var banner = document.createElement('div');
      banner.setAttribute('role', 'status');
      banner.style.cssText = 'position:fixed;top:16px;left:16px;z-index:2147483647;' +
        'background:oklch(0.145 0.008 150);color:oklch(0.93 0.018 85);border:1px solid oklch(0.83 0.055 128);border-radius:10px;' +
        'padding:9px 14px;font:13px/1.4 system-ui,Arial,sans-serif;box-shadow:0 12px 32px rgba(0,0,0,.5);' +
        'max-width:280px';
      document.body.appendChild(banner);

      prevCursor = document.documentElement.style.cursor;
      document.documentElement.style.cursor = 'crosshair';

      function stepLabel() {
        return step === 1 ? 'Step 1/2: click the TEXT' : 'Step 2/2: click the BACKGROUND';
      }

      function renderBanner() {
        banner.innerHTML = '<strong style="color:oklch(0.83 0.055 128)">' + stepLabel() + '</strong><br>' +
          '<span style="opacity:.7">Esc to cancel</span>';
      }
      renderBanner();

      // Étape TEXTE : si le clic tombe sur un conteneur sans texte direct (son padding, par
      // exemple), on reste sur l'étape au lieu de lire silencieusement une couleur héritée qui
      // n'appartient pas au texte visible, ça évite un faux verdict "correct".
      function flashNoText() {
        banner.innerHTML = '<strong style="color:#F0A9A2">No direct text here</strong><br>' +
          '<span style="opacity:.85">Click the letters themselves, not the space around them.</span>';
        overlay.style.borderColor = '#F0A9A2';
        setTimeout(function () {
          renderBanner();
          overlay.style.borderColor = 'oklch(0.83 0.055 128)';
        }, 1100);
      }

      function cleanup() {
        document.removeEventListener('mousemove', onMove, true);
        document.removeEventListener('click', onClick, true);
        document.removeEventListener('keydown', onKey, true);
        overlay.remove();
        badge.remove();
        banner.remove();
        document.documentElement.style.cursor = prevCursor;
        window.__vlPicking = false;
      }

      function onMove(e) {
        var el = e.target;
        if (el === overlay || el === badge || el === banner) return;
        var r = el.getBoundingClientRect();
        overlay.style.display = 'block';
        overlay.style.left = r.left + 'px';
        overlay.style.top = r.top + 'px';
        overlay.style.width = r.width + 'px';
        overlay.style.height = r.height + 'px';
        badge.textContent = stepLabel() + ', ' + el.tagName.toLowerCase();
        badge.style.display = 'block';
        badge.style.left = Math.max(0, r.left) + 'px';
        badge.style.top = Math.max(0, r.top - 24) + 'px';
      }

      function onClick(e) {
        if (e.target === banner || banner.contains(e.target)) return;
        e.preventDefault();
        e.stopPropagation();
        if (step === 1) {
          if (!hasDirectText(e.target)) {
            flashNoText();
            return;
          }
          textEl = e.target;
          step = 2;
          renderBanner();
          return;
        }
        var bgEl = e.target;
        cleanup();
        buildPanel(textEl, bgEl);
      }

      function onKey(e) {
        if (e.key === 'Escape') {
          cleanup();
        }
      }

      document.addEventListener('mousemove', onMove, true);
      document.addEventListener('click', onClick, true);
      document.addEventListener('keydown', onKey, true);
    }

    startPicking();
  } catch (e) {
    alert('The bookmarklet ran into an error: ' + e.message + '. Open the console for details. If nothing appears at all, the site is probably blocking external scripts (CSP).');
    window.__vlPicking = false;
  }
})();
