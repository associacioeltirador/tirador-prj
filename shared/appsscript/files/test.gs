/**
 * Proves manuals per comprovar que el backend d'Apps Script funciona.
 * Les credencials es llegeixen de Script Properties; no n'hi ha cap al codi.
 */

function testSpreadsheetConnection() {
  try {
    var spreadsheetId = getSpreadsheetId();
    var ss = SpreadsheetApp.openById(spreadsheetId);
    var sheet = ss.getSheetByName("Socis_Tirador");

    if (!sheet) {
      throw new Error("No s'ha trobat la pestanya 'Socis_Tirador'");
    }

    var lastRow = sheet.getLastRow();
    Logger.log("Connexió correcta. Files: " + lastRow);
    return "Connexió correcta. Files: " + lastRow;
  } catch (err) {
    Logger.log("ERROR: " + err.message);
    return "Error: " + err.message;
  }
}

function testSheetHeaders() {
  try {
    var spreadsheetId = getSpreadsheetId();
    var ss = SpreadsheetApp.openById(spreadsheetId);
    var sheet = ss.getSheetByName("Socis_Tirador");

    if (!sheet) {
      throw new Error("No s'ha trobat la pestanya 'Socis_Tirador'");
    }

    var headers = sheet.getRange(1, 1, 1, 9).getValues()[0];
    Logger.log(JSON.stringify(headers));
    return headers;
  } catch (err) {
    Logger.log("ERROR: " + err.message);
    return "Error: " + err.message;
  }
}

function testPasswordHash() {
  var password = PropertiesService.getScriptProperties().getProperty("TEST_HASH_PASSWORD");

  if (!password) {
    var message = "Define TEST_HASH_PASSWORD en Script Properties para probar el hash.";
    Logger.log(message);
    return message;
  }

  var salt = "abcdef0123456789";
  var expected = "afce5672665a58985a7e587e1ee959580e0328b290249d39b1c8fc3f2c145254";
  var actual = PasswdUtils.hashPassword(password, salt);
  var ok = actual === expected;

  Logger.log((ok ? "OK" : "ERROR") + " hash: " + actual);
  return ok;
}

function testLoginWithScriptProperties() {
  var props = PropertiesService.getScriptProperties();
  var email = props.getProperty("TEST_LOGIN_EMAIL");
  var password = props.getProperty("TEST_LOGIN_PASSWORD");

  if (!email || !password) {
    var message = "Define TEST_LOGIN_EMAIL y TEST_LOGIN_PASSWORD en Script Properties.";
    Logger.log(message);
    return message;
  }

  var result = LoginModule.validar(email, password);

  Logger.log(JSON.stringify({
    success: result.success,
    message: result.message,
    hasSoci: Boolean(result.soci)
  }, null, 2));

  return result;
}

/**
 * Crea o actualitza el soci de prova.
 * Idempotent: si ja existeix, només refresca hash, salt i dades bàsiques.
 * Les credencials es llegeixen de Script Properties; aquest fitxer sí que es versiona.
 */
function testCreateTestMember() {
  var props = PropertiesService.getScriptProperties();
  var TEST_EMAIL = props.getProperty("TEST_MEMBER_EMAIL") || "nose@nose.es";
  var TEST_PASSWORD = props.getProperty("TEST_MEMBER_PASSWORD");
  var TEST_NOM = "Soci de prova";
  var TEST_TELEFON = "000000000";
  var TEST_ESTAT = "Actiu";

  if (!TEST_PASSWORD) {
    return { error: "Define TEST_MEMBER_PASSWORD en Script Properties." };
  }

  try {
    var spreadsheetId = getSpreadsheetId();
    var ss = SpreadsheetApp.openById(spreadsheetId);
    var sheet = ss.getSheetByName("Socis_Tirador");

    if (!sheet) {
      return { error: "No s'ha trobat la pestanya 'Socis_Tirador'." };
    }

    var salt = PasswdUtils.generateSalt();
    var hash = PasswdUtils.hashPassword(TEST_PASSWORD, salt);
    var finder = sheet.createTextFinder(TEST_EMAIL)
                      .matchEntireCell(true)
                      .findNext();

    if (finder && finder.getColumn() === 2) {
      var row = finder.getRow();
      sheet.getRange(row, 3).setValue(hash);       // password_hash
      sheet.getRange(row, 4).setValue(salt);       // salt
      sheet.getRange(row, 5).setValue(TEST_NOM);   // nom
      sheet.getRange(row, 6).setValue(TEST_EMAIL); // email
      sheet.getRange(row, 7).setValue(TEST_TELEFON);// telefon
      sheet.getRange(row, 8).setValue(TEST_ESTAT); // estat
      SpreadsheetApp.flush();

      return { created: false, updated: true, row: row };
    }

    var lastRow = sheet.getLastRow();
    var ids = lastRow > 1
      ? sheet.getRange(2, 1, lastRow - 1, 1).getValues().map(function(r) { return Number(r[0]) || 0; })
      : [];
    var newId = ids.length ? Math.max.apply(null, ids) + 1 : 1;

    sheet.appendRow([
      newId,
      TEST_EMAIL,
      hash,
      salt,
      TEST_NOM,
      TEST_EMAIL,
      TEST_TELEFON,
      TEST_ESTAT,
      ""
    ]);
    SpreadsheetApp.flush();

    return { created: true, updated: false, row: sheet.getLastRow(), id: newId };
  } catch (err) {
    Logger.log("Error a testCreateTestMember: " + (err.stack || err.message));
    return { error: "Error intern del test." };
  }
}

function testSheetIds() {
  try {
    var spreadsheetId = getSpreadsheetId();
    var ss = SpreadsheetApp.openById(spreadsheetId);
    var sheet = ss.getSheetByName("Socis_Tirador");

    if (!sheet) {
      return { error: "No s'ha trobat la pestanya 'Socis_Tirador'." };
    }

    var lastRow = sheet.getLastRow();

    if (lastRow < 2) {
      return { rows: 0, ids: [] };
    }

    var ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues().map(function(row) {
      return row[0];
    });

    return {
      rows: ids.length,
      ids: ids,
      types: ids.map(function(value) { return typeof value; })
    };
  } catch (err) {
    Logger.log("Error a testSheetIds: " + (err.stack || err.message));
    return { error: "Error intern del test." };
  }
}

function testMemberLookup(usuari) {
  try {
    var email = String(usuari || "").trim().toLowerCase();

    if (!email) {
      return { error: "Cal indicar un correu." };
    }

    var spreadsheetId = getSpreadsheetId();
    var ss = SpreadsheetApp.openById(spreadsheetId);
    var sheet = ss.getSheetByName("Socis_Tirador");

    if (!sheet) {
      return { error: "No s'ha trobat la pestanya 'Socis_Tirador'." };
    }

    var finder = sheet.createTextFinder(email)
                      .matchEntireCell(true)
                      .findNext();

    if (!finder || finder.getColumn() !== 2) {
      return { exists: false };
    }

    var row = sheet.getRange(finder.getRow(), 1, 1, 9).getValues()[0];
    var estat = String(row[7] || "").trim();

    return {
      exists: true,
      active: estat.toLowerCase() === "actiu",
      estat: estat,
      hashPresent: Boolean(String(row[2] || "").trim()),
      saltPresent: Boolean(String(row[3] || "").trim()),
      namePresent: Boolean(String(row[4] || "").trim())
    };
  } catch (err) {
    Logger.log("Error a testMemberLookup: " + (err.stack || err.message));
    return { error: "Error intern del test." };
  }
}

function testSessionLifecycle() {
  var soci = {
    nom: "Soci de prova",
    email: "test@example.com",
    telefon: "000000000",
    estat: "actiu"
  };

  var token = SessionModule.createSession(soci.email, soci);
  var validSession = SessionModule.validateSession(token);
  var destroyResult = SessionModule.destroySession(token);
  var invalidSession = SessionModule.validateSession(token);

  var ok = validSession.success === true &&
    validSession.soci.email === soci.email &&
    destroyResult.success === true &&
    invalidSession.success === false &&
    invalidSession.code === APP_ERROR_CODES.SESSION_INVALID;

  Logger.log(JSON.stringify({
    ok: ok,
    valid: validSession.success,
    destroyed: destroyResult.success,
    invalidAfterDestroy: invalidSession.success === false,
    codeAfterDestroy: invalidSession.code
  }, null, 2));

  return ok;
}

/**
 * Assigna Script Properties des d'un JSON.
 * Ús manual: node sync.mjs run setScriptProperties '{"SPREADSHEET_ID":"..."}'
 */
function setScriptProperties(jsonConfig) {
  var config = typeof jsonConfig === "string" ? JSON.parse(jsonConfig) : jsonConfig;
  var props = PropertiesService.getScriptProperties();
  Object.keys(config || {}).forEach(function (key) {
    props.setProperty(key, String(config[key]));
  });
  return "OK";
}
