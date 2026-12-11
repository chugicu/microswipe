// Lecture d'un classeur .xlsx sans dépendance (lot-214.md § 6.3) : chaque cellule rend sa valeur en texte, jamais son format.
// Les signalements ne portent aucune valeur de cellule : un type, un onglet, un numéro de ligne et de colonne.
import { creerErreurOutil } from './paquets-locaux-regles.js';
import { lireArchive } from './zip.js';

const illisible = () => creerErreurOutil('classeur_illisible');

// Entités XML, puis échappements _xHHHH_ d'Excel (en une passe : _x005F_ rend un « _ » qui n'est pas relu).
export function decoderTexte(brut) {
  const entites = brut.replace(/&(amp|lt|gt|quot|apos|#[0-9]+|#x[0-9A-Fa-f]+);/g, (tout, nom) => {
    if (nom === 'amp') return '&';
    if (nom === 'lt') return '<';
    if (nom === 'gt') return '>';
    if (nom === 'quot') return '"';
    if (nom === 'apos') return "'";
    const code = nom[1] === 'x' ? parseInt(nom.slice(2), 16) : parseInt(nom.slice(1), 10);
    try {
      return String.fromCodePoint(code);
    } catch {
      return tout;
    }
  });
  return entites.replace(/_x([0-9A-Fa-f]{4})_/g, (tout, hexa) => String.fromCharCode(parseInt(hexa, 16)));
}

function lireAttributs(balise) {
  const attributs = {};
  for (const [, nom, , valeur1, valeur2] of balise.matchAll(/([A-Za-z_][\w:.-]*)\s*=\s*("([^"]*)"|'([^']*)')/g)) {
    attributs[nom] = decoderTexte(valeur1 ?? valeur2 ?? '');
  }
  return attributs;
}

// Concaténation des <t> d'un fragment, sans ceux d'une lecture phonétique <rPh>.
function texteDesT(fragment) {
  const sansPhonetique = fragment.replace(/<rPh\b[\s\S]*?<\/rPh>/g, '');
  let texte = '';
  for (const [, , contenu] of sansPhonetique.matchAll(/<t\b([^>]*?)(?:\/>|>([\s\S]*?)<\/t>)/g)) {
    if (contenu !== undefined) texte += decoderTexte(contenu);
  }
  return texte;
}

function texteUtf8(fichiers, nom) {
  const octets = fichiers.get(nom);
  return octets ? octets.toString('utf8') : null;
}

// Cible d'une relation : relative à xl/, ou absolue si elle commence par « / ».
function cheminDeLaCible(cible) {
  const morceaux = (cible.startsWith('/') ? cible.slice(1) : `xl/${cible}`).split('/');
  const chemin = [];
  for (const morceau of morceaux) {
    if (morceau === '..') chemin.pop();
    else if (morceau !== '.' && morceau !== '') chemin.push(morceau);
  }
  return chemin.join('/');
}

function feuillesDuClasseur(fichiers) {
  const classeur = texteUtf8(fichiers, 'xl/workbook.xml');
  const relations = texteUtf8(fichiers, 'xl/_rels/workbook.xml.rels');
  if (classeur === null || relations === null) throw illisible();
  const cibles = new Map();
  for (const [balise] of relations.matchAll(/<(?:\w+:)?Relationship\b[^>]*>/g)) {
    const attributs = lireAttributs(balise);
    if (attributs.Id && attributs.Target) cibles.set(attributs.Id, attributs.Target);
  }
  const blocFeuilles = classeur.match(/<(?:\w+:)?sheets\b[^>]*>([\s\S]*?)<\/(?:\w+:)?sheets>/);
  if (!blocFeuilles) throw illisible();
  const feuilles = [];
  for (const [balise] of blocFeuilles[1].matchAll(/<(?:\w+:)?sheet\b[^>]*>/g)) {
    const attributs = lireAttributs(balise);
    const cleId = Object.keys(attributs).find((nom) => /:id$/.test(nom));
    const cible = cleId ? cibles.get(attributs[cleId]) : undefined;
    if (!attributs.name || !cible) throw illisible();
    const chemin = cheminDeLaCible(cible);
    if (!fichiers.has(chemin)) throw illisible();
    feuilles.push({ nom: attributs.name, chemin });
  }
  return feuilles;
}

function chainesPartagees(fichiers) {
  const xml = texteUtf8(fichiers, 'xl/sharedStrings.xml');
  if (xml === null) return [];
  return [...xml.matchAll(/<si\b[^>]*?(?:\/>|>([\s\S]*?)<\/si>)/g)].map(([, contenu]) => (contenu === undefined ? '' : texteDesT(contenu)));
}

// « B12 » → colonne 2, ligne 12 ; « AA1 » → colonne 27.
export function lireReference(reference) {
  const morceaux = /^([A-Za-z]+)([0-9]+)$/.exec(reference || '');
  if (!morceaux) return null;
  let colonne = 0;
  for (const lettre of morceaux[1].toUpperCase()) colonne = colonne * 26 + (lettre.charCodeAt(0) - 64);
  return { colonne, ligne: Number(morceaux[2]) };
}

function valeurDeLaCellule(attributs, interieur, partagees, signaler) {
  const type = attributs.t;
  const v = /<v\b[^>]*>([\s\S]*?)<\/v>/.exec(interieur);
  const brut = v ? decoderTexte(v[1]) : '';
  if (/<f\b/.test(interieur)) signaler('formule');
  if (type === 's') {
    const index = Number(brut);
    if (!Number.isInteger(index) || index < 0 || index >= partagees.length || brut.trim() === '') throw illisible();
    return partagees[index];
  }
  if (type === 'inlineStr') {
    const is = /<is\b[^>]*>([\s\S]*?)<\/is>/.exec(interieur);
    return is ? texteDesT(is[1]) : '';
  }
  if (type === 'str') return brut;
  if (type === 'b') {
    signaler('cellule_booleenne');
    return brut.trim() === '1' ? 'VRAI' : 'FAUX';
  }
  if (type === 'e') {
    signaler('cellule_en_erreur');
    return '';
  }
  if (type === undefined || type === 'n') {
    if (brut.trim() === '') return '';
    const nombre = Number(brut);
    if (!Number.isFinite(nombre)) return brut;
    if (/e/i.test(brut)) signaler('nombre_en_notation_scientifique');
    return String(nombre);
  }
  return brut;
}

function lireFeuille(xml, nomOnglet, partagees, signalements) {
  const lignes = [];
  let ligneCourante = 0;
  for (const [, baliseLigne, contenuLigne] of xml.matchAll(/<(?:\w+:)?row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/(?:\w+:)?row>)/g)) {
    const attributsLigne = lireAttributs(baliseLigne);
    // Sans attribut r (rare), la ligne suit la précédente.
    const numero = /^[0-9]+$/.test(attributsLigne.r || '') ? Number(attributsLigne.r) : ligneCourante + 1;
    ligneCourante = numero;
    const cellules = [];
    let colonneCourante = 0;
    for (const [, baliseCellule, interieur] of (contenuLigne || '').matchAll(/<(?:\w+:)?c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/(?:\w+:)?c>)/g)) {
      const attributs = lireAttributs(baliseCellule);
      const reference = lireReference(attributs.r);
      const colonne = reference ? reference.colonne : colonneCourante + 1;
      colonneCourante = colonne;
      const signaler = (type) => signalements.push({ type, onglet: nomOnglet, ligne: numero, colonne });
      const valeur = valeurDeLaCellule(attributs, interieur || '', partagees, signaler);
      while (cellules.length < colonne) cellules.push('');
      cellules[colonne - 1] = valeur;
    }
    while (lignes.length < numero) lignes.push([]);
    lignes[numero - 1] = cellules;
  }
  return lignes;
}

export function lireClasseur(octets) {
  const fichiers = lireArchive(octets);
  const feuilles = feuillesDuClasseur(fichiers);
  const partagees = chainesPartagees(fichiers);
  const signalements = [];
  const onglets = feuilles.map(({ nom, chemin }) => ({
    nom,
    lignes: lireFeuille(texteUtf8(fichiers, chemin), nom, partagees, signalements),
  }));
  return { onglets, signalements };
}
