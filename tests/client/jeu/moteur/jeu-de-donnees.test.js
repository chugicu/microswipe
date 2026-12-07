// Test 44 du lot 201 : le moteur sur les deux paquets fictifs du lot 102, gelés comme ceux que rend contenuDuJeu() (lot 107).
// Le test écrit les questions écartées par motif et les niveaux incomplets ; il ne vérifie pas ces nombres (lot-201.md § 10).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gelerEnProfondeur } from '../../../../client/contenu/regles.js';
import { paquetAdminFictif, paquetInternesFictif } from '../../../../client/donnees-fictives/paquets-fictifs.js';
import { indexerPaquet, lireSeuilsEtoiles } from '../../../../client/jeu/moteur/lecture.js';
import { preparerNiveau } from '../../../../client/jeu/moteur/niveau.js';

for (const [nom, fabrique] of [['internes', paquetInternesFictif], ['admin', paquetAdminFictif]]) {
  test(`44. moteur sur le paquet fictif « ${nom} » du lot 102`, (t) => {
    const paquet = gelerEnProfondeur(fabrique());
    const index = indexerPaquet(paquet);
    assert.notEqual(lireSeuilsEtoiles(index.reglages), null);
    const parMotif = {};
    const incomplets = [];
    for (const ligne of index.niveaux) {
      const niveau = preparerNiveau(index, ligne.ID);
      for (const { question, motif } of niveau.ecartees) {
        (parMotif[motif] ??= []).push(`${question} dans ${niveau.niveau}`);
      }
      if (niveau.incomplet) incomplets.push(`${niveau.niveau} (${niveau.questions.length} sur ${niveau.prevues})`);
    }
    const resume = [
      `Paquet « ${nom} » : ${index.niveaux.length} niveaux.`,
      `Questions écartées par motif : ${Object.keys(parMotif).length === 0 ? 'aucune' : Object.entries(parMotif).map(([motif, liste]) => `${motif} ${liste.length} (${liste.join(', ')})`).join(' ; ')}.`,
      `Niveaux incomplets : ${incomplets.length === 0 ? 'aucun' : incomplets.join(', ')}.`,
    ].join('\n');
    t.diagnostic(resume);
    console.log(resume);
  });
}
