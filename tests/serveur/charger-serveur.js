// Chargeur du serveur pour Node (lot-301.md § 6.2) : imite la portée globale unique d'Apps Script en copiant chaque export sur globalThis.
import { readdirSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const RACINE = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const DOSSIER_PAR_DEFAUT = join(RACINE, 'serveur', 'logique');

// Un second appel pour le même dossier rend le même objet, sans recharger ni recopier.
const dejaCharges = new Map();

function fichiersDuDossier(dossier) {
  const trouves = [];
  for (const nom of readdirSync(dossier)) {
    const chemin = join(dossier, nom);
    if (statSync(chemin).isDirectory()) trouves.push(...fichiersDuDossier(chemin));
    else if (nom.endsWith('.js')) trouves.push(chemin);
  }
  return trouves;
}

export function chargerServeur(dossier = DOSSIER_PAR_DEFAUT) {
  const absolu = resolve(dossier);
  if (dejaCharges.has(absolu)) return dejaCharges.get(absolu);

  const fichiers = fichiersDuDossier(absolu).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  const noms = {};
  const origine = new Map();
  for (const fichier of fichiers) {
    const exports = require(fichier);
    for (const nom of Object.keys(exports)) {
      if (origine.has(nom)) {
        throw new Error(`Nom « ${nom} » exporté deux fois : ${relative(RACINE, origine.get(nom))} et ${relative(RACINE, fichier)}`);
      }
      origine.set(nom, fichier);
      noms[nom] = exports[nom];
    }
  }
  for (const nom of Object.keys(noms)) globalThis[nom] = noms[nom];
  dejaCharges.set(absolu, noms);
  return noms;
}
