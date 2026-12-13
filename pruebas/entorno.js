// ENTORNO SIMULADO DE GOOGLE APPS SCRIPT
// ¿Para qué existe? Para ejecutar el MISMO archivo flujo/Codigo.gs fuera de Google, sin tocar la hoja
// real ni mandar correos de verdad. Así se pueden provocar a voluntad situaciones que en la nube no se
// pueden forzar con seguridad: que Gmail falle, que el script se interrumpa a la mitad o que pasen horas.
//
// ¿Cómo funciona? Codigo.gs usa servicios de Google (SpreadsheetApp, MailApp, FormApp, etc.). Aquí se
// escribe una versión "de mentiras" de cada servicio con solo lo que el código necesita, y luego se
// ejecuta Codigo.gs pasándole esas versiones en lugar de las reales (ver "sandbox" más abajo).
//
// Qué se simula:
//   - Sheets: hojas, celdas, formatos, appendRow y la conversión automática de "406281885:10" a hora.
//   - Forms: el formulario Confirmar cita y su enlace prellenado.
//   - MailApp: guarda los correos en una lista y puede fallar a propósito.
//   - PropertiesService: guarda los marcadores de fila y puede "interrumpirse" a propósito.
//   - LockService y Utilities: candado, UUID, SHA-256 y formato de fechas.
//   - Un reloj controlado por la prueba (no depende de la hora real de la computadora).
//
// Ejecutar con: TZ=America/Mexico_City node pruebas/ejecutar.js flujo/Codigo.gs
// (TZ fija la zona horaria del consultorio, igual que appsscript.json en la nube).

// Modo estricto de JavaScript: marca como error variables sin declarar y otros descuidos.
'use strict';
// fs lee Codigo.gs desde el disco; crypto genera UUID y SHA-256 igual que Utilities en Apps Script.
const fs = require('fs');
const crypto = require('crypto');

// Crea un entorno nuevo y limpio para UNA prueba: hojas vacías, cero correos y su propio reloj.
// Cada escenario de ejecutar.js llama a esta función, así ninguna prueba afecta a la siguiente.
function crearEntorno(rutaCodigo, opciones = {}) {
  // RELOJ CONTROLADO: ahoraMs es la «hora actual» para el código probado (milisegundos).
  let ahoraMs = opciones.inicio;
  // FDate reemplaza a Date dentro de Codigo.gs: new Date() sin argumentos devuelve la hora del reloj
  // controlado, no la de la computadora. Así la prueba puede «adelantar» 2 horas en un instante.
  class FDate extends Date {
    constructor(...a) { if (a.length === 0) super(ahoraMs); else super(...a); }
    static now() { return ahoraMs; }
  }
  // pad pone ceros a la izquierda (9 → «09»).
  const pad = (n, k = 2) => String(n).padStart(k, '0');
  // fmtFecha imita Utilities.formatDate con los patrones que usa Codigo.gs (yyyy, MM, dd, HH, mm, ss).
  const fmtFecha = (d, patron) => patron
    .replace('yyyy', d.getFullYear()).replace('MM', pad(d.getMonth() + 1)).replace('dd', pad(d.getDate()))
    .replace('HH', pad(d.getHours())).replace('mm', pad(d.getMinutes())).replace('ss', pad(d.getSeconds()));

  // ---------- Hojas de cálculo ----------
  // Interruptor para reproducir lo que pasó en las celdas O10 y O11 de la hoja real: Sheets convirtió
  // el origen en hora aunque la celda tenía formato de texto. Solo afecta a la columna 15 (Origen).
  let convertirSiempre = false; // simula la conversión observada en O10/O11 aunque la celda tenga formato de texto
  // HOJA: imita una pestaña de Google Sheets. Guarda los datos en una matriz (filas × columnas)
  // y el formato de cada celda en «formato» (por ejemplo '@' = texto).
  class Hoja {
    constructor(nombre, id) { this.nombre = nombre; this.id = id; this.datos = []; this.formato = {}; this.maxFilas = 1000; this.maxCols = 30; }
    getName() { return this.nombre; }
    getSheetId() { return this.id; }
    // Última fila con algún dato, como en Sheets (el formato solo no cuenta).
    getLastRow() { for (let r = this.datos.length; r > 0; r--) if ((this.datos[r - 1] || []).some(v => v !== '' && v != null)) return r; return 0; }
    getLastColumn() { let m = 0; this.datos.forEach(f => { for (let c = f.length; c > 0; c--) if (f[c - 1] !== '' && f[c - 1] != null) { m = Math.max(m, c); break; } }); return m; }
    getMaxRows() { return this.maxFilas; }
    getMaxColumns() { return this.maxCols; }
    insertRowsAfter(_, n) { this.maxFilas += n; }
    insertColumnsAfter(_, n) { this.maxCols += n; }
    setFrozenRows() {}
    // leer y escribir trabajan con una celda. Las filas y columnas empiezan en 1, como en Sheets.
    leer(r, c) { const v = (this.datos[r - 1] || [])[c - 1]; return v === undefined ? '' : v; }
    escribir(r, c, v) {
      while (this.datos.length < r) this.datos.push([]);
      const f = this.datos[r - 1]; while (f.length < c) f.push('');
      f[c - 1] = this.convertir(r, c, v);
    }
    // Imita lo que hace Sheets al recibir un texto:
    //   - Si empieza con apóstrofo (') se guarda tal cual, como texto (así funciona protegerTexto_).
    //   - Si parece «número:dos dígitos» (406281885:10) y la celda no es de texto, lo convierte en duración.
    // Esta segunda regla es la que provocó el hallazgo del identificador de origen.
    convertir(r, c, v) {
      if (typeof v !== 'string') return v;
      if (v.startsWith("'")) return v.slice(1);                      // apóstrofo = texto literal
      const texto = this.formato[r + ',' + c] === '@';
      const m = v.match(/^(\d+):(\d{2})$/);
      if (m && (!texto || (convertirSiempre && c === 15))) { this.formato[r + ',' + c] = '[h]:mm:ss'; return { duracion: true, h: Number(m[1]), m: Number(m[2]) }; }
      return v;
    }
    // valor = lo que devuelve getValues(): una duración se entrega como fecha, igual que en Apps Script.
    valor(r, c) { const v = this.leer(r, c); return v && v.duracion ? new FDate(Date.UTC(1899, 11, 30) + (v.h * 60 + v.m) * 60000) : v; }
    // mostrar = lo que devuelve getDisplayValues(): el texto que la persona ve en la celda.
    // Una duración se ve como «406281885:10:00», tal como apareció en la hoja real.
    mostrar(r, c) {
      const v = this.leer(r, c);
      if (v && v.duracion) return v.h + ':' + pad(v.m) + ':00';
      if (v instanceof Date && this.formato[r + ',' + c] === '[h]:mm:ss') { const min = Math.round((v.getTime() - Date.UTC(1899, 11, 30)) / 60000); return Math.floor(min / 60) + ':' + pad(min % 60) + ':00'; }
      if (v instanceof Date) return fmtFecha(v, this.formato[r + ',' + c] === 'dd/mm/yyyy' ? 'dd/MM/yyyy' : 'dd/MM/yyyy HH:mm:ss');
      return String(v);
    }
    getRange(r, c, nf = 1, nc = 1) { return new Rango(this, r, c, nf, nc); }
    // appendRow agrega la fila debajo de la última fila con datos, como en Sheets.
    appendRow(valores) { const r = this.getLastRow() + 1; valores.forEach((v, i) => this.escribir(r, i + 1, v)); }
  }
  // RANGO: imita un rango de celdas (getRange). Tiene los métodos que Codigo.gs usa:
  // getValues, getDisplayValues, setValue(s), setNumberFormat, etc. Los de estilo no hacen nada.
  class Rango {
    constructor(h, r, c, nf, nc) { Object.assign(this, { h, r, c, nf, nc }); }
    celdas(fn) { const out = []; for (let i = 0; i < this.nf; i++) { const f = []; for (let j = 0; j < this.nc; j++) f.push(fn(this.r + i, this.c + j)); out.push(f); } return out; }
    getValues() { return this.celdas((r, c) => this.h.valor(r, c)); }
    getDisplayValues() { return this.celdas((r, c) => this.h.mostrar(r, c)); }
    getValue() { return this.getValues()[0][0]; }
    setValue(v) { this.h.escribir(this.r, this.c, v); return this; }
    setValues(vs) { vs.forEach((f, i) => f.forEach((v, j) => this.h.escribir(this.r + i, this.c + j, v))); return this; }
    setNumberFormat(fm) { this.celdas((r, c) => { this.h.formato[r + ',' + c] = fm; }); return this; }
    setFontWeight() { return this; } setBackground() { return this; } setFontColor() { return this; }
    getRow() { return this.r; } getSheet() { return this.h; }
  }
  // El libro de cálculo simulado. Las hojas reciben un id numérico (406281885, 406281886…) como en Sheets.
  const libro = { id: 'LIBRO-PRUEBA', hojas: {}, n: 406281885 };
  const ss = {
    getId: () => libro.id,
    getSpreadsheetTimeZone: () => 'America/Mexico_City',
    getSheetByName: n => libro.hojas[n] || null,
    insertSheet: n => (libro.hojas[n] = new Hoja(n, libro.n++)),
  };

  // ---------- Servicios ----------
  // PROPERTIESSERVICE: guarda los marcadores CAD_SOL y CAD_RESP (última fila procesada).
  // fallarPropiedad permite simular que el script se interrumpe justo al guardar el avance (P09 y P10).
  const props = {}; let fallarPropiedad = null;
  const PropertiesService = { getScriptProperties: () => ({
    getProperty: k => (k in props ? props[k] : null),
    setProperty: (k, v) => { if (fallarPropiedad === k) { fallarPropiedad = null; throw new Error('Interrupción simulada'); } props[k] = String(v); },
    setProperties: o => Object.entries(o).forEach(([k, v]) => { props[k] = String(v); }),
  }) };
  // MAILAPP: en lugar de enviar, guarda cada correo en «correos» para que la prueba lo revise.
  // fallosCorreo = cuántos envíos seguidos deben fallar (simula una caída de Gmail; P07, P08 y P14).
  const correos = []; let fallosCorreo = 0;
  const MailApp = {
    getRemainingDailyQuota: () => 100,
    sendEmail: o => { if (fallosCorreo > 0) { fallosCorreo--; throw new Error('Fallo de correo simulado'); } correos.push({ ...o, hora: new FDate(ahoraMs) }); },
  };
  // UTILITIES: UUID, SHA-256 (con bytes con signo, igual que Apps Script) y formato/lectura de fechas.
  const Utilities = {
    getUuid: () => crypto.randomUUID(),
    DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' },
    computeDigest: (_a, s) => [...crypto.createHash('sha256').update(s, 'utf8').digest()].map(b => (b > 127 ? b - 256 : b)),
    formatDate: (d, _tz, patron) => fmtFecha(d, patron),
    parseDate: (texto) => { const m = texto.match(/^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})$/); return new FDate(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]); },
  };
  // FORMAPP: el formulario Confirmar cita con sus tres preguntas obligatorias y el enlace prellenado.
  // El enlace lleva el folio y la credencial, como el que recibe el paciente por correo.
  const pregunta = (titulo, tipo) => ({
    getTitle: () => titulo,
    asTextItem: () => ({ isRequired: () => true, createResponse: v => ({ titulo, v }) }),
    asMultipleChoiceItem: () => ({ isRequired: () => true, getChoices: () => [{ getValue: () => 'Sí, confirmo' }, { getValue: () => 'No' }] }),
  });
  const formulario = {
    getDestinationId: () => libro.id,
    getItems: () => [pregunta('Folio'), pregunta('Credencial de confirmación'), pregunta('¿Asistirá a la cita?')],
    createResponse: () => { const r = []; const b = { withItemResponse: x => { r.push(x); return b; }, toPrefilledUrl: () => 'https://docs.google.com/forms/d/e/PRUEBA/viewform?' + r.map(x => encodeURIComponent(x.titulo) + '=' + encodeURIComponent(x.v)).join('&') }; return b; },
  };
  // SANDBOX: los nombres de los servicios de Google y su versión simulada.
  // Date también se reemplaza por FDate para que el código use el reloj controlado.
  const sandbox = {
    Date: FDate,
    SpreadsheetApp: { getActive: () => ss, getActiveSpreadsheet: () => ss, openById: () => ss, flush: () => {} },
    PropertiesService, MailApp, Utilities,
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    FormApp: { openByUrl: () => formulario },
    Session: { getScriptTimeZone: () => 'America/Mexico_City' },
    ScriptApp: { getProjectTriggers: () => [], deleteTrigger() {}, newTrigger: () => { const t = { forSpreadsheet: () => t, onFormSubmit: () => t, timeBased: () => t, everyMinutes: () => t, create: () => t }; return t; } },
    console: { log() {}, error() {} },
  };
  // Se lee Codigo.gs SIN modificarlo y se ejecuta con new Function: cada nombre del sandbox se pasa
  // como parámetro, así dentro del código «SpreadsheetApp» o «MailApp» son las versiones simuladas.
  // Al final se devuelven las funciones públicas que la prueba necesita llamar.
  const codigo = fs.readFileSync(rutaCodigo, 'utf8');
  const nombres = ['prepararEntorno', 'configurar', 'alEnviarFormulario', 'revisarPlazos'];
  if (/function migrarOrigenes\(/.test(codigo)) nombres.push('migrarOrigenes');
  const api = new Function(...Object.keys(sandbox), codigo + '\nreturn {' + nombres.join(',') + '};')(...Object.values(sandbox));

  // ---------- Hojas iniciales ----------
  // HOJAS INICIALES: las dos hojas de respuestas con los títulos exactos de las preguntas
  // y la hoja Configuración con los valores del consultorio (24 h, 2 h, 14–16, cierre 20:00, etc.).
  const sol = ss.insertSheet('Respuestas de formulario 1');
  sol.appendRow(['Marca temporal', 'Nombre completo', 'Teléfono', 'Correo electrónico', 'Motivo de la consulta', 'Fecha de la cita', 'Hora de la cita']);
  const resp = ss.insertSheet('Respuestas de formulario 2');
  resp.appendRow(['Marca temporal', 'Folio', 'Credencial de confirmación', '¿Asistirá a la cita?']);
  const conf = ss.insertSheet('Configuración');
  [['Opción', 'Valor'], ['nombre_consultorio', 'Consultorio Dental Sonrisa Clara'], ['correo_consultorio', 'consultorio@prueba.mx'],
   ['dias_atencion', '1,2,3,4,5,6'], ['hora_apertura', 8], ['inicio_descanso', 14], ['fin_descanso', 16], ['hora_cierre', 20],
   ['horas_recordatorio', 24], ['horas_para_confirmar', 2], ['hora_reporte', 20], ['url_formulario_confirmar', 'https://docs.google.com/forms/d/PRUEBA/edit']]
    .forEach(f => conf.appendRow(f));
  // Se instala igual que en la nube: primero prepararEntorno() y después configurar().
  api.prepararEntorno();
  api.configurar();

  // ---------- Ayudas para las pruebas ----------
  // AYUDAS PARA LAS PRUEBAS. fecha convierte «dd/mm/aaaa hh:mm» a milisegundos.
  const fecha = (texto) => { const m = texto.match(/^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2})$/); return new FDate(+m[3], +m[2] - 1, +m[1], +m[4], +m[5]).getTime(); };
  const t = {
    api, correos, props, libro,
    hoja: n => libro.hojas[n],
    // poner fija el reloj en una fecha y hora; avanzar lo mueve N minutos.
    poner: texto => { ahoraMs = fecha(texto); },
    avanzar: min => { ahoraMs += min * 60000; },
    ahora: () => new FDate(ahoraMs),
    // Interruptores de fallos: correo, interrupción del marcador y conversión de origen.
    fallarCorreo: n => { fallosCorreo = n; },
    interrumpirCursor: llave => { fallarPropiedad = llave; },
    convertirSiempre: v => { convertirSiempre = v; },
    // Cambia un valor de la hoja Configuración, como lo haría el cliente (P12).
    configurar: (k, v) => { const h = libro.hojas['Configuración']; for (let r = 2; r <= h.getLastRow(); r++) if (h.leer(r, 1) === k) h.escribir(r, 2, v); },
    // pedir simula que un paciente envía Pedir cita: agrega la fila a «Respuestas de formulario 1»
    // y dispara alEnviarFormulario, igual que el activador real.
    pedir: ({ nombre = 'Paciente Prueba', tel = '4881234567', correo = 'paciente@prueba.mx', motivo = 'Limpieza', dia, hora }) => {
      const [d, m, a] = dia.split('/').map(Number);
      sol.appendRow([new FDate(ahoraMs), nombre, tel, correo, motivo, new FDate(a, m - 1, d), hora + ':00']);
      api.alEnviarFormulario({ range: sol.getRange(sol.getLastRow(), 1) });
    },
    // responder simula el formulario Confirmar cita. «marca» permite fijar la hora de envío (P04).
    responder: (folio, credencial, decision, marca) => {
      resp.appendRow([marca ? new FDate(fecha(marca)) : new FDate(ahoraMs), folio, credencial, decision]);
      api.alEnviarFormulario({ range: resp.getRange(resp.getLastRow(), 1) });
    },
    // revisar = una ejecución del activador de cada 15 minutos.
    revisar: () => api.revisarPlazos(),
    // citas, bitacora y avisos leen las hojas para que la prueba compare lo obtenido con lo esperado.
    citas: () => { const h = libro.hojas.Citas; const out = []; for (let r = 2; r <= h.getLastRow(); r++) { const o = { fila: r }; ['Folio', 'Recibida', 'Nombre', 'Correo', 'Teléfono', 'Motivo', 'Fecha', 'Hora', 'Estado', 'Lugar en espera', 'Recordatorio enviado', 'Oferta enviada', 'Confirmada el', 'Notas', 'Origen solicitud', 'Vence', 'Hash credencial', 'Intentos acción', 'Último intento', 'Resultado correo'].forEach((k, i) => { o[k] = h.valor(r, i + 1); o[k + '#'] = h.mostrar(r, i + 1); }); out.push(o); } return out; },
    bitacora: () => { const h = libro.hojas['Bitácora']; const out = []; for (let r = 2; r <= h.getLastRow(); r++) out.push({ accion: h.leer(r, 3), resultado: h.leer(r, 4), detalle: h.leer(r, 5), folio: h.leer(r, 2) }); return out; },
    avisos: () => { const h = libro.hojas.Notificaciones; const out = []; for (let r = 2; r <= h.getLastRow(); r++) out.push({ clave: h.leer(r, 1), folio: h.leer(r, 2), tipo: h.leer(r, 3), estado: h.leer(r, 5), intentos: h.leer(r, 6) }); return out; },
    // credencial saca del último correo de recordatorio u oferta la credencial que viene en el enlace,
    // como cuando el paciente abre el enlace del correo.
    credencial: folio => { const c = [...correos].reverse().find(x => x.subject.endsWith(folio) && /Credencial/.test(x.body)); if (!c) return null; const m = c.body.match(/Credencial%20de%20confirmaci%C3%B3n=([^&\s]+)/); return m ? decodeURIComponent(m[1]) : null; },
  };
  return t;
}
// Se exporta crearEntorno para que ejecutar.js lo use.
module.exports = { crearEntorno };
