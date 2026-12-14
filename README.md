# Vesper Toolkit

## English

Small, free accessibility-testing tools that live in your bookmarks bar. No
extension, no account, no data leaving your browser. Built by
[Vesper Lab](https://vesperlab.dev/).

The Toolkit page is bilingual (FR, EN), the bookmarklets' results and appendices are proposed in english only for the time being.

**[Get the bookmarklets →](https://toolkit.vesperlab.dev/)**

### What's here

- **AC Scan / AC Targeted Scan**: open a panel and run [axe-core](https://github.com/dequelabs/axe-core)
  (Deque Systems) on a page, or on every element matching a CSS selector. Copy or
  download the JSON result. axe-core is served by the Toolkit itself, not by a
  third-party CDN.
- **CSS Selector**: click an element, copy its selector.
- **Finder**: find and highlight an element (even hidden or off-screen) from a
  selector or a code snippet.
- **Link / Image / Label Scan**: focused reports on links, images and form
  labels, each opening its own printable report tab. Each report exports an
  appendix (HTML or JSON), plus Word and Excel.
- **Sonar**: search the 87 WCAG 2.2 success criteria in a movable panel over the
  page you're working on. Shows the official name, level, guideline and a link to
  the W3C page.
- **Contrast**: click a text element, then its background, and get the
  WCAG contrast ratio with an AA/AAA verdict for the detected text size. Each
  pair you measure is kept, and the appendix lists them all.
- **Headings**: lists the h1-h6 hierarchy (level skips flagged) and
  the ARIA/HTML5 landmarks in a panel; click an entry to jump to it. Exports an
  appendix.
- **Tab Order**: numbers every focusable element in real tab order and draws the
  path between them; flags positive `tabindex` and invisible focusable elements.
  Exports an appendix.
- **Reflow**: opens the page in a window resized to a CSS width you
  choose (320px, 884px foldable open, 1280px, or custom) and flags horizontal scroll automatically.
- **ARIA Reader**: click an element to see its computed accessible name,
  role and ARIA states, plus an approximate screen reader announcement. **Copy
  result** gives you a sentence to paste into a report, with the element, its
  selector and what is announced.
- **Text Spacing**: applies the WCAG 1.4.12 text spacing values to the page
  (toggle on and off) so you can spot clipped or overlapping text.
- **Target Size**: outlines every interactive element by size (under 24px,
  24 to 43px, 44px or more), applies the 2.5.8 spacing exception and lists the
  smallest targets. Exports an appendix.
- **Vesper Axe-Core Viewer** (`scan-results.html`): turns the JSON from AC Scan
  into a readable report, exportable to Word, Excel and print.

### Appendices

Link Scan, Image Scan, Label Scan, Target Size, Headings, Tab Order and Contrast
all produce the same kind of file, a `vesper-annexe`: a JSON document with a
title, a summary and one or more tables. It can be saved as JSON, or as a
standalone HTML page (no script, no external resource) that is readable on its
own and prints well. Statuses are always written as words, never only as a
colour. Each HTML appendix links back to this repository. The shared code is in
`tools/annexe/`.

### Installation

Open the **[install page](https://toolkit.vesperlab.dev/)**: it has a draggable
button and a **Clipboard** fallback for each tool, plus a source link so you can
read the code before you install it.

**By dragging**

1. Show your browser's bookmarks bar: `Cmd+Shift+B` (macOS) or `Ctrl+Shift+B`
   (Windows/Linux).
2. Drag the button for the tool you want onto that bar.
3. Go to the page you want to check, then click the bookmark.

**Without dragging** (keyboard, tremor, or simply preference)

1. Press **Clipboard** next to the tool you want.
2. In your browser's bookmark manager, create a new bookmark.
3. Give it a name, paste the copied code into the *URL* field, save.

**If nothing happens**: open the console (`Cmd+Option+I` on macOS,
`Ctrl+Shift+I` on Windows) before clicking. A *Content Security Policy* message
means the site forbids running external scripts, and no bookmarklet can get
around that. If a report tab does not open, allow pop-ups for the site you are
checking.

**Sonar is the exception**: the other tools run entirely inside the page you are
on. Sonar opens a panel that loads `sonar.html` over HTTPS in an iframe, so it
will not work on a page served from `file://` or plain HTTP.

### Deployment

Static repo, served as-is by GitHub Pages, no build step. Published at
<https://toolkit.vesperlab.dev/>.

### Structure

| Path | Role |
|---|---|
| `index.html` | Install page: draggable buttons, Clipboard fallback, source links |
| `scan-results.html` | Vesper Axe-Core Viewer: AC Scan JSON to a readable, exportable report |
| `sonar.html` | Sonar's page, loaded in an iframe by `scripts/sonar.js` |
| `scripts/` | Readable, unminified source of every bookmarklet |
| `tools/build-bookmarklets.mjs` | Regenerates the `javascript:` links in `index.html` from `scripts/` |
| `tools/annexe/` | Shared appendix code (`annexe-core.js`) and its tests |
| `tools/axe-panel/` | Shared panel of AC Scan and AC Targeted Scan |
| `assets/wcag22-public.json` | The 87 WCAG 2.2 criteria, public fields only |
| `assets/vendor/` | axe-core, docx and ExcelJS, with their licences |
| `assets/fonts/` | Fonts served locally |
| `assets/` | Logo, favicons, `logo.b64.js` (base64 logo for the Word/Excel exports) |

### Editing a bookmarklet

Never edit a `javascript:` link in `index.html` by hand. Edit the readable
source in `scripts/<name>.js`, then regenerate the links:

```bash
node tools/build-bookmarklets.mjs
```

It reads every file in `scripts/`, strips the comments, flattens each to one
line, and writes the result into the matching `data-bookmarklet="<name>"` link.
Commit the script and the updated `index.html` together. Two rules in
`scripts/*.js`: a comment is always alone on its line, never after code, and a
string never runs over several lines, because the build script's minifier is
deliberately simple.

A line `//@include tools/annexe/annexe-core.js` is replaced at build time by the
content of that file, so shared code lives in one place. A script that uses it
therefore does not run on its own before the build.

Test the appendix code with:

```bash
node tools/annexe/annexe-core.test.mjs
```

### Credits

Built on [axe-core](https://github.com/dequelabs/axe-core) (Deque Systems).
Criteria based on [WCAG 2.2](https://www.w3.org/TR/WCAG22/).

### Contact

Found an accessibility barrier, a bug, or a translation error? Open an issue or
write to contact@vesperlab.dev.

If my work is useful to you, you can
[buy me a coffee](https://buymeacoffee.com/vesperlab).

## Français

Petits outils gratuits de test d'accessibilité, rangés dans la barre de
favoris. Pas d'extension, pas de compte, aucune donnée qui sort du navigateur.
Réalisés par [Vesper Lab](https://vesperlab.dev/).

La page du Toolkit est bilingue (français, anglais). Les résultats des bookmarklets et appendix sont en anglais uniquement pour le moment. 

**[Obtenir les bookmarklets →](https://toolkit.vesperlab.dev/)**

### Ce qu'il y a ici

- **AC Scan / AC Targeted Scan** : ouvrent un panneau et lancent [axe-core](https://github.com/dequelabs/axe-core)
  (Deque Systems) sur une page, ou sur tous les éléments qui correspondent à un
  sélecteur CSS. Copie ou téléchargement du résultat JSON. axe-core est servi par
  le Toolkit lui-même, pas par un CDN tiers.
- **CSS Selector** : clique un élément, copie son sélecteur.
- **Finder** : retrouve et met en évidence un élément (même masqué ou hors
  écran) à partir d'un sélecteur ou d'un extrait de code.
- **Link / Image / Label Scan** : rapports ciblés sur les liens, les images et
  les étiquettes de formulaire, chacun dans son propre onglet imprimable. Chaque
  rapport exporte une annexe (HTML ou JSON), ainsi que Word et Excel.
- **Sonar** : recherche parmi les 87 critères de succès WCAG 2.2 dans un panneau
  déplaçable par-dessus la page en cours. Affiche le nom officiel, le niveau, la
  règle et un lien vers la page du W3C.
- **Contrast** : clique un élément de texte, puis son fond, et obtiens le
  ratio de contraste WCAG avec un verdict AA/AAA selon la taille de texte détectée.
  Chaque paire mesurée est conservée, et l'annexe les liste toutes.
- **Headings** : liste la hiérarchie h1-h6 (sauts de niveau signalés)
  et les landmarks ARIA/HTML5 dans un panneau ; clique une entrée pour y aller.
  Exporte une annexe.
- **Tab Order** : numérote chaque élément focusable dans l'ordre réel de
  tabulation et trace le chemin entre eux ; signale les `tabindex` positifs et
  les éléments focusables invisibles. Exporte une annexe.
- **Reflow** : ouvre la page dans une fenêtre redimensionnée à la largeur
  CSS de ton choix (320px, 884px pliable déplié, 1280px, ou personnalisée) et repère le défilement horizontal
  automatiquement.
- **ARIA Reader** : clique un élément pour voir son nom accessible calculé,
  son rôle et ses états ARIA, plus une annonce approximative de lecteur d'écran.
  **Copy result** donne une phrase à coller dans un rapport, avec l'élément, son
  sélecteur et ce qui est annoncé.
- **Text Spacing** : applique à la page les espacements de texte du WCAG 1.4.12
  (on/off) pour repérer le texte coupé ou superposé.
- **Target Size** : entoure chaque élément interactif selon sa taille (moins de
  24 px, 24 à 43 px, 44 px ou plus), applique l'exception d'espacement du 2.5.8 et
  liste les plus petites cibles. Exporte une annexe.
- **Vesper Axe-Core Viewer** (`scan-results.html`) : transforme le JSON d'AC Scan
  en rapport lisible, exportable en Word, Excel et impression.

### Annexes

Link Scan, Image Scan, Label Scan, Target Size, Headings, Tab Order et Contrast
produisent tous le même type de fichier, une `vesper-annexe` : un document JSON
avec un titre, un résumé et un ou plusieurs tableaux. Il s'enregistre en JSON, ou
en page HTML autonome (sans script, sans ressource externe), lisible seule et
bien imprimée. Les statuts sont toujours écrits en mots, jamais par la seule
couleur. Chaque annexe HTML renvoie vers ce dépôt. Le code partagé est dans
`tools/annexe/`.

### Installation

Ouvrir la **[page d'installation](https://toolkit.vesperlab.dev/)** : elle a un
bouton à glisser et une solution de repli **Presse-papiers** pour chaque outil,
ainsi qu'un lien vers le code source pour le lire avant d'installer.

**En glissant**

1. Afficher la barre de favoris : `Cmd+Shift+B` (macOS) ou `Ctrl+Shift+B`
   (Windows/Linux).
2. Glisser le bouton de l'outil voulu sur cette barre.
3. Aller sur la page à checker, puis cliquer le favori.

**Sans glisser** (clavier, tremblement, ou simplement préférence)

1. Appuiyer sur **Presse-papiers** à côté de l'outil voulu.
2. Dans le gestionnaire de favoris du navigateur, créer un favori manuellement.
3. Donner un nom, coller le code copié dans le champ *URL*, enregistrer.

**Si rien ne se passe** : ouvrir la console (`Cmd+Option+I` sur macOS,
`Ctrl+Shift+I` sur Windows) avant de cliquer. Un message *Content Security
Policy* signifie que le site interdit l'exécution de scripts externes, et aucun
bookmarklet ne peut contourner ça. Si un onglet de rapport ne s'ouvre pas,
autoriser les fenêtres surgissantes pour le site vérifié.

**Sonar fait exception** : les autres outils tournent entièrement dans la page
où on est. Sonar ouvre un panneau qui charge `sonar.html` en HTTPS dans une
iframe, donc il ne fonctionne pas sur une page servie en `file://` ou en HTTP
simple.

### Déploiement

Dépôt statique, servi tel quel par GitHub Pages, sans étape de build. Publié sur
<https://toolkit.vesperlab.dev/>.

### Structure

| Chemin | Rôle |
|---|---|
| `index.html` | Page d'installation : boutons à glisser, repli Presse-papiers, liens source |
| `scan-results.html` | Vesper Axe-Core Viewer : le JSON d'AC Scan en rapport lisible et exportable |
| `sonar.html` | Page de Sonar, chargée en iframe par `scripts/sonar.js` |
| `scripts/` | Source lisible, non minifiée, de chaque bookmarklet |
| `tools/build-bookmarklets.mjs` | Régénère les liens `javascript:` de `index.html` à partir de `scripts/` |
| `tools/annexe/` | Code partagé des annexes (`annexe-core.js`) et ses tests |
| `tools/axe-panel/` | Panneau commun d'AC Scan et d'AC Targeted Scan |
| `assets/wcag22-public.json` | Les 87 critères WCAG 2.2, champs publics seulement |
| `assets/vendor/` | axe-core, docx et ExcelJS, avec leurs licences |
| `assets/fonts/` | Polices servies en local |
| `assets/` | Logo, favicons, `logo.b64.js` (logo en base64 pour les exports Word/Excel) |

### Modifier un bookmarklet

Ne jamais modifier un lien `javascript:` de `index.html` à la main. Il faut modifier la
source lisible dans `scripts/<nom>.js`, puis régénèrer les liens :

```bash
node tools/build-bookmarklets.mjs
```

Le script lit chaque fichier de `scripts/`, retire les commentaires, aplatit
tout sur une ligne et écrit le résultat dans le lien
`data-bookmarklet="<nom>"` correspondant. Commiter le script et le `index.html`
mis à jour ensemble. Deux règles dans `scripts/*.js` : un commentaire est toujours
seul sur sa ligne, jamais après du code, et une chaîne ne passe jamais sur
plusieurs lignes, car le minifieur du script de build est volontairement simple.

Une ligne `//@include tools/annexe/annexe-core.js` est remplacée au build par le
contenu de ce fichier : le code partagé n'existe qu'à un endroit. Un script qui
l'utilise ne tourne donc pas seul avant le build.

Pour tester le code des annexes :

```bash
node tools/annexe/annexe-core.test.mjs
```

### Crédits

Fondé sur [axe-core](https://github.com/dequelabs/axe-core) (Deque Systems).
Critères basés sur [WCAG 2.2](https://www.w3.org/TR/WCAG22/).

### Contact

Une barrière d'accessibilité, un bug ou une erreur de traduction ? Vous pouvez le signaler ou écrire à contact@vesperlab.dev.

Si mon travail vous est utile, vous pouvez
[financer mon apport en caféine](https://buymeacoffee.com/vesperlab).
