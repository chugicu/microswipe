// Moteur du son (lot 713), sur l'API Web Audio : enchaîne les sections d'un morceau sans couture, règle le mélange, joue les bruits.
// Une section est rendue avec sa résonance : la suivante commence à l'heure exacte pendant que la précédente s'éteint, donc aucune boucle ne s'entend.
import { BRUITS, THEMES } from './catalogue.js';
import {
  dureeDeRespiration, effacementPour, melangeDe, sectionSuivante, sectionsAvantRespiration, varianteDe, vitesseDeLecture,
} from './regles.js';

const NIVEAU_MUSIQUE = 0.85;
const NIVEAU_BRUITS = 1;
const MARGE = 0.08; // secondes entre la demande et le départ d'un son
const PREVOYANCE = 4; // la section suivante se pose quatre secondes avant son heure
const PAS_DE_LA_BOUCLE_MS = 500;
const FONDU_DU_MELANGE = 0.9; // constante de temps, en secondes
const FONDU_DU_THEME = 0.45;
const DUREE_DE_SORTIE = 2.2;
const BRUITS_EN_MEMOIRE = 48;
const SEUIL_DU_DEBUT = 0.0008;

// Le décodage peut laisser un court silence en tête : on part du premier échantillon audible, pour qu'un clic tombe sous le doigt.
export function debutAudible(tampon, seuil = SEUIL_DU_DEBUT) {
  const voie = tampon.getChannelData(0);
  const limite = Math.min(voie.length, Math.floor(tampon.sampleRate * 0.12));
  for (let i = 0; i < limite; i += 1) if (Math.abs(voie[i]) > seuil) return Math.max(0, i / tampon.sampleRate - 0.001);
  return 0;
}

export function creerMoteur({
  creerContexte, chargeur, hasard = Math.random, themes = THEMES, bruits = BRUITS,
  repeter = (fn, ms) => { const id = setInterval(fn, ms); return () => clearInterval(id); },
  surSection = () => {}, ambiance = () => 'ambiance-jour',
}) {
  let ctx = null;
  let sorties = null; // { musique, effacement, bruits, couches: { fond, chant, fureur } }
  let actifs = { musique: true, bruitages: true };
  let voulu = null; // morceau demandé, même si le son est encore verrouillé
  let situation = 'carte';
  let lecture = null; // { cle, historique, prochain, restantes, generation, sources, gain, choisie, enAttente }
  let generation = 0;
  let arreterLaBoucle = null;
  let visible = true;
  const dernieres = new Map(); // famille → dernière variante jouée
  const decodes = new Map(); // bruits courts gardés décodés, le plus ancien sort

  const maintenant = () => ctx.currentTime;

  function ouvrir() {
    if (ctx) return true;
    try {
      ctx = creerContexte();
    } catch (erreur) {
      console.error(erreur);
      return false;
    }
    const gain = (valeur, vers) => { const g = ctx.createGain(); g.gain.value = valeur; g.connect(vers); return g; };
    // Garde-fou : la musique et trois bruits ensemble ne saturent jamais.
    const garde = ctx.createDynamicsCompressor();
    garde.threshold.value = -8; garde.knee.value = 6; garde.ratio.value = 8; garde.attack.value = 0.003; garde.release.value = 0.2;
    garde.connect(ctx.destination);
    const effacement = gain(1, garde);
    sorties = { garde, effacement, musique: gain(actifs.musique ? NIVEAU_MUSIQUE : 0, effacement), bruits: gain(actifs.bruitages ? NIVEAU_BRUITS : 0, garde) };
    return true;
  }

  // À appeler dans un geste : les navigateurs refusent tout son avant le premier toucher.
  function deverrouiller() {
    if (!ouvrir()) return;
    if (ctx.state !== 'running' && visible) Promise.resolve(ctx.resume()).catch(() => {});
    if (voulu && !lecture) commencer(voulu);
  }

  const decoder = (chemin) => chargeur.lire(chemin).then((octets) => ctx.decodeAudioData(octets));

  // --- Musique ---

  function choisir(l) {
    const t = themes[l.cle];
    const choix = sectionSuivante({ sections: t.sections, historique: l.historique, hasard });
    const fichiers = [['fond', `fond-${choix.lettre}`]];
    if (choix.couche) fichiers.push(['chant', `${choix.couche}-${choix.lettre}`]);
    if (choix.fureur) fichiers.push(['fureur', `fureur-${choix.lettre}`]);
    const tampons = Promise.all(fichiers.map(([couche, f]) => decoder(`musique/${l.cle}/${f}`).then((tampon) => ({ couche, tampon }))));
    tampons.catch(() => {}); // l'échec est traité au moment de poser
    return { ...choix, duree: t.sections[`fond-${choix.lettre}`], tampons };
  }

  function couchesDe(vers) {
    const m = melangeDe(situation);
    const c = {};
    for (const nom of ['fond', 'chant', 'fureur']) { c[nom] = ctx.createGain(); c[nom].gain.value = m[nom]; c[nom].connect(vers); }
    return c;
  }

  function commencer(cle) {
    if (!ctx || !themes[cle] || !actifs.musique) return;
    const gain = ctx.createGain();
    gain.gain.value = 0.0001;
    gain.gain.setTargetAtTime(1, maintenant() + MARGE, FONDU_DU_THEME);
    gain.connect(sorties.musique);
    generation += 1;
    lecture = { cle, historique: [], prochain: maintenant() + MARGE, generation, sources: new Set(), gain, couches: couchesDe(gain), restantes: sectionsAvantRespiration(hasard), enAttente: false };
    lecture.choisie = choisir(lecture);
    if (!arreterLaBoucle) arreterLaBoucle = repeter(boucle, PAS_DE_LA_BOUCLE_MS);
    boucle();
    // Un morceau commencé est gardé en entier : il jouera hors ligne.
    const g = lecture.generation;
    chargeur.garder(Object.keys(themes[cle].sections).map((s) => `musique/${cle}/${s}`), () => lecture?.generation === g);
  }

  function boucle() {
    const l = lecture;
    if (!l || l.enAttente || ctx.state !== 'running') return;
    if (l.prochain - maintenant() > PREVOYANCE) return;
    l.enAttente = true;
    const choix = l.choisie;
    choix.tampons.then((tampons) => {
      if (lecture !== l) return;
      const depart = Math.max(l.prochain, maintenant() + MARGE);
      for (const { couche, tampon } of tampons) {
        const s = ctx.createBufferSource();
        s.buffer = tampon;
        s.connect(l.couches[couche]);
        s.start(depart);
        l.sources.add(s);
        s.onended = () => { l.sources.delete(s); s.disconnect(); };
      }
      l.historique = [...l.historique, { lettre: choix.lettre, couche: choix.couche }].slice(-12);
      surSection({ cle: l.cle, lettre: choix.lettre, couche: choix.couche, debut: depart, duree: choix.duree });
      l.prochain = depart + choix.duree;
      l.restantes -= 1;
      if (l.restantes <= 0 && !l.cle.startsWith('boss')) {
        const silence = dureeDeRespiration(hasard);
        respirer(l, l.prochain, silence);
        l.prochain += silence;
        l.restantes = sectionsAvantRespiration(hasard);
      }
      l.choisie = choisir(l);
      l.enAttente = false;
    }).catch(() => {
      // Morceau jamais ouvert et réseau absent : on se tait, et on réessaie dans une demi-minute.
      if (lecture !== l) return;
      l.prochain = maintenant() + 30;
      l.choisie = choisir(l);
      l.enAttente = false;
    });
  }

  // Pendant le silence, le labo respire très bas.
  function respirer(l, debut, duree) {
    const nom = ambiance();
    if (!(nom in bruits)) return;
    decoder(`bruits/${nom}`).then((tampon) => {
      if (lecture !== l) return;
      const s = ctx.createBufferSource();
      const g = ctx.createGain();
      s.buffer = tampon;
      g.gain.setValueAtTime(1, debut);
      g.gain.setTargetAtTime(0, debut + duree, 1.2);
      s.connect(g); g.connect(l.gain);
      s.start(Math.max(debut, maintenant()));
      s.stop(debut + duree + 6);
      l.sources.add(s);
      s.onended = () => { l.sources.delete(s); g.disconnect(); };
    }).catch(() => {});
  }

  function finirLaLecture(sortie = DUREE_DE_SORTIE) {
    const l = lecture;
    if (!l) return;
    lecture = null;
    const t = maintenant();
    l.gain.gain.cancelScheduledValues(t);
    l.gain.gain.setTargetAtTime(0, t, sortie / 4);
    for (const s of l.sources) { try { s.stop(t + sortie); } catch { /* pas encore partie */ } }
    if (arreterLaBoucle) { arreterLaBoucle(); arreterLaBoucle = null; }
  }

  function theme(cle) {
    if (cle === voulu && (lecture || !ctx)) return;
    voulu = cle;
    if (!ctx) return;
    finirLaLecture();
    if (cle) commencer(cle);
  }

  function definirSituation(nom) {
    if (nom === situation) return;
    situation = nom;
    if (!lecture) return;
    const m = melangeDe(nom);
    for (const [couche, g] of Object.entries(lecture.couches)) g.gain.setTargetAtTime(m[couche], maintenant(), FONDU_DU_MELANGE);
  }

  // --- Bruits ---

  function tamponDuBruit(nom) {
    if (decodes.has(nom)) {
      const p = decodes.get(nom);
      decodes.delete(nom); decodes.set(nom, p);
      return p;
    }
    const p = decoder(`bruits/${nom}`).then((tampon) => ({ tampon, debut: debutAudible(tampon) }));
    decodes.set(nom, p);
    p.catch(() => decodes.delete(nom));
    if (decodes.size > BRUITS_EN_MEMOIRE) decodes.delete(decodes.keys().next().value);
    return p;
  }

  function effacerLaMusique(niveau, debut, duree) {
    const g = sorties.effacement.gain;
    g.cancelScheduledValues(debut);
    g.setTargetAtTime(niveau, debut, niveau < 0.3 ? 0.08 : 0.04);
    g.setTargetAtTime(1, debut + duree * 0.8, niveau < 0.3 ? 0.9 : 0.35);
  }

  function bruit(demande, { debut = 0, volume = 1 } = {}) {
    if (!actifs.bruitages || !ctx || ctx.state !== 'running') return Promise.resolve(null);
    const nom = varianteDe({ nom: demande, bruits, derniere: dernieres.get(demande) ?? null, hasard });
    if (nom === null) return Promise.resolve(null);
    dernieres.set(demande, nom);
    const fiche = bruits[nom];
    const heure = maintenant() + debut;
    return tamponDuBruit(nom).then(({ tampon, debut: tete }) => {
      const s = ctx.createBufferSource();
      s.buffer = tampon;
      const vitesse = vitesseDeLecture({ accorde: fiche.accorde, ton: voulu && themes[voulu] ? themes[voulu].ton : null });
      s.playbackRate.value = vitesse;
      const g = ctx.createGain();
      g.gain.value = volume;
      s.connect(g); g.connect(sorties.bruits);
      const depart = Math.max(heure, maintenant());
      s.start(depart, tete);
      s.onended = () => g.disconnect();
      const niveau = effacementPour(nom, fiche);
      if (niveau !== null) effacerLaMusique(niveau, depart, fiche.duree / vitesse);
      return nom;
    }).catch(() => null);
  }

  return {
    deverrouiller,
    theme,
    situation: definirSituation,
    bruit,
    preparer(noms) { if (ctx) for (const n of noms) if (n in bruits) tamponDuBruit(n).catch(() => {}); },
    regler({ musique = actifs.musique, bruitages = actifs.bruitages }) {
      actifs = { musique, bruitages };
      if (!ctx) return;
      sorties.musique.gain.setTargetAtTime(musique ? NIVEAU_MUSIQUE : 0, maintenant(), 0.15);
      sorties.bruits.gain.setTargetAtTime(bruitages ? NIVEAU_BRUITS : 0, maintenant(), 0.03);
      if (!musique) finirLaLecture(0.8);
      else if (voulu && !lecture) commencer(voulu);
    },
    // Appli cachée ou téléphone verrouillé : tout s'arrête net, et reprend au même endroit.
    definirVisible(oui) {
      visible = oui;
      if (!ctx) return;
      Promise.resolve(oui ? ctx.resume() : ctx.suspend()).catch(() => {});
    },
    etat: () => ({ ouvert: ctx !== null, actifs, theme: voulu, situation, enLecture: lecture !== null, historique: lecture?.historique ?? [] }),
    contexte: () => ctx,
    sortie: () => sorties?.garde ?? null,
  };
}
