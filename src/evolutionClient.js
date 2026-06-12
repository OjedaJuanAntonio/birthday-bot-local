/**
 * evolutionClient.js
 * Cliente HTTP para Evolution API local: verificación de instancia y envío de mensajes.
 * Usa fetch nativo de Node 18+.
 */

import { logSeguro } from './utils.js';

/**
 * Verifica que la instancia de WhatsApp esté conectada (state === "open").
 *
 * GET {EVOLUTION_URL}/instance/connectionState/{EVOLUTION_INSTANCE_NAME}
 *
 * @param {Object} config - Configuración validada (ver config.js).
 * @returns {Promise<boolean>} true solo si responde HTTP 200 con state "open".
 */
export async function verificarInstancia(config) {
  const url = `${config.EVOLUTION_URL}/instance/connectionState/` +
    encodeURIComponent(config.EVOLUTION_INSTANCE_NAME);

  try {
    const respuesta = await fetch(url, {
      method: 'GET',
      headers: { apikey: config.EVOLUTION_API_KEY }
    });

    if (!respuesta.ok) {
      logSeguro('WARN', `connectionState respondió HTTP ${respuesta.status}`);
      return false;
    }

    const body = await respuesta.json();
    const state = body?.instance?.state ?? null;

    if (state !== 'open') {
      logSeguro('WARN', `La instancia no está conectada (state: ${state})`);
      return false;
    }

    return true;
  } catch (e) {
    logSeguro('ERROR', `Error de red al verificar la instancia: ${e.message}`);
    return false;
  }
}

/**
 * Envía un mensaje de texto por WhatsApp vía Evolution API.
 *
 * POST {EVOLUTION_URL}/message/sendText/{EVOLUTION_INSTANCE_NAME}
 *
 * @param {Object} config - Configuración validada (ver config.js).
 * @param {string} telefono - Número sin "+", solo dígitos (ej: "5491112345678").
 * @param {string} texto - Texto completo del mensaje.
 * @returns {Promise<{success: boolean, messageId: (string|null), error: (string|null)}>}
 */
export async function enviarMensaje(config, telefono, texto) {
  const url = `${config.EVOLUTION_URL}/message/sendText/` +
    encodeURIComponent(config.EVOLUTION_INSTANCE_NAME);

  const payload = {
    number: telefono,
    text: texto,
    options: {
      delay: 4000,
      presence: 'composing'
    }
  };

  try {
    const respuesta = await fetch(url, {
      method: 'POST',
      headers: {
        apikey: config.EVOLUTION_API_KEY,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    if (respuesta.status !== 200 && respuesta.status !== 201) {
      return { success: false, messageId: null, error: `HTTP ${respuesta.status}` };
    }

    const body = await respuesta.json();
    const messageId = body?.key?.id ?? null;

    if (!messageId) {
      return { success: false, messageId: null, error: 'Respuesta sin key.id' };
    }

    return { success: true, messageId, error: null };
  } catch (e) {
    return { success: false, messageId: null, error: e.message };
  }
}
