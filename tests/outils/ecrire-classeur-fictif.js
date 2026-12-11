// Écrit le classeur fictif de vérification du lot 214 (§ 8.2) dans contenu-local/contenu.xlsx, seulement si contenu-local/ n'existe pas.
// Contenu fictif du lot 306 complété ; jamais versionné (contenu-local/ et *.xlsx sont exclus de git).
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerServeur } from '../serveur/charger-serveur.js';
import { fabriquerXlsx, ongletsDepuisContenu } from './fabrique-classeur.js';

const RACINE = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const DOSSIER = join(RACINE, 'contenu-local');

export function contenuDeVerification() {
  const contenu = chargerServeur().contenuFictifDEssai();
  contenu.mondes.lignes.forEach((ligne, position) => {
    ligne.valeurs.Nom = `Monde local ${position + 1}`;
    ligne.valeurs.Ordre = String(position + 1);
  });
  contenu.niveaux.lignes.forEach((ligne, position) => {
    ligne.valeurs.Titre = `Niveau local ${position + 1}`;
  });
  return contenu;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (existsSync(DOSSIER)) {
    console.error('contenu-local/ existe déjà : rien n\'est écrit (le classeur de l\'auteur n\'est jamais touché).');
    process.exitCode = 1;
  } else {
    mkdirSync(DOSSIER);
    writeFileSync(join(DOSSIER, 'contenu.xlsx'), fabriquerXlsx(ongletsDepuisContenu(contenuDeVerification()), { compression: 'deflate' }));
    console.log('Écrit : contenu-local/contenu.xlsx (classeur fictif de vérification).');
  }
}
