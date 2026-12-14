// Image Scan
// Scans every image on the page and opens a standalone report in a new tab: alternative text,
// decorative/hidden status, a captured thumbnail, and a contrast heuristic to check by eye.
// The report is a fully self-contained HTML string (own CSS, own logo, own export logic),
// it doesn't depend on this repo being reachable, so it still works if the tab is opened offline.
(function () {
  'use strict';
  try {

    // --- Noyau commun des annexes (source unique : tools/annexe/annexe-core.js), inclus au build. ---
//@include tools/annexe/annexe-core.js
    var VA = vesperAnnexeFactory();

    // --- Styles for the report page itself (own tab) ---
    var VL_CSS = "@font-face{font-family:'Noto Serif';font-weight:400;font-display:swap;src:url(https://toolkit.vesperlab.dev/assets/fonts/noto-serif-latin-400.woff2) format('woff2')}\n" +
      "@font-face{font-family:'Noto Serif';font-weight:600;font-display:swap;src:url(https://toolkit.vesperlab.dev/assets/fonts/noto-serif-latin-600.woff2) format('woff2')}\n" +
      "@font-face{font-family:'Noto Sans';font-weight:400;font-display:swap;src:url(https://toolkit.vesperlab.dev/assets/fonts/noto-sans-latin-400.woff2) format('woff2')}\n" +
      "@font-face{font-family:'Noto Sans';font-weight:600;font-display:swap;src:url(https://toolkit.vesperlab.dev/assets/fonts/noto-sans-latin-600.woff2) format('woff2')}\n" +
      "@font-face{font-family:'Noto Sans';font-weight:700;font-display:swap;src:url(https://toolkit.vesperlab.dev/assets/fonts/noto-sans-latin-700.woff2) format('woff2')}\n" +
      "@font-face{font-family:'Noto Sans Mono';font-weight:400;font-display:swap;src:url(https://toolkit.vesperlab.dev/assets/fonts/noto-sans-mono-latin-400.woff2) format('woff2')}\n" +
      ":root{color-scheme:dark light;--bg:oklch(0.145 0.008 150);--surface:oklch(0.195 0.01 150);--surface-raised:oklch(0.235 0.012 150);--line:rgba(233,223,200,0.18);--line-soft:rgba(233,223,200,0.14);--ink:oklch(0.93 0.018 85);--muted:oklch(0.72 0.02 85);--accent:oklch(0.83 0.055 128);--accent-ink:oklch(0.145 0.008 150);--head:oklch(0.44 0.05 128);--head-ink:oklch(0.93 0.018 85);--link:oklch(0.83 0.055 128);--focus:oklch(0.83 0.055 128);--ok-ink:oklch(0.83 0.055 128);--warn-ink:oklch(0.72 0.07 68);--warn-bg:oklch(0.27 0.052 68);--err-ink:oklch(0.865 0.068 25);--err-bg:oklch(0.335 0.1 25);--serif:'Noto Serif',Georgia,'Iowan Old Style','Palatino Linotype',serif;--sans:'Noto Sans',system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;--mono:'Noto Sans Mono',ui-monospace,SFMono-Regular,Consolas,Menlo,monospace}\n" +
      "@media (prefers-color-scheme:light){:root{--bg:oklch(0.965 0.008 85);--surface:oklch(0.995 0.004 85);--surface-raised:oklch(1 0 0);--line:rgba(14,15,13,0.20);--line-soft:rgba(14,15,13,0.13);--ink:oklch(0.22 0.012 150);--muted:oklch(0.45 0.012 150);--accent:oklch(0.48 0.08 128);--accent-ink:oklch(0.99 0.004 85);--head:oklch(0.48 0.08 128);--head-ink:oklch(0.99 0.004 85);--link:oklch(0.44 0.08 128);--focus:oklch(0.40 0.08 128);--ok-ink:oklch(0.44 0.08 128);--warn-ink:oklch(0.44 0.082 68);--warn-bg:oklch(0.94 0.03 68);--err-ink:oklch(0.33 0.115 25);--err-bg:oklch(0.89 0.05 25)}}\n" +
      "*{box-sizing:border-box}\n" +
      "body{margin:0;padding:0 20px 50px;font-family:var(--sans);color:var(--ink);background:var(--bg);line-height:1.55}\n" +
      "a{color:var(--link)}\n" +
      ".vl-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}\n" +
      ":focus-visible{outline:2px solid var(--focus);outline-offset:3px;border-radius:3px}\n" +
      "header.rep-header{max-width:1180px;margin:0 auto;padding:32px 0 10px}\n" +
      "header.rep-header .brand-link{display:inline-block;margin-bottom:10px;font-family:var(--serif);font-size:.8rem;letter-spacing:.14em;text-transform:uppercase;color:var(--link);text-decoration:none}\n" +
      "header.rep-header .brand-link:hover{text-decoration:underline}\n" +
      "header.rep-header h1{font-family:var(--serif);font-size:1.7rem;margin:0 0 6px}\n" +
      "header.rep-header p.intro{color:var(--muted);font-size:.92rem;max-width:720px;margin:0}\n" +
      "main{max-width:1180px;margin:0 auto}\n" +
      "#topControls{display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin:20px 0 6px}\n" +
      ".vl-exports{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:10px 0 6px}\n" +
      ".vl-exports .vl-lab{font-size:.84rem;font-weight:700;margin-right:4px}\n" +
      "button.vl-btn{font-family:var(--sans);font-size:.85rem;font-weight:700;padding:9px 16px;min-height:40px;border-radius:8px;border:1px solid var(--accent);background:var(--accent);color:var(--accent-ink);cursor:pointer}\n" +
      "button.vl-btn.secondary{background:transparent;color:var(--link);border-color:var(--line)}\n" +
      "button.vl-btn:hover{border-color:var(--accent)}\n" +
      "button.vl-btn:disabled{opacity:.55;cursor:not-allowed}\n" +
      "button.vl-btn[aria-pressed=true]{background:var(--accent);color:var(--accent-ink);border-color:var(--accent)}\n" +
      "label.chk{font-size:.86rem;display:inline-flex;align-items:center;gap:7px;color:var(--muted)}\n" +
      "details.vl-drop{border:1px solid var(--line-soft);border-radius:8px;margin-top:12px;background:var(--surface)}\n" +
      "details.vl-drop>summary{cursor:pointer;padding:12px 16px;font-size:.86rem;font-weight:700;list-style:none;display:flex;align-items:center;gap:8px}\n" +
      "details>summary::-webkit-details-marker{display:none}\n" +
      "details.vl-drop>summary::before{content:'\\25B8';color:var(--link)}\n" +
      "details.vl-drop[open]>summary::before{content:'\\25BE'}\n" +
      ".vl-drop-body{padding:12px 16px 16px;font-size:.86rem;color:var(--muted);border-top:1px solid var(--line-soft)}\n" +
      ".vl-drop-body p{margin:8px 0}\n" +
      ".vl-drop-body ul,.vl-drop-body ol{padding-left:22px;margin:8px 0}\n" +
      ".vl-drop-body li{margin-bottom:7px}\n" +
      ".vl-drop-body strong{color:var(--ink)}\n" +
      "table{border-collapse:collapse;width:100%;margin-top:18px}\n" +
      "caption{font-family:var(--serif);font-weight:600;text-align:left;margin:0 0 10px;font-size:1.05rem}\n" +
      "th,td{padding:10px;border:1px solid var(--line);vertical-align:top;text-align:left;font-size:.85rem}\n" +
      "th{background:var(--head);color:var(--head-ink);font-weight:600}\n" +
      "tr.err{background:var(--err-bg)}\n" +
      "tr.warn{background:var(--warn-bg)}\n" +
      ".sev{font-weight:700;white-space:nowrap}\n" +
      ".sev.err{color:var(--err-ink)}\n" +
      ".sev.warn{color:var(--warn-ink)}\n" +
      ".sev.ok{color:var(--ok-ink)}\n" +
      ".noname{color:var(--err-ink);font-weight:700}\n" +
      "code{font-family:var(--mono);font-size:.78rem;background:var(--bg);border:1px solid var(--line);border-radius:4px;padding:1px 5px;color:var(--ink);word-break:break-all}\n" +
      "td.thumb img{max-width:110px;max-height:90px;border:1px solid var(--line-soft);border-radius:4px}\n" +
      "textarea{width:100%;margin:6px 0;background:var(--bg);color:var(--ink);border:1px solid var(--line);font-family:var(--mono);font-size:.76rem;padding:6px;border-radius:4px}\n" +
      ".snippet{background:var(--surface);border:1px solid var(--line-soft);padding:8px;margin-top:6px;border-radius:6px}\n" +
      ".snippet label{font-weight:700;font-size:.75rem;display:block;margin-bottom:2px}\n" +
      "footer.rep-footer{max-width:1180px;margin:40px auto 0;padding:18px 0 0;font-size:.78rem;color:var(--muted);border-top:1px solid var(--line-soft);line-height:1.9}\n" +
      "#exportStatus{margin-top:8px;font-size:.86rem;color:var(--ink);font-weight:600;min-height:1.4em}\n" +
      "@media print{\n" +
      "body{background:#fff;color:#000;max-width:100%;padding:0}\n" +
      ".no-print,#topControls,.vl-exports,button{display:none!important}\n" +
      "details.vl-drop{display:none!important}\n" +
      "th{background:#3F5A32!important;color:#fff!important}\n" +
      "tr.err{background:#F7E0DC!important}\n" +
      "tr.warn{background:#F9EFD9!important}\n" +
      ".sev.err{color:#7A2E24}.sev.warn{color:#6B4A12}.sev.ok{color:#33511F}\n" +
      "a{color:#000;text-decoration:underline}\n" +
      "code{color:#000;background:#f4f0ec;border-color:#bbb}\n" +
      "tr{page-break-inside:avoid}\n" +
      "table{font-size:10px}\n" +
      "*{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}\n" +
      "}\n";

    // --- Script injected into the report page: filter checkbox, locate/highlight, snippet
    // toggles, print, and the Excel/Word exports. Runs inside the report's own tab, not here. ---
    var VL_PAGE_JS = "(function () {\n" +
      "  'use strict';\n\n" +
      "  var CFG = JSON.parse(document.getElementById('vl-data').textContent);\n" +
      "  var SEV_SYMBOL = { err: '\\u25C6', warn: '\\u25B2', ok: '\\u25CF' };\n" +
      "  var SEV_LABEL = { err: 'Issue', warn: 'To check', ok: 'OK' };\n" +
      "  var SEV_FILL = { err: 'FFF7E0DC', warn: 'FFF9EFD9', ok: 'FFE6F0DE' };\n" +
      "  var SEV_FONT = { err: 'FF7A2E24', warn: 'FF6B4A12', ok: 'FF33511F' };\n" +
      "  var SEV_HEX = { err: '7A2E24', warn: '6B4A12', ok: '33511F' };\n\n" +
      "  var status = document.getElementById('exportStatus');\n" +
      "  function say(msg) { if (status) status.textContent = msg || ''; }\n\n" +
      "  function loadScript(src) {\n" +
      "    return new Promise(function (resolve, reject) {\n" +
      "      var existing = document.querySelector('script[data-src=\"' + src + '\"]');\n" +
      "      if (existing) { if (existing.dataset.loaded === '1') { resolve(); } else { existing.addEventListener('load', function () { resolve(); }); existing.addEventListener('error', function () { reject(new Error('could not load')); }); } return; }\n" +
      "      var s = document.createElement('script');\n" +
      "      s.src = src;\n" +
      "      s.setAttribute('data-src', src);\n" +
      "      s.onload = function () { s.dataset.loaded = '1'; resolve(); };\n" +
      "      s.onerror = function () { reject(new Error('Could not load the export library (an internet connection is required for this export).')); };\n" +
      "      document.head.appendChild(s);\n" +
      "    });\n" +
      "  }\n\n" +
      "  function download(blob, filename) {\n" +
      "    var url = URL.createObjectURL(blob);\n" +
      "    var a = document.createElement('a');\n" +
      "    a.href = url;\n" +
      "    a.download = filename;\n" +
      "    document.body.appendChild(a);\n" +
      "    a.click();\n" +
      "    document.body.removeChild(a);\n" +
      "    URL.revokeObjectURL(url);\n" +
      "  }\n\n" +
      "  function stamp() { return new Date().toISOString().slice(0, 10); }\n\n" +
      "  /* ---------------- filter checkbox ---------------- */\n" +
      "  var chk = document.getElementById('showIssuesOnly');\n" +
      "  var okRows = document.querySelectorAll('tbody tr:not(.issue)');\n" +
      "  if (chk) {\n" +
      "    chk.addEventListener('change', function () {\n" +
      "      Array.prototype.forEach.call(okRows, function (tr) {\n" +
      "        if (chk.checked) { tr.setAttribute('hidden', 'hidden'); } else { tr.removeAttribute('hidden'); }\n" +
      "      });\n" +
      "      say(chk.checked ? 'Showing only the items to check.' : 'Showing all results.');\n" +
      "    });\n" +
      "  }\n\n" +
      "  /* ---------------- locate in the original tab ---------------- */\n" +
      "  var refWindow = window.opener;\n" +
      "  var hlButtons = document.querySelectorAll('.highlightButton');\n" +
      "  Array.prototype.forEach.call(hlButtons, function (btn) {\n" +
      "    btn.addEventListener('click', function () {\n" +
      "      var sel = '[data-vl-ref=\"' + btn.getAttribute('data-vl-ref') + '\"]';\n" +
      "      if (!refWindow || refWindow.closed) { say('The original tab was closed: can\\'t locate the element.'); return; }\n" +
      "      var target;\n" +
      "      try { target = refWindow.document.querySelector(sel); } catch (e) { target = null; }\n" +
      "      if (!target) { say('Element not found in the original page. See \\u201cI can\\'t find an element\\u201d above.'); return; }\n" +
      "      if (btn.getAttribute('aria-pressed') === 'false') {\n" +
      "        try { target.setAttribute('tabindex', '-1'); target.focus(); } catch (e) {}\n" +
      "        target.style.outline = '4px solid #C6B2ED';\n" +
      "        target.style.outlineOffset = '2px';\n" +
      "        btn.setAttribute('aria-pressed', 'true');\n" +
      "        say('Element highlighted in the original tab.');\n" +
      "      } else {\n" +
      "        target.style.outline = '';\n" +
      "        btn.setAttribute('aria-pressed', 'false');\n" +
      "        say('Highlight removed.');\n" +
      "      }\n" +
      "    });\n" +
      "  });\n\n" +
      "  var allBtn = document.getElementById('highlightAll');\n" +
      "  if (allBtn) {\n" +
      "    allBtn.addEventListener('click', function () {\n" +
      "      var turnOn = allBtn.getAttribute('aria-pressed') === 'false';\n" +
      "      Array.prototype.forEach.call(hlButtons, function (b) {\n" +
      "        b.setAttribute('aria-pressed', turnOn ? 'false' : 'true');\n" +
      "        b.click();\n" +
      "      });\n" +
      "      allBtn.setAttribute('aria-pressed', turnOn ? 'true' : 'false');\n" +
      "    });\n" +
      "  }\n\n" +
      "  /* ---------------- code snippets ---------------- */\n" +
      "  Array.prototype.forEach.call(document.querySelectorAll('.showSnippet'), function (btn) {\n" +
      "    btn.addEventListener('click', function () {\n" +
      "      var box = btn.nextElementSibling;\n" +
      "      var open = btn.getAttribute('aria-expanded') === 'true';\n" +
      "      if (open) { box.setAttribute('hidden', 'hidden'); btn.setAttribute('aria-expanded', 'false'); }\n" +
      "      else { box.removeAttribute('hidden'); btn.setAttribute('aria-expanded', 'true'); }\n" +
      "    });\n" +
      "  });\n\n" +
      "  /* ---------------- print ---------------- */\n" +
      "  var printBtn = document.getElementById('printBtn');\n" +
      "  if (printBtn) { printBtn.addEventListener('click', function () { window.print(); }); }\n\n" +
      "  /* ---------------- Excel export ---------------- */\n" +
      "  var excelBtn = document.getElementById('excelBtn');\n" +
      "  if (excelBtn) {\n" +
      "    excelBtn.addEventListener('click', function () {\n" +
      "      var orig = excelBtn.textContent;\n" +
      "      excelBtn.disabled = true;\n" +
      "      excelBtn.textContent = 'Generating\\u2026';\n" +
      "      say('Generating the Excel file\\u2026');\n" +
      "      loadScript('https://toolkit.vesperlab.dev/assets/vendor/exceljs-4.4.0.min.js')\n" +
      "        .then(function () { return buildExcel(); })\n" +
      "        .then(function () { say('Excel file downloaded.'); })\n" +
      "        .catch(function (err) { say('Excel export failed: ' + err.message); })\n" +
      "        .then(function () { excelBtn.disabled = false; excelBtn.textContent = orig; });\n" +
      "    });\n" +
      "  }\n\n" +
      "  function buildExcel() {\n" +
      "    var wb = new window.ExcelJS.Workbook();\n" +
      "    wb.creator = 'Vesper Lab';\n" +
      "    wb.title = CFG.title;\n" +
      "    var ws = wb.addWorksheet(CFG.sheetName || 'Results', { views: [{ showGridLines: false, state: 'frozen', ySplit: 4 }] });\n\n" +
      "    var cols = [{ name: 'Status', width: 14 }].concat(CFG.columns.map(function (c) { return { name: c.name, width: c.width || 30 }; }));\n" +
      "    ws.columns = cols.map(function (c) { return { width: c.width }; });\n\n" +
      "    ws.getCell('B1').value = { text: 'Vesper Lab: ' + CFG.title, hyperlink: 'https://vesperlab.dev/' };\n" +
      "    ws.getCell('B1').style = { font: { name: 'Noto Serif', size: 16, bold: true, color: { argb: 'FF3F5A32' } }, alignment: { vertical: 'middle' } };\n" +
      "    ws.getRow(1).height = 30;\n" +
      "    ws.getCell('B2').value = CFG.intro;\n" +
      "    ws.getCell('B2').font = { name: 'Noto Serif', size: 10.5, italic: true, color: { argb: 'FF6B6459' } };\n" +
      "    ws.getCell('B2').alignment = { wrapText: true, vertical: 'middle' };\n" +
      "    ws.getRow(2).height = 34;\n\n" +
      "    var hIdx = 4;\n" +
      "    var hRow = ws.getRow(hIdx);\n" +
      "    cols.forEach(function (c, i) { hRow.getCell(i + 1).value = c.name; });\n" +
      "    hRow.height = 24;\n" +
      "    hRow.eachCell(function (cell) {\n" +
      "      cell.font = { name: 'Noto Serif', size: 12, bold: true, color: { argb: 'FFF4EFE2' } };\n" +
      "      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF5A7D46' } };\n" +
      "      cell.alignment = { vertical: 'middle', wrapText: true };\n" +
      "      cell.border = { top: { style: 'medium', color: { argb: 'FF3F5A32' } }, bottom: { style: 'medium', color: { argb: 'FF3F5A32' } }, left: { style: 'thin', color: { argb: 'FF3F5A32' } }, right: { style: 'thin', color: { argb: 'FF3F5A32' } } };\n" +
      "    });\n\n" +
      "    var thin = { style: 'thin', color: { argb: 'FFBFB9A8' } };\n" +
      "    var r = hIdx + 1;\n" +
      "    CFG.rows.forEach(function (row) {\n" +
      "      var xr = ws.getRow(r);\n" +
      "      if (row.thumb) { xr.height = 64; }\n" +
      "      xr.getCell(1).value = SEV_SYMBOL[row.sev] + ' ' + SEV_LABEL[row.sev];\n" +
      "      row.cells.forEach(function (cell, i) { xr.getCell(i + 2).value = cell.t; });\n" +
      "      if (row.thumb && CFG.thumbColumn != null) {\n" +
      "        try {\n" +
      "          var tid = wb.addImage({ base64: row.thumb.split(',')[1], extension: 'jpeg' });\n" +
      "          ws.addImage(tid, { tl: { col: CFG.thumbColumn + 1.05, row: r - 0.95 }, ext: { width: 96, height: 74 } });\n" +
      "          xr.getCell(CFG.thumbColumn + 2).value = '';\n" +
      "        } catch (e) { xr.getCell(CFG.thumbColumn + 2).value = '(image not embedded)'; }\n" +
      "      }\n" +
      "      var stripe = ((r - hIdx) % 2 === 0);\n" +
      "      for (var c = 1; c <= cols.length; c++) {\n" +
      "        var cell = xr.getCell(c);\n" +
      "        cell.border = { top: thin, bottom: thin, left: thin, right: thin };\n" +
      "        var colDef = c === 1 ? null : CFG.columns[c - 2];\n" +
      "        cell.alignment = { vertical: 'top', wrapText: c === 1 ? false : !!(colDef && colDef.wrap), horizontal: 'left' };\n" +
      "        if (c === 1) {\n" +
      "          cell.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: SEV_FONT[row.sev] } };\n" +
      "          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: SEV_FILL[row.sev] } };\n" +
      "        } else {\n" +
      "          cell.font = (colDef && colDef.code)\n" +
      "            ? { name: 'Courier New', size: 10, color: { argb: 'FF1A1815' } }\n" +
      "            : { name: 'Calibri', size: 10.5, color: { argb: 'FF1A1815' } };\n" +
      "          if (stripe) { cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF6F3EA' } }; }\n" +
      "        }\n" +
      "      }\n" +
      "      r++;\n" +
      "    });\n\n" +
      "    ws.autoFilter = { from: { row: hIdx, column: 1 }, to: { row: hIdx, column: cols.length } };\n\n" +
      "    return wb.xlsx.writeBuffer().then(function (buf) {\n" +
      "      download(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'vesperlab-' + CFG.slug + '-' + stamp() + '.xlsx');\n" +
      "    });\n" +
      "  }\n\n" +
      "  /* ---------------- Word export ---------------- */\n" +
      "  var wordBtn = document.getElementById('wordBtn');\n" +
      "  if (wordBtn) {\n" +
      "    wordBtn.addEventListener('click', function () {\n" +
      "      var orig = wordBtn.textContent;\n" +
      "      wordBtn.disabled = true;\n" +
      "      wordBtn.textContent = 'Generating\\u2026';\n" +
      "      say('Generating the Word document\\u2026');\n" +
      "      loadScript('https://toolkit.vesperlab.dev/assets/vendor/docx-9.7.1.iife.js')\n" +
      "        .then(function () { return buildWord(); })\n" +
      "        .then(function () { say('Word document downloaded.'); })\n" +
      "        .catch(function (err) { say('Word export failed: ' + err.message); })\n" +
      "        .then(function () { wordBtn.disabled = false; wordBtn.textContent = orig; });\n" +
      "    });\n" +
      "  }\n\n" +
      "  function buildWord() {\n" +
      "    var d = window.docx;\n" +
      "    var cols = [{ name: 'Status', width: 12 }].concat(CFG.columns.map(function (c) { return { name: c.name }; }));\n\n" +
      "    function txt(t, opts) {\n" +
      "      opts = opts || {};\n" +
      "      return new d.TextRun({ text: t == null ? '' : String(t), bold: !!opts.bold, color: opts.color, font: opts.mono ? 'Courier New' : undefined, size: opts.size });\n" +
      "    }\n" +
      "    function cellPara(children) { return new d.Paragraph({ children: children }); }\n\n" +
      "    var headerCells = cols.map(function (c) {\n" +
      "      return new d.TableCell({\n" +
      "        shading: { type: d.ShadingType.SOLID, color: '5A7D46', fill: '5A7D46' },\n" +
      "        children: [cellPara([txt(c.name, { bold: true, color: 'FFFFFF' })])]\n" +
      "      });\n" +
      "    });\n\n" +
      "    var bodyRows = CFG.rows.map(function (row) {\n" +
      "      var cells = [];\n" +
      "      cells.push(new d.TableCell({\n" +
      "        shading: { type: d.ShadingType.SOLID, color: SEV_FILL[row.sev].slice(2), fill: SEV_FILL[row.sev].slice(2) },\n" +
      "        children: [cellPara([txt(SEV_SYMBOL[row.sev] + ' ' + SEV_LABEL[row.sev], { bold: true, color: SEV_HEX[row.sev] })])]\n" +
      "      }));\n" +
      "      CFG.columns.forEach(function (colDef, i) {\n" +
      "        var value = row.cells[i] ? row.cells[i].t : '';\n" +
      "        var children;\n" +
      "        if (CFG.thumbColumn === i && row.thumb) {\n" +
      "          try {\n" +
      "            children = [new d.ImageRun({\n" +
      "              type: 'jpg',\n" +
      "              data: row.thumb.split(',')[1],\n" +
      "              transformation: { width: 96, height: 74 },\n" +
      "              altText: { title: 'Thumbnail', description: row.thumbAlt || 'Preview of the audited image', name: 'thumb' }\n" +
      "            })];\n" +
      "          } catch (e) { children = [txt('(image not embedded)')]; }\n" +
      "        } else if (colDef.link && row.cells[i] && row.cells[i].url) {\n" +
      "          children = [new d.ExternalHyperlink({ children: [txt(value || row.cells[i].url, { color: 'A05C57' })], link: row.cells[i].url })];\n" +
      "        } else {\n" +
      "          children = [txt(value, { mono: !!colDef.code })];\n" +
      "        }\n" +
      "        cells.push(new d.TableCell({ children: [cellPara(children)] }));\n" +
      "      });\n" +
      "      return new d.TableRow({ children: cells });\n" +
      "    });\n\n" +
      "    var children = [];\n" +
      "    children.push(new d.Paragraph({\n" +
      "      heading: d.HeadingLevel.HEADING_1,\n" +
      "      children: [new d.ExternalHyperlink({ children: [txt('Vesper Lab: ' + CFG.title, { color: '3F5A32' })], link: 'https://vesperlab.dev/' })]\n" +
      "    }));\n" +
      "    children.push(new d.Paragraph({ children: [txt(CFG.intro)] }));\n" +
      "    if (CFG.pageUrl) { children.push(new d.Paragraph({ children: [txt('Page scanned: ' + CFG.pageUrl)] })); }\n" +
      "    children.push(new d.Paragraph({ children: [txt('Report date: ' + stamp())] }));\n" +
      "    children.push(new d.Paragraph({ text: 'Results', heading: d.HeadingLevel.HEADING_2 }));\n" +
      "    children.push(new d.Table({\n" +
      "      width: { size: 100, type: d.WidthType.PERCENTAGE },\n" +
      "      rows: [new d.TableRow({ tableHeader: true, children: headerCells })].concat(bodyRows)\n" +
      "    }));\n" +
      "    children.push(new d.Paragraph({ text: '' }));\n" +
      "    children.push(new d.Paragraph({ children: [txt('Report generated with the Vesper Lab bookmarklets.')] }));\n\n" +
      "    var doc = new d.Document({\n" +
      "      title: 'Vesper Lab: ' + CFG.title,\n" +
      "      creator: 'Vesper Lab',\n" +
      "      description: CFG.intro,\n" +
      "      styles: { default: { document: { run: { font: 'Calibri', size: 21, language: { value: 'en-CA' } } } } },\n" +
      "      sections: [{ children: children }]\n" +
      "    });\n\n" +
      "    return d.Packer.toBlob(doc).then(function (blob) {\n" +
      "      download(blob, 'vesperlab-' + CFG.slug + '-' + stamp() + '.docx');\n" +
      "    });\n" +
      "  }\n\n" +
      "})();\n";


    // --- Exports d'annexe : tournent dans la page du rapport. Utilisent le noyau commun (window.VA,
    // injecté plus bas) et l'objet annexe embarqué dans vl-data. Rien n'est envoyé nulle part. ---
    var VL_ANNEX_JS = '(' + function () {
      var CFG = JSON.parse(document.getElementById('vl-data').textContent);
      var A = CFG.annex;
      var VA = window.VA;
      var status = document.getElementById('exportStatus');
      function say(msg) { if (status) { status.textContent = msg || ''; } }
      function host() {
        try { return new URL(CFG.pageUrl).hostname.replace(/[^a-z0-9.-]/gi, '-'); } catch (e) { return 'page'; }
      }
      function fname(ext) {
        return 'annexe-' + CFG.toolSlug + '-' + host() + '-' + new Date().toISOString().slice(0, 10) + ext;
      }
      function save(text, type, name) {
        var url = URL.createObjectURL(new Blob([text], { type: type }));
        var a = document.createElement('a');
        a.href = url;
        a.download = name;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
      }
      function bind(id, fn) {
        var b = document.getElementById(id);
        if (b) { b.addEventListener('click', fn); }
      }
      bind('annexHtmlBtn', function () {
        save(VA.toDocument(A), 'text/html;charset=utf-8', fname('.html'));
        say('Appendix downloaded (HTML). Add it to your audit in Vesper Auditor, Annexes tab.');
      });
      bind('annexJsonBtn', function () {
        save(JSON.stringify(A, null, 2), 'application/json', fname('.vesper-annexe.json'));
        say('Appendix downloaded (JSON, vesper-annexe format).');
      });
    }.toString() + ')();';

    // --- Vesper Lab logo, base64 PNG. The report opens in a blank tab with nothing else loaded,
    // so it carries its own copy rather than referencing assets/logo-cream.svg. ---

    // --- "How do I get an accessible document" disclosure, shown in the report ---
    var VL_EXPORT_HELP =
      "<p><strong>PDF (via Print), a warning.</strong> Browser printing produces an <em>untagged</em> PDF: no heading structure, no table semantics, no reading order. A screen reader sees a flat text stream at best. Fine for a visual preview or an archive, not for a document that has to be accessible itself.</p>" +
      "<p>Acrobat Pro can auto-tag (<em>Accessibility &rsaquo; Autotag Document</em>), but the result is approximate: reading order often wrong, tables badly reconstructed, headings not hierarchical. It always needs a full manual pass, so avoid it as a default.</p>" +
      "<p><strong>Word (.docx), the accessible option.</strong> The export generates a genuinely structured document: native heading styles, a table with a marked, repeating header row, a declared document language, live links, alt text on images. To keep it accessible:</p>" +
      "<ul>" +
      "<li>Don't replace structure with formatting: never swap a heading style for enlarged bold text</li>" +
      "<li>If you add rows, stay inside the existing table rather than starting a new one without a header</li>" +
      "<li>Run the built-in <em>Accessibility Checker</em> (<em>Review &rsaquo; Check Accessibility</em>) before you share the file</li>" +
      "<li>For an accessible PDF: export from Word via <em>File &rsaquo; Save As &rsaquo; PDF</em> with <strong>&ldquo;Document structure tags for accessibility&rdquo;</strong> checked, never through browser printing</li>" +
      "</ul>" +
      "<p><strong>Excel (.xlsx), for tracking and sorting.</strong> The export produces a clean data range: one row per issue, no merged cells, a frozen and filterable header row, an explicit sheet name. To keep it accessible:</p>" +
      "<ul>" +
      "<li>Don't add merged cells: they break screen reader navigation</li>" +
      "<li>Don't rely on severity colour alone: the symbol (&#9670; &#9650; &#9679;) is there for that, keep it</li>" +
      "<li>If you add a tab, give it an explicit name rather than &ldquo;Sheet2&rdquo;</li>" +
      "</ul>";

    // --- "I can't find an element" disclosure, shown in the report ---
    var VL_FIND_HELP =
      "<p>The <strong>Locate</strong> button highlights the element in the original tab and moves focus to it. If nothing visible happens, the element exists in the code but isn't displayed on screen. Common causes:</p>" +
      "<ul>" +
      "<li><strong>Hidden by CSS</strong> (<code>display:none</code>, <code>visibility:hidden</code>, <code>opacity:0</code>, off-screen), common for collapsed menus, inactive tabs, closed modal content</li>" +
      "<li><strong>In an unopened state</strong>: a closed accordion, an inactive tab panel, a collapsed nav drawer. Open the matching state on the page, then rerun the scan</li>" +
      "<li><strong>Loaded afterward</strong> by JavaScript (lazy content, infinite scroll): it may have disappeared since the scan</li>" +
      "<li><strong>Inside an iframe</strong>: the scan doesn't cross into iframes, but an element there can look visually similar</li>" +
      "</ul>" +
      "<p><strong>How to find it anyway:</strong></p>" +
      "<ol>" +
      "<li>Expand the row's code snippet (the <code>&lt;/&gt;</code> button) and copy it</li>" +
      "<li>Use the <strong>&#x1F987; Finder</strong> bookmarklet from Vesper Toolkit: paste the snippet or a selector, it finds the element, temporarily reveals it if it was hidden, and highlights it</li>" +
      "<li>Otherwise, in the inspector: <code>Cmd+Option+I</code>, Elements tab, <code>Cmd+F</code>, paste a distinctive fragment of the snippet</li>" +
      "<li>In the console: <code>document.querySelector('YOUR_SELECTOR')</code> then right-click the result &rsaquo; <em>Reveal in Elements panel</em></li>" +
      "</ol>" +
      "<p>A hidden element isn't necessarily a problem: content deliberately hidden from assistive technology can be legitimate. What matters is that it's consistently hidden for everyone, or exposed for everyone.</p>";

    function vlEsc(s) {
      if (s == null) return '';
      return String(s).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
      });
    }

    function vlCssEsc(s) {
      try { return CSS.escape(s); } catch (e) { return s; }
    }

    // Builds the shortest stable CSS selector for an element: id if unique, otherwise walks up
    // the ancestors adding classes / :nth-of-type as needed, stopping as soon as the assembled
    // selector matches exactly one element. Same logic as the CSS Selector bookmarklet, reused
    // here so the "Copy as JSON" export's target field is a real selector, not the transient
    // data-vl-ref attribute (which only exists during this scan, not in the page's own markup).
    function vlBuildSelector(el) {
      if (!el || el.nodeType !== 1) return '';
      if (el.id) {
        var s = '#' + vlCssEsc(el.id);
        try { if (document.querySelectorAll(s).length === 1) return s; } catch (e) {}
      }
      var parts = [];
      var node = el;
      while (node && node.nodeType === 1 && node !== document.documentElement) {
        var part = node.tagName.toLowerCase();
        if (node.id) { part = '#' + vlCssEsc(node.id); parts.unshift(part); break; }
        var cls = (node.className && typeof node.className === 'string')
          ? node.className.trim().split(/\s+/).filter(Boolean).slice(0, 2)
          : [];
        if (cls.length) { part += '.' + cls.map(vlCssEsc).join('.'); }
        var parent = node.parentElement;
        if (parent) {
          var same = Array.prototype.filter.call(parent.children, function (c) { return c.tagName === node.tagName; });
          if (same.length > 1) { part += ':nth-of-type(' + (Array.prototype.indexOf.call(same, node) + 1) + ')'; }
        }
        parts.unshift(part);
        var candidate = parts.join(' > ');
        try { if (document.querySelectorAll(candidate).length === 1) return candidate; } catch (e) {}
        node = parent;
      }
      return parts.join(' > ');
    }

    // Transforme la config d'un rapport (colonnes, lignes) en annexe « vesper-annexe » v1, le format
    // commun aux outils du Toolkit. La langue de l'annexe est celle des libellés de l'outil (anglais) ;
    // la langue de la page analysée est notée à part dans page.lang.
    function vlBuildAnnex(CFG) {
      var STATUS = { err: 'fail', warn: 'warn', ok: 'pass' };
      var columns = [];
      CFG.columns.forEach(function (c, i) {
        if (CFG.thumbColumn === i) { return; }
        columns.push({ id: 'c' + i, label: c.name, type: c.link ? 'url' : (c.code ? 'code' : 'text') });
      });
      columns.push({ id: 'wcag', label: 'WCAG', type: 'wcag' });
      columns.push({ id: 'selector', label: 'Selector', type: 'code' });
      columns.push({ id: 'html', label: 'HTML', type: 'code' });
      var rows = CFG.rows.map(function (row) {
        var cells = {};
        CFG.columns.forEach(function (c, i) {
          if (CFG.thumbColumn === i) { return; }
          var cell = row.cells[i] || {};
          cells['c' + i] = c.link ? (cell.url || cell.t) : cell.t;
        });
        var sc = [];
        (row.tags || []).forEach(function (t) { if (t.wcag && sc.indexOf(t.wcag) === -1) { sc.push(t.wcag); } });
        cells.wcag = sc.join(', ');
        cells.selector = row.target || '';
        cells.html = row.snippet || '';
        return { status: STATUS[row.sev] || 'info', cells: cells };
      });
      var count = function (sev) { return CFG.rows.filter(function (r) { return r.sev === sev; }).length; };
      return VA.create({
        lang: 'en',
        tool: { slug: CFG.slug, name: CFG.title, url: CFG.toolUrl, build: '2026-12' },
        page: { url: CFG.pageUrl, title: document.title, lang: document.documentElement.lang || '', scannedAt: new Date().toISOString() },
        title: CFG.title + ': ' + location.hostname,
        summary: [
          { id: 'total', label: 'scanned', value: CFG.rows.length },
          { id: 'fail', label: 'issues', value: count('err'), status: 'fail' },
          { id: 'warn', label: 'to check', value: count('warn'), status: 'warn' },
          { id: 'pass', label: 'OK', value: count('ok') }
        ],
        tables: [{ id: CFG.slug, title: CFG.caption, columns: columns, rows: rows }],
        notes: []
      });
    }

    // Assembles CFG (title, columns, rows, extra disclosures...) into the full report HTML
    // and opens it in a new tab via window.open + document.write.
    function vlBuildReport(CFG) {
      var SEV_SYMBOL = { err: '\u25C6', warn: '\u25B2', ok: '\u25CF' };
      var SEV_LABEL = { err: 'Issue', warn: 'To check', ok: 'OK' };

      CFG.pageUrl = location.href;
      CFG.toolSlug = 'image-scan';
      CFG.toolUrl = 'https://toolkit.vesperlab.dev/#tool-image-scan';

      var issueCount = 0;
      var rowsHtml = '';

      CFG.rows.forEach(function (row) {
        var isIssue = (row.sev === 'err' || row.sev === 'warn');
        if (isIssue) { issueCount++; }
        rowsHtml += '<tr' + (isIssue ? ' class="issue ' + row.sev + '"' : '') + '>';
        rowsHtml += '<td><span class="sev ' + row.sev + '">' + SEV_SYMBOL[row.sev] + ' ' + SEV_LABEL[row.sev] + '</span></td>';
        CFG.columns.forEach(function (colDef, i) {
          var cell = row.cells[i] || { h: '' };
          var cls = '';
          if (CFG.thumbColumn === i) { cls = ' class="thumb"'; }
          rowsHtml += '<td' + cls + '>' + (cell.h || '') + '</td>';
        });
        rowsHtml += '<td class="no-print">';
        rowsHtml += '<button type="button" class="vl-btn secondary highlightButton" data-vl-ref="' + row.ref + '" aria-pressed="false">Locate</button>';
        if (row.snippet) {
          rowsHtml += '<button type="button" class="vl-btn secondary showSnippet" aria-expanded="false" aria-label="Show the code snippet for row ' + row.ref + '" style="margin-top:6px;"><code>&lt;/&gt;</code></button>';
          rowsHtml += '<div class="snippet" hidden><label for="snip' + row.ref + '">Code snippet</label>';
          rowsHtml += '<textarea id="snip' + row.ref + '" rows="4" readonly>' + vlEsc(row.snippet) + '</textarea></div>';
        }
        rowsHtml += '</td></tr>';
      });

      var headHtml = '<tr><th scope="col">Status</th>';
      CFG.columns.forEach(function (c) { headHtml += '<th scope="col">' + vlEsc(c.name) + '</th>'; });
      headHtml += '<th scope="col" class="no-print">Actions</th></tr>';

      var drops = '';
      (CFG.extraDrops || []).forEach(function (dp) {
        drops += '<details class="vl-drop"><summary>' + dp.summary + '</summary><div class="vl-drop-body">' + dp.body + '</div></details>';
      });

      CFG.annex = vlBuildAnnex(CFG);

      var s = '';
      s += '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8">';
      s += '<meta name="viewport" content="width=device-width, initial-scale=1">';
      s += '<meta name="color-scheme" content="dark light">';
      s += '<title>\uD83E\uDD87 ' + vlEsc(CFG.tabTitle || CFG.title) + '</title>';
      s += '<style>' + VL_CSS + '</style></head><body>';

      s += '<header class="rep-header">';
      s += '<a href="https://vesperlab.dev/" target="_blank" rel="noopener" class="brand-link">Vesper Lab <span class="vl-sr">(opens in a new tab)</span></a>';
      s += '<h1>' + vlEsc(CFG.title) + '</h1>';
      s += '<p class="intro">' + vlEsc(CFG.intro) + '</p>';
      s += '</header>';

      s += '<main>';
      s += '<div id="topControls">';
      s += '<label class="chk"><input type="checkbox" id="showIssuesOnly"> Show only the items to check (' + issueCount + ')</label>';
      s += '<button type="button" class="vl-btn secondary" id="highlightAll" aria-pressed="false">Locate all</button>';
      s += '<button type="button" class="vl-btn secondary" id="printBtn">Print / PDF</button>';
      s += '</div>';
      s += '<div class="vl-exports" role="group" aria-labelledby="vlExpLab"><span class="vl-lab" id="vlExpLab">Export</span>';
      s += '<button type="button" class="vl-btn secondary" id="annexHtmlBtn">Appendix (HTML)</button>';
      s += '<button type="button" class="vl-btn secondary" id="annexJsonBtn">Appendix (JSON, for Auditor)</button>';
      s += '<button type="button" class="vl-btn secondary" id="wordBtn">Word</button>';
      s += '<button type="button" class="vl-btn secondary" id="excelBtn">Excel</button>';
      s += '</div>';
      s += '<div id="exportStatus" role="status"></div>';

      s += '<details class="vl-drop vl-help"><summary>How do I get these results into an accessible document?</summary><div class="vl-drop-body">' + VL_EXPORT_HELP + '</div></details>';
      s += '<details class="vl-drop vl-help"><summary>I can\u2019t find an element with &ldquo;Locate&rdquo;</summary><div class="vl-drop-body">' + VL_FIND_HELP + '</div></details>';
      s += drops;

      s += '<table><caption>' + vlEsc(CFG.caption) + '</caption>';
      s += '<thead>' + headHtml + '</thead><tbody>' + rowsHtml + '</tbody></table>';
      s += '</main>';

      s += '<footer class="rep-footer">';
      s += '<div>' + vlEsc(CFG.title) + '</div>';
      s += '<div>Built by <a href="https://vesperlab.dev/" target="_blank" rel="noopener">Vesper Lab</a>. Open source: <a href="https://github.com/VesperLab-A11Y/Vesper-Toolkit" target="_blank" rel="noopener">Vesper Toolkit on GitHub <span class="vl-sr">(opens in a new tab)</span></a></div>';
      s += '<div>' + CFG.sourceLine + '</div>';
      s += '</footer>';

      s += '<script type="application/json" id="vl-data">' + JSON.stringify(CFG).split('<').join('\\u003c') + '<' + '/script>';
      s += '<script>' + vesperAnnexeFactory.toString() + ';window.VA=vesperAnnexeFactory();<' + '/script>';
      s += '<script>' + VL_PAGE_JS + '<' + '/script>';
      s += '<script>' + VL_ANNEX_JS + '<' + '/script>';
      s += '</body></html>';

      var w = window.open('', '_blank');
      if (!w) {
        alert('The browser blocked the new tab. Allow pop-ups for this site, then run the scan again.');
        return;
      }
      w.document.open();
      w.document.write(s);
      w.document.close();
    }

    // --- The image scan itself: runs on the audited page, builds one row per img / role="img" ---
    function vlScan() {
      function isHidden(el) {
        var st = getComputedStyle(el);
        return (st.display === 'none') || (parseFloat(st.opacity) === 0) ||
          ((st.clipPath === 'inset(100%)') && (st.clip === 'rect(1px, 1px, 1px, 1px)')) ||
          ((st.height === '1px') && (st.width === '1px') && (st.overflow === 'hidden'));
      }

      // Temporarily forces a hidden image visible so it can be captured for the thumbnail/contrast check.
      function tryUnhide(el) {
        var st = getComputedStyle(el);
        if ((st.position === 'absolute') && (st.overflow === 'hidden')) {
          el.style.height = 'auto'; el.style.width = 'auto'; el.style.position = 'relative';
          el.style.overflow = 'visible'; el.style.display = 'block'; el.style.opacity = 1;
        }
        if (el.getAttribute('hidden') !== null) { el.removeAttribute('hidden'); }
        if (st.visibility === 'hidden') { el.style.visibility = 'visible'; }
        if (st.display === 'none') { el.style.display = 'block'; }
        if (parseFloat(st.opacity) === 0) { el.style.opacity = 1; }
      }

      function idsText(str) {
        var ids = (str || '').split(/\s+/).filter(Boolean);
        if (!ids.length) return '';
        return ids.map(function (id) {
          var n = document.getElementById(id);
          return n ? n.textContent.trim() : '';
        }).filter(Boolean).join(' ');
      }

      // Relative luminance (WCAG formula) from an sRGB triplet.
      function lum(r, g, b) {
        function lin(c) { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
        return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
      }

      // Heuristic only, not a WCAG measurement: compares the luminance of the darkest and
      // lightest 5% of sampled pixels.
      function contrastOf(ctx, w, h) {
        var px = ctx.getImageData(0, 0, w, h).data;
        var lums = [];
        var total = w * h;
        var step = Math.max(1, Math.floor(total / 2500));
        for (var p = 0; p < total; p += step) {
          var i = p * 4;
          if (px[i + 3] < 128) continue;
          lums.push(lum(px[i], px[i + 1], px[i + 2]));
        }
        if (lums.length < 10) return null;
        lums.sort(function (a, b) { return a - b; });
        var lo = lums[Math.floor(lums.length * 0.05)];
        var hi = lums[Math.floor(lums.length * 0.95)];
        var ratio = (hi + 0.05) / (lo + 0.05);
        return { ratio: ratio, ok: ratio >= 4.5 };
      }

      // Reloads the image into a canvas to produce a small embeddable thumbnail and run the
      // contrast heuristic. Cross-origin images without permissive CORS headers will fail this
      // (browser security, not a bug), that case is reported as "N/A (CORS)", not silently skipped.
      function capture(src) {
        return new Promise(function (resolve) {
          if (!src) { resolve({ dataUrl: null, contrast: null, error: 'no-src' }); return; }
          var im = new Image();
          im.crossOrigin = 'anonymous';
          var done = false;
          var timer = setTimeout(function () { if (!done) { done = true; resolve({ dataUrl: null, contrast: null, error: 'timeout' }); } }, 8000);
          im.onload = function () {
            if (done) return;
            done = true;
            clearTimeout(timer);
            try {
              var scale = Math.min(1, 260 / Math.max(im.naturalWidth || 1, im.naturalHeight || 1));
              var w = Math.max(1, Math.round((im.naturalWidth || 260) * scale));
              var h = Math.max(1, Math.round((im.naturalHeight || 260) * scale));
              var cv = document.createElement('canvas');
              cv.width = w; cv.height = h;
              var ctx = cv.getContext('2d');
              ctx.drawImage(im, 0, 0, w, h);
              var dataUrl = null, contrast = null;
              try {
                dataUrl = cv.toDataURL('image/jpeg', 0.7);
                contrast = contrastOf(ctx, w, h);
              } catch (tainted) { resolve({ dataUrl: null, contrast: null, error: 'cors' }); return; }
              resolve({ dataUrl: dataUrl, contrast: contrast, error: null });
            } catch (e) { resolve({ dataUrl: null, contrast: null, error: 'draw' }); }
          };
          im.onerror = function () { if (done) return; done = true; clearTimeout(timer); resolve({ dataUrl: null, contrast: null, error: 'load' }); };
          im.src = src;
        });
      }

      // Rule metadata for the "Copy as JSON" export (axe-core-shaped, for Vesper Auditor).
      // Where a real axe-core rule covers the same check, we reuse its id/impact so the JSON
      // is not just axe-shaped but actually matches what AC Scan would report. Vesper-only
      // checks (no axe-core equivalent) get a "vesper-" id and a best-effort impact level,
      // tell me if a level looks wrong once you see this on a real audit.
      var RULES = {
        noAlt: { id: 'image-alt', impact: 'critical', description: 'Images must have alternate text', help: 'Ensure <img> elements have alternate text or a role of none/presentation', helpUrl: 'https://dequeuniversity.com/rules/axe/4.10/image-alt', wcag: '1.1.1' },
        roleImgNoName: { id: 'image-alt', impact: 'critical', description: 'Images must have alternate text', help: 'Ensure <img> elements have alternate text or a role of none/presentation', helpUrl: 'https://dequeuniversity.com/rules/axe/4.10/image-alt', wcag: '1.1.1' },
        noNameNotDecorative: { id: 'image-alt', impact: 'critical', description: 'Images must have alternate text', help: 'Ensure <img> elements have alternate text or a role of none/presentation', helpUrl: 'https://dequeuniversity.com/rules/axe/4.10/image-alt', wcag: '1.1.1' },
        redundantTitle: { id: 'vesper-image-redundant-title', impact: 'minor', description: 'title attribute duplicates or conflicts with alt text', help: 'Avoid a title that repeats or contradicts the alt text', helpUrl: 'https://dequeuniversity.com/rules/axe/4.10/image-alt', wcag: '1.1.1' },
        lowContrast: { id: 'vesper-image-low-contrast', impact: 'minor', description: 'Image has low internal contrast (heuristic, verify by eye if it carries text)', help: 'Check manually whether embedded text in the image meets contrast requirements', helpUrl: 'https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html', wcag: '1.4.3' }
      };
      // Pushes a note for the on-page report AND, when the note maps to a rule, a matching
      // tag for the JSON export.
      function note(notes, tags, key, msg) {
        notes.push(msg);
        if (RULES[key]) { tags.push({ id: RULES[key].id, impact: RULES[key].impact, description: RULES[key].description, help: RULES[key].help, helpUrl: RULES[key].helpUrl, wcag: RULES[key].wcag, msg: msg }); }
      }

      var imgs = document.querySelectorAll('img, [role="img"]');
      var jobs = [];
      var ref = 0;

      Array.prototype.forEach.call(imgs, function (img) {
        ref++;
        img.setAttribute('data-vl-ref', ref);
        var target = vlBuildSelector(img);
        var wrap = document.createElement('div');
        wrap.appendChild(img.cloneNode(true));
        var snippet = wrap.innerHTML;

        var alt = img.getAttribute('alt');
        var noAlt = (alt === null);
        var emptyAlt = (alt === '');
        var name = alt || '';
        var isRoleImg = (img.getAttribute('role') === 'img') && (img.tagName !== 'IMG');
        var src = img.getAttribute('src') || '';
        if (isRoleImg) {
          var cs = getComputedStyle(img);
          src = (cs.backgroundImage || '').slice(5, -2);
        }

        var notes = [];
        var tags = [];
        var sev = 'ok';
        var decorative = false;

        var wasHidden = isHidden(img);
        if (wasHidden) {
          tryUnhide(img);
          if (isHidden(img)) { notes.push('Image hidden (could not be revealed automatically).'); }
          else { notes.push('Image hidden, temporarily revealed for this report.'); }
        }
        if (noAlt && !isRoleImg) { note(notes, tags, 'noAlt', 'No alt attribute.'); sev = 'err'; }
        if (emptyAlt) { notes.push('Empty alt attribute: treated as decorative by assistive technology.'); decorative = true; }
        var role = img.getAttribute('role');
        if (role === 'presentation' || role === 'none') { notes.push('role="' + role + '": hidden from assistive technology.'); decorative = true; }
        if (img.getAttribute('aria-hidden') === 'true') { notes.push('aria-hidden="true": hidden from assistive technology.'); decorative = true; }
        var title = img.getAttribute('title');
        if (title && emptyAlt) { notes.push("title present with an empty alt: the title won't be exposed."); }
        else if (title && !noAlt) { note(notes, tags, 'redundantTitle', 'title in addition to alt (“' + title + '”): redundant or potentially confusing.'); if (sev !== 'err') sev = 'warn'; }

        if (isRoleImg) {
          var hasLabel = false;
          var al = img.getAttribute('aria-label');
          var lb = idsText(img.getAttribute('aria-labelledby'));
          if (al) { hasLabel = true; name = al; notes.push('Accessible name provided by aria-label.'); }
          else if (lb) { hasLabel = true; name = lb; notes.push('Accessible name provided by aria-labelledby.'); }
          if (!hasLabel) { note(notes, tags, 'roleImgNoName', 'role="img" with no accessible name: use aria-label or aria-labelledby (not alt).'); sev = 'err'; }
        }
        if (!name && !decorative && !isRoleImg) { note(notes, tags, 'noNameNotDecorative', 'No accessible name, and not identified as decorative.'); sev = 'err'; }

        jobs.push(capture(src).then(function (cap) {
          var cLabel = 'N/A';
          if (cap.error === 'cors') { cLabel = 'N/A (CORS)'; }
          else if (cap.error) { cLabel = 'N/A'; }
          else if (cap.contrast) { cLabel = cap.contrast.ok ? 'OK' : '!'; }
          if (cLabel === '!' && sev === 'ok') { sev = 'warn'; note(notes, tags, 'lowContrast', 'Low internal contrast: check manually if the image carries text.'); }
          var ratio = cap.contrast ? Math.round(cap.contrast.ratio * 100) / 100 : null;
          var cTxt = cLabel + (ratio ? ' (' + ratio + ':1)' : '');
          var notesTxt = notes.join(' ');
          return {
            ref: ref, sev: sev, snippet: snippet, tags: tags, target: target, thumb: cap.dataUrl, thumbAlt: name || 'Image with no alternative text',
            cells: [
              { h: isRoleImg ? '<code>role="img"</code>' : '<code>&lt;img&gt;</code>', t: isRoleImg ? 'role=img' : 'img' },
              { h: cap.dataUrl ? '<img src="' + cap.dataUrl + '" alt="">' : '<span class="noname">(capture unavailable' + (cap.error === 'cors' ? ': CORS' : '') + ')</span>', t: cap.dataUrl ? '' : '(capture unavailable)' },
              { h: name ? vlEsc(name) : (decorative ? '<em>(decorative)</em>' : '<span class="noname">(none)</span>'), t: name || (decorative ? '(decorative)' : '(none)') },
              { h: decorative ? 'Yes' : 'No', t: decorative ? 'Yes' : 'No' },
              { h: wasHidden ? 'Yes' : 'No', t: wasHidden ? 'Yes' : 'No' },
              { h: cTxt, t: cTxt },
              { h: vlEsc(notesTxt), t: notesTxt }
            ]
          };
        }));
      });

      Promise.all(jobs).then(function (rows) {
        vlBuildReport({
          title: 'Image Scan',
          tabTitle: 'Vesper, Image Scan',
          slug: 'image-scan',
          sheetName: 'Images',
          caption: 'All images (img or role="img") on the scanned page',
          intro: 'An inventory of the page’s images: alternative text, decorative or hidden status, a captured thumbnail, and a contrast heuristic to check manually.',
          sourceLine: 'Criteria based on <a href="https://www.w3.org/TR/WCAG22/" target="_blank" rel="noopener">WCAG 2.2</a> (1.1.1, 1.4.3, 1.4.5, 4.1.2)',
          thumbColumn: 1,
          columns: [
            { name: 'Type', width: 12 },
            { name: 'Thumbnail', width: 20 },
            { name: 'Alt / accessible name', width: 32, wrap: true },
            { name: 'Decorative', width: 12 },
            { name: 'Hidden', width: 11 },
            { name: 'Contrast', width: 14 },
            { name: 'Notes', width: 48, wrap: true }
          ],
          rows: rows,
          extraDrops: [
            {
              summary: 'Why do some thumbnails show “capture unavailable”?',
              body: '<p>To produce a thumbnail and estimate contrast, the script reloads each image and draws it into a canvas. The browser <strong>refuses to read back the pixels</strong> of an image hosted on another domain that doesn’t explicitly allow it (CORS headers). That’s a browser protection, <strong>not a flaw in the audited site or the script</strong>, no bookmarklet can bypass it.</p><p>In practice, “CORS” just means the image comes from a CDN or a third-party service (Cloudinary, Unsplash, social networks, ad platforms…). <strong>The audit of its alt text is still fully valid</strong>: only the thumbnail and the contrast estimate are missing.</p><p><strong>To check these images anyway:</strong></p><ul><li>Click <strong>Locate</strong>: the image stays visible on the original page, you can judge it by eye</li><li>Open the image alone in a tab (right-click &rsaquo; <em>Open image in new tab</em>) to see it at full size</li><li>For a real contrast check on embedded text, use a colour picker or a dedicated tool: the automatic heuristic doesn’t replace that check</li></ul>'
            },
            {
              summary: 'How do I read the “Contrast” column?',
              body: '<p>This column is <strong>not a WCAG measurement</strong>. It compares the luminance gap between the darkest and lightest tones in the image (5th and 95th percentile, so a few stray pixels don’t skew the result).</p><ul><li><strong>OK</strong>: the image has a healthy internal luminance range</li><li><strong>!</strong>: the image is overall low-contrast. If it carries embedded text, that text is probably hard to read, <strong>check by eye</strong></li><li><strong>N/A</strong>: capture wasn’t possible (see above)</li></ul><p>A real contrast check needs the exact colour of the text and of its immediate background: that’s a manual verification, this signal only helps prioritise it.</p>'
            }
          ]
        });
      });
    }

    vlScan();

  } catch (e) {
    alert('The bookmarklet ran into an error: ' + e.message + '. Open the console for details. If nothing appears at all, the site is probably blocking external scripts (CSP).');
    if (window.console) { console.error('Vesper Lab:', e); }
  }
})();
