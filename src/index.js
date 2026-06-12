/**
 * index.js
 * Entry point del bot de cumpleaños local: orquesta todo el flujo y termina
 * con exit code 0 (éxito) o 1 (error), para que el Task Scheduler de Windows
 * pueda detectar el resultado.
 */

import { cargarConfig } from './config.js';
import { verificarInstancia, enviarMensaje } from './evolutionClient.js';
import { leerClientes, marcarEnviado } from './excelClient.js';
import {
  getHoyMMDD,
  getAnioActual,
  getPrimerNombre,
  esTelefonoValido,
  logSeguro
} from './utils.js';

/** Milisegundos de espera entre envíos para evitar flags de spam de WhatsApp. */
const SLEEP_ENTRE_ENVIOS_MS = 3000;

/**
 * Construye el texto del mensaje de cumpleaños para un cliente.
 * @param {Object} config - Configuración validada.
 * @param {{nombre: string, codigoDescuento: string}} cliente - Datos de la fila.
 * @returns {string} Mensaje personalizado.
 */
function construirMensaje(config, cliente) {
  const primerNombre = getPrimerNombre(cliente.nombre);
  const codigo = cliente.codigoDescuento || config.DEFAULT_DISCOUNT_CODE;

  return `¡Hola ${primerNombre}! 🎂\n\n` +
    `Hoy es tu cumpleaños y desde *${config.BUSINESS_NAME}* queremos celebrarlo con vos.\n\n` +
    `Usá el código *${codigo}* para obtener tu descuento especial 🎁\n` +
    `¡Válido solo hoy!`;
}

/**
 * Flujo principal del bot.
 * @returns {Promise<void>}
 */
async function main() {
  // 1. Config validada (sale con exit 1 si falta alguna variable)
  const config = cargarConfig();

  // 2. Sin instancia conectada no tiene sentido continuar
  const conectada = await verificarInstancia(config);
  if (!conectada) {
    logSeguro('ERROR', 'CRÍTICO: la instancia de WhatsApp no está conectada. Abortando.');
    process.exit(1);
  }

  // 3. Lectura del Excel
  let clientes;
  try {
    clientes = leerClientes(config.EXCEL_FILE_PATH);
  } catch (e) {
    logSeguro('ERROR', `No se pudo leer el Excel (${config.EXCEL_FILE_PATH}): ${e.message}`);
    process.exit(1);
  }

  // 4. Fecha de referencia
  const hoyMMDD = getHoyMMDD();
  const anioActual = getAnioActual();
  logSeguro('INFO', `Iniciando envío de cumpleaños para ${hoyMMDD}-${anioActual}`);

  const resumen = { total: clientes.length, enviados: 0, omitidos: 0, errores: 0 };

  // 5. Filtrar cumpleañeros de hoy pendientes de envío
  const cumpleaneros = clientes.filter((cliente) => {
    if (!esTelefonoValido(cliente.telefono)) {
      if (cliente.telefono || cliente.nombre) {
        logSeguro('WARN', `Fila ${cliente.rowIndex}: teléfono vacío o inválido. Omitida.`);
      }
      resumen.omitidos++;
      return false;
    }
    if (cliente.cumpleanos !== hoyMMDD) {
      resumen.omitidos++;
      return false;
    }
    if (cliente.enviado === anioActual) {
      logSeguro('INFO', `Fila ${cliente.rowIndex}: ya enviado este año. Omitida.`, cliente.telefono);
      resumen.omitidos++;
      return false;
    }
    return true;
  });

  logSeguro('INFO', `Cumpleañeros de hoy pendientes: ${cumpleaneros.length}`);

  // 6. Enviar uno por uno; un fallo individual no corta el loop
  for (const cliente of cumpleaneros) {
    try {
      const texto = construirMensaje(config, cliente);
      const resultado = await enviarMensaje(config, cliente.telefono, texto);

      if (resultado.success) {
        // Guardar inmediatamente: un crash posterior no pierde este envío
        marcarEnviado(config.EXCEL_FILE_PATH, cliente.rowIndex, anioActual);
        logSeguro('INFO', `Fila ${cliente.rowIndex}: mensaje enviado (id: ${resultado.messageId})`, cliente.telefono);
        resumen.enviados++;
      } else {
        logSeguro('ERROR', `Fila ${cliente.rowIndex}: falló el envío (${resultado.error})`, cliente.telefono);
        resumen.errores++;
      }
    } catch (e) {
      logSeguro('ERROR', `Fila ${cliente.rowIndex}: error inesperado (${e.message})`, cliente.telefono);
      resumen.errores++;
    }

    await new Promise((r) => setTimeout(r, SLEEP_ENTRE_ENVIOS_MS));
  }

  // 7. Resumen final
  logSeguro('INFO', `Resumen: ${JSON.stringify(resumen)}`);

  // 8. Salida limpia para el Task Scheduler
  process.exit(0);
}

main().catch((e) => {
  logSeguro('ERROR', `Error fatal: ${e.message}`);
  process.exit(1);
});
