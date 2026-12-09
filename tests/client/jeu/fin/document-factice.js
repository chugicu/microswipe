// Document factice minimal des tests du lot 207 (comme ceux des lots 204 à 206) : assez pour construire le corps d'une explication.
class Noeud {
  constructor(nom) {
    this.nodeName = nom;
    this.children = [];
    this.className = '';
    this.textContent = '';
  }

  append(...enfants) {
    this.children.push(...enfants);
  }
}

export function installerLeDocumentFactice() {
  globalThis.document = { createElement: (nom) => new Noeud(nom) };
}

export const textesDe = (noeud) => noeud.children.map((e) => e.textContent);
