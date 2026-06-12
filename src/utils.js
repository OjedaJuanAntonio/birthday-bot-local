/**
 * utils.js
 * Helpers de fecha, validación de teléfono y logging seguro.
 */

/** Zona horaria de referencia para todas las operaciones de fecha. */
const TIMEZONE = 'America/Argentina/Buenos_Aires';

/**
 * Devuelve la fecha de hoy como "MM-DD" en la zona horaria del bot.
 * @returns {string} Ej: "06-15"
 */
export function getHoyMMDD() {
  const partes = new Intl.DateTimeFormat('en-US', {
    timeZone: TIMEZONE,
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(new Date());
  const mes = partes.find((p) => p.type === 'month').value;
  const dia = partes.find((p) => p.type === 'day').value;
  return `${mes}-${dia}`;
}

/**
 * Devuelve el año actual como string en la zona horaria del bot.
 * @returns {string} Ej: "2026"
 */
export function getAnioActual() {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: TIMEZONE,
    year: 'numeric'
  }).format(new Date());
}

/**
 * Extrae el primer nombre de un nombre completo.
 * "María López" → "María"
 * @param {string} nombreCompleto
 * @returns {string} Primer nombre, o cadena vacía si no hay nombre.
 */
export function getPrimerNombre(nombreCompleto) {
  if (!nombreCompleto) {
    return '';
  }
  return String(nombreCompleto).trim().split(/\s+/)[0];
}

/**
 * Valida un teléfono para Evolution API: solo dígitos, entre 10 y 15 caracteres.
 * No debe contener "+" ni espacios.
 * @param {string} telefono
 * @returns {boolean}
 */
export function esTelefonoValido(telefono) {
  if (!telefono) {
    return false;
  }
  return /^\d{10,15}$/.test(String(telefono).trim());
}

/**
 * Enmascara un teléfono dejando visibles solo los últimos 4 dígitos.
 * @param {string} telefono
 * @returns {string} Ej: "****5678"
 */
function enmascararTelefono(telefono) {
  const tel = String(telefono || '');
  if (tel.length < 4) {
    return '****';
  }
  return '****' + tel.slice(-4);
}

/**
 * Log seguro: nunca expone teléfonos completos ni secretos.
 * Si se pasa un teléfono, lo agrega enmascarado (últimos 4 dígitos).
 * @param {'INFO'|'WARN'|'ERROR'} nivel
 * @param {string} mensaje - No debe contener secretos.
 * @param {string} [telefono] - Se enmascara antes de loggear.
 */
export function logSeguro(nivel, mensaje, telefono) {
  let texto = `[${nivel}] ${mensaje}`;
  if (telefono) {
    texto += ` [tel: ${enmascararTelefono(telefono)}]`;
  }
  if (nivel === 'ERROR') {
    console.error(texto);
  } else if (nivel === 'WARN') {
    console.warn(texto);
  } else {
    console.log(texto);
  }
}
