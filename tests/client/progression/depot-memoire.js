// Dépôt de la progression en mémoire, de même interface que le dépôt IndexedDB (lot 208 § 6.2) ; options d'essai : `echecs` (écritures qui rejettent) et `delai` (promesse attendue avant de résoudre une écriture).
export function creerDepotMemoire({ echecs = 0, delai = null, lecturesEnEchec = false, lignes = [] } = {}) {
  const magasin = new Map(lignes.map((l) => [`${l.compte}|${l.niveau}`, { ...l }]));
  let restants = echecs;
  return {
    magasin,
    ecritures: 0,
    async lireLignes(compte) {
      if (lecturesEnEchec) throw new Error('lecture_impossible');
      return [...magasin.values()].filter((l) => l.compte === compte).map((l) => ({ ...l }));
    },
    async ecrireLigne(enregistrement) {
      this.ecritures += 1;
      if (restants > 0) {
        restants -= 1;
        throw new Error('ecriture_impossible');
      }
      if (delai) await delai;
      magasin.set(`${enregistrement.compte}|${enregistrement.niveau}`, { ...enregistrement });
    },
    async effacerLignes(compte) {
      for (const cle of [...magasin.keys()]) if (cle.startsWith(`${compte}|`)) magasin.delete(cle);
    },
  };
}
