// Décisions du glissement de la fiche, pures (spec du lot 106 § 6.5).
export function decisionAuRelachement({ deplacement, hauteur, vitesse, seuilDistance, seuilVitesse }) {
  if (deplacement > seuilDistance * hauteur) return 'fermer';
  if (vitesse > seuilVitesse && deplacement > 0) return 'fermer';
  return 'revenir';
}

export function peutTirerLaFiche({ surPoignee, defilementEnHaut, versLeBas }) {
  return Boolean(versLeBas && (surPoignee || defilementEnHaut));
}
