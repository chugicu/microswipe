// Écran « Résultats des tests » : préparer, lire la synthèse, télécharger l'archive (lot-314.md § 6.10). Rien n'est gardé après la fermeture.
import { creerIcone } from '../design/icones.js';
import { archiveZip, texteCsv } from './fichiers.js';
import { DELAI_DE_L_EXPORT_MS, groupesDeLaSynthese, nomDeLArchive, TEXTES_DE_L_EXPORT as T, texteDeLErreur } from './regles.js';

// Même taille que la croix de l'écran de jeu.
const TAILLE_ICONE_FERMER = 18;
// Le lien temporaire reste valable le temps que le navigateur lise le fichier.
const DUREE_DU_LIEN_MS = 60000;

function element(nom, classe, texte) {
  const e = document.createElement(nom);
  if (classe) e.className = classe;
  if (texte !== undefined) e.textContent = texte;
  return e;
}

function bouton(classe, texte, surAppui) {
  const b = element('button', classe, texte);
  b.type = 'button';
  b.addEventListener('click', surAppui);
  return b;
}

// Les cinq fichiers, rangés dans un dossier du nom de l'archive.
function archiveDesResultats({ exporteLe, fichiers }) {
  const nom = nomDeLArchive(exporteLe);
  const encodeur = new TextEncoder();
  return { nom: `${nom}.zip`, octets: archiveZip(fichiers.map((f) => ({ nom: `${nom}/${f.nom}.csv`, octets: encodeur.encode(texteCsv(f)) }))) };
}

function telechargerLArchive({ nom, octets }) {
  const adresse = URL.createObjectURL(new Blob([octets], { type: 'application/zip' }));
  const lien = document.createElement('a');
  lien.href = adresse;
  lien.download = nom;
  document.body.append(lien);
  lien.click();
  lien.remove();
  setTimeout(() => URL.revokeObjectURL(adresse), DUREE_DU_LIEN_MS);
}

// Rend { racine, abandonner } ; après abandonner(), une réponse attendue est ignorée.
export function creerEcranDeLExport({ appelerServeur, surFermer }) {
  let abandonne = false;
  let archive = null;

  const racine = element('div', 'export');
  const barre = element('div', 'ecran-admin-barre');
  const fermer = bouton('bouton-icone', undefined, () => surFermer());
  fermer.setAttribute('aria-label', T.fermer);
  fermer.append(creerIcone('fermer', TAILLE_ICONE_FERMER));
  barre.append(fermer);
  const colonne = element('div', 'colonne-de-lecture ecran-admin');
  const etat = element('div', 'export-etat');
  colonne.append(element('h1', 'export-titre', T.titre), element('p', 'export-texte', T.explication), etat);
  racine.append(barre, colonne);

  const montrer = (...elements) => etat.replaceChildren(...elements);

  function statut(texte) {
    const p = element('p', 'export-texte', texte);
    p.setAttribute('role', 'status');
    return p;
  }

  function montrerLErreur(code) {
    const encadre = element('p', 'encadre-erreur', texteDeLErreur(code));
    encadre.setAttribute('role', 'alert');
    // Sans le droit, réessayer ne changerait rien.
    montrer(...[encadre, code === 'droit_refuse' ? null : bouton('bouton-secondaire', T.boutonReessayer, preparer)].filter(Boolean));
  }

  function blocDuGroupe(groupe) {
    const bloc = element('li', 'export-groupe');
    bloc.append(element('h2', 'export-groupe-titre', groupe.titre), element('p', 'export-texte', groupe.effectif));
    if (groupe.apres !== null) {
      const scores = element('ul', 'export-scores');
      for (const [libelle, score] of [[T.lignePre, groupe.avant], [T.lignePost, groupe.apres]]) {
        const ligne = element('li', 'export-score');
        ligne.append(element('span', null, libelle), element('span', 'chiffres', score));
        scores.append(ligne);
      }
      bloc.append(scores);
    }
    return bloc;
  }

  function montrerLeResultat(reponse) {
    const groupes = groupesDeLaSynthese(reponse.fichiers?.[0]);
    if (groupes.length === 0) {
      montrer(statut(T.vide));
      return;
    }
    const liste = element('ul', 'export-groupes');
    liste.append(...groupes.map(blocDuGroupe));
    const telechargement = bouton('bouton-principal', T.boutonTelecharger, () => {
      archive ??= archiveDesResultats(reponse);
      telechargerLArchive(archive);
    });
    montrer(liste, element('p', 'export-texte', T.avertissement), telechargement);
    telechargement.focus();
  }

  async function preparer() {
    montrer(statut(T.attente));
    let reponse;
    try {
      reponse = await appelerServeur('exporterResultats', {}, { delaiMaxMs: DELAI_DE_L_EXPORT_MS });
    } catch (erreur) {
      if (!abandonne) montrerLErreur(erreur?.code);
      return;
    }
    if (abandonne) return;
    if (reponse.ok !== true) {
      montrerLErreur(reponse.erreur);
      return;
    }
    try {
      montrerLeResultat(reponse);
    } catch {
      montrerLErreur('erreur_interne');
    }
  }

  montrer(bouton('bouton-principal', T.boutonPreparer, preparer));
  return { racine, abandonner: () => { abandonne = true; } };
}
