# 🎂 Birthday Bot Local — Node.js + Excel + Evolution API

Versión 100% local del bot de cumpleaños: lee un archivo Excel, envía WhatsApps por Evolution API en `localhost:8080` y se ejecuta cada día a las 9 AM con el **Programador de Tareas de Windows**. Sin Google, sin túneles, sin servidor: el script corre y termina.

```
clientes.xlsx ──► node src/index.js ──► Evolution API (localhost:8080) ──► WhatsApp 🎉
                        ▲
                        │ dispara diario 9:00 AM
              Windows Task Scheduler
```

## 1. Pre-requisitos

- **Node.js 18+** (`node --version` para verificar)
- **Docker** con Evolution API corriendo (el `docker-compose.yml` está incluido en este repo; ver paso 1.1)
- **WhatsApp ya vinculado** a la instancia (QR escaneado, state `"open"`)

### 1.1 Levantar Evolution API con Docker

El `docker-compose.yml` incluido levanta Evolution API v2 + PostgreSQL:

```powershell
docker compose up -d
docker compose logs -f evolution-api   # verificar que arrancó sin errores
```

Luego crear y vincular la instancia (escanear el QR desde WhatsApp → Dispositivos vinculados):

```powershell
# Crear instancia
curl -X POST http://localhost:8080/instance/create `
  -H "apikey: mibot-cumple-2026" -H "Content-Type: application/json" `
  -d '{\"instanceName\": \"bot-cumple\", \"qrcode\": true}'

# Ver QR
curl "http://localhost:8080/instance/qrcode/bot-cumple?image=true" -H "apikey: mibot-cumple-2026"
```

Verificar que Evolution API responde y la instancia está conectada:

```powershell
curl http://localhost:8080/instance/connectionState/bot-cumple -H "apikey: mibot-cumple-2026"
# Debe devolver: {"instance":{"instanceName":"bot-cumple","state":"open"}}
```

> Las carpetas `evolution-data/` y `postgres-data/` se crean al levantar Docker y guardan la sesión de WhatsApp y la base de datos. Están en `.gitignore`: **nunca** se suben al repo.

## 2. Instalación

```powershell
cd birthday-bot-local
npm install
Copy-Item .env.example .env
# Editar .env con los valores reales (API key, ruta del Excel, nombre del negocio)
```

> En Linux/macOS: `cp .env.example .env`

## 3. Cargar clientes en el Excel

Abrir `clientes.xlsx` (hoja **"Clientes"**). La fila 1 son los headers; los datos van desde la fila 2:

| Columna | Campo | Formato | Ejemplo |
|---------|-------|---------|---------|
| A | nombre | Texto. Solo se usa el primer nombre en el mensaje | `María López` |
| B | telefono | **Sin `+`**, solo dígitos con código de país (10–15) | `5491112345678` |
| C | cumpleanos | `MM-DD`, sin año (funciona todos los años) | `06-15` |
| D | codigo_descuento | Texto. Vacío = usa `DEFAULT_DISCOUNT_CODE` del .env | `CUMPLE20` |
| E | enviado_este_anio | Año del último envío. **Dejar vacío** al cargar | `2026` |

> ⚠️ **Teléfono:** Evolution API no acepta el símbolo `+`. Para Argentina: `549` + código de área + número (ej: `5491112345678`). Si Excel le pone formato numérico y le saca ceros, formatear la columna B como **Texto**.

> ⚠️ La columna E la maneja el bot solo: la escribe después de cada envío exitoso para no duplicar. Para forzar un reenvío, borrá la celda.

## 4. Prueba manual

Poné una fila con tu número y el `MM-DD` de hoy (columna E vacía) y ejecutá:

```powershell
node src/index.js
```

Salida esperada si todo funciona:

```
[INFO] Iniciando envío de cumpleaños para 06-11-2026
[INFO] Cumpleañeros de hoy pendientes: 1
[INFO] Fila 2: mensaje enviado (id: 3EB0...) [tel: ****5678]
[INFO] Resumen: {"total":3,"enviados":1,"omitidos":2,"errores":0}
```

Verificá que llegó el WhatsApp y que la celda E de tu fila ahora dice el año actual.

Si la instancia está caída vas a ver:

```
[WARN] La instancia no está conectada (state: close)
[ERROR] CRÍTICO: la instancia de WhatsApp no está conectada. Abortando.
```

y el proceso termina con exit code 1 (sin intentar enviar nada).

## 5. Configurar Windows Task Scheduler

### Opción A — Interfaz gráfica

1. Abrir **Programador de tareas** (`taskschd.msc` desde Win+R).
2. **Acción → Crear tarea...** (no "tarea básica", para tener todas las opciones).
3. Pestaña **General**:
   - Nombre: `Birthday Bot WhatsApp`
   - Marcar "Ejecutar tanto si el usuario inició sesión como si no" (opcional, para que corra sin sesión abierta).
4. Pestaña **Desencadenadores** → **Nuevo...**:
   - Iniciar la tarea: **Según una programación** → **Diariamente** → hora **09:00:00**.
5. Pestaña **Acciones** → **Nueva...**:
   - Programa o script: `node`
   - Agregar argumentos: `C:\ruta\completa\al\proyecto\birthday-bot-local\src\index.js`
   - **Iniciar en**: `C:\ruta\completa\al\proyecto\birthday-bot-local`
     (imprescindible: ahí se buscan el `.env` y el `clientes.xlsx`)
6. Pestaña **Condiciones**:
   - Marcar **"Iniciar la tarea solo si el equipo está conectado a la corriente alterna"**.
7. Aceptar. Si pediste "ejecutar sin sesión", Windows pide la contraseña del usuario.

### Opción B — PowerShell con schtasks

```powershell
schtasks /Create /TN "Birthday Bot WhatsApp" /SC DAILY /ST 09:00 `
  /TR "node C:\ruta\completa\al\proyecto\birthday-bot-local\src\index.js"
```

> ⚠️ `schtasks` no permite setear el directorio de inicio. Dos opciones:
> - Usar ruta **absoluta** en `EXCEL_FILE_PATH` dentro del `.env` **y** cargar el .env con ruta absoluta — la más simple es la siguiente:
> - Crear un `run-bot.cmd` en la carpeta del proyecto y apuntar la tarea a ese archivo:
>
> ```bat
> @echo off
> cd /d "C:\ruta\completa\al\proyecto\birthday-bot-local"
> node src\index.js
> ```
>
> ```powershell
> schtasks /Create /TN "Birthday Bot WhatsApp" /SC DAILY /ST 09:00 `
>   /TR "C:\ruta\completa\al\proyecto\birthday-bot-local\run-bot.cmd"
> ```

Probar la tarea sin esperar a mañana:

```powershell
schtasks /Run /TN "Birthday Bot WhatsApp"
```

## 6. Monitoreo

- **Historial de la tarea:** Programador de tareas → seleccionar la tarea → pestaña **Historial**. Si está deshabilitado: panel derecho → "Habilitar historial de todas las tareas".
- **Último resultado:** la columna **"Resultado de la última ejecución"** muestra el exit code: `0x0` = éxito, `0x1` = el script salió con error (config incompleta, instancia caída o Excel ilegible).
- **Logs a archivo:** para guardar la salida de cada ejecución, usar el `run-bot.cmd` con redirección:

  ```bat
  @echo off
  cd /d "C:\ruta\completa\al\proyecto\birthday-bot-local"
  node src\index.js >> bot.log 2>&1
  ```

## 7. Troubleshooting

| Problema | Solución |
|----------|----------|
| **"Evolution API no conectada"** (exit 1 al arrancar) | Verificar que Docker está corriendo (`docker compose ps` en la carpeta raíz) y que WhatsApp sigue vinculado. Si el state es `close`, volver a escanear el QR. |
| **"No se pudo leer el Excel"** | Verificar `EXCEL_FILE_PATH` en `.env`. Si la tarea corre desde Task Scheduler, usar ruta absoluta o el `run-bot.cmd` con `cd`. El archivo no debe estar abierto en Excel al momento de la ejecución (lo bloquea para escritura). |
| **"Teléfono inválido" / fila omitida** | El número debe ser solo dígitos, sin `+`, sin espacios ni guiones, entre 10 y 15 caracteres, con código de país. |
| **El Task Scheduler no ejecuta / falla** | Verificar que las rutas son **absolutas**, que "Iniciar en" apunta a la carpeta del proyecto, y que `node` está en el PATH del sistema (probar con la ruta completa: `C:\Program Files\nodejs\node.exe`). Revisar el Historial de la tarea. |
| **No reenvía a un cliente** | La columna E ya tiene el año actual (anti-duplicado). Borrá la celda para forzar el reenvío. |
| **Mensajes duplicados** | Solo posible si se borró la columna E o se corrió dos veces antes del guardado. El bot guarda el Excel después de **cada** envío exitoso, así que un crash a mitad no duplica los ya enviados. |

## Seguridad

- Los secretos viven en `.env` (no subir a Git; está cubierto por el `.gitignore` raíz).
- Los logs nunca muestran la API key ni teléfonos completos (solo últimos 4 dígitos).
