// Aides des tests du lot 206 : questions, lignes et niveaux fictifs écrits dans les tests (aucun contenu médical).
export function indexDeTest(libelles) {
  const faitsParCle = new Map();
  for (const [cle, ligne] of Object.entries(libelles)) faitsParCle.set(cle, [ligne]);
  return { faitsParCle };
}

export const reglagesTri = (tri = { etiquette: ['Onglet X:Libellé'] }, reste = {}) => JSON.stringify({ v: 1, ...reste, tri });

export function questionDeTest({ nombre = 3, attendu = null, leurres = [] } = {}) {
  const faits = Array.from({ length: nombre }, (_, i) => ({ onglet: 'Onglet X', identifiant: `F${i + 1}`, champ: 'Champ' }));
  return { id: 'Q-T', mecanique: 'tri', forme: 'multiple', faits, attendu: attendu ?? faits.map((_, i) => `Case ${i % 2 === 0 ? 'A' : 'B'}`), leurres };
}

export function indexPourQuestion(question, colonne = 'Libellé') {
  const lignes = {};
  question.faits.forEach((f, i) => { lignes[`${f.onglet}:${f.identifiant}`] = { [colonne]: `Étiquette ${i + 1}` }; });
  return indexDeTest(lignes);
}

export const TABLE = { 'Onglet X:Champ': { v1: 'Case A', v2: 'Case B' } };
export const niveauDeTest = (extra = {}) => ({ Réglages: JSON.stringify({ v: 1, correspondances: TABLE, tri: { etiquette: ['Onglet X:Libellé'] }, ...extra }) });
