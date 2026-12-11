# Bibliothèques d'export (auto-hébergées)

Le Scan Viewer les charge à la demande pour les exports Word et Excel. Elles sont
dans le dépôt pour qu'aucune requête ne parte vers un serveur tiers.

| Fichier | Projet | Version | Licence |
| --- | --- | --- | --- |
| `exceljs-4.4.0.min.js` | [ExcelJS](https://github.com/exceljs/exceljs) | 4.4.0 | MIT (`LICENSE-exceljs.txt`) |
| `docx-9.7.1.iife.js` | [docx](https://github.com/dolanmiu/docx) | 9.7.1 | MIT (`LICENSE-docx.txt`) |

Pour changer de version : télécharger le nouveau fichier, mettre à jour ce tableau et les
chemins dans `viewer.js`, puis refaire les exports Word et Excel avec un vrai scan.
