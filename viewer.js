/* Vesper Toolkit : Axe-core Scan Viewer.
   Transforme un scan axe-core collé (JSON) en rapport lisible, avec exports Word, Excel et impression.
   Reprend la logique du prototype de Design ; le style vit dans viewer.css (plus de style en ligne).
   Les bibliothèques d'export (ExcelJS, docx) sont dans assets/vendor/ : aucune requête tierce. */
(function () {
  'use strict';

  // « unrated » : violation sans niveau d'impact (impact: null). Sonar et les scans Link/Image/Label
  // exportent ce cas ; sans ce groupe, elles disparaîtraient de la page.
  var ORDER = ['critical', 'serious', 'moderate', 'minor', 'unrated'];
  var SYMBOL = { critical: '◆', serious: '▲', moderate: '●', minor: '▪', unrated: '○' };
  // Couleurs des fichiers Excel et Word (indépendantes du thème de la page)
  var XL_FILL = { critical: 'FFF7E0DC', serious: 'FFF9EFD9', moderate: 'FFEDE6FA', minor: 'FFE6F0DE', unrated: 'FFEDE9E2' };
  var XL_INK = { critical: 'FF7A2E24', serious: 'FF6B4A12', moderate: 'FF453163', minor: 'FF33511F', unrated: 'FF56514A' };
  var LABEL = {}; // libellés de sévérité, mis à jour à chaque changement de langue

  var LS = 'vesperlab-toolkit:lang'; // même clé que la page Toolkit : la langue suit d'une page à l'autre
  var lang = 'en';

  // Texte d'interface seulement : le contenu des violations (help, description, id) reste dans la
  // langue d'origine (anglais, venant d'axe-core ou des tableaux de règles des bookmarklets).
  var T = {
    en: {
      pageTitle: 'Axe-core Scan Viewer',
      kicker: 'Automated scan results reader',
      lead: 'Turns a raw axe-core scan into a readable report: criteria grouped by severity, the failing selector, the rule documentation, and accessible Word, Excel and print exports.',
      calloutHtml: '<strong>You need a scan first.</strong> The <em>🦇 AC Scan</em> and <em>🦇 AC Targeted Scan</em> bookmarklets produce a JSON and copy it straight to your clipboard. Paste it in the field to see the results. You can install the bookmarklets from the <a href="index.html">Vesper Toolkit</a>, which also holds the install instructions and the targeted scan guide.',
      usage: 'Usage', jsonLabel: 'axe-core JSON', renderBtn: 'Render results', clearBtn: 'Clear',
      usageHint: 'Paste the output of <code>axe.run()</code> below. Press Enter to render the results, Shift+Enter for a line break inside the field.',
      printBtn: 'Print / PDF', excelBtn: 'Export to Excel', wordBtn: 'Export to Word',
      exportHelpSummary: 'How do I get these results into an accessible document?',
      exportHelpHtml: '<p><strong>PDF (via Print), a warning.</strong> Browser printing produces an <em>untagged</em> PDF: no heading structure, no table semantics, no reading order. A screen reader sees a flat text stream at best. Fine for a visual preview or an archive, not for a document that has to be accessible itself.</p><p>Acrobat Pro can auto-tag (<em>Accessibility &rsaquo; Autotag Document</em>), but the result is approximate: reading order often wrong, tables badly reconstructed, headings not hierarchical. It always needs a full manual pass, so avoid it as a default.</p><p><strong>Word (.docx), the accessible option.</strong> The export generates a genuinely structured document: native heading styles (Heading&nbsp;1, Heading&nbsp;2), a table with a marked, repeating header row, a declared document language, live links, alt text on images. To keep it accessible:</p><ul><li>Don\'t replace structure with formatting: never swap a heading style for enlarged bold text</li><li>If you add rows, stay inside the existing table rather than starting a new one without a header</li><li>Run the built-in <em>Accessibility Checker</em> (<em>Review &rsaquo; Check Accessibility</em>) before you share the file</li><li>For an accessible PDF: export from Word via <em>File &rsaquo; Save As &rsaquo; PDF</em> with <strong>&ldquo;Document structure tags for accessibility&rdquo;</strong> checked, never through browser printing</li></ul><p><strong>Excel (.xlsx), for tracking and sorting.</strong> The export produces a clean data range: one row per issue, no merged cells, a frozen and filterable header row, an explicit sheet name. To keep it accessible:</p><ul><li>Don\'t add merged cells: they break screen reader navigation</li><li>Don\'t rely on severity colour alone: the symbol (&#9670; &#9650; &#9679; &#9642; &#9675;) is there for that, keep it</li><li>If you add a tab, give it an explicit name rather than &ldquo;Sheet2&rdquo;</li></ul>',
      pasteFirst: 'Paste some JSON in the field above first.',
      invalidJson: function (m) { return 'Invalid JSON: ' + m + '. Check that you copied the whole object.'; },
      noViolationsKey: 'Unexpected structure: no "violations" key found.',
      summary: function (n, e) { return '<strong>' + n + '</strong> rule(s) in violation &middot; <strong>' + e + '</strong> affected element(s)'; },
      pageScanned: 'Page scanned: ', elementsCount: function (n) { return n + ' element(s)'; }, rulesCount: function (n) { return n + ' rule(s)'; },
      codeSnippet: 'Code snippet', failureMessage: 'Failure message', cssSelector: 'CSS selector', ruleDoc: 'Rule documentation (new tab)',
      emptyState: 'No barriers found in this result. Clean pass.',
      footBuilt: 'Axe-core Scan Viewer, built by {link}', footScans: 'Powered by {axe} (Deque Systems), criteria based on {wcag}',
      footAll: 'All bookmarklets & tools', footSource: 'Source on GitHub', skip: 'Skip to the field',
      sev_critical: 'Critical', sev_serious: 'Serious', sev_moderate: 'Moderate', sev_minor: 'Minor', sev_unrated: 'Not rated',
      generating: 'Generating…', genExcel: 'Generating the Excel file…', genWord: 'Generating the Word document…',
      doneExcel: 'Excel file downloaded.', doneWord: 'Word document downloaded.',
      failExcel: 'Excel export failed: ', failWord: 'Word export failed: ',
      libError: 'Could not load the export library. Reload the page and try again.',
      colSeverity: 'Severity', colRuleId: 'Rule (id)', colTitle: 'Title', colDescription: 'Description', colWcag: 'WCAG criteria',
      colSelector: 'CSS selector', colSnippet: 'Code snippet', colFailure: 'Failure message', colDoc: 'Documentation',
      sheetName: 'axe-core violations', reportTitle: 'Vesper Lab, Axe-core Scan Viewer report',
      reportIntro: 'This report lists the accessibility barriers found by the axe-core engine (Deque Systems) on the scanned page.',
      reportDate: 'Report date: ', summaryHeading: 'Summary', detailHeading: 'Violation detail',
      reportGenerated: 'Report generated with the Vesper Lab bookmarklets.', docDescription: 'Accessibility barriers found by axe-core', docLang: 'en-CA'
    },
    fr: {
      pageTitle: 'Axe-core Scan Viewer',
      kicker: 'Lecteur de résultats de scan automatisé',
      lead: 'Transforme un scan axe-core brut en rapport lisible : critères groupés par gravité, sélecteur en échec, documentation de la règle, et exports Word, Excel et impression accessibles.',
      calloutHtml: '<strong>Il vous faut d’abord un scan.</strong> Les bookmarklets <em>🦇 AC Scan</em> et <em>🦇 AC Targeted Scan</em> produisent un JSON et le copient directement dans le presse-papiers. Collez-le dans le champ pour voir les résultats. Vous pouvez installer les bookmarklets depuis <a href="index.html">Vesper Toolkit</a>, qui contient aussi les instructions d’installation et le guide du scan ciblé.',
      usage: 'Utilisation', jsonLabel: 'JSON axe-core', renderBtn: 'Afficher les résultats', clearBtn: 'Effacer',
      usageHint: 'Collez le résultat de <code>axe.run()</code> ci-dessous. Entrée pour afficher les résultats, Maj+Entrée pour un saut de ligne dans le champ.',
      printBtn: 'Imprimer / PDF', excelBtn: 'Exporter en Excel', wordBtn: 'Exporter en Word',
      exportHelpSummary: 'Comment obtenir ces résultats dans un document accessible ?',
      exportHelpHtml: '<p><strong>PDF (via Imprimer), un avertissement.</strong> L’impression du navigateur produit un PDF <em>non balisé</em> : aucune structure de titres, aucune sémantique de tableau, aucun ordre de lecture. Un lecteur d’écran n’y voit au mieux qu’un flux de texte brut. Correct pour un aperçu visuel ou une archive, pas pour un document qui doit être accessible en soi.</p><p>Acrobat Pro peut baliser automatiquement (<em>Accessibilité &rsaquo; Baliser automatiquement le document</em>), mais le résultat reste approximatif : ordre de lecture souvent faux, tableaux mal reconstruits, titres non hiérarchisés. Cela demande toujours une reprise manuelle complète : à éviter comme solution par défaut.</p><p><strong>Word (.docx), l’option accessible.</strong> L’export génère un document réellement structuré : styles de titre natifs (Titre&nbsp;1, Titre&nbsp;2), un tableau avec une ligne d’en-tête marquée et répétée, une langue de document déclarée, des liens actifs, un texte alternatif sur les images. Pour le garder accessible :</p><ul><li>Ne remplacez pas la structure par de la mise en forme : ne troquez jamais un style de titre contre du texte en gras agrandi</li><li>Si vous ajoutez des lignes, restez dans le tableau existant plutôt que d’en commencer un nouveau sans en-tête</li><li>Lancez le <em>Vérificateur d’accessibilité</em> intégré (<em>Révision &rsaquo; Vérifier l’accessibilité</em>) avant de partager le fichier</li><li>Pour un PDF accessible : exportez depuis Word via <em>Fichier &rsaquo; Enregistrer sous &rsaquo; PDF</em> en cochant <strong>&laquo; Balises de structure de document pour l’accessibilité&nbsp;&raquo;</strong>, jamais via l’impression du navigateur</li></ul><p><strong>Excel (.xlsx), pour le suivi et le tri.</strong> L’export produit une plage de données propre : une ligne par problème, aucune cellule fusionnée, une ligne d’en-tête figée et filtrable, un nom d’onglet explicite. Pour le garder accessible :</p><ul><li>N’ajoutez pas de cellules fusionnées : elles cassent la navigation au lecteur d’écran</li><li>Ne vous fiez pas qu’à la couleur de gravité : le symbole (&#9670; &#9650; &#9679; &#9642; &#9675;) est là pour ça, gardez-le</li><li>Si vous ajoutez un onglet, donnez-lui un nom explicite plutôt que &laquo; Feuille2&nbsp;&raquo;</li></ul>',
      pasteFirst: 'Collez d’abord du JSON dans le champ ci-dessus.',
      invalidJson: function (m) { return 'JSON invalide : ' + m + '. Vérifiez que vous avez bien copié l’objet complet.'; },
      noViolationsKey: 'Structure inattendue : aucune clé « violations » trouvée.',
      summary: function (n, e) { return '<strong>' + n + '</strong> règle(s) en infraction &middot; <strong>' + e + '</strong> élément(s) concerné(s)'; },
      pageScanned: 'Page scannée : ', elementsCount: function (n) { return n + ' élément(s)'; }, rulesCount: function (n) { return n + ' règle(s)'; },
      codeSnippet: 'Extrait de code', failureMessage: 'Message d’échec', cssSelector: 'Sélecteur CSS', ruleDoc: 'Documentation de la règle (nouvel onglet)',
      emptyState: 'Aucun obstacle trouvé dans ce résultat. Scan propre.',
      footBuilt: 'Axe-core Scan Viewer, conçu par {link}', footScans: 'Propulsé par {axe} (Deque Systems), critères basés sur {wcag}',
      footAll: 'Tous les bookmarklets et outils', footSource: 'Code source sur GitHub', skip: 'Aller au champ',
      sev_critical: 'Critique', sev_serious: 'Sérieux', sev_moderate: 'Modéré', sev_minor: 'Mineur', sev_unrated: 'Non noté',
      generating: 'Génération…', genExcel: 'Génération du fichier Excel…', genWord: 'Génération du document Word…',
      doneExcel: 'Fichier Excel téléchargé.', doneWord: 'Document Word téléchargé.',
      failExcel: 'Échec de l’export Excel : ', failWord: 'Échec de l’export Word : ',
      libError: 'Impossible de charger la bibliothèque d’export. Rechargez la page et réessayez.',
      colSeverity: 'Gravité', colRuleId: 'Règle (id)', colTitle: 'Titre', colDescription: 'Description', colWcag: 'Critères WCAG',
      colSelector: 'Sélecteur CSS', colSnippet: 'Extrait de code', colFailure: 'Message d’échec', colDoc: 'Documentation',
      sheetName: 'Violations axe-core', reportTitle: 'Vesper Lab, rapport de l’Axe-core Scan Viewer',
      reportIntro: 'Ce rapport liste les obstacles d’accessibilité détectés par le moteur axe-core (Deque Systems) sur la page scannée.',
      reportDate: 'Date du rapport : ', summaryHeading: 'Résumé', detailHeading: 'Détail des violations',
      reportGenerated: 'Rapport généré avec les bookmarklets Vesper Lab.', docDescription: 'Obstacles d’accessibilité détectés par axe-core', docLang: 'fr-CA'
    }
  };
  function t(k) { return T[lang][k]; }

  var $ = function (id) { return document.getElementById(id); };
  var input = $('json-input'), btnRender = $('btnRender'), btnClear = $('btnClear'), btnPrint = $('btnPrint'),
      btnExcel = $('btnExcel'), btnWord = $('btnWord'), errorEl = $('errorMsg'), statusEl = $('statusMsg'),
      exportHelp = $('exportHelp'), summaryPanel = $('summaryPanel'), scannedUrlEl = $('scannedUrl'),
      resultsRoot = $('resultsRoot'), emptyState = $('emptyState');

  // state.data ressemble à { violations: [...], url: '...' } une fois un scan rendu, sinon null.
  var state = { data: null, busy: false };

  // Échappe une valeur pour l'injecter sans risque dans du HTML
  function esc(s) {
    if (s == null) return '';
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function cleanSummary(s) {
    if (!s) return '';
    return String(s).replace(/Fix any of the following:/gi, '').replace(/Fix all of the following:/gi, '')
      .replace(/\s*\n\s*/g, ' ').replace(/\s{2,}/g, ' ').trim();
  }
  function stamp() { return new Date().toISOString().slice(0, 10); }
  function badge(impact, text) { return '<span class="rv-badge" data-sev="' + impact + '">' + esc(text) + '</span>'; }
  function showEl(el, on) { el.hidden = !on; }

  // --- Analyse du JSON collé ---
  // Accepte un seul résultat axe-core ({violations:[...]}) ou un tableau de scans fusionnés
  // (utile pour comparer plusieurs pages). Chaque violation garde l'url d'origine.
  function parse() {
    var raw = (input.value || '').trim();
    errorEl.textContent = '';
    statusEl.textContent = '';
    if (!raw) { errorEl.textContent = t('pasteFirst'); state.data = null; render(); return; }
    var parsed;
    try { parsed = JSON.parse(raw); }
    catch (e) { errorEl.textContent = t('invalidJson')(e.message); state.data = null; render(); return; }
    var scans;
    if (Array.isArray(parsed)) scans = parsed;
    else if (parsed && parsed.violations) scans = [parsed];
    else { errorEl.textContent = t('noViolationsKey'); state.data = null; render(); return; }
    var all = [];
    scans.forEach(function (scan) {
      (scan.violations || []).forEach(function (v) {
        var copy = {};
        Object.keys(v).forEach(function (k) { copy[k] = v[k]; });
        copy._url = scan.url || '';
        all.push(copy);
      });
    });
    state.data = { violations: all, url: (scans[0] && scans[0].url) || '' };
    render();
  }

  // --- Rendu des résultats ---
  var uid = 0;
  function render() {
    var data = state.data;
    var hasParsed = !!data;
    var violations = (data && data.violations) || [];
    var hasResults = hasParsed && violations.length > 0;
    showEl(btnPrint, hasResults); showEl(btnExcel, hasResults); showEl(btnWord, hasResults);
    showEl(exportHelp, hasResults);
    showEl(emptyState, hasParsed && violations.length === 0);
    if (!hasParsed) { showEl(summaryPanel, false); showEl(scannedUrlEl, false); resultsRoot.innerHTML = ''; return; }

    var counts = { critical: 0, serious: 0, moderate: 0, minor: 0, unrated: 0 };
    violations.forEach(function (v) { var k = v.impact || 'unrated'; if (counts[k] !== undefined) counts[k]++; });
    var nodeCount = violations.reduce(function (s, v) { return s + (v.nodes ? v.nodes.length : 0); }, 0);

    showEl(summaryPanel, true);
    summaryPanel.innerHTML = '<div>' + t('summary')(violations.length, nodeCount) + '</div>' +
      '<div class="rv-tally">' + ORDER.map(function (i) { return badge(i, SYMBOL[i] + ' ' + LABEL[i] + ' : ' + counts[i]); }).join('') + '</div>';

    if (data.url) { showEl(scannedUrlEl, true); scannedUrlEl.innerHTML = esc(t('pageScanned')) + '<code>' + esc(data.url) + '</code>'; }
    else showEl(scannedUrlEl, false);

    var groupsHtml = '';
    ORDER.forEach(function (impact) {
      var rules = violations.filter(function (v) { return (v.impact || 'unrated') === impact; });
      if (!rules.length) return;
      var rulesHtml = rules.map(function (v) {
        var wcag = (v.tags || []).filter(function (x) { return x.indexOf('wcag') === 0; }).join(', ');
        var nodes = v.nodes || [];
        var open = impact === 'critical' || impact === 'serious' || impact === 'unrated';
        var pid = 'rv-p' + (++uid);
        var nodesHtml = nodes.map(function (n) {
          var selector = (n.target || []).join(', ');
          var snippet = n.html || '';
          var summary = cleanSummary(n.failureSummary);
          return '<div class="rv-node">' +
            '<p class="rv-label">' + esc(t('cssSelector')) + '</p><code class="rv-sel">' + esc(selector) + '</code>' +
            (snippet ? '<p class="rv-label">' + esc(t('codeSnippet')) + '</p><code class="rv-code">' + esc(snippet) + '</code>' : '') +
            (summary ? '<p class="rv-label">' + esc(t('failureMessage')) + '</p><p class="rv-fail">' + esc(summary) + '</p>' : '') +
            '</div>';
        }).join('');
        var docLink = v.helpUrl ? '<p class="rv-doc"><a href="' + esc(v.helpUrl) + '" target="_blank" rel="noopener">' + esc(t('ruleDoc')) + '</a></p>' : '';
        return '<article class="rv-card" data-sev="' + impact + '">' +
          '<h3 class="rv-card__h"><button type="button" class="rv-card__btn" aria-expanded="' + open + '" aria-controls="' + pid + '">' +
          '<span>' + esc(v.help || v.id) + '</span><span class="rv-card__count">' + esc(t('elementsCount')(nodes.length)) + '</span></button></h3>' +
          '<div class="rv-card__body" id="' + pid + '"' + (open ? '' : ' hidden') + '>' +
          '<p class="rv-desc">' + esc(v.description || '') + '</p>' +
          '<p class="rv-meta"><code>' + esc(v.id || '') + '</code> <span>' + esc(wcag) + '</span></p>' +
          docLink + nodesHtml + '</div></article>';
      }).join('');
      groupsHtml += '<section class="rv-group" aria-label="' + esc(LABEL[impact]) + '"><h2>' + badge(impact, SYMBOL[impact] + ' ' + LABEL[impact]) +
        '<span class="rv-group__n">' + esc(t('rulesCount')(rules.length)) + '</span></h2>' + rulesHtml + '</section>';
    });
    resultsRoot.innerHTML = groupsHtml;
  }

  // Ouvrir ou fermer une règle : bouton + aria-expanded (l'état est annoncé), délégué sur la zone des résultats
  resultsRoot.addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('.rv-card__btn') : null;
    if (!btn) return;
    var open = btn.getAttribute('aria-expanded') !== 'true';
    btn.setAttribute('aria-expanded', String(open));
    document.getElementById(btn.getAttribute('aria-controls')).hidden = !open;
  });

  // --- Colonnes, lignes, exports (inchangés par rapport au prototype) ---
  function columns() {
    return [
      { name: t('colSeverity'), width: 13 },
      { name: t('colRuleId'), width: 26, code: true },
      { name: t('colTitle'), width: 30, wrap: true },
      { name: t('colDescription'), width: 46, wrap: true },
      { name: t('colWcag'), width: 16 },
      { name: t('colSelector'), width: 30, wrap: true },
      { name: t('colSnippet'), width: 44, wrap: true, code: true },
      { name: t('colFailure'), width: 40, wrap: true },
      { name: t('colDoc'), width: 22, link: true }
    ];
  }

  function buildRows() {
    var rows = [];
    ((state.data && state.data.violations) || []).forEach(function (v) {
      var wcag = (v.tags || []).filter(function (t) { return t.indexOf('wcag') === 0; }).join(', ');
      var nodes = (v.nodes && v.nodes.length) ? v.nodes : [{ target: [], html: '', failureSummary: '' }];
      nodes.forEach(function (n) {
        rows.push({
          impact: v.impact || 'unrated',
          values: [
            SYMBOL[v.impact || 'unrated'] + ' ' + LABEL[v.impact || 'unrated'],
            v.id || '', v.help || '', v.description || '', wcag,
            (n.target || []).join(', '), n.html || '',
            cleanSummary(n.failureSummary), v.helpUrl || ''
          ],
          helpUrl: v.helpUrl || ''
        });
      });
    });
    return rows;
  }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var ex = document.querySelector('script[data-src="' + src + '"]');
      if (ex) {
        if (ex.dataset.loaded === '1') { resolve(); }
        else {
          ex.addEventListener('load', function () { resolve(); });
          ex.addEventListener('error', function () { reject(new Error('could not load')); });
        }
        return;
      }
      var s = document.createElement('script');
      s.src = src;
      s.setAttribute('data-src', src);
      s.onload = function () { s.dataset.loaded = '1'; resolve(); };
      s.onerror = function () { reject(new Error(t('libError'))); };
      document.head.appendChild(s);
    });
  }

  function download(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  // --- Export Excel ---
  function buildExcel() {
    var COLUMNS = columns();
    var rows = buildRows();
    var wb = new window.ExcelJS.Workbook();
    wb.creator = 'Vesper Lab';
    wb.title = t('reportTitle');
    var ws = wb.addWorksheet(t('sheetName'), { views: [{ showGridLines: false, state: 'frozen', ySplit: 4 }] });
    ws.columns = COLUMNS.map(function (c) { return { width: c.width }; });

    ws.getCell('B1').value = { text: t('reportTitle'), hyperlink: 'https://vesperlab.dev/' };
    ws.getCell('B1').style = { font: { name: 'Noto Serif', size: 16, bold: true, color: { argb: 'FF3F5A32' } }, alignment: { vertical: 'middle' } };
    ws.getRow(1).height = 30;
    ws.getCell('B2').value = t('reportIntro');
    ws.getCell('B2').font = { name: 'Noto Serif', size: 10.5, italic: true, color: { argb: 'FF6B6459' } };
    ws.getCell('B2').alignment = { wrapText: true, vertical: 'middle' };
    ws.getRow(2).height = 34;

    if (window.VL_LOGO_B64) {
      try {
        var img = wb.addImage({ base64: window.VL_LOGO_B64, extension: 'png' });
        ws.addImage(img, { tl: { col: COLUMNS.length - 0.7, row: 0.05 }, ext: { width: 58, height: 56 } });
      } catch (e) { /* report reste utilisable sans le logo */ }
    }

    var h = 4;
    var hr = ws.getRow(h);
    COLUMNS.forEach(function (c, i) { hr.getCell(i + 1).value = c.name; });
    hr.height = 26;
    hr.eachCell(function (cell) {
      cell.font = { name: 'Noto Serif', size: 12, bold: true, color: { argb: 'FFF4EFE2' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF5A7D46' } };
      cell.alignment = { vertical: 'middle', wrapText: true };
      cell.border = { top: { style: 'medium', color: { argb: 'FF3F5A32' } }, bottom: { style: 'medium', color: { argb: 'FF3F5A32' } }, left: { style: 'thin', color: { argb: 'FF3F5A32' } }, right: { style: 'thin', color: { argb: 'FF3F5A32' } } };
    });

    var thin = { style: 'thin', color: { argb: 'FFBFB9A8' } };
    var r = h + 1;
    rows.forEach(function (row) {
      var xr = ws.getRow(r);
      COLUMNS.forEach(function (c, i) {
        if (c.link && row.helpUrl) { xr.getCell(i + 1).value = { text: 'Documentation', hyperlink: row.helpUrl }; }
        else { xr.getCell(i + 1).value = row.values[i]; }
      });
      var stripe = ((r - h) % 2 === 0);
      COLUMNS.forEach(function (c, i) {
        var cell = xr.getCell(i + 1);
        cell.border = { top: thin, bottom: thin, left: thin, right: thin };
        cell.alignment = { vertical: 'top', wrapText: !!c.wrap, horizontal: 'left' };
        if (i === 0) {
          cell.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: XL_INK[row.impact] } };
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: XL_FILL[row.impact] } };
        } else if (c.link) {
          cell.font = { name: 'Calibri', size: 10.5, color: { argb: 'FF8A4A45' }, underline: true };
        } else {
          cell.font = c.code
            ? { name: 'Courier New', size: 10, color: { argb: 'FF1A1815' } }
            : { name: 'Calibri', size: 10.5, color: { argb: 'FF1A1815' } };
          if (stripe) { cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF6F3EA' } }; }
        }
      });
      r++;
    });

    ws.autoFilter = { from: { row: h, column: 1 }, to: { row: h, column: COLUMNS.length } };

    return wb.xlsx.writeBuffer().then(function (buf) {
      download(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'vesperlab-ac-scan-' + stamp() + '.xlsx');
    });
  }

  // --- Export Word ---
  function buildWord() {
    var d = window.docx;
    var COLUMNS = columns();
    var rows = buildRows();
    var violations = (state.data && state.data.violations) || [];
    var url = (state.data && state.data.url) || '';

    function txt(t, o) {
      o = o || {};
      return new d.TextRun({ text: t == null ? '' : String(t), bold: !!o.bold, color: o.color, font: o.mono ? 'Courier New' : undefined });
    }

    var headerCells = COLUMNS.map(function (c) {
      return new d.TableCell({
        shading: { type: d.ShadingType.SOLID, color: '5A7D46', fill: '5A7D46' },
        children: [new d.Paragraph({ children: [txt(c.name, { bold: true, color: 'FFFFFF' })] })]
      });
    });

    var bodyRows = rows.map(function (row) {
      var cells = COLUMNS.map(function (c, i) {
        var children;
        if (c.link && row.helpUrl) {
          children = [new d.ExternalHyperlink({ children: [txt('Documentation', { color: 'A05C57' })], link: row.helpUrl })];
        } else {
          children = [txt(row.values[i], { mono: !!c.code, bold: i === 0, color: i === 0 ? XL_INK[row.impact].slice(2) : undefined })];
        }
        var opts = { children: [new d.Paragraph({ children: children })] };
        if (i === 0) { opts.shading = { type: d.ShadingType.SOLID, color: XL_FILL[row.impact].slice(2), fill: XL_FILL[row.impact].slice(2) }; }
        return new d.TableCell(opts);
      });
      return new d.TableRow({ children: cells });
    });

    var children = [];
    if (window.VL_LOGO_B64) {
      try {
        children.push(new d.Paragraph({
          children: [new d.ImageRun({
            type: 'png', data: window.VL_LOGO_B64,
            transformation: { width: 74, height: 72 },
            altText: { title: 'Vesper Lab logo', description: 'Stylised bat, the Vesper Lab emblem', name: 'vesper-lab-logo' }
          })]
        }));
      } catch (e) { /* document reste utilisable sans le logo */ }
    }

    children.push(new d.Paragraph({
      heading: d.HeadingLevel.HEADING_1,
      children: [new d.ExternalHyperlink({ children: [txt(t('reportTitle'), { color: '3F5A32' })], link: 'https://vesperlab.dev/' })]
    }));
    children.push(new d.Paragraph({ children: [txt(t('reportIntro'))] }));
    if (url) { children.push(new d.Paragraph({ children: [txt(t('pageScanned') + url)] })); }
    children.push(new d.Paragraph({ children: [txt(t('reportDate') + stamp())] }));

    var counts = {};
    violations.forEach(function (v) { var k = v.impact || 'unrated'; counts[k] = (counts[k] || 0) + 1; });
    children.push(new d.Paragraph({ text: t('summaryHeading'), heading: d.HeadingLevel.HEADING_2 }));
    children.push(new d.Paragraph({ children: [txt(t('summary')(violations.length, rows.length).replace(/<\/?strong>/g, '').replace('&middot;', ',').replace(/\s+/g, ' '))] }));
    ORDER.forEach(function (i) {
      if (counts[i]) { children.push(new d.Paragraph({ text: SYMBOL[i] + ' ' + LABEL[i] + ': ' + t('rulesCount')(counts[i]), bullet: { level: 0 } })); }
    });

    children.push(new d.Paragraph({ text: t('detailHeading'), heading: d.HeadingLevel.HEADING_2 }));
    children.push(new d.Table({
      width: { size: 100, type: d.WidthType.PERCENTAGE },
      rows: [new d.TableRow({ tableHeader: true, children: headerCells })].concat(bodyRows)
    }));
    children.push(new d.Paragraph({ text: '' }));
    children.push(new d.Paragraph({ children: [txt(t('reportGenerated'))] }));

    var doc = new d.Document({
      title: t('reportTitle'),
      creator: 'Vesper Lab',
      description: t('docDescription'),
      styles: { default: { document: { run: { font: 'Calibri', size: 21, language: { value: t('docLang') } } } } },
      sections: [{ children: children }]
    });

    return d.Packer.toBlob(doc).then(function (blob) {
      download(blob, 'vesperlab-ac-scan-' + stamp() + '.docx');
    });
  }

  function runExport(kind) {
    // Bibliothèques auto-hébergées (voir assets/vendor/README.md)
    var src = kind === 'excel' ? 'assets/vendor/exceljs-4.4.0.min.js' : 'assets/vendor/docx-9.7.1.iife.js';
    state.busy = kind;
    btnExcel.disabled = true;
    btnWord.disabled = true;
    var label = kind === 'excel' ? btnExcel : btnWord;
    var originalLabel = label.textContent;
    label.textContent = t('generating');
    statusEl.textContent = t(kind === 'excel' ? 'genExcel' : 'genWord');
    loadScript(src)
      .then(function () { return kind === 'excel' ? buildExcel() : buildWord(); })
      .then(function () { statusEl.textContent = t(kind === 'excel' ? 'doneExcel' : 'doneWord'); })
      .catch(function (e) { statusEl.textContent = t(kind === 'excel' ? 'failExcel' : 'failWord') + e.message; })
      .then(function () {
        state.busy = false;
        btnExcel.disabled = false;
        btnWord.disabled = false;
        label.textContent = originalLabel;
      });
  }

  // --- Câblage des événements ---
  btnRender.addEventListener('click', parse);
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); parse(); }
  });
  btnClear.addEventListener('click', function () {
    input.value = ''; errorEl.textContent = ''; statusEl.textContent = '';
    state.data = null; render();
  });
  btnPrint.addEventListener('click', function () { window.print(); });
  btnExcel.addEventListener('click', function () { runExport('excel'); });
  btnWord.addEventListener('click', function () { runExport('word'); });

  // Aide à l'export : bouton + aria-expanded
  var helpBtn = $('exportHelpBtn'), helpBody = $('exportHelpBody');
  helpBtn.addEventListener('click', function () {
    var open = helpBtn.getAttribute('aria-expanded') !== 'true';
    helpBtn.setAttribute('aria-expanded', String(open));
    helpBody.hidden = !open;
  });

  // --- Langue : textes simples (data-i18n) et blocs HTML maison (data-i18n-html) ---
  function fillLinks(tpl) {
    return esc(tpl)
      .replace('{link}', '<a href="https://vesperlab.dev/' + (lang === 'en' ? 'en/' : '') + '" target="_blank" rel="noopener">Vesper Lab</a>')
      .replace('{axe}', '<a href="https://github.com/dequelabs/axe-core" target="_blank" rel="noopener">axe-core</a>')
      .replace('{wcag}', '<a href="https://www.w3.org/TR/WCAG22/" target="_blank" rel="noopener">WCAG 2.2</a>');
  }
  function applyLang() {
    document.documentElement.lang = lang;
    document.title = t('pageTitle');
    Array.prototype.forEach.call(document.querySelectorAll('[data-i18n]'), function (el) {
      var v = T[lang][el.getAttribute('data-i18n')];
      if (typeof v === 'string') el.textContent = v;
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-i18n-html]'), function (el) {
      var k = el.getAttribute('data-i18n-html');
      var v = T[lang][k];
      if (typeof v === 'string') el.innerHTML = (k === 'footBuilt' || k === 'footScans') ? fillLinks(v) : v; // contenu écrit par nous
    });
    ORDER.forEach(function (i) { LABEL[i] = t('sev_' + i); });
    if (window.VesperNav) window.VesperNav.setLang(lang);
    render(); // les résultats déjà affichés reprennent la langue (compteurs, titres de groupes, libellés)
  }
  function setLang(next) {
    if (!T[next]) return;
    lang = next;
    try { localStorage.setItem(LS, next); } catch (e) {}
    applyLang();
  }
  // La pastille de langue de l'en-tête : on change la langue sans recharger la page.
  document.addEventListener('vesper-nav:lang', function (e) { e.preventDefault(); setLang(e.detail.lang); });

  var m = /[?&]lang=(fr|en)\b/.exec(location.search);
  var saved = null; try { saved = localStorage.getItem(LS); } catch (e) {}
  lang = (m && m[1]) || saved || ((navigator.language || '').toLowerCase().indexOf('fr') === 0 ? 'fr' : 'en');
  applyLang();
})();
