/**
 * Gestió de sessions al servidor. El token viu al client, però la sessió es valida aquí.
 */
var SESSION_TTL_SECONDS = 2 * 60 * 60;

var SessionModule = {

  createSession: function(usuari, soci) {
    var token = Utilities.getUuid();
    var session = {
      usuari: String(usuari),
      soci: soci,
      createdAt: new Date().toISOString()
    };

    CacheService.getScriptCache().put(
      this.getKey_(token),
      JSON.stringify(session),
      SESSION_TTL_SECONDS
    );

    return token;
  },

  validateSession: function(token) {
    if (!token) {
      return this.invalidSessionResponse_();
    }

    var cache = CacheService.getScriptCache();
    var key = this.getKey_(token);
    var rawSession = cache.get(key);

    if (!rawSession) {
      return this.invalidSessionResponse_();
    }

    var session;

    try {
      session = JSON.parse(rawSession);
    } catch (err) {
      cache.remove(key);
      return this.invalidSessionResponse_();
    }

    if (!session || !session.soci) {
      cache.remove(key);
      return this.invalidSessionResponse_();
    }

    // Renovem la caducitat mentre la sessió segueixi activa.
    cache.put(key, rawSession, SESSION_TTL_SECONDS);

    return {
      success: true,
      soci: session.soci
    };
  },

  destroySession: function(token) {
    if (token) {
      CacheService.getScriptCache().remove(this.getKey_(token));
    }

    return { success: true };
  },

  invalidSessionResponse_: function() {
    return {
      success: false,
      code: APP_ERROR_CODES.SESSION_INVALID,
      message: "La sessió no és vàlida o ha caducat. Torna a iniciar sessió."
    };
  },

  getKey_: function(token) {
    var rawHash = Utilities.computeDigest(
      Utilities.DigestAlgorithm.SHA_256,
      String(token),
      Utilities.Charset.UTF_8
    );
    var txtHash = "";

    for (var i = 0; i < rawHash.length; i++) {
      var byteValue = rawHash[i];
      if (byteValue < 0) byteValue += 256;
      var byteString = byteValue.toString(16);
      if (byteString.length == 1) byteString = "0" + byteString;
      txtHash += byteString;
    }

    return "session_" + txtHash;
  }

};
