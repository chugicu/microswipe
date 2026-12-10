// Les cinq fioles du bestiaire (lot-210.md § 6.8, annexe A) : symboles SVG posés une fois dans la page, puis une fiole par <use>.
// Tracés recopiés de l'annexe A avec ses remplacements : couleurs en jetons, liquide en var(--liquide), contenu et détails masquables.
// Trois variables réglées par fiole traversent <use> par héritage : --liquide, --contenu (0 : fiole vide), --detail (0 : étagère, 1 : fiche).

const NS = 'http://www.w3.org/2000/svg';
const ID_DES_SYMBOLES = 'fioles-du-bestiaire';

const SYMBOLES = `
<symbol id="fiole-1" viewBox="0 0 200 300">
<clipPath id="fiole-clip-1"><path d="M82 76 L82 148 A70 70 0 1 0 118 148 L118 76 Z"/></clipPath>
<path d="M28 291 H172 M44 297 H66 M136 297 H156" stroke-width="3" stroke-linecap="round" fill="none" style="stroke: var(--fiole-encre)"/>
<path d="M82 76 L82 148 A70 70 0 1 0 118 148 L118 76 Z" style="fill: var(--fiole-verre)"/>
<g style="opacity: var(--contenu, 1)"><g clip-path="url(#fiole-clip-1)">
<path d="M20 196 Q40 184 60 196 T100 196 T140 196 T180 196 L180 300 L20 300 Z" style="fill: var(--liquide)"/>
<path d="M20 196 Q40 184 60 196 T100 196 T140 196 T180 196" stroke-width="4" fill="none" style="stroke: var(--fiole-encre)"/>
</g>
<ellipse cx="76" cy="236" rx="12" ry="8" transform="rotate(-20 76 236)" stroke-width="3.5" style="fill: var(--bacterie-2); stroke: var(--fiole-encre)"/>
<ellipse cx="120" cy="252" rx="12" ry="8" transform="rotate(25 120 252)" stroke-width="3.5" style="fill: var(--bacterie-4); stroke: var(--fiole-encre)"/>
<ellipse cx="104" cy="220" rx="10" ry="7" transform="rotate(10 104 220)" stroke-width="3.5" style="fill: var(--bacterie-3); stroke: var(--fiole-encre)"/>
<circle cx="134" cy="224" r="5" fill="none" stroke-width="3" style="stroke: var(--fiole-encre)"/>
<circle cx="64" cy="264" r="4" fill="none" stroke-width="3" style="stroke: var(--fiole-encre)"/>
<g style="opacity: var(--detail, 1)"><circle cx="92" cy="268" r="2.2" style="fill: var(--fiole-encre)"/><circle cx="146" cy="244" r="2.2" style="fill: var(--fiole-encre)"/><circle cx="58" cy="214" r="2.2" style="fill: var(--fiole-encre)"/></g></g>
<path d="M50 188 Q42 214 56 242" stroke-width="7" stroke-linecap="round" fill="none" style="stroke: var(--fiole-reflet)"/>
<g style="opacity: var(--detail, 1)"><path d="M150 176 l12 -5 M155 190 l12 -5 M158 204 l11 -5" stroke-width="3" stroke-linecap="round" style="stroke: var(--fiole-encre)"/></g>
<path d="M82 76 L82 148 A70 70 0 1 0 118 148 L118 76" stroke-width="6" stroke-linejoin="round" stroke-linecap="round" fill="none" style="stroke: var(--fiole-encre)"/>
<rect x="72" y="62" width="56" height="16" rx="8" stroke-width="6" style="fill: var(--fiole-verre); stroke: var(--fiole-encre)"/>
<g style="opacity: var(--contenu, 1)"><circle cx="100" cy="40" r="9" stroke-width="4" style="fill: var(--fiole-verre); stroke: var(--fiole-encre)"/>
<circle cx="123" cy="20" r="6" stroke-width="3.5" style="fill: var(--fiole-verre); stroke: var(--fiole-encre)"/>
<circle cx="82" cy="22" r="4" stroke-width="3" style="fill: var(--fiole-verre); stroke: var(--fiole-encre)"/>
<g style="opacity: var(--detail, 1)"><circle cx="140" cy="42" r="2.5" style="fill: var(--fiole-encre)"/><circle cx="66" cy="42" r="2.5" style="fill: var(--fiole-encre)"/></g></g>
</symbol>
<symbol id="fiole-2" viewBox="0 0 200 300">
<clipPath id="fiole-clip-2"><path d="M86 96 L86 128 L40 252 Q32 282 62 282 L138 282 Q168 282 160 252 L114 128 L114 96 Z"/></clipPath>
<path d="M30 291 H170 M46 297 H70 M132 297 H154" stroke-width="3" stroke-linecap="round" fill="none" style="stroke: var(--fiole-encre)"/>
<path d="M86 96 L86 128 L40 252 Q32 282 62 282 L138 282 Q168 282 160 252 L114 128 L114 96 Z" style="fill: var(--fiole-verre)"/>
<g style="opacity: var(--contenu, 1)"><g clip-path="url(#fiole-clip-2)">
<path d="M20 194 Q45 182 70 194 T120 194 T170 194 L180 300 L20 300 Z" style="fill: var(--liquide)"/>
<path d="M20 194 Q45 182 70 194 T120 194 T170 194" stroke-width="4" fill="none" style="stroke: var(--fiole-encre)"/>
</g>
<ellipse cx="80" cy="240" rx="12" ry="8" transform="rotate(-25 80 240)" stroke-width="3.5" style="fill: var(--bacterie-4); stroke: var(--fiole-encre)"/>
<ellipse cx="122" cy="256" rx="12" ry="8" transform="rotate(20 122 256)" stroke-width="3.5" style="fill: var(--bacterie-5); stroke: var(--fiole-encre)"/>
<ellipse cx="108" cy="220" rx="10" ry="7" transform="rotate(-5 108 220)" stroke-width="3.5" style="fill: var(--bacterie-1); stroke: var(--fiole-encre)"/>
<circle cx="66" cy="264" r="5" fill="none" stroke-width="3" style="stroke: var(--fiole-encre)"/>
<circle cx="140" cy="232" r="3.5" fill="none" stroke-width="3" style="stroke: var(--fiole-encre)"/>
<g style="opacity: var(--detail, 1)"><circle cx="96" cy="270" r="2.2" style="fill: var(--fiole-encre)"/><circle cx="88" cy="208" r="2.2" style="fill: var(--fiole-encre)"/></g></g>
<path d="M72 176 L56 222" stroke-width="7" stroke-linecap="round" style="stroke: var(--fiole-reflet)"/>
<g style="opacity: var(--detail, 1)"><path d="M138 214 l10 -3 M143 228 l10 -3 M147 242 l10 -3" stroke-width="3" stroke-linecap="round" style="stroke: var(--fiole-encre)"/></g>
<path d="M86 96 L86 128 L40 252 Q32 282 62 282 L138 282 Q168 282 160 252 L114 128 L114 96" stroke-width="6" stroke-linejoin="round" stroke-linecap="round" fill="none" style="stroke: var(--fiole-encre)"/>
<path d="M86 40 Q100 33 114 40 L112 98 L88 98 Z" stroke-width="5" stroke-linejoin="round" style="fill: var(--fiole-liege); stroke: var(--fiole-encre)"/>
<g style="opacity: var(--detail, 1)"><ellipse cx="95" cy="54" rx="3.5" ry="2.5" style="fill: var(--fiole-liege-trous)"/><ellipse cx="106" cy="64" rx="3" ry="2.2" style="fill: var(--fiole-liege-trous)"/><ellipse cx="96" cy="76" rx="2.6" ry="2" style="fill: var(--fiole-liege-trous)"/></g>
<rect x="76" y="86" width="48" height="14" rx="7" stroke-width="6" style="fill: var(--fiole-verre); stroke: var(--fiole-encre)"/>
</symbol>
<symbol id="fiole-3" viewBox="0 0 200 300">
<clipPath id="fiole-clip-3"><path d="M88 104 L88 120 C88 150 36 188 36 234 C36 268 62 284 100 284 C138 284 164 268 164 234 C164 188 112 150 112 120 L112 104 Z"/></clipPath>
<path d="M30 291 H170 M48 297 H70 M130 297 H152" stroke-width="3" stroke-linecap="round" fill="none" style="stroke: var(--fiole-encre)"/>
<path d="M88 104 L88 120 C88 150 36 188 36 234 C36 268 62 284 100 284 C138 284 164 268 164 234 C164 188 112 150 112 120 L112 104 Z" style="fill: var(--fiole-verre)"/>
<g style="opacity: var(--contenu, 1)"><g clip-path="url(#fiole-clip-3)">
<path d="M20 210 Q100 186 180 202 L180 300 L20 300 Z" style="fill: var(--liquide)"/>
<path d="M20 210 Q100 186 180 202" stroke-width="4" fill="none" style="stroke: var(--fiole-encre)"/>
</g>
<ellipse cx="80" cy="250" rx="12" ry="8" transform="rotate(-15 80 250)" stroke-width="3.5" style="fill: var(--bacterie-2); stroke: var(--fiole-encre)"/>
<ellipse cx="122" cy="240" rx="12" ry="8" transform="rotate(30 122 240)" stroke-width="3.5" style="fill: var(--bacterie-6); stroke: var(--fiole-encre)"/>
<ellipse cx="102" cy="266" rx="10" ry="7" transform="rotate(5 102 266)" stroke-width="3.5" style="fill: var(--bacterie-4); stroke: var(--fiole-encre)"/>
<circle cx="64" cy="226" r="4.5" fill="none" stroke-width="3" style="stroke: var(--fiole-encre)"/>
<circle cx="138" cy="264" r="5" fill="none" stroke-width="3" style="stroke: var(--fiole-encre)"/>
<g style="opacity: var(--detail, 1)"><circle cx="104" cy="226" r="2.2" style="fill: var(--fiole-encre)"/></g></g>
<path d="M54 222 Q52 244 64 262" stroke-width="7" stroke-linecap="round" fill="none" style="stroke: var(--fiole-reflet)"/>
<g style="opacity: var(--detail, 1)"><path d="M148 218 Q153 238 146 254" stroke-width="3.5" stroke-linecap="round" fill="none" style="stroke: var(--fiole-encre)"/></g>
<path d="M88 104 L88 120 C88 150 36 188 36 234 C36 268 62 284 100 284 C138 284 164 268 164 234 C164 188 112 150 112 120 L112 104" stroke-width="6" stroke-linejoin="round" stroke-linecap="round" fill="none" style="stroke: var(--fiole-encre)"/>
<path d="M82 42 Q100 35 118 42 L117 72 L111 74 L111 104 L89 104 L89 74 L83 72 Z" stroke-width="5" stroke-linejoin="round" style="fill: var(--fiole-liege); stroke: var(--fiole-encre)"/>
<g style="opacity: var(--detail, 1)"><ellipse cx="92" cy="52" rx="3.5" ry="2.5" style="fill: var(--fiole-liege-trous)"/><ellipse cx="106" cy="50" rx="3" ry="2.2" style="fill: var(--fiole-liege-trous)"/><ellipse cx="99" cy="62" rx="2.6" ry="2" style="fill: var(--fiole-liege-trous)"/><ellipse cx="110" cy="64" rx="2.4" ry="1.8" style="fill: var(--fiole-liege-trous)"/></g>
<rect x="80" y="94" width="40" height="13" rx="6.5" stroke-width="6" style="fill: var(--fiole-verre); stroke: var(--fiole-encre)"/>
</symbol>
<symbol id="fiole-4" viewBox="0 0 200 300">
<clipPath id="fiole-clip-4"><path d="M78 88 L78 258 A22 22 0 0 0 122 258 L122 88 Z"/></clipPath>
<path d="M58 291 H142 M66 297 H82 M118 297 H134" stroke-width="3" stroke-linecap="round" fill="none" style="stroke: var(--fiole-encre)"/>
<path d="M78 88 L78 258 A22 22 0 0 0 122 258 L122 88 Z" style="fill: var(--fiole-verre)"/>
<g style="opacity: var(--contenu, 1)"><g clip-path="url(#fiole-clip-4)">
<path d="M70 166 Q85 158 100 166 T130 166 L130 300 L70 300 Z" style="fill: var(--liquide)"/>
<path d="M70 166 Q85 158 100 166 T130 166" stroke-width="4" fill="none" style="stroke: var(--fiole-encre)"/>
</g>
<ellipse cx="102" cy="196" rx="11" ry="7.5" transform="rotate(50 102 196)" stroke-width="3.5" style="fill: var(--bacterie-3); stroke: var(--fiole-encre)"/>
<ellipse cx="98" cy="232" rx="11" ry="7.5" transform="rotate(-30 98 232)" stroke-width="3.5" style="fill: var(--bacterie-2); stroke: var(--fiole-encre)"/>
<ellipse cx="104" cy="262" rx="10" ry="7" transform="rotate(15 104 262)" stroke-width="3.5" style="fill: var(--bacterie-5); stroke: var(--fiole-encre)"/>
<circle cx="110" cy="214" r="3.5" fill="none" stroke-width="3" style="stroke: var(--fiole-encre)"/>
<g style="opacity: var(--detail, 1)"><circle cx="92" cy="182" r="2.2" style="fill: var(--fiole-encre)"/><circle cx="112" cy="246" r="2.2" style="fill: var(--fiole-encre)"/></g></g>
<path d="M88 112 L88 216" stroke-width="6" stroke-linecap="round" style="stroke: var(--fiole-reflet)"/>
<g style="opacity: var(--detail, 1)"><path d="M128 140 l9 -3 M128 154 l9 -3 M128 168 l9 -3" stroke-width="3" stroke-linecap="round" style="stroke: var(--fiole-encre)"/></g>
<path d="M78 88 L78 258 A22 22 0 0 0 122 258 L122 88" stroke-width="6" stroke-linejoin="round" stroke-linecap="round" fill="none" style="stroke: var(--fiole-encre)"/>
<rect x="80" y="36" width="40" height="56" rx="7" stroke-width="5" style="fill: var(--fiole-liege); stroke: var(--fiole-encre)"/>
<g style="opacity: var(--detail, 1)"><ellipse cx="90" cy="48" rx="3.5" ry="2.5" style="fill: var(--fiole-liege-trous)"/><ellipse cx="108" cy="54" rx="3" ry="2.2" style="fill: var(--fiole-liege-trous)"/><ellipse cx="95" cy="64" rx="2.6" ry="2" style="fill: var(--fiole-liege-trous)"/><ellipse cx="110" cy="70" rx="2.4" ry="1.8" style="fill: var(--fiole-liege-trous)"/></g>
<rect x="70" y="80" width="60" height="13" rx="6.5" stroke-width="6" style="fill: var(--fiole-verre); stroke: var(--fiole-encre)"/>
</symbol>
<symbol id="fiole-5" viewBox="0 0 200 300">
<clipPath id="fiole-clip-5"><path d="M88 96 L88 110 Q50 114 50 142 L50 266 Q50 284 68 284 L132 284 Q150 284 150 266 L150 142 Q150 114 112 110 L112 96 Z"/></clipPath>
<path d="M36 291 H164 M50 297 H72 M128 297 H150" stroke-width="3" stroke-linecap="round" fill="none" style="stroke: var(--fiole-encre)"/>
<path d="M88 96 L88 110 Q50 114 50 142 L50 266 Q50 284 68 284 L132 284 Q150 284 150 266 L150 142 Q150 114 112 110 L112 96 Z" style="fill: var(--fiole-verre)"/>
<g style="opacity: var(--contenu, 1)"><g clip-path="url(#fiole-clip-5)">
<path d="M40 180 Q60 170 80 180 T120 180 T160 180 L160 300 L40 300 Z" style="fill: var(--liquide)"/>
<path d="M40 180 Q60 170 80 180 T120 180 T160 180" stroke-width="4" fill="none" style="stroke: var(--fiole-encre)"/>
</g>
<ellipse cx="78" cy="222" rx="12" ry="8" transform="rotate(-20 78 222)" stroke-width="3.5" style="fill: var(--bacterie-1); stroke: var(--fiole-encre)"/>
<ellipse cx="120" cy="238" rx="12" ry="8" transform="rotate(25 120 238)" stroke-width="3.5" style="fill: var(--bacterie-3); stroke: var(--fiole-encre)"/>
<ellipse cx="96" cy="262" rx="10" ry="7" transform="rotate(-8 96 262)" stroke-width="3.5" style="fill: var(--bacterie-4); stroke: var(--fiole-encre)"/>
<circle cx="130" cy="206" r="4.5" fill="none" stroke-width="3" style="stroke: var(--fiole-encre)"/>
<circle cx="70" cy="258" r="3.5" fill="none" stroke-width="3" style="stroke: var(--fiole-encre)"/>
<g style="opacity: var(--detail, 1)"><circle cx="104" cy="204" r="2.2" style="fill: var(--fiole-encre)"/><circle cx="134" cy="266" r="2.2" style="fill: var(--fiole-encre)"/></g></g>
<path d="M62 146 L62 196" stroke-width="7" stroke-linecap="round" style="stroke: var(--fiole-reflet)"/>
<g style="opacity: var(--detail, 1)"><path d="M136 148 v14 M142 154 v14 M136 172 v12" stroke-width="3" stroke-linecap="round" style="stroke: var(--fiole-encre)"/></g>
<path d="M88 96 L88 110 Q50 114 50 142 L50 266 Q50 284 68 284 L132 284 Q150 284 150 266 L150 142 Q150 114 112 110 L112 96" stroke-width="6" stroke-linejoin="round" stroke-linecap="round" fill="none" style="stroke: var(--fiole-encre)"/>
<path d="M82 46 Q100 32 118 46 Q123 58 116 64 L112 64 L112 98 L88 98 L88 64 L84 64 Q77 58 82 46 Z" stroke-width="5" stroke-linejoin="round" style="fill: var(--fiole-liege); stroke: var(--fiole-encre)"/>
<g style="opacity: var(--detail, 1)"><ellipse cx="94" cy="48" rx="3.5" ry="2.5" style="fill: var(--fiole-liege-trous)"/><ellipse cx="108" cy="52" rx="3" ry="2.2" style="fill: var(--fiole-liege-trous)"/><ellipse cx="99" cy="78" rx="2.6" ry="2" style="fill: var(--fiole-liege-trous)"/><ellipse cx="104" cy="88" rx="2.4" ry="1.8" style="fill: var(--fiole-liege-trous)"/></g>
<rect x="80" y="88" width="40" height="13" rx="6.5" stroke-width="6" style="fill: var(--fiole-verre); stroke: var(--fiole-encre)"/>
</symbol>
`;

export function installerFioles(document) {
  if (document.getElementById(ID_DES_SYMBOLES)) return;
  const svg = document.createElementNS(NS, 'svg');
  svg.id = ID_DES_SYMBOLES;
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.setAttribute('width', '0');
  svg.setAttribute('height', '0');
  svg.style.position = 'absolute';
  svg.innerHTML = SYMBOLES;
  document.body.prepend(svg);
}

export function creerFiole({ type, couleur, pleine, detail }) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 200 300');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.classList.add('fiole');
  svg.style.setProperty('--liquide', `var(--liquide-${couleur})`);
  svg.style.setProperty('--contenu', pleine ? '1' : '0');
  svg.style.setProperty('--detail', detail ? '1' : '0');
  const use = document.createElementNS(NS, 'use');
  use.setAttribute('href', `#fiole-${type}`);
  svg.append(use);
  return svg;
}
