// Aides des tests du lot 212 : états fictifs de la carte (forme du lot 208), instantanés, jetons lus dans jetons.css. Données fictives uniquement.
import { jetonsDuCss } from '../design/aides-css.js';
import { instantane, SITUATIONS } from './situations-animations.js';

export { BOSS_1, BOSS_2, etatDeLaCarte, index, instantane, SITUATIONS } from './situations-animations.js';

export function transitionDe(nom, { transitionsEntre }) {
  const [avant, apres, niveauJoue] = SITUATIONS[nom]();
  return transitionsEntre({ avant: instantane(avant), apres: instantane(apres), niveau: niveauJoue });
}

// Les nombres du § 6.6, lus dans jetons.css comme le fait lireJetonsDesAnimations (ms, px, deg, % ou nombre nu).
export function jetonsNumeriques() {
  const css = new Map(jetonsDuCss());
  const n = (nom) => {
    const v = css.get(nom);
    if (v === undefined) throw new Error(`jeton absent : ${nom}`);
    const m = /^(-?[\d.]+)(ms|s|px|deg|%)?$/.exec(v.trim());
    if (!m) throw new Error(`jeton illisible : ${nom}`);
    return m[2] === 's' ? Number(m[1]) * 1000 : Number(m[1]);
  };
  return {
    colonieEchelleDepart: n('--carte-colonie-echelle-depart'),
    colonieEchelleRebond: n('--carte-colonie-echelle-rebond'),
    colonieDuree: n('--carte-colonie-duree'),
    etoileDebut: n('--carte-etoile-debut'),
    etoilePas: n('--carte-etoile-pas'),
    etoileDuree: n('--carte-etoile-duree'),
    etoileEchelleRebond: n('--carte-etoile-echelle-rebond'),
    etoileRotationDepart: n('--carte-etoile-rotation-depart'),
    annonceDebut: n('--carte-annonce-debut'),
    strieDebut: n('--carte-strie-debut'),
    strieDuree: n('--carte-strie-duree'),
    pointSuivantDebut: n('--carte-point-suivant-debut'),
    fonduDuree: n('--carte-fondu-duree'),
    descenteDebut: n('--carte-descente-debut'),
    descenteDuree: n('--carte-descente-duree'),
    couvercleLevee: n('--carte-couvercle-levee'),
    couvercleLeveeDuree: n('--carte-couvercle-levee-duree'),
    couvercleDepartDuree: n('--carte-couvercle-depart-duree'),
    couvercleRotation: n('--carte-couvercle-rotation'),
    couvercleDepartX: n('--carte-couvercle-depart-x'),
    couvercleDepartY: n('--carte-couvercle-depart-y'),
    refletDuree: n('--carte-reflet-duree'),
    refletDepart: n('--carte-reflet-depart'),
    refletArrivee: n('--carte-reflet-arrivee'),
    dureeLongue: n('--duree-longue'), // seuil « passable » de jouerSequence
    max: n('--duree-celebration-max'),
  };
}
