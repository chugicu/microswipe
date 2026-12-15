// Empreinte d'un jeton de session : SHA-256 en base64 « web » sans les « = » de fin, comme dans la colonne `jeton (empreinte)` de Carnet Réa (lot-302.md § 6.1).

function empreinteDuJeton(jeton) {
  return Utilities.base64EncodeWebSafe(
    Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, jeton, Utilities.Charset.UTF_8)
  ).replace(/=+$/, '');
}
