// Style en cours des dessins de la paillasse (lot-216.md § 6.3) : gardé en mémoire, sans page ni stockage ; la préférence est dans client/style/.

export const STYLE_SERIEUX = 'serieux';
export const STYLE_CARTOON = 'cartoon';
export const STYLES_DES_DESSINS = Object.freeze([STYLE_SERIEUX, STYLE_CARTOON]);
export const STYLE_PAR_DEFAUT = STYLE_CARTOON;

export const evenementsDuStyle = new EventTarget();

let enCours = STYLE_PAR_DEFAUT;

export function styleDesDessins() {
  return enCours;
}

export function definirStyleDesDessins(style) {
  if (!STYLES_DES_DESSINS.includes(style) || style === enCours) return;
  enCours = style;
  evenementsDuStyle.dispatchEvent(new CustomEvent('style-change'));
}
