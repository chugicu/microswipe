// Dépôt de synchronisation en mémoire : le vrai dépôt posé sur la base en mémoire du lot 104, donc même interface et mêmes transactions.
import { MIGRATIONS } from '../../../client/stockage/migrations.js';
import { creerDepotDeSynchronisation } from '../../../client/sync/depot-indexeddb.js';
import { creerBaseEnMemoire } from '../stockage/base-memoire.js';

export async function creerDepotMemoire() {
  const base = await creerBaseEnMemoire({ migrations: MIGRATIONS });
  return { ...creerDepotDeSynchronisation({ obtenirBase: async () => base }), base };
}
