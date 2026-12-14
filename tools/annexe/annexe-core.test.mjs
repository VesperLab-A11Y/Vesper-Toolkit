// Tests du noyau d'annexe. Lancer : node tools/annexe/annexe-core.test.mjs
// Le noyau est un fichier « fonction nue » (il est copié dans les bookmarklets), on le charge donc
// en le lisant comme du texte plutôt qu'avec import.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ICI = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(join(ICI, 'annexe-core.js'), 'utf8');
const A = new Function(source + '\nreturn vesperAnnexeFactory();')();

let echecs = 0;
function test(nom, fn) {
  try { fn(); console.log('✓ ' + nom); } catch (e) { console.error('✗ ' + nom + '\n  ' + e.message); echecs += 1; }
}

const exemple = () => A.create({
  lang: 'en',
  tool: { slug: 'contrast', name: 'Contrast', url: 'https://toolkit.vesperlab.dev/#contrast', build: '2026-12-14' },
  page: { url: 'https://exemple.org/contact', title: 'Contact', scannedAt: '2026-12-14T15:04:00Z' },
  title: 'Contrast : exemple.org',
  summary: [{ id: 'total', label: 'Pairs', value: 2 }, { id: 'fail', label: 'Below AA', value: 1, status: 'fail' }],
  tables: [{
    id: 'pairs', title: 'Pairs',
    columns: [
      { id: 'el', label: 'Element', type: 'code' },
      { id: 'fg', label: 'Text', type: 'color' },
      { id: 'ratio', label: 'Ratio', type: 'number', digits: 2 },
      { id: 'sc', label: 'Criterion', type: 'wcag' }
    ],
    rows: [
      { status: 'fail', cells: { el: 'p.lede', fg: { hex: '#8A8A8A', name: 'mid grey' }, ratio: 3.4, sc: '1.4.3' } },
      { status: 'pass', cells: { el: 'h1', fg: { hex: '#111111' }, ratio: 17.1, sc: '1.4.3' } }
    ]
  }],
  notes: ['Light theme only.']
});

test('create produit un objet vesper-annexe v1 valide', () => {
  const a = exemple();
  assert.equal(a.format, 'vesper-annexe');
  assert.equal(a.version, 1);
  assert.equal(a.tool.slug, 'contrast');
  assert.equal(A.validate(a).ok, true);
});

test('create ignore les statuts et types inconnus', () => {
  const a = A.create({ tool: { slug: 'x', name: 'X' }, tables: [{ id: 't', columns: [{ id: 'a', label: 'A', type: 'inconnu' }], rows: [{ status: 'bizarre', cells: { a: 'v' } }] }] });
  assert.equal(a.tables[0].columns[0].type, 'text');
  assert.equal(a.tables[0].rows[0].status, undefined);
});

test('validate refuse un autre format, une version future et une table cassée', () => {
  assert.equal(A.validate({ format: 'axe' }).ok, false);
  assert.equal(A.validate(Object.assign(exemple(), { version: 2 })).ok, false);
  const cassee = exemple();
  cassee.tables[0].columns[0].type = 'zzz';
  assert.equal(A.validate(cassee).ok, false);
  assert.equal(A.validate(null).ok, false);
});

test('toHtml échappe tout le contenu venu de la page scannée', () => {
  const a = exemple();
  a.title = '<img src=x onerror=alert(1)>';
  a.tables[0].rows[0].cells.el = '<script>alert(1)</script>';
  const h = A.toHtml(a);
  assert.ok(!/<img src=x/.test(h), 'le titre est échappé');
  assert.ok(!/<script/i.test(h), 'aucun script');
  assert.ok(h.indexOf('&lt;script&gt;') !== -1);
});

test('une couleur invalide ne produit aucun style', () => {
  const a = exemple();
  a.tables[0].rows[0].cells.fg = { hex: 'red;background:url(http://x)', name: 'piège' };
  const h = A.toHtml(a);
  assert.ok(h.indexOf('url(http://x)') === -1 || h.indexOf('style="background:red') === -1);
  assert.ok(!/style="background:red/.test(h));
});

test('une couleur valide donne une pastille ET le code hex en texte', () => {
  const h = A.toHtml(exemple());
  assert.ok(h.indexOf('style="background:#8A8A8A"') !== -1);
  assert.ok(h.indexOf('<code>#8A8A8A</code>') !== -1);
});

test('un lien non http(s) n\'est pas cliquable', () => {
  const a = A.create({ tool: { slug: 'l', name: 'L' }, tables: [{ id: 't', columns: [{ id: 'u', label: 'U', type: 'url' }], rows: [{ cells: { u: 'javascript:alert(1)' } }, { cells: { u: 'https://ok.example/' } }] }] });
  const h = A.toHtml(a);
  assert.ok(h.indexOf('href="javascript:') === -1);
  assert.ok(h.indexOf('href="https://ok.example/"') !== -1);
});

test('le statut est toujours écrit en texte, jamais par la couleur seule', () => {
  const h = A.toHtml(exemple());
  assert.ok(h.indexOf('Issue') !== -1 && h.indexOf('OK') !== -1);
});

test('un code long passe dans un bloc replié', () => {
  const a = A.create({ tool: { slug: 'l', name: 'L' }, tables: [{ id: 't', columns: [{ id: 'c', label: 'C', type: 'code' }], rows: [{ cells: { c: 'x'.repeat(300) } }] }] });
  assert.ok(A.toHtml(a).indexOf('<details class="vl-a-snip">') !== -1);
});

test('une colonne code « collapse » est toujours repliée, même courte', () => {
  const a = A.create({ tool: { slug: 'l', name: 'L' }, tables: [{ id: 't', columns: [{ id: 'c', label: 'C', type: 'code', collapse: true }], rows: [{ cells: { c: '<a>x</a>' } }] }] });
  const h = A.toHtml(a);
  assert.ok(h.indexOf('<details class="vl-a-snip">') !== -1);
  assert.ok(h.indexOf('&lt;a&gt;x&lt;/a&gt;') !== -1);
});

test('une cellule vide s\'écrit en texte, sans tiret long', () => {
  const h = A.toHtml(A.create({ tool: { slug: 'l', name: 'L' }, tables: [{ id: 't', columns: [{ id: 'c', label: 'C', type: 'text' }], rows: [{ cells: { c: '' } }] }] }));
  assert.ok(h.indexOf('>none<') !== -1);
  assert.ok(!/[—–]/.test(h) && !/[—–]/.test(A.toDocument(exemple())));
});

test('le document autonome renvoie au dépôt open source', () => {
  assert.ok(A.toDocument(exemple()).indexOf('github.com/VesperLab-A11Y/Vesper-Toolkit') !== -1);
});

test('toCsv : en-têtes, statut en texte, guillemets doublés, séparateur ;', () => {
  const a = exemple();
  a.tables[0].rows[0].cells.el = 'a "b"; c';
  const csv = A.toCsv(a.tables[0], 'en');
  const lignes = csv.split('\r\n');
  assert.equal(lignes[0], '"Status";"Element";"Text";"Ratio";"Criterion"');
  assert.ok(lignes[1].indexOf('"Issue"') === 0);
  assert.ok(lignes[1].indexOf('"a ""b""; c"') !== -1);
  assert.ok(lignes[1].indexOf('"3.40"') !== -1);
});

test('la langue de l\'annexe est reprise dans les libellés et l\'attribut lang', () => {
  const a = exemple();
  a.lang = 'fr';
  const h = A.toHtml(a);
  assert.ok(h.indexOf('lang="fr"') !== -1);
  assert.ok(h.indexOf('Problème') !== -1);
  assert.ok(h.indexOf('Page analysée') !== -1);
});

test('toDocument : autonome, sans script, sans ressource externe chargée', () => {
  const d = A.toDocument(exemple());
  assert.ok(d.indexOf('<!DOCTYPE html>') === 0);
  assert.ok(!/<script/i.test(d));
  assert.ok(!/<link /i.test(d), 'aucune feuille de style externe');
  assert.ok(!/@import|url\(/i.test(d), 'aucune ressource CSS externe');
  assert.ok(d.indexOf('name="vesper-tool" content="contrast"') !== -1);
});

test('le noyau respecte les règles du script de build (commentaires seuls sur leur ligne)', () => {
  source.split('\n').forEach((l, i) => {
    const t = l.trim();
    if (t.startsWith('//')) return;
    assert.ok(!/\s\/\/\s/.test(l.replace(/'[^']*'|"[^"]*"/g, '')), 'commentaire en fin de ligne, ligne ' + (i + 1));
  });
});

if (echecs) { console.error('\n' + echecs + ' test(s) en échec'); process.exit(1); }
console.log('\nTous les tests passent.');
