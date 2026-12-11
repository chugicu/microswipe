// Commande « node outils/paquets-locaux.js » (lot-214.md § 6.7) : lit le classeur local, écrit le rapport et, s'il n'y a pas d'échec, les paquets locaux.
// N'écrit que dans contenu-local/, ne fait aucun appel réseau, et n'affiche que des nombres et des codes.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { RAPPEL_DES_DONNEES_DU_SITE, genererPaquetsLocaux, texteDuModule } from './paquets-locaux-regles.js';

// Racine du dépôt ; les tests la remplacent par un dossier temporaire (jamais contenu-local/ du dépôt).
const RACINE = process.env.PAQUETS_LOCAUX_RACINE
  ? resolve(process.env.PAQUETS_LOCAUX_RACINE)
  : resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DOSSIER_LOCAL = join(RACINE, 'contenu-local');

const USAGE = [
  'Usage : node outils/paquets-locaux.js [--classeur <chemin>]',
  '  --classeur <chemin>  classeur .xlsx à lire (par défaut : contenu-local/contenu.xlsx)',
  '  --aide               affiche cet usage',
].join('\n');

function lireOptions(arguments_) {
  const options = { classeur: join(DOSSIER_LOCAL, 'contenu.xlsx'), aide: false };
  for (let i = 0; i < arguments_.length; i += 1) {
    const argument = arguments_[i];
    if (argument === '--aide') {
      options.aide = true;
    } else if (argument === '--classeur' && i + 1 < arguments_.length) {
      options.classeur = resolve(arguments_[i + 1]);
      i += 1;
    } else {
      return null;
    }
  }
  return options;
}

function principal() {
  const options = lireOptions(process.argv.slice(2));
  if (!options) {
    console.error(USAGE);
    return 2;
  }
  if (options.aide) {
    console.log(USAGE);
    return 0;
  }
  if (!existsSync(options.classeur)) {
    console.error('Échec : classeur_absent');
    return 1;
  }
  const octets = readFileSync(options.classeur);
  const resultat = genererPaquetsLocaux({ octets, maintenant: Date.now(), nomDuClasseur: basename(options.classeur) });

  mkdirSync(DOSSIER_LOCAL, { recursive: true });
  writeFileSync(join(DOSSIER_LOCAL, 'rapport.md'), resultat.rapport);

  if (!resultat.ok) {
    console.error(`Échec : ${resultat.code}`);
    console.error('Aucun paquet écrit : les paquets précédents restent tels quels.');
    console.error('Détail : contenu-local/rapport.md');
    console.error(RAPPEL_DES_DONNEES_DU_SITE);
    return 1;
  }

  // Fichier temporaire du même dossier, puis renommage : l'appli ne lit jamais un module à moitié écrit.
  const definitif = join(DOSSIER_LOCAL, 'paquets-locaux.js');
  const temporaire = join(DOSSIER_LOCAL, `.paquets-locaux-${process.pid}.tmp`);
  writeFileSync(temporaire, texteDuModule(resultat.paquets));
  renameSync(temporaire, definitif);

  const { resume } = resultat;
  console.log(`Version produite : ${resume.version}`);
  for (const type of ['internes', 'admin']) {
    const p = resume.paquets[type];
    console.log(`Paquet « ${type} » : ${p.mondes} monde(s), ${p.niveaux} niveau(x), ${p.questions} question(s), ${p.faits} fait(s)`);
  }
  console.log(`Questions non servies aux internes : ${resume.questionsNonServies}`);
  console.log(`Niveaux non jouables : ${resume.niveauxNonJouables.internes} (internes), ${resume.niveauxNonJouables.admin} (admin)`);
  console.log(`Anomalies du classeur : ${resume.anomalies}`);
  console.log('Détail : contenu-local/rapport.md');
  console.log(RAPPEL_DES_DONNEES_DU_SITE);
  return 0;
}

process.exitCode = principal();
