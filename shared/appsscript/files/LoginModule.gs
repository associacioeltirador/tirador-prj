/**
 * Mòdul encarregat exclusivament de la lògica d'autenticació i usuaris.
 */
var LoginModule = {

  validar: function(usuari, password) {
    try {
      var spreadsheetId = getSpreadsheetId();
      var ss = SpreadsheetApp.openById(spreadsheetId);
      var sheet = ss.getSheetByName("Socis_Tirador");
      
      var emailCercat = usuari.trim().toLowerCase();
      
      // --- 1. RATE LIMITING ---
      var cache = CacheService.getScriptCache();
      var attemptsKey = "login_attempts_" + emailCercat;
      var currentAttempts = parseInt(cache.get(attemptsKey) || "0");
      
      if (currentAttempts >= 5) {
        return { 
          success: false, 
          code: APP_ERROR_CODES.ACCOUNT_BLOCKED,
          message: "Compte temporalment blocat per seguretat degut a múltiples intents fallits. Torna-ho a provar d'aquí a 15 minuts." 
        };
      }
      
      // --- 2. CERCA DIRECTA OPTIMITZADA (Columna B) ---
      var finder = sheet.createTextFinder(emailCercat)
                        .matchEntireCell(true)
                        .findNext();
      
      if (!finder || finder.getColumn() !== 2) {
        this.registrarIntentFallit_(cache, attemptsKey, currentAttempts);
        return {
          success: false,
          code: APP_ERROR_CODES.INVALID_CREDENTIALS,
          message: "Usuari o contrasenya incorrectes."
        };
      }
      
      var rowIndex = finder.getRow();
      var row = sheet.getRange(rowIndex, 1, 1, 9).getValues()[0];
      
      var dbPassHash = String(row[2]).trim(); // Columna C: password_hash
      var dbSalt = String(row[3]).trim();     // Columna D: salt
      var dbEstat = String(row[7]).trim();    // Columna H: estat
      
      // --- 3. VERIFICACIÓ AMB SALT (SHA-256) ---
      var passwordHashCalculat = this.computeSHA256WithSalt_(password, dbSalt);
      
      if (dbPassHash !== passwordHashCalculat) {
        this.registrarIntentFallit_(cache, attemptsKey, currentAttempts);
        return {
          success: false,
          code: APP_ERROR_CODES.INVALID_CREDENTIALS,
          message: "Usuari o contrasenya incorrectes."
        };
      }
      
      // --- 4. COMPROVACIÓ D'ESTAT ---
      if (dbEstat.toLowerCase() !== "actiu") {
        return { 
          success: false, 
          code: APP_ERROR_CODES.ACCOUNT_INACTIVE,
          message: "El teu compte es troba en estat: '" + dbEstat + "'. Contacta amb l'associació." 
        };
      }

      cache.remove(attemptsKey);

      // --- 5. REGISTRE DE L'ÚLTIM ACCÉS (Columna I) ---
      var araFormatted = Utilities.formatDate(new Date(), ss.getSpreadsheetTimeZone(), "yyyy-MM-dd HH:mm:ss");
      var rangeToUpdate = sheet.getRange(rowIndex, 9);
      rangeToUpdate.setValue(araFormatted);
      SpreadsheetApp.flush(); // Forçar commit físic immediat

      // --- 6. CREACIÓ DE LA SESSIÓ AL SERVIDOR ---
      var soci = {
        nom: row[4],      // Columna E: nom
        email: row[5],    // Columna F: email
        telefon: row[6],  // Columna G: telèfon
        estat: dbEstat    // Columna H: estat
      };
      var sessionToken = SessionModule.createSession(emailCercat, soci);

      return {
        success: true,
        token: sessionToken,
        soci: soci
      };

    } catch (e) {
      Logger.log("Error al mòdul de login: " + (e.stack || e.message));
      return {
        success: false,
        code: APP_ERROR_CODES.SERVER_ERROR,
        message: "Error intern del servidor. Torna-ho a provar més tard."
      };
    }
  },

  // --- FUNCIONS PRIVADES DEL MÒDUL ---
  
  registrarIntentFallit_: function(cache, key, currentAttempts) {
    var newAttempts = currentAttempts + 1;
    cache.put(key, newAttempts.toString(), 900);
  },

  computeSHA256WithSalt_: function(password, salt) {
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
  }

};