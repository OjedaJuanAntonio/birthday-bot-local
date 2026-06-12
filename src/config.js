/**
 * config.js
 * Carga .env y valida que todas las variables requeridas existan.
 * Si falta alguna, muestra la lista de ausentes y sale con código 1.
 */

import 'dotenv/config';

/** Variables de entorno obligatorias. */
const VARIABLES_REQUERIDAS = [
  'EVOLUTION_URL',
  'EVOLUTION_API_KEY',
  'EVOLUTION_INSTANCE_NAME',
  'EXCEL_FILE_PATH',
  'DEFAULT_DISCOUNT_CODE',
  'BUSINESS_NAME'
];

/**
 * Carga y valida la configuración desde process.env.
 * @returns {{
 *   EVOLUTION_URL: string,
 *   EVOLUTION_API_KEY: string,
 *   EVOLUTION_INSTANCE_NAME: string,
 *   EXCEL_FILE_PATH: string,
 *   DEFAULT_DISCOUNT_CODE: string,
 *   BUSINESS_NAME: string
 * }} Configuración validada.
 */
export function cargarConfig() {
  const config = {};
  const faltantes = [];

  for (const clave of VARIABLES_REQUERIDAS) {
    const valor = process.env[clave];
    if (!valor || valor.trim() === '') {
      faltantes.push(clave);
    } else {
      config[clave] = valor.trim();
    }
  }

  if (faltantes.length > 0) {
    console.error(
      '[ERROR] Configuración incompleta. Faltan estas variables en .env: ' +
      faltantes.join(', ')
    );
    console.error('[ERROR] Copiá .env.example a .env y completá los valores.');
    process.exit(1);
  }

  // Sin barra final para concatenar paths sin dobles "/"
  config.EVOLUTION_URL = config.EVOLUTION_URL.replace(/\/+$/, '');

  return config;
}
