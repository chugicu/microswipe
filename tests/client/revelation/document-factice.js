// Document factice des tests du lot 211 : assez pour dessiner une fiche, une feuille et un écran de fin sous Node. Aucun contenu médical.
import { jetonsDuCss } from '../design/aides-css.js';

class ListeDeClasses {
  constructor(noeud) { this.noeud = noeud; }
  get valeurs() { return this.noeud.className.split(/\s+/).filter(Boolean); }
  add(...c) { this.noeud.className = [...new Set([...this.valeurs, ...c])].join(' '); }
  remove(...c) { this.noeud.className = this.valeurs.filter((v) => !c.includes(v)).join(' '); }
  contains(c) { return this.valeurs.includes(c); }
  toggle(c, force) { const a = force ?? !this.contains(c); if (a) this.add(c); else this.remove(c); return a; }
}

export class Noeud {
  constructor(nom) {
    this.nodeName = String(nom).toUpperCase();
    this.tagName = this.nodeName;
    this.children = [];
    this.parentNode = null;
    this.className = '';
    this._texte = '';
    this.attributs = {};
    this.dataset = {};
    this.ecouteurs = {};
    this.hidden = false;
    this.tabIndex = 0;
    this.type = '';
    const proprietes = {};
    this.style = new Proxy(proprietes, {
      get: (o, cle) => (cle === 'setProperty' ? (k, v) => { o[k] = v; } : cle === 'getPropertyValue' ? (k) => o[k] ?? '' : cle === 'removeProperty' ? (k) => { delete o[k]; } : o[cle] ?? ''),
      set: (o, cle, v) => { o[cle] = v; return true; },
    });
    this.classList = new ListeDeClasses(this);
  }

  get textContent() { return this._texte + this.children.map((e) => e.textContent).join(''); }
  set textContent(v) { this._texte = String(v); this.children = []; }
  get innerHTML() { return ''; }
  set innerHTML(v) { this._html = v; }
  get isConnected() { return true; }
  get firstChild() { return this.children[0] ?? null; }
  get offsetWidth() { return 0; }
  get offsetHeight() { return 0; }

  setAttribute(k, v) { this.attributs[k] = String(v); }
  getAttribute(k) { return this.attributs[k] ?? null; }
  removeAttribute(k) { delete this.attributs[k]; }
  hasAttribute(k) { return k in this.attributs; }
  append(...enfants) {
    for (const e of enfants) {
      const n = typeof e === 'string' ? Object.assign(new Noeud('#text'), { _texte: e }) : e;
      if (n.parentNode) n.remove();
      n.parentNode = this;
      this.children.push(n);
    }
  }
  appendChild(e) { this.append(e); return e; }
  prepend(...enfants) { const actuels = this.children; this.children = []; this.append(...enfants); this.children.push(...actuels); }
  insertBefore(n, ref) {
    if (n.parentNode) n.remove();
    const i = this.children.indexOf(ref);
    n.parentNode = this;
    if (i < 0) this.children.push(n); else this.children.splice(i, 0, n);
    return n;
  }
  remove() {
    if (!this.parentNode) return;
    this.parentNode.children = this.parentNode.children.filter((e) => e !== this);
    this.parentNode = null;
  }
  cloneNode() { return new Noeud(this.nodeName); }
  addEventListener(nom, fn) { (this.ecouteurs[nom] ??= []).push(fn); }
  removeEventListener(nom, fn) { this.ecouteurs[nom] = (this.ecouteurs[nom] ?? []).filter((f) => f !== fn); }
  dispatchEvent(e) { for (const fn of this.ecouteurs[e.type] ?? []) fn(e); return true; }
  click() { this.dispatchEvent({ type: 'click', preventDefault() {}, stopPropagation() {} }); }
  focus() { globalThis.document.activeElement = this; }
  blur() {}
  animate() { return { finished: Promise.resolve(), cancel() {}, finish() {}, onfinish: null }; }
  getAnimations() { return []; }
  getBoundingClientRect() { return { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0, x: 0, y: 0 }; }
  closest() { return null; }
  contains(n) { return n === this || this.children.some((e) => e.contains(n)); }

  // Recherche : seulement les sélecteurs « .classe », « balise » et leurs listes.
  descendants() { return this.children.flatMap((e) => [e, ...e.descendants()]); }
  querySelectorAll(selecteur) {
    const tests = selecteur.split(',').map((s) => s.trim()).map((s) => (s.startsWith('.') ? (n) => n.classList.contains(s.slice(1)) : (n) => n.nodeName === s.toUpperCase()));
    return this.descendants().filter((n) => tests.some((t) => t(n)));
  }
  querySelector(selecteur) { return this.querySelectorAll(selecteur)[0] ?? null; }
}

export function installerLeDocumentFactice() {
  const jetons = Object.fromEntries(jetonsDuCss());
  const corps = new Noeud('body');
  const racine = new Noeud('html');
  const document = {
    createElement: (nom) => new Noeud(nom),
    createElementNS: (ns, nom) => new Noeud(nom),
    createTextNode: (t) => Object.assign(new Noeud('#text'), { _texte: String(t) }),
    body: corps,
    documentElement: racine,
    activeElement: null,
    ecouteurs: {},
    addEventListener(nom, fn) { (this.ecouteurs[nom] ??= []).push(fn); },
    removeEventListener(nom, fn) { this.ecouteurs[nom] = (this.ecouteurs[nom] ?? []).filter((f) => f !== fn); },
    getElementById: () => null,
    querySelector: (s) => corps.querySelector(s),
    querySelectorAll: (s) => corps.querySelectorAll(s),
  };
  globalThis.document = document;
  globalThis.getComputedStyle = () => ({ getPropertyValue: (nom) => String(jetons[nom] ?? '') });
  globalThis.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  globalThis.ResizeObserver = class { observe() {} disconnect() {} };
  globalThis.history = { pushState() {}, back() {} };
  globalThis.location = { href: 'http://localhost/' };
  globalThis.window = { addEventListener() {}, removeEventListener() {}, innerWidth: 390, innerHeight: 844, matchMedia: globalThis.matchMedia, requestAnimationFrame: () => 0, cancelAnimationFrame() {} };
  globalThis.requestAnimationFrame = () => 0;
  globalThis.cancelAnimationFrame = () => {};
  globalThis.innerWidth = 390;
  globalThis.innerHeight = 844;
  return document;
}

// Les textes visibles des nœuds d'une classe, dans l'ordre du document.
export const textesDeLaClasse = (racine, classe) => racine.querySelectorAll(`.${classe}`).map((n) => n.textContent);
