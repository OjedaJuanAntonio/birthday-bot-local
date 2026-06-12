/**
 * excelClient.js
 * Lectura y actualización del archivo Excel de clientes (hoja "Clientes").
 *
 * Estructura (fila 1 = headers, datos desde fila 2):
 *   A: nombre | B: telefono | C: cumpleanos (MM-DD) | D: codigo_descuento | E: enviado_este_anio
 */

import xlsx from 'xlsx';

/** Nombre de la hoja con los datos de clientes. */
const HOJA_CLIENTES = 'Clientes';

/**
 * Abre el workbook y devuelve la hoja "Clientes".
 * @param {string} rutaExcel - Ruta al archivo .xlsx.
 * @returns {{workbook: import('xlsx').WorkBook, hoja: import('xlsx').WorkSheet}}
 * @throws {Error} Si el archivo no se puede leer o la hoja no existe.
 */
function abrirHoja(rutaExcel) {
  const workbook = xlsx.readFile(rutaExcel);
  const hoja = workbook.Sheets[HOJA_CLIENTES];
  if (!hoja) {
    throw new Error(`El archivo no tiene una hoja llamada "${HOJA_CLIENTES}".`);
  }
  return { workbook, hoja };
}

/**
 * Devuelve el valor de una celda como string recortado, o "" si está vacía.
 * @param {import('xlsx').WorkSheet} hoja
 * @param {string} direccion - Dirección de celda (ej: "A2").
 * @returns {string}
 */
function valorCelda(hoja, direccion) {
  const celda = hoja[direccion];
  if (!celda || celda.v === undefined || celda.v === null) {
    return '';
  }
  return String(celda.v).trim();
}

/**
 * Lee todos los clientes desde la fila 2 de la hoja "Clientes".
 * @param {string} rutaExcel - Ruta al archivo .xlsx (de config.EXCEL_FILE_PATH).
 * @returns {Array<{nombre: string, telefono: string, cumpleanos: string, codigoDescuento: string, enviado: string, rowIndex: number}>}
 *   `rowIndex` es el número de fila real en el Excel (base 1, contando el header).
 */
export function leerClientes(rutaExcel) {
  const { hoja } = abrirHoja(rutaExcel);
  const rango = xlsx.utils.decode_range(hoja['!ref'] || 'A1:A1');
  const clientes = [];

  // rango.e.r es 0-indexed; las filas de datos arrancan en la fila 2 (índice 1)
  for (let fila = 2; fila <= rango.e.r + 1; fila++) {
    clientes.push({
      nombre: valorCelda(hoja, `A${fila}`),
      telefono: valorCelda(hoja, `B${fila}`),
      cumpleanos: valorCelda(hoja, `C${fila}`),
      codigoDescuento: valorCelda(hoja, `D${fila}`),
      enviado: valorCelda(hoja, `E${fila}`),
      rowIndex: fila
    });
  }

  return clientes;
}

/**
 * Marca un cliente como enviado este año escribiendo el año en E{rowIndex}
 * y guarda el archivo inmediatamente. Se llama una vez por cliente exitoso
 * (no al final) para que un crash a mitad no pierda los envíos ya hechos.
 * @param {string} rutaExcel - Ruta al archivo .xlsx.
 * @param {number} rowIndex - Fila real en el Excel (base 1, contando header).
 * @param {string} anio - Año actual como string (ej: "2026").
 */
export function marcarEnviado(rutaExcel, rowIndex, anio) {
  const { workbook, hoja } = abrirHoja(rutaExcel);
  const direccion = `E${rowIndex}`;

  hoja[direccion] = { t: 's', v: anio };

  // Extender el rango de la hoja si la celda E quedó fuera de !ref
  const rango = xlsx.utils.decode_range(hoja['!ref'] || 'A1:A1');
  const celda = xlsx.utils.decode_cell(direccion);
  if (celda.c > rango.e.c) rango.e.c = celda.c;
  if (celda.r > rango.e.r) rango.e.r = celda.r;
  hoja['!ref'] = xlsx.utils.encode_range(rango);

  xlsx.writeFile(workbook, rutaExcel);
}
