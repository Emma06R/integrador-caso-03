// Entorno simulado de Google Apps Script para probar Codigo.gs sin tocar la hoja real.
// Simula Sheets (incluida la conversión automática de "123:45" a duración), Forms, MailApp,
// PropertiesService, LockService y Utilities, con un reloj controlado por la prueba.
// Ejecutar con: TZ=America/Mexico_City node pruebas/ejecutar.js
'use strict';
const fs = require('fs');
const crypto = require('crypto');

function crearEntorno(rutaCodigo, opciones = {}) {
  let ahoraMs = opciones.inicio;
  class FDate extends Date {
    constructor(...a) { if (a.length === 0) super(ahoraMs); else super(...a); }
    static now() { return ahoraMs; }
  }
  const pad = (n, k = 2) => String(n).padStart(k, '0');
  const fmtFecha = (d, patron) => patron
    .replace('yyyy', d.getFullYear()).replace('MM', pad(d.getMonth() + 1)).replace('dd', pad(d.getDate()))
    .replace('HH', pad(d.getHours())).replace('mm', pad(d.getMinutes())).replace('ss', pad(d.getSeconds()));

  // ---------- Hojas de cálculo ----------
  let convertirSiempre = false; // simula la conversión observada en O10/O11 aunque la celda tenga formato de texto
  class Hoja {
    constructor(nombre, id) { this.nombre = nombre; this.id = id; this.datos = []; this.formato = {}; this.maxFilas = 1000; this.maxCols = 30; }
    getName() { return this.nombre; }
    getSheetId() { return this.id; }
    getLastRow() { for (let r = this.datos.length; r > 0; r--) if ((this.datos[r - 1] || []).some(v => v !== '' && v != null)) return r; return 0; }
    getLastColumn() { let m = 0; this.datos.forEach(f => { for (let c = f.length; c > 0; c--) if (f[c - 1] !== '' && f[c - 1] != null) { m = Math.max(m, c); break; } }); return m; }
    getMaxRows() { return this.maxFilas; }
    getMaxColumns() { return this.maxCols; }
    insertRowsAfter(_, n) { this.maxFilas += n; }
    insertColumnsAfter(_, n) { this.maxCols += n; }
    setFrozenRows() {}
    leer(r, c) { const v = (this.datos[r - 1] || [])[c - 1]; return v === undefined ? '' : v; }
    escribir(r, c, v) {
      while (this.datos.length < r) this.datos.push([]);
      const f = this.datos[r - 1]; while (f.length < c) f.push('');
      f[c - 1] = this.convertir(r, c, v);
    }
    convertir(r, c, v) {
      if (typeof v !== 'string') return v;
      if (v.startsWith("'")) return v.slice(1);                      // apóstrofo = texto literal
      const texto = this.formato[r + ',' + c] === '@';
      const m = v.match(/^(\d+):(\d{2})$/);
      if (m && (!texto || (convertirSiempre && c === 15))) { this.formato[r + ',' + c] = '[h]:mm:ss'; return { duracion: true, h: Number(m[1]), m: Number(m[2]) }; }
      return v;
    }
    valor(r, c) { const v = this.leer(r, c); return v && v.duracion ? new FDate(Date.UTC(1899, 11, 30) + (v.h * 60 + v.m) * 60000) : v; }
    mostrar(r, c) {
      const v = this.leer(r, c);
      if (v && v.duracion) return v.h + ':' + pad(v.m) + ':00';
      if (v instanceof Date && this.formato[r + ',' + c] === '[h]:mm:ss') { const min = Math.round((v.getTime() - Date.UTC(1899, 11, 30)) / 60000); return Math.floor(min / 60) + ':' + pad(min % 60) + ':00'; }
      if (v instanceof Date) return fmtFecha(v, this.formato[r + ',' + c] === 'dd/mm/yyyy' ? 'dd/MM/yyyy' : 'dd/MM/yyyy HH:mm:ss');
      return String(v);
    }
    getRange(r, c, nf = 1, nc = 1) { return new Rango(this, r, c, nf, nc); }
    appendRow(valores) { const r = this.getLastRow() + 1; valores.forEach((v, i) => this.escribir(r, i + 1, v)); }
  }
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
  const libro = { id: 'LIBRO-PRUEBA', hojas: {}, n: 406281885 };
  const ss = {
    getId: () => libro.id,
    getSpreadsheetTimeZone: () => 'America/Mexico_City',
    getSheetByName: n => libro.hojas[n] || null,
    insertSheet: n => (libro.hojas[n] = new Hoja(n, libro.n++)),
  };

  // ---------- Servicios ----------
  const props = {}; let fallarPropiedad = null;
  const PropertiesService = { getScriptProperties: () => ({
    getProperty: k => (k in props ? props[k] : null),
    setProperty: (k, v) => { if (fallarPropiedad === k) { fallarPropiedad = null; throw new Error('Interrupción simulada'); } props[k] = String(v); },
    setProperties: o => Object.entries(o).forEach(([k, v]) => { props[k] = String(v); }),
  }) };
  const correos = []; let fallosCorreo = 0;
  const MailApp = {
    getRemainingDailyQuota: () => 100,
    sendEmail: o => { if (fallosCorreo > 0) { fallosCorreo--; throw new Error('Fallo de correo simulado'); } correos.push({ ...o, hora: new FDate(ahoraMs) }); },
  };
  const Utilities = {
    getUuid: () => crypto.randomUUID(),
    DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' },
    computeDigest: (_a, s) => [...crypto.createHash('sha256').update(s, 'utf8').digest()].map(b => (b > 127 ? b - 256 : b)),
    formatDate: (d, _tz, patron) => fmtFecha(d, patron),
    parseDate: (texto) => { const m = texto.match(/^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})$/); return new FDate(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]); },
  };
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
  const codigo = fs.readFileSync(rutaCodigo, 'utf8');
  const nombres = ['prepararEntorno', 'configurar', 'alEnviarFormulario', 'revisarPlazos'];
  if (/function migrarOrigenes\(/.test(codigo)) nombres.push('migrarOrigenes');
  const api = new Function(...Object.keys(sandbox), codigo + '\nreturn {' + nombres.join(',') + '};')(...Object.values(sandbox));

  // ---------- Hojas iniciales ----------
  const sol = ss.insertSheet('Respuestas de formulario 1');
  sol.appendRow(['Marca temporal', 'Nombre completo', 'Teléfono', 'Correo electrónico', 'Motivo de la consulta', 'Fecha de la cita', 'Hora de la cita']);
  const resp = ss.insertSheet('Respuestas de formulario 2');
  resp.appendRow(['Marca temporal', 'Folio', 'Credencial de confirmación', '¿Asistirá a la cita?']);
  const conf = ss.insertSheet('Configuración');
  [['Opción', 'Valor'], ['nombre_consultorio', 'Consultorio Dental Sonrisa Clara'], ['correo_consultorio', 'consultorio@prueba.mx'],
   ['dias_atencion', '1,2,3,4,5,6'], ['hora_apertura', 8], ['inicio_descanso', 14], ['fin_descanso', 16], ['hora_cierre', 20],
   ['horas_recordatorio', 24], ['horas_para_confirmar', 2], ['hora_reporte', 20], ['url_formulario_confirmar', 'https://docs.google.com/forms/d/PRUEBA/edit']]
    .forEach(f => conf.appendRow(f));
  api.prepararEntorno();
  api.configurar();

  // ---------- Ayudas para las pruebas ----------
  const fecha = (texto) => { const m = texto.match(/^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2})$/); return new FDate(+m[3], +m[2] - 1, +m[1], +m[4], +m[5]).getTime(); };
  const t = {
    api, correos, props, libro,
    hoja: n => libro.hojas[n],
    poner: texto => { ahoraMs = fecha(texto); },
    avanzar: min => { ahoraMs += min * 60000; },
    ahora: () => new FDate(ahoraMs),
    fallarCorreo: n => { fallosCorreo = n; },
    interrumpirCursor: llave => { fallarPropiedad = llave; },
    convertirSiempre: v => { convertirSiempre = v; },
    configurar: (k, v) => { const h = libro.hojas['Configuración']; for (let r = 2; r <= h.getLastRow(); r++) if (h.leer(r, 1) === k) h.escribir(r, 2, v); },
    pedir: ({ nombre = 'Paciente Prueba', tel = '4881234567', correo = 'paciente@prueba.mx', motivo = 'Limpieza', dia, hora }) => {
      const [d, m, a] = dia.split('/').map(Number);
      sol.appendRow([new FDate(ahoraMs), nombre, tel, correo, motivo, new FDate(a, m - 1, d), hora + ':00']);
      api.alEnviarFormulario({ range: sol.getRange(sol.getLastRow(), 1) });
    },
    responder: (folio, credencial, decision, marca) => {
      resp.appendRow([marca ? new FDate(fecha(marca)) : new FDate(ahoraMs), folio, credencial, decision]);
      api.alEnviarFormulario({ range: resp.getRange(resp.getLastRow(), 1) });
    },
    revisar: () => api.revisarPlazos(),
    citas: () => { const h = libro.hojas.Citas; const out = []; for (let r = 2; r <= h.getLastRow(); r++) { const o = { fila: r }; ['Folio', 'Recibida', 'Nombre', 'Correo', 'Teléfono', 'Motivo', 'Fecha', 'Hora', 'Estado', 'Lugar en espera', 'Recordatorio enviado', 'Oferta enviada', 'Confirmada el', 'Notas', 'Origen solicitud', 'Vence', 'Hash credencial', 'Intentos acción', 'Último intento', 'Resultado correo'].forEach((k, i) => { o[k] = h.valor(r, i + 1); o[k + '#'] = h.mostrar(r, i + 1); }); out.push(o); } return out; },
    bitacora: () => { const h = libro.hojas['Bitácora']; const out = []; for (let r = 2; r <= h.getLastRow(); r++) out.push({ accion: h.leer(r, 3), resultado: h.leer(r, 4), detalle: h.leer(r, 5), folio: h.leer(r, 2) }); return out; },
    avisos: () => { const h = libro.hojas.Notificaciones; const out = []; for (let r = 2; r <= h.getLastRow(); r++) out.push({ clave: h.leer(r, 1), folio: h.leer(r, 2), tipo: h.leer(r, 3), estado: h.leer(r, 5), intentos: h.leer(r, 6) }); return out; },
    credencial: folio => { const c = [...correos].reverse().find(x => x.subject.endsWith(folio) && /Credencial/.test(x.body)); if (!c) return null; const m = c.body.match(/Credencial%20de%20confirmaci%C3%B3n=([^&\s]+)/); return m ? decodeURIComponent(m[1]) : null; },
  };
  return t;
}
module.exports = { crearEntorno };
