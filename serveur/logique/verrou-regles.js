// Logique du verrou d'écriture, en fonction pure : les appels au service de verrou arrivent par `dependances` (lot-301.md § 6.7).

function executerSousVerrou(fn, attenteMaxMs, dependances) {
  const { prendre, liberer, forcerEcriture, apresObtention, etat } = dependances;
  // Appel imbriqué : le verrou est déjà tenu par cette exécution, pas de second verrou.
  if (etat.tenu) return fn();
  if (!prendre(attenteMaxMs)) throw creerErreur('occupe');
  etat.tenu = true;
  try {
    apresObtention();
    return fn();
  } finally {
    // Dans tous les cas : écriture forcée, puis verrou libéré, même si l'écriture forcée échoue.
    try {
      forcerEcriture();
    } finally {
      try {
        liberer();
      } finally {
        etat.tenu = false;
      }
    }
  }
}

if (typeof module !== 'undefined') {
  module.exports = { executerSousVerrou };
}
