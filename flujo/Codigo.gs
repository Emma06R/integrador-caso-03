/**
 * CADENCIA · Citas del Consultorio Dental Sonrisa Clara (datos inventados)
 * Integrador · Caso 03 · Google Apps Script (runtime V8)
 * -------------------------------------------------------------------------
 * El flujo corre solo, en la nube:
 *  1. alEnviarFormulario: el paciente envía «Pedir cita» → se valida y queda
 *     Agendada, En espera, Rechazada o Con error, y se le avisa por correo.   (RF1–RF4, RNF2)
 *  2. revisarPlazos (cada 15 min): manda el recordatorio 24 h antes; si en 2 h
 *     no confirma, libera el horario y se lo ofrece al primero de la espera.   (RF5, RF7)
 *  3. alEnviarFormulario: el paciente envía «Confirmar cita» con su folio
 *     → la cita queda Confirmada (o se libera si dice que no podrá ir).       (RF6)
 *  4. reporteDiario (20:00): el consultorio recibe la agenda del día siguiente. (RF8)
 * Las reglas del consultorio están en la hoja «Configuración», no en el código. (RNF3)
 */

const HOJA_CITAS = 'Citas';
const HOJA_CONFIG = 'Configuración';
const COLUMNAS = ['Folio', 'Recibida', 'Nombre', 'Correo', 'Teléfono', 'Motivo', 'Fecha', 'Hora',
                  'Estado', 'Lugar en espera', 'Recordatorio enviado', 'Oferta enviada', 'Confirmada el', 'Notas'];
const OCUPAN_HORARIO = ['Agendada', 'Recordada', 'Confirmada', 'Ofrecida'];   // estados que ocupan el horario
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];


// ===== 1. Configuración inicial (se ejecuta una vez) =====
function configurar() {
  const ss = SpreadsheetApp.getActive();
  if (!ss.getSheetByName(HOJA_CITAS)) {
    const h = ss.insertSheet(HOJA_CITAS);
    h.appendRow(COLUMNAS);
    h.getRange(1, 1, 1, COLUMNAS.length).setFontWeight('bold').setBackground('#49284F').setFontColor('#FFFFFF');
    h.setFrozenRows(1);
  }
  if (!ss.getSheetByName(HOJA_CONFIG)) {
    const c = ss.insertSheet(HOJA_CONFIG);
    c.getRange(1, 1, 12, 3).setValues([
      ['Opción', 'Valor', 'Para qué sirve'],
      ['nombre_consultorio', 'Consultorio Dental Sonrisa Clara', 'Aparece en los correos'],
      ['correo_consultorio', Session.getEffectiveUser().getEmail(), 'Recibe el reporte diario'],
      ['dias_atencion', '1,2,3,4,5,6', 'Días con citas: 0 = domingo, 1 = lunes … 6 = sábado'],
      ['hora_apertura', 8, 'Primera cita del día'],
      ['inicio_descanso', 14, 'Desde esta hora no hay citas…'],
      ['fin_descanso', 16, '…hasta esta hora'],
      ['hora_cierre', 20, 'La última cita empieza una hora antes'],
      ['horas_recordatorio', 24, 'Horas antes de la cita en que se manda el recordatorio'],
      ['horas_para_confirmar', 2, 'Horas que tiene el paciente para confirmar o aceptar una oferta'],
      ['hora_reporte', 20, 'Hora del reporte diario al consultorio'],
      ['url_formulario_confirmar', '', 'Pega aquí la URL de EDICIÓN del formulario «Confirmar cita»']
    ]);
    c.getRange('A1:C1').setFontWeight('bold').setBackground('#49284F').setFontColor('#FFFFFF');
    c.autoResizeColumns(1, 3);
  }
  // Activadores: al enviar cualquier formulario vinculado, cada 15 min y una vez al día
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('alEnviarFormulario').forSpreadsheet(ss).onFormSubmit().create();
  ScriptApp.newTrigger('revisarPlazos').timeBased().everyMinutes(15).create();
  ScriptApp.newTrigger('reporteDiario').timeBased().everyDays(1).atHour(Number(leerConfig_().hora_reporte)).create();
  console.log('Listo: hojas y activadores creados.');
}


// ===== 2. Disparador: llega una respuesta de cualquiera de los dos formularios =====
function alEnviarFormulario(e) {
  const candado = LockService.getScriptLock();
  candado.waitLock(30000);                       // evita que dos procesos escriban la hoja a la vez
  try {
    const hoja = e.range.getSheet();
    const enc = hoja.getRange(1, 1, 1, hoja.getLastColumn()).getValues()[0].map(String);
    const fila = hoja.getRange(e.range.getRow(), 1, 1, hoja.getLastColumn()).getValues()[0];
    const dato = palabra => { const i = enc.findIndex(t => sinAcentos_(t).includes(palabra)); return i < 0 ? '' : fila[i]; };
    if (enc.some(t => sinAcentos_(t).includes('FOLIO'))) {
      // La respuesta es la pregunta que no es la marca temporal ni el folio (se llame como se llame).
      const respuesta = fila.find((v, i) => i > 0 && !sinAcentos_(enc[i]).includes('FOLIO') && String(v).trim() !== '');
      procesarConfirmacion_(String(dato('FOLIO')).trim().toUpperCase(), String(respuesta || ''));
    } else {
      procesarSolicitud_({ recibida: fila[0], nombre: dato('NOMBRE'), correo: dato('CORREO'), telefono: dato('TELEFONO'),
                           motivo: dato('MOTIVO'), fecha: dato('FECHA'), hora: dato('HORA') });
    }
  } finally {
    candado.releaseLock();
  }
}


// ===== 3. Solicitud de cita: validar, registrar y avisar =====
function procesarSolicitud_(s) {
  const cfg = leerConfig_();
  const citas = hojaCitas_();
  const folio = 'C-' + String(citas.getLastRow()).padStart(4, '0');
  const inicio = juntarFechaHora_(s.fecha, s.hora);
  const correoOk = /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(String(s.correo).trim());

  let estado, nota = '', lugar = '';
  const error = revisarDatos_(s, inicio, correoOk);                    // RNF2
  const fuera = error ? '' : revisarRestriccion_(inicio, cfg);         // RF2
  if (error) { estado = 'Con error'; nota = error; }
  else if (fuera) { estado = 'Rechazada'; nota = fuera; }
  else if (horarioOcupado_(inicio)) {                                  // RF3
    estado = 'En espera';
    lugar = buscarCitas_(r => r.estado === 'En espera' && mismoHorario_(r.inicio, inicio)).length + 1;
  } else { estado = 'Agendada'; }

  citas.appendRow([folio, s.recibida || new Date(), s.nombre, String(s.correo).trim(), s.telefono, s.motivo,
                   inicio || s.fecha, inicio ? Utilities.formatDate(inicio, zona_(), 'HH:mm') : s.hora,
                   estado, lugar, '', '', '', nota]);
  const fila = citas.getLastRow();
  citas.getRange(fila, 7).setNumberFormat('dd/mm/yyyy');
  if (!correoOk) return;

  const cuando = inicio ? fechaTexto_(inicio) : '';
  const textos = {
    'Agendada':  ['Tu cita quedó registrada · ' + folio,
                  `Tu cita es el <b>${cuando}</b>. Un día antes te enviaremos un recordatorio para que la confirmes.`],   // RF4
    'En espera': ['Estás en lista de espera · ' + folio,
                  `El horario del <b>${cuando}</b> ya está ocupado. Quedaste en el <b>lugar ${lugar}</b> de la lista de espera; si se libera, te lo ofreceremos por correo.`],
    'Rechazada': ['No pudimos agendar tu cita · ' + folio, `${nota} Por favor, elige otro horario en el formulario.`],
    'Con error': ['Revisa tu solicitud de cita · ' + folio, `${nota} Por favor, envía el formulario otra vez.`]
  };
  avisar_(citas, fila, s.correo, textos[estado][0], s.nombre, textos[estado][1], folio, null);
}

function revisarDatos_(s, inicio, correoOk) {
  if (!String(s.nombre).trim()) return 'Falta tu nombre.';
  if (!correoOk) return 'El correo no es válido.';
  if (!inicio) return 'Falta la fecha o la hora de la cita.';
  if (inicio <= new Date()) return 'La fecha y hora que elegiste ya pasaron.';
  return '';
}

/** Restricción del caso: ni domingo, ni de 14:00 a 16:00, ni fuera del horario. Devuelve el motivo o ''. */
function revisarRestriccion_(inicio, cfg) {
  const dia = inicio.getDay(), h = inicio.getHours() + inicio.getMinutes() / 60;
  const dias = String(cfg.dias_atencion).split(',').map(Number);
  if (dia === 0) return 'El consultorio no da citas en domingo.';
  if (!dias.includes(dia)) return `El consultorio no da citas los ${DIAS[dia]}.`;
  if (h >= cfg.inicio_descanso && h < cfg.fin_descanso)
    return `No hay citas de ${cfg.inicio_descanso}:00 a ${cfg.fin_descanso}:00.`;
  if (h < cfg.hora_apertura || h > cfg.hora_cierre - 1)
    return `El horario de citas es de ${cfg.hora_apertura}:00 a ${cfg.hora_cierre}:00 (la última empieza a las ${cfg.hora_cierre - 1}:00).`;
  if (inicio.getMinutes() !== 0) return 'Las citas empiezan en hora cerrada (por ejemplo, 9:00 o 10:00).';
  return '';
}


// ===== 4. Cada 15 minutos: recordatorios, liberaciones y ofertas =====
function revisarPlazos() {
  const candado = LockService.getScriptLock();
  candado.waitLock(30000);
  try {
    const cfg = leerConfig_(), ahora = new Date(), hora = 36e5;
    buscarCitas_(() => true).forEach(r => {
      if (!(r.inicio > ahora)) return;                                         // citas pasadas: nada que hacer
      if (r.estado === 'Agendada' && r.inicio - ahora <= cfg.horas_recordatorio * hora) {                  // RF5
        cambiar_(r, { 'Estado': 'Recordada', 'Recordatorio enviado': ahora });
        avisar_(r.hoja, r.fila, r.correo, 'Confirma tu cita · ' + r.folio, r.nombre,
                `Te recordamos tu cita del <b>${fechaTexto_(r.inicio)}</b>. Tienes <b>${cfg.horas_para_confirmar} horas</b> para confirmarla; si no, el horario se liberará.`,
                r.folio, 'Confirmar mi cita');
      } else if (r.estado === 'Recordada' && ahora - r.recordatorio >= cfg.horas_para_confirmar * hora) {   // RF7
        cambiar_(r, { 'Estado': 'Liberada', 'Notas': 'No confirmó a tiempo.' });
        ofrecerHorario_(r.inicio, cfg);
      } else if (r.estado === 'Ofrecida' && ahora - r.oferta >= cfg.horas_para_confirmar * hora) {
        cambiar_(r, { 'Estado': 'Sin respuesta' });
        ofrecerHorario_(r.inicio, cfg);
      }
    });
  } finally {
    candado.releaseLock();
  }
}

/** Ofrece un horario libre al primero de la lista de espera de ese horario (si hay). */
function ofrecerHorario_(inicio, cfg) {
  const espera = buscarCitas_(r => r.estado === 'En espera' && mismoHorario_(r.inicio, inicio))
                 .sort((a, b) => Number(a.lugar) - Number(b.lugar));
  if (!espera.length) return;
  const r = espera[0];
  cambiar_(r, { 'Estado': 'Ofrecida', 'Oferta enviada': new Date() });
  avisar_(r.hoja, r.fila, r.correo, '¡Se liberó tu horario! · ' + r.folio, r.nombre,
          `Se liberó el horario del <b>${fechaTexto_(r.inicio)}</b> que esperabas. Tienes <b>${cfg.horas_para_confirmar} horas</b> para aceptarlo; si no, pasará a la siguiente persona.`,
          r.folio, 'Aceptar el horario');
}


// ===== 5. El paciente responde con su folio =====
function procesarConfirmacion_(folio, respuesta) {
  const r = buscarCitas_(x => x.folio === folio)[0];
  if (!r) return console.log('Folio no encontrado: ' + folio);
  const dijoSi = sinAcentos_(respuesta).startsWith('SI');
  if (['Recordada', 'Agendada', 'Ofrecida'].includes(r.estado)) {
    if (dijoSi) {                                                                                         // RF6
      cambiar_(r, { 'Estado': 'Confirmada', 'Confirmada el': new Date() });
      avisar_(r.hoja, r.fila, r.correo, 'Cita confirmada · ' + folio, r.nombre,
              `¡Gracias! Tu cita del <b>${fechaTexto_(r.inicio)}</b> está confirmada.`, folio, null);
    } else {
      cambiar_(r, { 'Estado': 'Cancelada', 'Notas': 'El paciente avisó que no podrá asistir.' });
      ofrecerHorario_(r.inicio, leerConfig_());
    }
  } else if (r.estado === 'Liberada' || r.estado === 'Sin respuesta') {
    avisar_(r.hoja, r.fila, r.correo, 'Tu horario ya se liberó · ' + folio, r.nombre,
            'El plazo para confirmar terminó y el horario se asignó a otra persona. Puedes pedir una nueva cita en el formulario.', folio, null);
  }
}


// ===== 6. Reporte diario para el consultorio (RF8) =====
function reporteDiario() {
  const cfg = leerConfig_();
  const manana = new Date(); manana.setDate(manana.getDate() + 1);
  const dia = Utilities.formatDate(manana, zona_(), 'yyyy-MM-dd');
  const citas = buscarCitas_(r => r.inicio && Utilities.formatDate(r.inicio, zona_(), 'yyyy-MM-dd') === dia)
                .sort((a, b) => a.inicio - b.inicio);
  const cuenta = e => citas.filter(r => r.estado === e).length;
  const filas = citas.map(r => `<tr><td>${Utilities.formatDate(r.inicio, zona_(), 'HH:mm')}</td><td>${r.nombre}</td><td>${r.estado}</td><td>${r.folio}</td></tr>`).join('');
  const html = `<p>Agenda del <b>${fechaTexto_(manana).split(' a las')[0]}</b>: ` +
               `${cuenta('Confirmada')} confirmadas, ${cuenta('Recordada') + cuenta('Agendada')} pendientes, ` +
               `${cuenta('Ofrecida')} ofrecidas a la lista de espera, ${cuenta('En espera')} en espera y ${cuenta('Liberada')} liberadas.</p>` +
               `<table border="1" cellpadding="6" style="border-collapse:collapse">` +
               `<tr><th>Hora</th><th>Paciente</th><th>Estado</th><th>Folio</th></tr>${filas}</table>`;
  enviarCorreo_(cfg.correo_consultorio, 'Reporte de citas de mañana · ' + cfg.nombre_consultorio, plantilla_(html, cfg));
}


// ===== 7. Correos: UNA sola función para todos los envíos =====
function avisar_(hoja, fila, para, asunto, nombre, mensaje, folio, boton) {
  const cfg = leerConfig_();
  const notas = hoja.getRange(fila, COLUMNAS.indexOf('Notas') + 1);
  let enlace = '';
  if (boton) {
    // Si no se puede armar el botón, el error queda escrito en «Notas» y el flujo sigue (RNF2).
    try {
      enlace = `<p><a href="${enlaceConfirmar_(folio, cfg)}" style="background:#C06A3F;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:bold">${boton}</a></p>`;
    } catch (err) {
      console.error(err);
      notas.setValue([notas.getValue(), 'Correo no enviado (botón): ' + err.message].filter(String).join(' · '));
      return;
    }
  }
  const html = `<p>Hola, ${String(nombre).split(' ')[0]}:</p><p>${mensaje}</p>${enlace}<p style="color:#6B6B6B;font-size:13px">Folio: <b>${folio}</b></p>`;
  const resultado = enviarCorreo_(para, asunto, plantilla_(html, cfg));
  if (resultado !== 'ok') notas.setValue([notas.getValue(), resultado].filter(String).join(' · '));
}

function enviarCorreo_(para, asunto, html) {
  try { MailApp.sendEmail({ to: String(para).trim(), subject: asunto, htmlBody: html }); return 'ok'; }
  catch (err) { console.error(err); return 'Correo no enviado: ' + err.message; }
}

function plantilla_(html, cfg) {
  return `<div style="font-family:Arial,sans-serif;max-width:560px;border:1px solid #E5DCD3;border-radius:10px;overflow:hidden">` +
         `<div style="background:#49284F;color:#fff;padding:14px 18px"><b>${cfg.nombre_consultorio}</b><br>` +
         `<span style="font-size:12px;color:#F0D9CB">Citas automatizadas por Cadencia · datos de prueba</span></div>` +
         `<div style="padding:16px 18px;background:#FAF4EE;color:#2D2A28;font-size:15px">${html}</div></div>`;
}

/** Enlace al formulario «Confirmar cita» con el folio ya escrito. */
function enlaceConfirmar_(folio, cfg) {
  if (!cfg.url_formulario_confirmar) throw new Error('Falta url_formulario_confirmar en la hoja Configuración.');
  const form = FormApp.openByUrl(cfg.url_formulario_confirmar);
  const pregunta = form.getItems().find(i => sinAcentos_(i.getTitle()).includes('FOLIO'));
  return form.createResponse().withItemResponse(pregunta.asTextItem().createResponse(folio)).toPrefilledUrl();
}


// ===== 8. Funciones de apoyo =====
function hojaCitas_() { return SpreadsheetApp.getActive().getSheetByName(HOJA_CITAS); }
function zona_() { return Session.getScriptTimeZone(); }

function leerConfig_() {
  const h = SpreadsheetApp.getActive().getSheetByName(HOJA_CONFIG);
  const c = {};
  h.getRange(2, 1, h.getLastRow() - 1, 2).getValues().forEach(([k, v]) => c[k] = v);
  ['hora_apertura', 'inicio_descanso', 'fin_descanso', 'hora_cierre', 'horas_recordatorio', 'horas_para_confirmar', 'hora_reporte']
    .forEach(k => c[k] = Number(c[k]));
  return c;
}

/** Lee la hoja «Citas» y devuelve las filas que cumplen la condición, como objetos. */
function buscarCitas_(condicion) {
  const h = hojaCitas_();
  if (h.getLastRow() < 2) return [];
  return h.getRange(2, 1, h.getLastRow() - 1, COLUMNAS.length).getValues().map((v, i) => ({
    hoja: h, fila: i + 2, folio: v[0], nombre: v[2], correo: v[3], inicio: juntarFechaHora_(v[6], v[7]),
    estado: v[8], lugar: v[9], recordatorio: v[10], oferta: v[11]
  })).filter(condicion);
}

function cambiar_(r, cambios) {
  Object.keys(cambios).forEach(k => r.hoja.getRange(r.fila, COLUMNAS.indexOf(k) + 1).setValue(cambios[k]));
}

function horarioOcupado_(inicio) {
  return buscarCitas_(r => OCUPAN_HORARIO.includes(r.estado) && mismoHorario_(r.inicio, inicio)).length > 0;
}

function mismoHorario_(a, b) { return a && b && a.getTime() === b.getTime(); }

/** Junta la fecha y la hora del formulario en un solo Date. Acepta Date o texto «dd/mm/aaaa» y «hh:mm». */
function juntarFechaHora_(fecha, hora) {
  let f = fecha instanceof Date ? new Date(fecha) : null;
  if (!f) { const m = String(fecha).match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/); if (m) f = new Date(+m[3], +m[2] - 1, +m[1]); }
  if (!f || isNaN(f)) return null;
  let h, min;
  if (hora instanceof Date) { h = hora.getHours(); min = hora.getMinutes(); }
  else { const m = String(hora).match(/(\d{1,2}):(\d{2})/); if (!m) return null; h = +m[1]; min = +m[2]; }
  f.setHours(h, min, 0, 0);
  return f;
}

function fechaTexto_(d) {
  return `${DIAS[d.getDay()]} ${Utilities.formatDate(d, zona_(), 'dd/MM/yyyy')} a las ${Utilities.formatDate(d, zona_(), 'HH:mm')}`;
}

function sinAcentos_(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase(); }
