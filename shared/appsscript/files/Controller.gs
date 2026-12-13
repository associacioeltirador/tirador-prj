/**
 * Front Controller centralitzat per a totes les peticions POST de GitHub Pages.
 * Gestiona l'enrutament (Action Dispatcher) basat en la propietat 'action' del payload.
 */
var APP_ERROR_CODES = {
  INVALID_REQUEST: "INVALID_REQUEST",
  UNKNOWN_ACTION: "UNKNOWN_ACTION",
  INVALID_CREDENTIALS: "INVALID_CREDENTIALS",
  ACCOUNT_BLOCKED: "ACCOUNT_BLOCKED",
  ACCOUNT_INACTIVE: "ACCOUNT_INACTIVE",
  SESSION_INVALID: "SESSION_INVALID",
  SERVER_ERROR: "SERVER_ERROR"
};

/**
 * Retorna l'ID del full de càlcul des de les Script Properties.
 * El repositori és públic: l'ID no ha de viure al codi.
 */
function getSpreadsheetId() {
  var spreadsheetId = PropertiesService.getScriptProperties().getProperty("SPREADSHEET_ID");

  if (!spreadsheetId) {
    throw new Error("Falta la propietat SPREADSHEET_ID a Script Properties.");
  }

  return spreadsheetId;
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      Logger.log("Petició POST sense cos.");
      return jsonResponse({
        success: false,
        code: APP_ERROR_CODES.INVALID_REQUEST,
        message: "Sol·licitud invàlida."
      });
    }

    var data;

    try {
      data = JSON.parse(e.postData.contents);
    } catch (parseError) {
      Logger.log("JSON invàlid: " + parseError.message);
      return jsonResponse({
        success: false,
        code: APP_ERROR_CODES.INVALID_REQUEST,
        message: "Sol·licitud invàlida."
      });
    }

    var accio = data.action;
    var resultat = {
      success: false,
      code: APP_ERROR_CODES.UNKNOWN_ACTION,
      message: "Acció no reconeguda."
    };

    // Enrutador centralitzat (tipus Struts / Action Dispatcher)
    switch (accio) {
      case "login":
        resultat = LoginModule.validar(data.usuari, data.password);
        break;

      case "session":
        resultat = SessionModule.validateSession(data.token);
        break;

      case "logout":
        resultat = SessionModule.destroySession(data.token);
        break;

      default:
        Logger.log("Acció no reconeguda: " + accio);
        resultat = {
          success: false,
          code: APP_ERROR_CODES.UNKNOWN_ACTION,
          message: "Acció no reconeguda."
        };
    }

    return jsonResponse(resultat);

  } catch (err) {
    Logger.log("Error al controlador: " + (err.stack || err.message));
    return jsonResponse({
      success: false,
      code: APP_ERROR_CODES.SERVER_ERROR,
      message: "Error intern del servidor. Torna-ho a provar més tard."
    });
  }
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Mantenim la funció doGet per comprovar si l'API està online.
 */
function doGet(e) {
  return jsonResponse({ status: "API online" });
}
