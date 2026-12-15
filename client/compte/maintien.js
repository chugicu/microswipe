// Maintien quotidien de la session de Carnet Réa (lot-303.md § 6.7) : au plus un appel par jour, en arrière-plan, pour qu'elle ne s'éteigne pas chez un interne qui n'utilise que MicroSwipe.
import { CLE_MAINTIEN, estPerteDeSessionCarnetRea, maintienDu } from './regles.js';

const DELAI_DU_MAINTIEN_MS = 15000;

// Action retenue en lisant le serveur de Carnet Réa (PROGRESS.md) : `sync` sans opération et sans table. Toute action authentifiée y met à jour la dernière activité de la session ; celle-ci ne lit aucune table, n'écrit rien et répond court.
export function requeteDeMaintien(jeton, maintenantMs) {
  return { a: 'sync', token: jeton, since: maintenantMs, tables: [] };
}

export function creerMaintien({ session, appelerCarnetRea, lirePreference, ecrirePreference, maintenant }) {
  let enCours = false;
  let arrete = false;

  async function peutEtreMaintenant() {
    if (enCours || arrete) return;
    const courante = session.sessionCourante();
    if (!courante) return;
    enCours = true;
    try {
      const compte = courante.compte.id;
      let ligne;
      try {
        ligne = await lirePreference(CLE_MAINTIEN);
      } catch {
        ligne = undefined;
      }
      const ms = maintenant();
      const le = ligne && ligne.compte === compte ? ligne.le : undefined; // la ligne d'un autre compte compte comme absente
      if (!maintienDu(le, ms)) return;
      let reponse;
      try {
        reponse = await appelerCarnetRea(requeteDeMaintien(courante.jeton, ms), { delaiMaxMs: DELAI_DU_MAINTIEN_MS });
      } catch {
        return; // hors ligne ou serveur lent : nouvel essai à la prochaine occasion
      }
      if (arrete) return;
      if (reponse.ok === true) {
        try {
          await ecrirePreference({ cle: CLE_MAINTIEN, compte, le: new Date(ms).toISOString() });
        } catch (erreur) {
          console.error(erreur);
        }
      } else if (estPerteDeSessionCarnetRea(reponse)) {
        session.perdreLaSession();
      }
    } finally {
      enCours = false;
    }
  }

  return { peutEtreMaintenant, arreter: () => { arrete = true; } };
}
