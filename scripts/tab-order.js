// Tab Order
// Numérote les éléments focusables dans l'ordre réel de tabulation (tabindex positifs d'abord,
// triés par valeur, puis le reste dans l'ordre du DOM), trace le chemin entre eux, et signale
// les tabindex positifs (anti-pattern classique) ainsi que les éléments focusables invisibles.
// Deux boutons exportent la liste, dans l'ordre, en annexe (HTML ou JSON) pour Auditor.
(function () {
  'use strict';
  try {
    // Noyau commun des annexes (source unique : tools/annexe/annexe-core.js), inclus au build.
//@include tools/annexe/annexe-core.js
    var VA = vesperAnnexeFactory();

    var existing = document.getElementById('vl-taborder-root');
    if (existing) {
      existing.remove();
      return;
    }

    var SELECTOR = 'a[href], area[href], input:not([type="hidden"]):not([disabled]), ' +
      'select:not([disabled]), textarea:not([disabled]), button:not([disabled]), iframe, ' +
      '[tabindex], [contenteditable="true"], audio[controls], video[controls], summary';

    function computeOrder() {
      var candidates = Array.prototype.slice.call(document.querySelectorAll(SELECTOR));
      var reachable = candidates.filter(function (el) {
        var cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden') return false;
        if (el.hasAttribute('tabindex') && parseInt(el.getAttribute('tabindex'), 10) < 0) return false;
        return true;
      });
      var positive = [], zero = [];
      reachable.forEach(function (el) {
        var ti = el.hasAttribute('tabindex') ? parseInt(el.getAttribute('tabindex'), 10) : 0;
        if (ti > 0) positive.push({ el: el, ti: ti }); else zero.push(el);
      });
      positive.sort(function (a, b) { return a.ti - b.ti; });
      var ordered = positive.map(function (o) { return o.el; }).concat(zero);
      var positiveSet = positive.map(function (o) { return o.el; });
      return ordered.map(function (el) {
        var r = el.getBoundingClientRect();
        return {
          el: el,
          positiveTabindex: positiveSet.indexOf(el) !== -1,
          invisible: r.width === 0 || r.height === 0
        };
      });
    }

    var root = document.createElement('div');
    root.id = 'vl-taborder-root';

    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', document.documentElement.scrollWidth);
    svg.setAttribute('height', document.documentElement.scrollHeight);
    svg.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;z-index:2147483645';
    var polyline = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
    polyline.setAttribute('fill', 'none');
    polyline.setAttribute('stroke', 'oklch(0.83 0.055 128)');
    polyline.setAttribute('stroke-width', '1.5');
    polyline.setAttribute('stroke-dasharray', '4 4');
    polyline.setAttribute('opacity', '.6');
    svg.appendChild(polyline);
    root.appendChild(svg);

    var items = computeOrder();
    var points = [];
    var positiveCount = 0, invisibleCount = 0;

    items.forEach(function (item, i) {
      var r = item.el.getBoundingClientRect();
      var cx = r.left + window.scrollX + r.width / 2;
      var cy = r.top + window.scrollY + r.height / 2;
      points.push(cx + ',' + cy);

      var badge = document.createElement('div');
      badge.textContent = String(i + 1);
      var bg = item.positiveTabindex || item.invisible ? '#A05C57' : '#5A7D46';
      badge.style.cssText = 'position:absolute;left:' + (cx - 10) + 'px;top:' + (cy - 10) + 'px;' +
        'width:20px;height:20px;border-radius:50%;background:' + bg + ';color:oklch(0.93 0.018 85);' +
        'font:700 11px/20px monospace;text-align:center;z-index:2147483646;pointer-events:none;' +
        'box-shadow:0 0 0 2px rgba(16,15,13,.7)';
      root.appendChild(badge);

      if (item.positiveTabindex) positiveCount++;
      if (item.invisible) invisibleCount++;
    });
    polyline.setAttribute('points', points.join(' '));

    // Étiquette courte pour une ligne d'export : texte visible, sinon nom accessible approximatif,
    // sinon id, pour qu'une ligne vide dans le fichier reste identifiable.
    function labelFor(el) {
      var t = (el.textContent || '').trim().replace(/\s+/g, ' ');
      if (t) return t.length > 60 ? t.slice(0, 57) + '…' : t;
      var ariaLabel = el.getAttribute('aria-label');
      if (ariaLabel) return ariaLabel.trim();
      if (el.value) return String(el.value).slice(0, 60);
      if (el.placeholder) return el.placeholder;
      if (el.id) return '#' + el.id;
      return '(no visible text)';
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

    // Annexe « vesper-annexe » v1 : un tableau, dans l'ordre réel de tabulation.
    function buildAnnex() {
      var rows = items.map(function (item, i) {
        var notes = [];
        var sc = [];
        if (item.positiveTabindex) { notes.push('Positive tabindex: reorders the DOM order'); sc.push('2.4.3'); }
        if (item.invisible) { notes.push('Focusable but zero-size: reachable by keyboard while invisible'); sc.push('2.1.1'); }
        var row = { cells: {
          order: i + 1,
          el: item.el.tagName.toLowerCase(),
          label: labelFor(item.el),
          note: notes.join('. '),
          wcag: sc.join(', '),
          selector: selectorOf(item.el)
        } };
        if (notes.length) { row.status = 'warn'; }
        return row;
      });
      return VA.create({
        lang: 'en',
        tool: { slug: 'tab-order', name: 'Tab Order', url: 'https://toolkit.vesperlab.dev/#tool-tab-order', build: '2026-12' },
        page: { url: location.href, title: document.title, lang: document.documentElement.lang || '', scannedAt: new Date().toISOString() },
        title: 'Tab Order: ' + location.hostname,
        summary: [
          { id: 'total', label: 'focusable elements', value: items.length },
          { id: 'positive', label: 'positive tabindex', value: positiveCount, status: positiveCount ? 'warn' : undefined },
          { id: 'invisible', label: 'zero-size', value: invisibleCount, status: invisibleCount ? 'warn' : undefined }
        ],
        tables: [{ id: 'tab-order', title: 'Elements in tab order', columns: [
          { id: 'order', label: 'Order', type: 'number' },
          { id: 'el', label: 'Element', type: 'code' },
          { id: 'label', label: 'Text', type: 'text' },
          { id: 'note', label: 'Note', type: 'text' },
          { id: 'wcag', label: 'WCAG', type: 'wcag' },
          { id: 'selector', label: 'Selector', type: 'code' }
        ], rows: rows }],
        notes: ['The order is computed from tabindex values and DOM order. Check the real order by keyboard, especially with scripts that move focus.']
      });
    }

    function save(text, type, ext) {
      var url = URL.createObjectURL(new Blob([text], { type: type }));
      var a = document.createElement('a');
      a.href = url;
      a.download = 'annexe-tab-order-' + location.hostname.replace(/[^a-z0-9.-]/gi, '-') + '-' + new Date().toISOString().slice(0, 10) + ext;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
    }

    var summary = document.createElement('div');
    summary.setAttribute('role', 'status');
    summary.style.cssText = 'position:fixed;bottom:20px;left:20px;z-index:2147483647;max-width:340px;' +
      'background:oklch(0.145 0.008 150);border:1px solid oklch(0.83 0.055 128);border-radius:10px;padding:12px 14px;' +
      'font:13px/1.5 system-ui,Arial,sans-serif;color:oklch(0.93 0.018 85);box-shadow:0 12px 32px rgba(0,0,0,.5)';
    var html = '<strong style="color:oklch(0.83 0.055 128)">Tab order</strong>: ' + items.length + ' focusable element(s).';
    if (positiveCount > 0) {
      html += '<br>⚠ ' + positiveCount + ' with a positive <code>tabindex</code> (red), ' +
        'reorders the DOM order, avoid it (criterion 2.4.3).';
    }
    if (invisibleCount > 0) {
      html += '<br>⚠ ' + invisibleCount + ' focusable but zero-size (red), reachable by keyboard ' +
        'while invisible (criterion 2.1.1).';
    }
    html += '<br><div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap">' +
      '<button type="button" id="vl-taborder-export" style="background:transparent;' +
      'border:1px solid oklch(0.83 0.055 128);color:oklch(0.83 0.055 128);border-radius:6px;padding:5px 10px;' +
      'font:700 12px/1 system-ui,Arial,sans-serif;cursor:pointer">Appendix (HTML)</button>' +
      '<button type="button" id="vl-taborder-json" style="background:transparent;' +
      'border:1px solid oklch(0.83 0.055 128);color:oklch(0.83 0.055 128);border-radius:6px;padding:5px 10px;' +
      'font:700 12px/1 system-ui,Arial,sans-serif;cursor:pointer">Appendix (JSON, for Auditor)</button>' +
      '<button type="button" id="vl-taborder-close" style="background:transparent;' +
      'border:1px solid rgba(237,231,218,.3);color:#F0A9A2;border-radius:6px;padding:5px 10px;' +
      'font:700 12px/1 system-ui,Arial,sans-serif;cursor:pointer">Close (Esc)</button></div>';
    summary.innerHTML = html;
    root.appendChild(summary);

    document.body.appendChild(root);

    function teardown() {
      root.remove();
      document.removeEventListener('keydown', onKey);
    }
    var statusLine = document.createElement('div');
    statusLine.style.cssText = 'font-size:.8rem;margin-top:6px;min-height:1.2em';
    summary.appendChild(statusLine);
    document.getElementById('vl-taborder-export').addEventListener('click', function () {
      save(VA.toDocument(buildAnnex()), 'text/html;charset=utf-8', '.html');
      statusLine.textContent = 'Appendix downloaded (HTML). Add it to your audit in Vesper Auditor, Annexes tab.';
    });
    document.getElementById('vl-taborder-json').addEventListener('click', function () {
      save(JSON.stringify(buildAnnex(), null, 2), 'application/json', '.vesper-annexe.json');
      statusLine.textContent = 'Appendix downloaded (JSON, vesper-annexe format).';
    });
    document.getElementById('vl-taborder-close').addEventListener('click', teardown);
    function onKey(e) {
      if (e.key === 'Escape') teardown();
    }
    document.addEventListener('keydown', onKey);
  } catch (e) {
    alert('The bookmarklet ran into an error: ' + e.message + '. Open the console for details. If nothing appears at all, the site is probably blocking external scripts (CSP).');
  }
})();
