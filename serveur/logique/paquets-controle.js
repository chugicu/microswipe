// Second contrôle du paquet « internes » (lot-306.md § 6.6) : écrit sans appeler le filtre, il redécoupe lui-même Fait, Champ et Champs validés.
// Il ne peut appeler que texteDeCellule ; un défaut ne contient jamais une valeur du contenu, seulement une règle, un onglet et un identifiant.

const CTL_COLONNES_RESERVEES = [
  'Statut',
  'Validé par',
  'Date de validation',
  'Commentaire du validateur',
  'Champs validés',
  'Archivé le',
  'Modifié le',
  'Modifié par',
];

function ctlPropre(objet, cle) {
  return objet !== null && typeof objet === 'object' && Object.prototype.hasOwnProperty.call(objet, cle);
}

function ctlCellule(valeurs, colonne) {
  return ctlPropre(valeurs, colonne) ? texteDeCellule(valeurs[colonne]) : '';
}

function ctlTableau(valeur) {
  return Array.isArray(valeur) ? valeur : [];
}

function ctlLignesDuContenu(onglet) {
  return onglet && Array.isArray(onglet.lignes) ? onglet.lignes.filter((ligne) => ligne && ctlCellule(ligne.valeurs, 'ID') !== '') : [];
}

function ctlEnTete(onglet) {
  return onglet && Array.isArray(onglet.enTete) ? onglet.enTete.map((nom) => texteDeCellule(nom)) : [];
}

function ctlListe(texte) {
  return texteDeCellule(texte).split(';').map((partie) => partie.trim()).filter((partie) => partie !== '');
}

// Les lignes du contenu portant cet identifiant.
function ctlTrouver(onglet, id) {
  return ctlLignesDuContenu(onglet).filter((ligne) => ctlCellule(ligne.valeurs, 'ID') === id);
}

function ctlIdentifiant(ligne) {
  return ctlPropre(ligne, 'ID') && typeof ligne.ID === 'string' ? ligne.ID : '';
}

// Références (onglet, identifiant) de la colonne Fait : null si elle est illisible.
function ctlCouples(texteFait, texteChamp) {
  const parties = ctlListe(texteFait);
  if (parties.length === 0) return null;
  const references = [];
  for (const partie of parties) {
    const morceaux = partie.split(':');
    if (morceaux.length !== 2) return null;
    const onglet = morceaux[0].trim();
    const identifiant = morceaux[1].trim();
    if (onglet === '' || identifiant === '') return null;
    references.push({ onglet, identifiant });
  }
  const noms = ctlListe(texteChamp);
  if (noms.length === 1) return references.map((reference) => ({ ...reference, champ: noms[0] }));
  if (noms.length !== references.length) return null;
  return references.map((reference, position) => ({ ...reference, champ: noms[position] }));
}

function controlerPaquetInternes(paquet, contenu) {
  const defauts = [];
  const signaler = (regle, onglet, id) => defauts.push({ regle, onglet, id });
  const sections = [
    ['mondes', 'Mondes'],
    ['niveaux', 'Niveaux'],
    ['composition', 'Composition'],
    ['questions', 'Questions'],
  ];

  if (!paquet || typeof paquet !== 'object') {
    signaler('type', '', '');
    return defauts;
  }
  if (paquet.type !== 'internes') signaler('type', '', '');

  // Toutes les lignes de toutes les sections : colonnes réservées et valeurs non textuelles.
  const sectionsDeLignes = sections.map(([cle, onglet]) => [onglet, ctlTableau(paquet[cle])]);
  sectionsDeLignes.push(['Sources', ctlTableau(paquet.sources)], ['Especes', ctlTableau(paquet.especes)]);
  const faitsDuPaquet = paquet.faits !== null && typeof paquet.faits === 'object' && !Array.isArray(paquet.faits) ? paquet.faits : {};
  for (const onglet of Object.keys(faitsDuPaquet)) sectionsDeLignes.push([onglet, ctlTableau(faitsDuPaquet[onglet])]);
  for (const [onglet, lignes] of sectionsDeLignes) {
    for (const ligne of lignes) {
      const id = ctlIdentifiant(ligne);
      if (ligne === null || typeof ligne !== 'object') {
        signaler('valeur_non_texte', onglet, id);
        continue;
      }
      for (const cle of Object.keys(ligne)) {
        if (CTL_COLONNES_RESERVEES.includes(cle)) signaler('colonne_reservee', onglet, id);
        if (typeof ligne[cle] !== 'string') signaler('valeur_non_texte', onglet, id);
      }
    }
  }

  // Règle `reglage`.
  const reglages = paquet.reglages;
  if (reglages === undefined || reglages === null || Array.isArray(reglages) || typeof reglages !== 'object') {
    signaler('reglage', 'Reglages', '');
  } else {
    const lignesDeReglages = ctlTableau(contenu && contenu.reglages ? contenu.reglages.lignes : null).filter((ligne) => ligne);
    const parCle = (cle) => lignesDeReglages.filter((ligne) => ctlCellule(ligne.valeurs, 'Clé') === cle);
    for (const cle of Object.keys(reglages)) {
      if (typeof reglages[cle] !== 'string') signaler('valeur_non_texte', 'Reglages', cle);
      const trouvees = parCle(cle);
      if (trouvees.length !== 1) signaler('reglage', 'Reglages', cle);
      else if (reglages[cle] !== ctlCellule(trouvees[0].valeurs, 'Valeur')) signaler('reglage', 'Reglages', cle);
    }
    const vues = new Set();
    for (const ligne of lignesDeReglages) {
      const cle = ctlCellule(ligne.valeurs, 'Clé');
      if (cle === '' || vues.has(cle)) continue;
      vues.add(cle);
      if (!ctlPropre(reglages, cle)) signaler('reglage', 'Reglages', cle);
    }
  }

  const idsDe = (cle) => new Set(ctlTableau(paquet[cle]).map(ctlIdentifiant));
  const idsMondes = idsDe('mondes');
  const idsNiveaux = idsDe('niveaux');
  const idsQuestions = idsDe('questions');
  const brut = contenu || {};

  for (const ligne of ctlTableau(paquet.mondes)) {
    const id = ctlIdentifiant(ligne);
    const trouvees = ctlTrouver(brut.mondes, id);
    if (trouvees.length !== 1 || ctlCellule(trouvees[0].valeurs, 'Archivé le') !== '' || ctlCellule(trouvees[0].valeurs, 'Visible') !== 'oui') {
      signaler('monde', 'Mondes', id);
    }
  }
  for (const ligne of ctlTableau(paquet.niveaux)) {
    const id = ctlIdentifiant(ligne);
    const trouvees = ctlTrouver(brut.niveaux, id);
    const mauvais = trouvees.length !== 1
      || ctlCellule(trouvees[0].valeurs, 'Archivé le') !== ''
      || ctlCellule(trouvees[0].valeurs, 'Type') === 'test'
      || !idsMondes.has(ctlCellule(trouvees[0].valeurs, 'Monde'));
    if (mauvais) signaler('niveau', 'Niveaux', id);
  }
  for (const ligne of ctlTableau(paquet.questions)) {
    const id = ctlIdentifiant(ligne);
    const trouvees = ctlTrouver(brut.questions, id);
    const mauvais = trouvees.length !== 1
      || ctlCellule(trouvees[0].valeurs, 'Archivé le') !== ''
      || ctlCellule(trouvees[0].valeurs, 'Statut') !== 'Validé'
      || !idsMondes.has(ctlCellule(trouvees[0].valeurs, 'Monde'));
    if (mauvais) signaler('question', 'Questions', id);
  }
  for (const ligne of ctlTableau(paquet.composition)) {
    const id = ctlIdentifiant(ligne);
    const trouvees = ctlTrouver(brut.composition, id);
    const mauvais = trouvees.length !== 1
      || ctlCellule(trouvees[0].valeurs, 'Archivé le') !== ''
      || !idsNiveaux.has(ctlCellule(trouvees[0].valeurs, 'Niveau'))
      || !idsQuestions.has(ctlCellule(trouvees[0].valeurs, 'Question'));
    if (mauvais) signaler('composition', 'Composition', id);
  }

  // Lignes de faits : existence, validité de chaque colonne, valeurs identiques à la cellule d'origine.
  const faitsBruts = brut.faits && typeof brut.faits === 'object' ? brut.faits : {};
  for (const onglet of Object.keys(faitsDuPaquet)) {
    const origine = ctlPropre(faitsBruts, onglet) ? faitsBruts[onglet] : undefined;
    const enTete = ctlEnTete(origine);
    for (const ligne of ctlTableau(faitsDuPaquet[onglet])) {
      const id = ctlIdentifiant(ligne);
      const trouvees = ctlTrouver(origine, id);
      if (trouvees.length !== 1 || ctlCellule(trouvees[0].valeurs, 'Archivé le') !== '') {
        signaler('fait', onglet, id);
        continue;
      }
      if (ligne === null || typeof ligne !== 'object') continue;
      const valeurs = trouvees[0].valeurs;
      const validee = ctlCellule(valeurs, 'Statut') === 'Validé';
      const citees = ctlListe(ctlCellule(valeurs, 'Champs validés'));
      let champInvalide = false;
      let modifiee = false;
      for (const cle of Object.keys(ligne)) {
        if (cle === 'ID') continue;
        if (!enTete.includes(cle) || !(validee || citees.includes(cle))) champInvalide = true;
        if (ligne[cle] !== ctlCellule(valeurs, cle)) modifiee = true;
      }
      if (champInvalide) signaler('champ_non_valide', onglet, id);
      if (modifiee) signaler('valeur_modifiee', onglet, id);
    }
  }

  // Chaque couple (fait, champ) d'une question du paquet doit avoir sa ligne et sa colonne dans le paquet.
  for (const question of ctlTableau(paquet.questions)) {
    const id = ctlIdentifiant(question);
    const couples = ctlCouples(ctlPropre(question, 'Fait') ? question.Fait : '', ctlPropre(question, 'Champ') ? question.Champ : '');
    const complet = couples !== null && couples.every((couple) => {
      if (!ctlPropre(faitsDuPaquet, couple.onglet)) return false;
      const ligne = ctlTableau(faitsDuPaquet[couple.onglet]).find((candidate) => ctlIdentifiant(candidate) === couple.identifiant);
      return ligne !== undefined && ctlPropre(ligne, couple.champ);
    });
    if (!complet) signaler('question_sans_fait', 'Questions', id);
  }

  return defauts;
}

if (typeof module !== 'undefined') {
  module.exports = { controlerPaquetInternes };
}
