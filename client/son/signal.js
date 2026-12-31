// Point de passage unique entre les écrans et le son (lot 713) : un écran signale ce qui se passe, il ne sait pas ce qu'on entend.
export const evenementsDuSon = new EventTarget();

// Sans abonné (son coupé, page de vérification), un signal ne fait rien.
export function signalerAuSon(nom, detail = {}) {
  evenementsDuSon.dispatchEvent(new CustomEvent(nom, { detail }));
}
