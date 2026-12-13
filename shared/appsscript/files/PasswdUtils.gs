/**
 * Utilitats de contrasenyes: salt, hash i actualització d'un soci concret.
 * No fa operacions massives ni llegeix columnes de contrasenya en clar.
 */
var PasswdUtils = {

  generateSalt: function() {
    return Utilities.getUuid().substring(0, 16);
  },

  hashPassword: function(password, salt) {
    var combined = String(password) + String(salt);
    var rawHash = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, combined, Utilities.Charset.UTF_8);
    var txtHash = "";

    for (var i = 0; i < rawHash.length; i++) {
      var byteValue = rawHash[i];
      if (byteValue < 0) byteValue += 256;
      var byteString = byteValue.toString(16);
      if (byteString.length == 1) byteString = "0" + byteString;
      txtHash += byteString;
    }

    return txtHash;
  },

  // Actualitza hash i salt d'un soci concret, cercant-lo per la columna B.
  setPasswordForMember: function(email, password) {
    var normalizedEmail = String(email || "").trim().toLowerCase();
    var plainPassword = String(password || "");

    if (!normalizedEmail || !plainPassword) {
      throw new Error("Cal indicar correu i contrasenya.");
    }

    var spreadsheetId = getSpreadsheetId();
    var ss = SpreadsheetApp.openById(spreadsheetId);
    var sheet = ss.getSheetByName("Socis_Tirador");

    if (!sheet) {
      throw new Error("No s'ha trobat la pestanya 'Socis_Tirador'.");
    }

    var finder = sheet.createTextFinder(normalizedEmail)
                      .matchEntireCell(true)
                      .findNext();

    if (!finder || finder.getColumn() !== 2) {
      throw new Error("No s'ha trobat cap soci amb aquest correu.");
    }

    var rowIndex = finder.getRow();
    var salt = this.generateSalt();
    var hash = this.hashPassword(plainPassword, salt);

    sheet.getRange(rowIndex, 3).setValue(hash);
    sheet.getRange(rowIndex, 4).setValue(salt);
    SpreadsheetApp.flush();

    return {
      row: rowIndex,
      email: normalizedEmail
    };
  },

  // Mantenim l'àlies per compatibilitat amb codi antic.
  computeSHA256WithSalt_: function(password, salt) {
    return this.hashPassword(password, salt);
  },

  // Desactivada expressament: la columna I és l'últim accés, no una contrasenya.
  generarCredencialsSeguresPerTots: function() {
    throw new Error("Funció desactivada. Fes servir PasswdUtils.setPasswordForMember(email, password).");
  }

};
