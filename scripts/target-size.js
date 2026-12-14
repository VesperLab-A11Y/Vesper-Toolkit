// Target Size
// Mesure la taille de tous les éléments interactifs visibles de la page et les entoure d'un
// cadre de couleur : rouge sous 24x24 px (échec du 2.5.8 AA, sauf exception d'espacement),
// ambre entre 24 et 43 px (passe l'AA, pas l'AAA 2.5.5 qui demande 44x44), vert à 44 px ou plus.
// Exception d'espacement du 2.5.8 : une cible trop petite passe si un cercle de 24 px centré sur
// elle ne touche aucune autre cible (ni le cercle d'une autre cible trop petite).
// Les liens en ligne dans une phrase sont exemptés (signalés « inline »).
(function () {
  'use strict';
  try {
    // Noyau commun des annexes (source unique : tools/annexe/annexe-core.js), inclus au build.
//@include tools/annexe/annexe-core.js
    var VA = vesperAnnexeFactory();

    var existing = document.getElementById('vl-targetsize-root');
    if (existing) {
      existing.remove();
      return;
    }

    var SELECTOR = 'a[href],button,input:not([type="hidden"]),select,textarea,summary,' +
      '[role="button"],[role="link"],[role="checkbox"],[role="radio"],[role="switch"],[role="tab"],' +
      '[role="menuitem"],[role="option"],[tabindex]:not([tabindex="-1"]),[onclick]';

    function visible(el, rect) {
      if (rect.width === 0 || rect.height === 0) return false;
      var cs = getComputedStyle(el);
      return cs.visibility !== 'hidden' && cs.display !== 'none' && cs.opacity !== '0';
    }

    // Un lien en ligne : display inline et du texte voisin dans le même parent.
    function isInline(el) {
      if (el.tagName !== 'A') return false;
      if (getComputedStyle(el).display !== 'inline') return false;
      var parentText = (el.parentElement.textContent || '').replace(/\s+/g, ' ').trim();
      var ownText = (el.textContent || '').replace(/\s+/g, ' ').trim();
      return parentText.length > ownText.length;
    }

    function describe(el) {
      var name = el.getAttribute('aria-label') || (el.textContent || '').trim().replace(/\s+/g, ' ') ||
        el.getAttribute('title') || el.getAttribute('alt') || el.getAttribute('name') || '';
      if (name.length > 40) name = name.slice(0, 40) + '…';
      return '<' + el.tagName.toLowerCase() + '>' + (name ? ' ' + name : '');
    }

    function measure() {
      var nodes = document.querySelectorAll(SELECTOR);
      var items = [];
      for (var i = 0; i < nodes.length; i++) {
        var el = nodes[i];
        if (root.contains(el)) continue;
        var r = el.getBoundingClientRect();
        if (!visible(el, r)) continue;
        items.push({
          el: el,
          rect: r,
          w: Math.round(r.width),
          h: Math.round(r.height),
          cx: r.left + r.width / 2,
          cy: r.top + r.height / 2,
          small: r.width < 24 || r.height < 24,
          inline: isInline(el)
        });
      }

      // Distance entre un point et un rectangle, pour tester l'intersection avec un cercle de 24 px.
      function distToRect(px, py, r) {
        var dx = Math.max(r.left - px, 0, px - r.right);
        var dy = Math.max(r.top - py, 0, py - r.bottom);
        return Math.sqrt(dx * dx + dy * dy);
      }

      items.forEach(function (a) {
        a.spaced = false;
        if (!a.small || a.inline) return;
        var clear = true;
        for (var j = 0; j < items.length; j++) {
          var b = items[j];
          if (b === a || b.inline) continue;
          // On ignore les cibles imbriquées (ex: un icône dans un bouton).
          if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
          if (b.small) {
            var d = Math.sqrt(Math.pow(a.cx - b.cx, 2) + Math.pow(a.cy - b.cy, 2));
            if (d < 24) { clear = false; break; }
          } else if (distToRect(a.cx, a.cy, b.rect) < 12) {
            clear = false;
            break;
          }
        }
        a.spaced = clear;
      });

      items.forEach(function (it) {
        if (it.inline) it.status = 'inline';
        else if (it.small && it.spaced) it.status = 'spacing';
        else if (it.small) it.status = 'fail';
        else if (it.w < 44 || it.h < 44) it.status = 'aa';
        else it.status = 'ok';
      });
      return items;
    }

    var COLORS = { fail: '#F0A9A2', spacing: '#E5BE7D', aa: '#C6B2ED', ok: 'oklch(0.83 0.055 128)', inline: '#8a8579' };
    var LABELS = {
      fail: 'Under 24 px, fails 2.5.8',
      spacing: 'Under 24 px but spaced, passes 2.5.8',
      aa: '24 to 43 px, passes AA, not AAA (2.5.5)',
      ok: '44 px or more',
      inline: 'Inline link, exempt'
    };

    var root = document.createElement('div');
    root.id = 'vl-targetsize-root';

    var layer = document.createElement('div');
    layer.style.cssText = 'position:absolute;top:0;left:0;width:0;height:0;z-index:2147483645;pointer-events:none';
    root.appendChild(layer);

    var panel = document.createElement('div');
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Target size results');
    panel.style.cssText = 'position:fixed;top:24px;right:24px;width:min(400px,92vw);max-height:min(620px,86vh);' +
      'z-index:2147483647;background:oklch(0.145 0.008 150);border:1px solid oklch(0.83 0.055 128);border-radius:12px;' +
      'box-shadow:0 18px 48px rgba(0,0,0,.55);display:flex;flex-direction:column;overflow:hidden;' +
      'font:14px/1.5 system-ui,Arial,sans-serif;color:oklch(0.93 0.018 85)';
    root.appendChild(panel);

    var bar = document.createElement('div');
    bar.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:12px;' +
      'padding:8px 10px;background:oklch(0.195 0.01 150);border-bottom:1px solid rgba(237,231,218,.16)';
    bar.innerHTML = '<span style="font-weight:700;letter-spacing:.04em">TARGET SIZE</span>';
    var actions = document.createElement('div');
    actions.style.cssText = 'display:flex;align-items:center;gap:8px';

    function smallBtn(label, aria) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      if (aria) b.setAttribute('aria-label', aria);
      b.style.cssText = 'background:transparent;border:1px solid oklch(0.83 0.055 128);color:oklch(0.83 0.055 128);border-radius:6px;' +
        'padding:0 10px;height:28px;font:700 12px/1 system-ui,Arial,sans-serif;cursor:pointer';
      return b;
    }
    var refreshBtn = smallBtn('Refresh');
    var closeBtn = smallBtn('×', 'Close target size panel');
    closeBtn.style.color = '#F0A9A2';
    closeBtn.style.borderColor = 'rgba(237,231,218,.3)';
    closeBtn.style.width = '28px';
    closeBtn.style.padding = '0';
    closeBtn.style.fontSize = '16px';
    actions.appendChild(refreshBtn);
    actions.appendChild(closeBtn);
    bar.appendChild(actions);
    panel.appendChild(bar);

    var body = document.createElement('div');
    body.style.cssText = 'flex:1;overflow:auto;padding:12px';
    panel.appendChild(body);

    var foot = document.createElement('div');
    foot.style.cssText = 'padding:8px 12px;border-top:1px solid rgba(237,231,218,.16);background:oklch(0.195 0.01 150)';
    var footBtns = document.createElement('div');
    footBtns.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap';
    var htmlBtn = smallBtn('Appendix (HTML)');
    var jsonBtn = smallBtn('Appendix (JSON, for Auditor)');
    footBtns.appendChild(htmlBtn);
    footBtns.appendChild(jsonBtn);
    var exportStatus = document.createElement('div');
    exportStatus.setAttribute('role', 'status');
    exportStatus.style.cssText = 'font-size:.8rem;color:oklch(0.93 0.018 85);margin-top:6px;min-height:1.2em';
    foot.appendChild(footBtns);
    foot.appendChild(exportStatus);
    panel.appendChild(foot);

    var lastItems = [];
    var lastCounts = {};

    function flash(el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    function render() {
      layer.innerHTML = '';
      body.innerHTML = '';
      var items = measure();
      var counts = { fail: 0, spacing: 0, aa: 0, ok: 0, inline: 0 };
      items.forEach(function (it) { counts[it.status]++; });
      lastItems = items;
      lastCounts = counts;

      // Les cadres sont posés en coordonnées de document pour suivre le défilement.
      var sx = window.pageXOffset;
      var sy = window.pageYOffset;
      items.forEach(function (it) {
        var box = document.createElement('div');
        box.style.cssText = 'position:absolute;box-sizing:border-box;border:2px solid ' + COLORS[it.status] +
          ';left:' + (it.rect.left + sx) + 'px;top:' + (it.rect.top + sy) + 'px;width:' + it.rect.width +
          'px;height:' + it.rect.height + 'px;pointer-events:none';
        layer.appendChild(box);
      });

      var legend = document.createElement('div');
      legend.style.cssText = 'margin-bottom:10px';
      ['fail', 'spacing', 'aa', 'ok', 'inline'].forEach(function (k) {
        var line = document.createElement('div');
        line.style.cssText = 'font-size:.82rem;display:flex;gap:8px;align-items:center;margin-bottom:3px';
        line.innerHTML = '<span style="flex:none;width:12px;height:12px;border:2px solid ' + COLORS[k] + '"></span>' +
          '<span><strong>' + counts[k] + '</strong> ' + LABELS[k] + '</span>';
        legend.appendChild(line);
      });
      body.appendChild(legend);

      var note = document.createElement('div');
      note.style.cssText = 'font-size:.78rem;opacity:.65;margin-bottom:10px';
      note.textContent = 'Native controls left at their default browser size are also exempt from 2.5.8. Check those by hand.';
      body.appendChild(note);

      // Les échecs d'abord, puis les cibles de 24 à 43 px, triées de la plus petite à la plus grande.
      var order = { fail: 0, spacing: 1, aa: 2, ok: 3, inline: 4 };
      items.filter(function (it) { return it.status !== 'ok' && it.status !== 'inline'; })
        .sort(function (a, b) {
          return order[a.status] - order[b.status] || Math.min(a.w, a.h) - Math.min(b.w, b.h);
        })
        .forEach(function (it) {
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.style.cssText = 'display:block;width:100%;text-align:left;background:transparent;' +
            'border:1px solid rgba(237,231,218,.14);border-left:4px solid ' + COLORS[it.status] + ';' +
            'border-radius:6px;padding:7px 9px;margin-bottom:5px;font:13px/1.4 system-ui,Arial,sans-serif;' +
            'color:oklch(0.93 0.018 85);cursor:pointer';
          var span = document.createElement('span');
          span.style.opacity = '.7';
          span.textContent = it.w + ' × ' + it.h + ' px ';
          btn.appendChild(span);
          btn.appendChild(document.createTextNode(describe(it.el)));
          btn.onclick = function () { flash(it.el); };
          body.appendChild(btn);
        });

      if (counts.fail + counts.spacing + counts.aa === 0) {
        var none = document.createElement('div');
        none.style.cssText = 'color:oklch(0.83 0.055 128);font-size:.85rem';
        none.textContent = 'Every target measured is 44 px or more.';
        body.appendChild(none);
      }
    }


    function esc(v) {
      return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
      });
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

    function snippetOf(el) {
      var html = el.outerHTML || '';
      return html.length > 300 ? html.slice(0, 300) + '…' : html;
    }

    function say(msg) { exportStatus.textContent = msg; }

    // Annexe « vesper-annexe » v1 : une ligne par cible à revoir (échec, exception d'espacement,
    // 24 à 43 px). Les cibles à 44 px et plus, et les liens en ligne, ne sont comptés que dans le résumé.
    function buildAnnex() {
      var STATUS = { fail: 'fail', spacing: 'warn', aa: 'info' };
      var WCAG = { fail: '2.5.8', spacing: '2.5.8', aa: '2.5.5' };
      var order = { fail: 0, spacing: 1, aa: 2 };
      var shown = lastItems.filter(function (it) { return order[it.status] !== undefined; })
        .sort(function (a, b) { return order[a.status] - order[b.status] || Math.min(a.w, a.h) - Math.min(b.w, b.h); });
      var rows = shown.map(function (it) {
        return { status: STATUS[it.status], cells: {
          verdict: LABELS[it.status],
          size: it.w + ' × ' + it.h + ' px',
          el: describe(it.el),
          wcag: WCAG[it.status],
          selector: selectorOf(it.el),
          html: snippetOf(it.el)
        } };
      });
      return VA.create({
        lang: 'en',
        tool: { slug: 'target-size', name: 'Target Size', url: 'https://toolkit.vesperlab.dev/#tool-target-size', build: '2026-12' },
        page: { url: location.href, title: document.title, lang: document.documentElement.lang || '', scannedAt: new Date().toISOString() },
        title: 'Target Size: ' + location.hostname,
        summary: ['fail', 'spacing', 'aa', 'ok', 'inline'].map(function (k) {
          return { id: k, label: LABELS[k], value: lastCounts[k], status: k === 'fail' ? 'fail' : undefined };
        }),
        tables: [{ id: 'targets', title: 'Targets to review (' + shown.length + ')', columns: [
          { id: 'verdict', label: 'Result', type: 'text' },
          { id: 'size', label: 'Size', type: 'text' },
          { id: 'el', label: 'Element', type: 'text' },
          { id: 'wcag', label: 'WCAG', type: 'wcag' },
          { id: 'selector', label: 'Selector', type: 'code' },
          { id: 'html', label: 'HTML', type: 'code', collapse: true }
        ], rows: rows }],
        notes: ['Native controls left at their default browser size are also exempt from 2.5.8 and are not flagged here. Measures are taken at the window size used during the scan.']
      });
    }

    function save(text, type, ext) {
      var url = URL.createObjectURL(new Blob([text], { type: type }));
      var a = document.createElement('a');
      a.href = url;
      a.download = 'annexe-target-size-' + location.hostname.replace(/[^a-z0-9.-]/gi, '-') + '-' + new Date().toISOString().slice(0, 10) + ext;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
    }

    htmlBtn.onclick = function () {
      save(VA.toDocument(buildAnnex()), 'text/html;charset=utf-8', '.html');
      say('Appendix downloaded (HTML). Add it to your audit in Vesper Auditor, Annexes tab.');
    };
    jsonBtn.onclick = function () {
      save(JSON.stringify(buildAnnex(), null, 2), 'application/json', '.vesper-annexe.json');
      say('Appendix downloaded (JSON, vesper-annexe format).');
    };

    function teardown() {
      root.remove();
      document.removeEventListener('keydown', onKey);
    }
    function onKey(e) {
      if (e.key === 'Escape') teardown();
    }
    refreshBtn.onclick = render;
    closeBtn.onclick = teardown;
    document.addEventListener('keydown', onKey);

    document.body.appendChild(root);
    render();
    closeBtn.focus();
  } catch (e) {
    alert('The bookmarklet ran into an error: ' + e.message + '. Open the console for details. If nothing appears at all, the site is probably blocking external scripts (CSP).');
  }
})();
