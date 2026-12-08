// Test 12 du lot 202 : la caméra, pure.
import test from 'node:test';
import assert from 'node:assert/strict';
import { bornesDeLaPile, cameraPile, cameraZoomee, centreDuMonde, defilementCentreSur, dispositionDeLaPile, echelles, elastique, defilementDuMonde, hauteurDuDefilement, mondeApresGlissement, mondeLePlusProche, rangDuDefilement, tailleDeCible } from '../../../client/carte/camera.js';

const R = {
  boiteZoomPart: 0.92, boiteZoomHauteur: 0.62, boiteZoomMax: 640, boitePilePart: 0.49, boitePileMax: 300, resumePileMax: 320,
  cibleNiveau: 48, cibleBoss: 58, partElastique: 0.35, margePile: 28, sceneBoite: 310, scenePasBoite: 360, sceneGaucheBoite: 40,
  tailleColonie: 30, tailleColonieBoss: 42, espacement: 16,
};
const proche = (a, b, t = 0.05) => assert.ok(Math.abs(a - b) <= t, `${a} ≠ ${b}`);

test('12. caméra', () => {
  let e = echelles({ largeur: 390, hauteur: 844 }, R);
  proche(e.zoom * 310, 358.8); proche(e.pile * 310, 191.1);
  e = echelles({ largeur: 768, hauteur: 820 }, R);
  proche(e.zoom * 310, 508.4); proche(e.pile * 310, 300);
  e = echelles({ largeur: 820, hauteur: 1180 }, R);
  proche(e.zoom * 310, 640); proche(e.pile * 310, 300);

  assert.equal(elastique(5, 0, 10, 0.35), 5);
  proche(elastique(20, 0, 10, 0.35), 13.5);
  proche(elastique(-10, 0, 10, 0.35), -3.5);

  assert.equal(mondeApresGlissement(2, 69, 4, 70), 2);
  assert.equal(mondeApresGlissement(2, 71, 4, 70), 3);
  assert.equal(mondeApresGlissement(2, -71, 4, 70), 1);
  assert.equal(mondeApresGlissement(4, 200, 4, 70), 4);
  assert.equal(mondeApresGlissement(1, -200, 4, 70), 1);

  const z = echelles({ largeur: 390, hauteur: 844 }, R).zoom;
  proche(tailleDeCible('niveau', z, R), 48 / z); proche(tailleDeCible('boss', z, R), 58 / z);
  assert.equal(tailleDeCible('niveau', 10, R), 30); // jamais moins que la colonie
  assert.equal(tailleDeCible('boss', 10, R), 42);

  assert.ok(centreDuMonde(1, 3, R) > centreDuMonde(2, 3, R), 'le rang 1 est en bas');
  assert.equal(centreDuMonde(3, 3, R), 155);
});

test('12 bis. cameraZoomee, pile, monde le plus proche', () => {
  const d = { largeur: 390, hauteur: 844 };
  const c = cameraZoomee(d, 2, 0, 3, R);
  // le centre de la boîte est au centre de l'écran
  proche(c.y + centreDuMonde(2, 3, R) * c.echelle, 422);
  proche(c.x + (40 + 155) * c.echelle, 195);
  // élastique au-delà du dernier monde (rang 3 sur 3) : 35 % du dépassement
  const haut = cameraZoomee(d, 3, 100, 3, R);
  const base = cameraZoomee(d, 3, 0, 3, R);
  proche(haut.y - base.y, 35);
  proche(cameraZoomee(d, 1, -100, 3, R).y - cameraZoomee(d, 1, 0, 3, R).y, -35);
  assert.equal(cameraZoomee(d, 2, 100, 3, R).y - cameraZoomee(d, 2, 0, 3, R).y, 100);

  const disp = dispositionDeLaPile(d, R);
  proche(disp.boite, 191.1); proche(disp.resume, 390 - 191.1 - 48);
  proche(disp.gauche * 2 + disp.boite + 16 + disp.resume, 390);
  const b = bornesDeLaPile(d, 12, R);
  assert.ok(b.minimum < b.maximum);
  assert.equal(b.maximum, 28);
  const p = cameraPile(d, defilementCentreSur(d, 1, 12, R), 12, R);
  assert.equal(mondeLePlusProche(p.y + centreDuMonde(1, 12, R) * p.echelle, p, 12, R), 1);
  assert.equal(mondeLePlusProche(p.y + centreDuMonde(5, 12, R) * p.echelle + 3, p, 12, R), 5);
});

test('densité des points : 1 jusqu\'à 7 points, 0,62 au plus bas pour douze niveaux et le boss', async () => {
  const { densiteDuMonde } = await import('../../../client/carte/dessin.js');
  assert.equal(densiteDuMonde(3), 1);
  assert.equal(densiteDuMonde(7), 1);
  assert.ok(densiteDuMonde(10) < 1 && densiteDuMonde(10) > densiteDuMonde(13));
  assert.equal(densiteDuMonde(13), 0.62);
  assert.equal(densiteDuMonde(40), 0.62);
});

test('défilement natif de la vue zoomée : chaque monde centré à sa position, rang retrouvé depuis le défilement', () => {
  const d = { largeur: 390, hauteur: 844 };
  const n = 5;
  const base = cameraZoomee(d, n, 0, n, R);
  for (let rang = 1; rang <= n; rang += 1) {
    // Plateau posé sur le monde du haut, conteneur défilé : même position que la caméra zoomée du monde.
    proche(base.y - defilementDuMonde(d, rang, n, R), cameraZoomee(d, rang, 0, n, R).y, 1e-9);
    assert.equal(rangDuDefilement(defilementDuMonde(d, rang, n, R), d, n, R), rang);
  }
  assert.equal(defilementDuMonde(d, n, n, R), 0);
  proche(hauteurDuDefilement(d, n, R), defilementDuMonde(d, 1, n, R) + 844, 1e-9);
  const pas = defilementDuMonde(d, n - 1, n, R);
  assert.equal(rangDuDefilement(pas * 0.4, d, n, R), n);
  assert.equal(rangDuDefilement(pas * 0.6, d, n, R), n - 1);
  assert.equal(rangDuDefilement(-50, d, n, R), n);
  assert.equal(rangDuDefilement(1e6, d, n, R), 1);
});
