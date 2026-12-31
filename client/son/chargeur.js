// Chargement des fichiers de sons (lot 713) : seul fichier du son à toucher au réseau. Le service worker garde tout ce qui passe ici.
import { DOSSIER_DES_SONS } from './catalogue.js';

const adresse = (chemin) => `${DOSSIER_DES_SONS}${chemin}.mp3`;

export function creerChargeur({ racine = '', telecharger = (url) => fetch(url) } = {}) {
  async function lire(chemin) {
    const reponse = await telecharger(racine + adresse(chemin));
    if (!reponse.ok) throw new Error(`son_absent : ${chemin}`);
    return reponse.arrayBuffer();
  }
  // Demande des fichiers un par un, sans les garder en mémoire : ils serviront hors ligne. Un échec n'arrête rien et ne se montre pas.
  async function garder(chemins, continuer = () => true) {
    for (const chemin of chemins) {
      if (!continuer()) return;
      try {
        await lire(chemin);
      } catch {
        return; // plus de réseau : la suite viendra une autre fois
      }
    }
  }
  return { lire, garder };
}
