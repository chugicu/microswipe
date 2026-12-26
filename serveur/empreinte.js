// Empreinte d'un jeton de session : SHA-256 en base64 « web » sans les « = » de fin, comme dans la colonne `jeton (empreinte)` de Carnet Réa (lot-302.md § 6.1).

function empreinteDuJeton(jeton) {
  return Utilities.base64EncodeWebSafe(
    Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, jeton, Utilities.Charset.UTF_8)
  ).replace(/=+$/, '');
}

// Code d'un interne dans l'export : HMAC-SHA-256 avec la clé gardée sur le serveur ; octets de -128 à 127 (lot-314.md § 6.6).
function signerAvecCle(texte, cle) {
  return Utilities.computeHmacSha256Signature(texte, cle, Utilities.Charset.UTF_8);
}
