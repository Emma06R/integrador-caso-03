/** CADENCIA V2.2 — Sonrisa Clara (prototipo con datos ficticios).
 * Instalación: prepararEntorno() y después configurar(), una sola cuenta.
 * Actualización desde V2.1: pegar este código y ejecutar migrarOrigenes() una sola vez.
 * V2.2: identificador de origen como texto (S<hoja>-F<fila>) y lógica repetida centralizada.
 * Las filas de V1 se conservan; V2 solo procesa respuestas posteriores a la preparación.
 * No ordenar, borrar ni insertar filas en las hojas de respuestas durante las pruebas.
 */
const TZ = 'America/Mexico_City';
const HORA = 3600000;
const SOL = 'Respuestas de formulario 1';
const RESP = 'Respuestas de formulario 2';
const BASE = ['Folio','Recibida','Nombre','Correo','Teléfono','Motivo','Fecha','Hora','Estado','Lugar en espera','Recordatorio enviado','Oferta enviada','Confirmada el','Notas'];
const COL = BASE.concat(['Origen solicitud','Vence','Hash credencial','Intentos acción','Último intento','Resultado correo']);
const BIT = ['Fecha','Folio','Acción','Resultado','Detalle'];
const AV = ['Clave','Folio','Tipo','Mensaje','Estado','Intentos','Último intento'];
const OCUPAN = ['Agendada','Recordada','Confirmada','Ofrecida'];
const MAX_INTENTOS = 3;
const LOTE = 25;

// 1. Preparación e instalación (RF01, RNF01, RNF03)
// Ejecutar SOLO si los registros V1 son ficticios, respaldados y no se usarán más.
function prepararEntorno() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss || ss.getSpreadsheetTimeZone() !== TZ || Session.getScriptTimeZone() !== TZ)
    throw new Error('La hoja y el script deben usar America/Mexico_City.');
  const p = PropertiesService.getScriptProperties();
  if (p.getProperty('CAD_SS') && p.getProperty('CAD_SS') !== ss.getId())
    throw new Error('El proyecto ya fue preparado para otra hoja.');
  const sol = ss.getSheetByName(SOL), resp = ss.getSheetByName(RESP);
  if (!sol || !resp) throw new Error('No se encuentran las dos hojas de respuestas.');
  validarEncabezados_(sol, ['MARCA TEMPORAL','NOMBRE COMPLETO','TELEFONO','CORREO ELECTRONICO','MOTIVO DE LA CONSULTA','FECHA DE LA CITA','HORA DE LA CITA']);
  validarEncabezados_(resp, ['MARCA TEMPORAL','FOLIO','CREDENCIAL DE CONFIRMACION','¿ASISTIRA A LA CITA?']);
  const cfg = leerConfig_(ss);
  // Comprueba acceso de edición al formulario, sus campos y destino.
  const f = FormApp.openByUrl(cfg.url_formulario_confirmar);
  if (f.getDestinationId() !== ss.getId()) throw new Error('El formulario de confirmación no apunta a esta hoja.');
  camposConfirmacion_(f);
  prepararHoja_(ss, 'Citas', COL);
  prepararHoja_(ss, 'Bitácora', BIT);
  prepararHoja_(ss, 'Notificaciones', AV);
  if (!p.getProperty('CAD_SS')) {
    p.setProperties({CAD_SS:ss.getId(), CAD_SOL:String(sol.getLastRow()), CAD_RESP:String(resp.getLastRow())});
    evento_('', 'Preparación', 'OK', 'Inicio de V2; registros anteriores conservados y excluidos de las pruebas.');
  }
  console.log('Entorno preparado. No se han creado activadores ni enviado correos.');
}
function configurar() {
  const ss = libro_();
  leerConfig_(ss);
  validarEncabezados_(ss.getSheetByName(RESP), ['FOLIO','CREDENCIAL DE CONFIRMACION','¿ASISTIRA A LA CITA?']);
  camposConfirmacion_(FormApp.openByUrl(leerConfig_(ss).url_formulario_confirmar));
  // Solo elimina los activadores de Cadencia que pertenecen a la cuenta actual.
  const nombres = ['alEnviarFormulario','revisarPlazos','reporteDiario'];
  ScriptApp.getProjectTriggers().filter(t => nombres.includes(t.getHandlerFunction())).forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('alEnviarFormulario').forSpreadsheet(ss).onFormSubmit().create();
  ScriptApp.newTrigger('revisarPlazos').timeBased().everyMinutes(15).create();
  console.log('Dos activadores de Cadencia instalados.');
}
function libro_() {
  const id = PropertiesService.getScriptProperties().getProperty('CAD_SS');
  if (!id) throw new Error('Ejecuta prepararEntorno antes de activar.');
  return SpreadsheetApp.openById(id);
}
function prepararHoja_(ss, nombre, encabezados) {
  const h = ss.getSheetByName(nombre) || ss.insertSheet(nombre);
  if (h.getMaxColumns() < encabezados.length) h.insertColumnsAfter(h.getMaxColumns(), encabezados.length - h.getMaxColumns());
  const valores = h.getRange(1,1,1,encabezados.length).getValues()[0];
  encabezados.forEach((v,i) => { if (valores[i] !== '' && valores[i] !== v) throw new Error('Encabezado inesperado en '+nombre+' columna '+(i+1)); });
  h.getRange(1,1,1,encabezados.length).setValues([encabezados]).setFontWeight('bold').setBackground('#49284F').setFontColor('#FFFFFF');
  h.setFrozenRows(1);
  // No cambiar el formato de los registros históricos. Las nuevas filas se formatean al registrarlas.
}
function validarEncabezados_(h, requeridos) {
  const encabezados = h.getRange(1,1,1,h.getLastColumn()).getValues()[0].map(normalizar_);
  requeridos.forEach(n => { if (encabezados.filter(x=>x===n).length !== 1) throw new Error('Falta o se repite '+n+' en '+h.getName()); });
}
function leerConfig_(ss) {
  const h = ss.getSheetByName('Configuración');
  if (!h || h.getLastRow()<2) throw new Error('Falta Configuración.');
  const c = {};
  h.getRange(2,1,h.getLastRow()-1,2).getValues().forEach(([k,v])=>{if(k)c[String(k).trim()]=v;});
  const horas = ['hora_apertura','inicio_descanso','fin_descanso','hora_cierre','hora_reporte'];
  horas.forEach(k=>{if(c[k]==='' || c[k]===undefined || !Number.isInteger(Number(c[k])))throw new Error('Configuración inválida: '+k);c[k]=Number(c[k]);});
  ['horas_recordatorio','horas_para_confirmar'].forEach(k=>{c[k]=Number(c[k]);if(!Number.isFinite(c[k])||c[k]<=0||c[k]>168)throw new Error('Configuración inválida: '+k);});
  c.dias = String(c.dias_atencion).split(',').map(v=>Number(v.trim()));
  if (!c.dias.length || c.dias.some(d=>!Number.isInteger(d)||d<0||d>6) || c.hora_apertura<0 || c.hora_cierre>24 || c.hora_apertura>=c.hora_cierre || c.inicio_descanso<0 || c.fin_descanso>24 || c.inicio_descanso>=c.fin_descanso || c.hora_reporte<0 || c.hora_reporte>23 || !correoValido_(c.correo_consultorio) || !c.url_formulario_confirmar || c.horas_para_confirmar>=c.horas_recordatorio) throw new Error('Revisa los parámetros del consultorio.');
  return c;
}

// 2. Disparadores y recuperación de entradas pendientes.
function alEnviarFormulario(e) { if(e && e.range && [SOL,RESP].includes(e.range.getSheet().getName())) ciclo_(false); }
function revisarPlazos() { ciclo_(true); }
function ciclo_(temporal) {
  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    const ss = libro_(), cfg = leerConfig_(ss);
    // Primero respuestas; nunca vencer una reserva si existe un lote pendiente.
    const respCompleto = consumir_(ss.getSheetByName(RESP),'CAD_RESP', d=>procesarConfirmacion_(d));
    const solCompleto = consumir_(ss.getSheetByName(SOL),'CAD_SOL', d=>procesarSolicitud_(d,cfg));
    if (respCompleto && solCompleto) {
      if (temporal && consumir_(ss.getSheetByName(RESP),'CAD_RESP', d=>procesarConfirmacion_(d))) revisarCitas_(cfg);
      gestionarEspera_(cfg,temporal);
    }
    procesarAvisos_(cfg);
    if (temporal) reporteDiario_(cfg);
  } finally { SpreadsheetApp.flush(); lock.releaseLock(); }
}
function consumir_(h, llave, procesar) {
  const p=PropertiesService.getScriptProperties(), cursor=Number(p.getProperty(llave));
  if (!Number.isInteger(cursor)||cursor<1||h.getLastRow()<cursor) throw new Error('No se deben borrar ni reordenar respuestas.');
  const n=Math.min(LOTE,h.getLastRow()-cursor); if(n<=0)return true;
  const ancho=h.getLastColumn(), enc=h.getRange(1,1,1,ancho).getValues()[0].map(normalizar_);
  const r=h.getRange(cursor+1,1,n,ancho), v=r.getValues(), d=r.getDisplayValues();
  for(let i=0;i<n;i++) {
    const fila=cursor+i+1;
    if (!v[i][0]) {p.setProperty(llave,String(fila));continue;}
    const obtener=k=>v[i][enc.indexOf(k)], mostrar=k=>d[i][enc.indexOf(k)];
    const id=origenId_(h.getSheetId(),fila);
    try { procesar({id, recibida:v[i][0], obtener, mostrar}); SpreadsheetApp.flush(); p.setProperty(llave,String(fila)); }
    catch(e) { evento_('', 'Procesar entrada', 'ERROR', 'Origen '+id+'; se reintentará.'); return false; }
  }
  return Number(p.getProperty(llave))>=h.getLastRow();
}

// 3. Solicitud y disponibilidad (RF01–RF04, RNF02)
function procesarSolicitud_(d,cfg) {
  // Recuperación: si la fila ya se registró antes de una interrupción, no se duplica.
  const anterior=citas_().find(r=>r.origen===d.id);
  if(anterior){ encolarRegistro_(anterior); return; }
  const s={nombre:limpiar_(d.obtener('NOMBRE COMPLETO')), correo:limpiar_(d.obtener('CORREO ELECTRONICO')), telefono:limpiar_(d.mostrar('TELEFONO')), motivo:limpiar_(d.obtener('MOTIVO DE LA CONSULTA')), fecha:d.obtener('FECHA DE LA CITA'), hora:d.mostrar('HORA DE LA CITA')};
  const inicio=juntarFechaHora_(s.fecha,s.hora), ahora=new Date();
  let nota=revisarDatos_(s,inicio,ahora), estado='Con error';
  if(!nota){ nota=revisarRestriccion_(inicio,cfg,d.recibida); estado=nota?'Rechazada':'Agendada'; }
  if(!nota && (horarioOcupado_(inicio)||espera_(inicio).length)) estado='En espera';
  const existentes=new Set(citas_().map(r=>r.Folio));
  let folio; do { folio='C2-'+Utilities.getUuid().slice(0,12).toUpperCase(); } while(existentes.has(folio));
  const h=libro_().getSheetByName('Citas');
  const nuevaFila=h.getLastRow()+1;
  if(nuevaFila>h.getMaxRows())h.insertRowsAfter(h.getMaxRows(),1);
  h.getRange(nuevaFila,8).setNumberFormat('@');
  h.getRange(nuevaFila,15).setNumberFormat('@');
  h.appendRow([folio,d.recibida,textoCelda_(s.nombre),textoCelda_(s.correo),textoCelda_(s.telefono),textoCelda_(s.motivo),inicio||'',inicio?fmt_(inicio,'HH:mm'):textoCelda_(s.hora),estado,'','','','',nota,d.id,'','',0,'','']);
  h.getRange(h.getLastRow(),7).setNumberFormat('dd/mm/yyyy');
  const r=citas_().find(x=>x.Folio===folio);
  if(estado==='En espera') actualizarLugares_(inicio);
  evento_(folio,'Solicitud',estado,nota||'Registrada');
  encolarRegistro_(r);
}
function revisarDatos_(s,inicio,ahora) {
  if(!s.nombre||!s.telefono||!s.motivo)return 'Faltan datos obligatorios.';
  if(!correoValido_(s.correo))return 'Correo inválido.';
  if(!/^\+?[\d ()-]{7,25}$/.test(s.telefono)||s.telefono.replace(/\D/g,'').length<7||s.telefono.replace(/\D/g,'').length>15)return 'Teléfono inválido.';
  if(!inicio)return 'Fecha u hora inválida.';
  if(inicio<=ahora)return 'La fecha y hora ya pasaron.';
  return '';
}
function revisarRestriccion_(inicio,cfg,recibida) {
  const dia=inicio.getDay(), h=inicio.getHours(), min=inicio.getMinutes();
  if(dia===0||!cfg.dias.includes(dia))return 'El consultorio no atiende ese día.';
  if(min!==0)return 'Las citas comienzan en hora cerrada.';
  if(h<cfg.hora_apertura||h+1>cfg.hora_cierre)return 'Horario fuera de atención.';
  if((h<16&&h+1>14)||(h<cfg.fin_descanso&&h+1>cfg.inicio_descanso))return 'Horario de descanso.';
  if(!fechaValida_(recibida)||inicio-recibida<cfg.horas_recordatorio*HORA)return 'No cumple la anticipación mínima requerida.';
  return '';
}
function encolarRegistro_(r) {
  if(!r||!correoValido_(r.Correo))return;
  const estado=r.Estado, cuando=r.inicio?fmt_(r.inicio,'dd/MM/yyyy HH:mm'):'No válida';
  // La clave fija evita repetir el aviso si se reprocesa la entrada.
  encolar_(r,'registro','Solicitud '+estado,'Folio: '+r.Folio+'\nFecha y hora: '+cuando+'\nResultado: '+estado+'\n'+(estado==='Agendada'?'Recibirás un recordatorio para confirmar.':estado==='En espera'?'Te avisaremos si el horario se libera.':r.Notas||''));
}
function horarioOcupado_(inicio){return citas_().some(r=>OCUPAN.includes(r.Estado)&&mismo_(r.inicio,inicio));}
function espera_(inicio){return citas_().filter(r=>r.Estado==='En espera'&&mismo_(r.inicio,inicio)).sort((a,b)=>a.Recibida-b.Recibida||a.fila-b.fila);}
function actualizarLugares_(inicio){espera_(inicio).forEach((r,i)=>{if(Number(r['Lugar en espera'])!==i+1)cambiar_(r,{'Lugar en espera':i+1});});}

// 4. Recordatorios, vencimientos, lista de espera (RF05 y RF07)
function revisarCitas_(cfg) {
  const ahora=new Date();
  citas_().forEach(r=>{
    try {
      if(!r.inicio)return;
      if(r.inicio<=ahora){
        if(['Ofrecida','En espera','Recordada'].includes(r.Estado)){cerrarPlazo_(r,'Hora de consulta alcanzada.');evento_(r.Folio,'Cierre','OK','Hora alcanzada');}
        else if(r.Estado==='Agendada'&&r['Intentos acción']>0&&!String(r.Notas).includes('Hora alcanzada')){cambiar_(r,{Notas:'Hora alcanzada sin recordatorio satisfactorio.'});evento_(r.Folio,'Recordatorio','INCIDENCIA','Cita conservada; no se cancela por fallo de correo.');}
        return;
      }
      if(r.Estado==='Agendada'&&r.inicio-ahora<=cfg.horas_recordatorio*HORA){
        if(r.inicio-ahora>cfg.horas_para_confirmar*HORA) enviarAutorizacion_(r,cfg,'Recordada');
        else if(!String(r.Notas).includes('Plazo insuficiente')){cambiar_(r,{Notas:'Plazo insuficiente para recordatorio.'});evento_(r.Folio,'Recordatorio','INCIDENCIA','No cabe el plazo antes de la cita.');}
      } else if(['Recordada','Ofrecida'].includes(r.Estado)&&fechaValida_(r.Vence)&&ahora>=r.Vence){
        cerrarPlazo_(r,'Plazo vencido sin respuesta.');
        evento_(r.Folio,'Vencimiento','OK','Horario liberado');
        encolar_(r,'vencimiento','Plazo vencido','Terminó el plazo de respuesta de tu cita u oferta '+r.Folio+'.');
      }
    }catch(e){evento_(r.Folio,'Revisión cita','ERROR','Operación pendiente de revisión.');}
  });
}
// Una sola regla para cerrar un plazo: Recordada pasa a Liberada; Ofrecida o En espera, a Sin respuesta.
function cerrarPlazo_(r,nota){cambiar_(r,{Estado:r.Estado==='Recordada'?'Liberada':'Sin respuesta','Hash credencial':'','Vence':'','Lugar en espera':'',Notas:nota});}
function gestionarEspera_(cfg,temporal) {
  const horarios=new Map();citas_().filter(r=>r.Estado==='En espera'&&r.inicio).forEach(r=>horarios.set(r.inicio.getTime(),r.inicio));
  horarios.forEach(inicio=>{
    if(horarioOcupado_(inicio))return;
    const cola=espera_(inicio);
    for(const r of cola){
      try {
        if(inicio-new Date()<=cfg.horas_para_confirmar*HORA){cambiar_(r,{Estado:'Sin respuesta','Lugar en espera':'',Notas:'No hay plazo suficiente antes de la cita.'});evento_(r.Folio,'Oferta','OMITIDA','Plazo insuficiente');continue;}
        if(Number(r['Intentos acción'])>=MAX_INTENTOS){cambiar_(r,{Estado:'Con error','Lugar en espera':'',Notas:'Oferta no enviada tras tres intentos.'});evento_(r.Folio,'Oferta','INCIDENCIA','Reintentos agotados; sigue el próximo.');continue;}
        // No se salta al primero si hay un fallo recuperable.
        if(!temporal&&Number(r['Intentos acción'])>0)break;
        enviarAutorizacion_(r,cfg,'Ofrecida');break;
      }catch(e){evento_(r.Folio,'Oferta','ERROR','Error de procesamiento; se conserva prioridad.');break;}
    }
    actualizarLugares_(inicio);
  });
}
function enviarAutorizacion_(r,cfg,nuevoEstado) {
  const intentos=Number(r['Intentos acción'])||0;
  if(intentos>=MAX_INTENTOS||!puedeReintentar_(r['Último intento']))return false;
  const token=Utilities.getUuid()+Utilities.getUuid();
  cambiar_(r,{'Intentos acción':intentos+1,'Último intento':new Date()});
  let ok=false;
  try {
    const enlace=enlaceConfirmar_(r.Folio,token,cfg);
    const tipo=nuevoEstado==='Recordada'?'Confirma tu cita':'Horario disponible';
    ok=enviarCorreo_(r.Correo,tipo+' · '+r.Folio,'Folio: '+r.Folio+'\nFecha y hora: '+fmt_(r.inicio,'dd/MM/yyyy HH:mm')+'\nTienes '+cfg.horas_para_confirmar+' horas desde el envío para responder.\n'+enlace,cfg);
  } catch(e){ok=false;}
  if(!ok){cambiar_(r,{'Resultado correo':'Error de envío',Notas:'Fallo de autorización, intento '+(intentos+1)});evento_(r.Folio,nuevoEstado,'ERROR','Intento '+(intentos+1)+' de '+MAX_INTENTOS);return false;}
  const enviado=new Date();
  const cambios={Estado:nuevoEstado,'Hash credencial':hash_(token),Vence:new Date(enviado.getTime()+cfg.horas_para_confirmar*HORA),'Intentos acción':0,'Último intento':'','Resultado correo':'Correo enviado',Notas:''};
  cambios[nuevoEstado==='Recordada'?'Recordatorio enviado':'Oferta enviada']=enviado;
  if(nuevoEstado==='Ofrecida')cambios['Lugar en espera']='';
  cambiar_(r,cambios);evento_(r.Folio,nuevoEstado,'OK','Correo aceptado por MailApp; plazo iniciado.');return true;
}

// 5. Respuestas autorizadas (RF06)
function procesarConfirmacion_(d) {
  const folio=limpiar_(d.obtener('FOLIO')).toUpperCase();
  const token=limpiar_(d.obtener('CREDENCIAL DE CONFIRMACION'));
  const decision=normalizar_(d.obtener('¿ASISTIRA A LA CITA?'));
  const r=citas_().find(x=>x.Folio===folio);
  if(!r){evento_('','Confirmación','INVÁLIDA','Folio no reconocido.');return;}
  const enviado=r.Estado==='Recordada'?r['Recordatorio enviado']:r['Oferta enviada'];
  const razon=validarRespuesta_(r,token,decision,d.recibida,enviado);
  if(razon){evento_(r.Folio,'Confirmación','IGNORADA',razon);return;}
  const si=decision==='SI, CONFIRMO';
  cambiar_(r,{Estado:si?'Confirmada':'Cancelada','Confirmada el':si?d.recibida:'','Hash credencial':'','Vence':'',Notas:si?'':'Rechazo autorizado.'});
  evento_(r.Folio,'Confirmación','OK',si?'Aceptada':'Cancelada');
  encolar_(r,'respuesta',si?'Cita confirmada':'Cita cancelada','Tu cita '+r.Folio+' para '+fmt_(r.inicio,'dd/MM/yyyy HH:mm')+' quedó '+(si?'confirmada.':'cancelada.'));
}
function validarRespuesta_(r,token,decision,recibida,enviado){
  if(!['Recordada','Ofrecida'].includes(r.Estado))return 'Estado no autorizado o respuesta repetida.';
  if(!token||!r['Hash credencial']||hash_(token)!==r['Hash credencial'])return 'Credencial inválida.';
  if(!fechaValida_(recibida)||!fechaValida_(enviado)||!fechaValida_(r.Vence)||!fechaValida_(r.inicio)||recibida<enviado||recibida>=r.Vence||recibida>=r.inicio)return 'Respuesta fuera de plazo.';
  if(!['SI, CONFIRMO','NO'].includes(decision))return 'Decisión no reconocida.';
  return '';
}
function camposConfirmacion_(f){
  const items=f.getItems();
  const uno=t=>{const i=items.filter(x=>normalizar_(x.getTitle())===t);if(i.length!==1)throw new Error('Falta campo único '+t);return i[0];};
  const folio=uno('FOLIO').asTextItem(), token=uno('CREDENCIAL DE CONFIRMACION').asTextItem(), decision=uno('¿ASISTIRA A LA CITA?').asMultipleChoiceItem();
  if(!folio.isRequired()||!token.isRequired()||!decision.isRequired())throw new Error('Los tres campos de confirmación deben ser obligatorios.');
  const opciones=decision.getChoices().map(x=>normalizar_(x.getValue()));
  if(opciones.length!==2||!opciones.includes('SI, CONFIRMO')||!opciones.includes('NO'))throw new Error('Opciones de confirmación inesperadas.');
  return {folio,token};
}
function enlaceConfirmar_(folio,token,cfg){
  const f=FormApp.openByUrl(cfg.url_formulario_confirmar), c=camposConfirmacion_(f);
  return f.createResponse().withItemResponse(c.folio.createResponse(folio)).withItemResponse(c.token.createResponse(token)).toPrefilledUrl();
}

// 6. Avisos persistentes y reporte diario (RF04, RF08, RNF02)
function encolar_(r,clave,tipo,mensaje){
  const h=libro_().getSheetByName('Notificaciones'), id=r.Folio+':'+clave;
  if(h.getLastRow()>1&&h.getRange(2,1,h.getLastRow()-1,1).getValues().some(v=>v[0]===id))return;
  h.appendRow([id,r.Folio,tipo,textoCelda_(mensaje),'Pendiente',0,'']);
}
function procesarAvisos_(cfg){
  const h=libro_().getSheetByName('Notificaciones');if(h.getLastRow()<2)return;
  const agenda=new Map(citas_().map(r=>[r.Folio,r]));let total=0;
  h.getRange(2,1,h.getLastRow()-1,AV.length).getValues().forEach((v,i)=>{
    if(total>=LOTE||v[4]!=='Pendiente'||!puedeReintentar_(v[6]))return;
    const r=agenda.get(v[1]);if(!r)return;
    const intento=Number(v[5])+1;if(intento>MAX_INTENTOS)return;total++;
    h.getRange(i+2,6,1,2).setValues([[intento,new Date()]]);
    const ok=enviarCorreo_(r.Correo,v[2]+' · '+r.Folio,v[3],cfg);
    h.getRange(i+2,5).setValue(ok?'Enviado':intento===MAX_INTENTOS?'Error final':'Pendiente');
    cambiar_(r,{'Resultado correo':ok?'Correo enviado':'Error de envío'});
    evento_(r.Folio,'Aviso '+v[2],ok?'OK':'ERROR','Intento '+intento);
  });
}
function reporteDiario_(cfg){
  const ahora=new Date();if(Number(fmt_(ahora,'HH'))<cfg.hora_reporte)return;
  const p=PropertiesService.getScriptProperties(), dia=fmt_(ahora,'yyyy-MM-dd');
  if(p.getProperty('CAD_REPORTE_OK')===dia)return;
  const llave=p.getProperty('CAD_REPORTE_DIA')===dia;
  const n=llave?Number(p.getProperty('CAD_REPORTE_N'))||0:0;
  if(n>=MAX_INTENTOS)return;
  p.setProperties({CAD_REPORTE_DIA:dia,CAD_REPORTE_N:String(n+1)});
  const manana=new Date(ahora);manana.setDate(manana.getDate()+1);const fecha=fmt_(manana,'yyyy-MM-dd');
  const rs=citas_().filter(r=>r.inicio&&fmt_(r.inicio,'yyyy-MM-dd')===fecha).sort((a,b)=>a.inicio-b.inicio);
  const estados=['Agendada','Recordada','Confirmada','En espera','Ofrecida','Liberada','Cancelada','Sin respuesta','Rechazada','Con error'];
  const totales=estados.map(s=>s+': '+rs.filter(r=>r.Estado===s).length).join('\n');
  const detalle=rs.map(r=>fmt_(r.inicio,'HH:mm')+' | '+r.Folio+' | '+r.Estado).join('\n');
  const ok=enviarCorreo_(cfg.correo_consultorio,'Reporte de citas · '+fecha,'Agenda V2 para '+fecha+'\n\n'+totales+'\n\n'+(detalle||'Sin citas.'),cfg);
  if(ok)p.setProperty('CAD_REPORTE_OK',dia);
  evento_('','Reporte',ok?'OK':'ERROR',fecha+'; intento '+(n+1));
}
function enviarCorreo_(para, asunto, mensaje, cfg) {
  try {
    if (!correoValido_(para) || MailApp.getRemainingDailyQuota() < 1) return false;
    MailApp.sendEmail({
      to: String(para).trim(),
      subject: asunto,
      body: formatoCorreoCadencia_(asunto, mensaje, cfg),
      name: 'Cadencia'
    });
    return true;
  } catch (e) { return false; }
}

function formatoCorreoCadencia_(asunto, mensaje, cfg) {
  const separador = '━━━━━━━━━━━━━━━━━━━━━━━━';
  const [tipo, referencia = ''] = String(asunto).split(' · ');
  const original = String(mensaje);
  const lineas = original.split('\n');
  const secciones = [];
  const titulos = {
    'Solicitud Agendada': 'CITA AGENDADA',
    'Solicitud En espera': 'SOLICITUD EN LISTA DE ESPERA',
    'Solicitud Rechazada': 'SOLICITUD NO AGENDADA',
    'Solicitud Con error': 'SOLICITUD POR CORREGIR',
    'Confirma tu cita': 'RECORDATORIO DE TU CITA',
    'Horario disponible': '¡HAY UN HORARIO DISPONIBLE!',
    'Cita confirmada': 'ASISTENCIA CONFIRMADA',
    'Cita cancelada': 'CITA CANCELADA',
    'Plazo vencido': 'PLAZO DE RESPUESTA VENCIDO',
    'Reporte de citas': 'REPORTE DIARIO DE CITAS'
  };
  const campo = etiqueta => {
    const linea = lineas.find(l => l.startsWith(etiqueta + ': '));
    return linea ? linea.slice(etiqueta.length + 2) : '';
  };
  const datos = (folio, fechaHora, estado) => {
    const partes = fechaHora.match(/^(\d{2}\/\d{2}\/\d{4}) (\d{2}:\d{2})$/);
    const filas = [];
    if (folio) filas.push('Folio: ' + folio);
    if (partes) {
      const [d, m, a] = partes[1].split('/');
      const meses = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
      const mes = meses[Number(m) - 1];
      filas.push('Fecha: ' + (mes ? Number(d) + ' de ' + mes + ' de ' + a : partes[1]));
      filas.push('Hora: ' + partes[2] + ' h');
    } else if (fechaHora) filas.push('Fecha y hora: ' + fechaHora);
    if (estado) filas.push('Estado: ' + estado);
    return filas.length ? 'DATOS DE LA CITA\n' + filas.join('\n') : '';
  };

  if (tipo.startsWith('Solicitud ') && titulos[tipo] && campo('Folio') && campo('Resultado')) {
    const introducciones = {
      'Solicitud Agendada': 'Tu solicitud fue registrada correctamente.',
      'Solicitud En espera': 'El horario solicitado ya está ocupado. Tu solicitud quedó en la lista de espera.',
      'Solicitud Rechazada': 'No fue posible agendar tu cita en el horario solicitado.',
      'Solicitud Con error': 'No fue posible procesar tu solicitud. Revisa los datos antes de volver a enviarla.'
    };
    secciones.push(introducciones[tipo], datos(campo('Folio'), campo('Fecha y hora'), campo('Resultado')));
    const resto = lineas.filter(l => !/^(Folio|Fecha y hora|Resultado): /.test(l)).join('\n').trim();
    if (resto) secciones.push((tipo === 'Solicitud Rechazada' || tipo === 'Solicitud Con error' ? 'MOTIVO' : 'QUÉ SIGUE') + '\n' + resto);
  } else if ((tipo === 'Confirma tu cita' || tipo === 'Horario disponible') && campo('Folio')) {
    secciones.push(tipo === 'Confirma tu cita'
      ? 'Tu consulta se acerca. Necesitamos que confirmes si asistirás.'
      : 'Se liberó el horario que solicitaste. Puedes aceptar o rechazar la oferta.');
    secciones.push(datos(campo('Folio'), campo('Fecha y hora'), ''));
    // Conserva exactamente la duración y el enlace autorizado que genera el motor.
    const resto = lineas.filter(l => !/^(Folio|Fecha y hora): /.test(l));
    const enlace = resto.find(l => /^https:\/\//.test(l));
    const instrucciones = resto.filter(l => l !== enlace).join('\n').trim();
    if (instrucciones) secciones.push('PLAZO DE RESPUESTA\n' + instrucciones);
    if (enlace) secciones.push('RESPONDE AQUÍ\nAbre el enlace y selecciona tu respuesta:\n\n' + enlace);
  } else if (tipo === 'Cita confirmada' || tipo === 'Cita cancelada') {
    const coincidencia = original.match(/^Tu cita (\S+) para (\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}) quedó (confirmada|cancelada)\.$/);
    if (coincidencia) {
      secciones.push(tipo === 'Cita confirmada' ? 'Recibimos tu confirmación. Gracias por confirmar tu asistencia.' : 'Recibimos tu respuesta. Tu cita ha sido cancelada.');
      secciones.push(datos(coincidencia[1], coincidencia[2], coincidencia[3] === 'confirmada' ? 'Confirmada' : 'Cancelada'));
    } else secciones.push(original);
  } else if (tipo === 'Plazo vencido') {
    secciones.push(original, datos(referencia, '', ''));
  } else if (tipo === 'Reporte de citas') {
    const bloques = original.split('\n\n');
    if (bloques.length >= 3) {
      secciones.push(bloques[0], 'RESUMEN POR ESTADO\n' + bloques[1], 'DETALLE DE LA AGENDA\n' + bloques.slice(2).join('\n\n'));
    } else secciones.push(original);
  } else {
    // Cualquier aviso futuro no reconocido conserva su contenido original.
    secciones.push(original);
  }
  return [
    'CADENCIA\nConsultas que fluyen. Clínicas que crecen.',
    separador + '\n' + (titulos[tipo] || tipo),
    ...secciones.filter(Boolean),
    separador + '\n' + cfg.nombre_consultorio + '\nNotificación automática · Proyecto académico'
  ].join('\n\n');
}


// 7. Almacenamiento y bitácora sin credenciales ni datos de contacto.
function citas_(){
  const h=libro_().getSheetByName('Citas');if(h.getLastRow()<2)return [];
  const rango=h.getRange(2,1,h.getLastRow()-1,COL.length), v=rango.getValues(), d=rango.getDisplayValues();
  return v.map((a,i)=>{const r={hoja:h,fila:i+2};COL.forEach((k,j)=>r[k]=a[j]);r.inicio=juntarFechaHora_(a[6],d[i][7]);r.origen=normalizarOrigen_(a[14],d[i][14]);return r;}).filter(r=>r['Origen solicitud']);
}
function cambiar_(r,cambios){
  // Escribe la fila en una sola operación; reduce estados intermedios.
  const rango=r.hoja.getRange(r.fila,1,1,COL.length), v=rango.getValues()[0];
  Object.entries(cambios).forEach(([k,val])=>{const i=COL.indexOf(k);if(i<0)throw new Error('Columna desconocida');v[i]=val;});
  rango.setValues([v.map(x=>typeof x==='string'?protegerTexto_(x):x)]);
}
// Identificador de origen: hoja y fila de la respuesta, con letras para que Sheets no lo convierta en hora o número.
function origenId_(hoja,fila){return 'S'+hoja+'-F'+fila;}
// Acepta el formato nuevo y el anterior (406281885:10), incluso si Sheets lo mostró como duración (406281885:10:00).
function normalizarOrigen_(valor,mostrado){
  const s=limpiar_(valor);
  if(/^S\d+-F\d+$/.test(s))return s;
  const m=(typeof valor==='string'?s:limpiar_(mostrado)).match(/^(\d+):(\d+)(?::00)?$/);
  return m?origenId_(m[1],Number(m[2])):s;
}
// Ejecutar UNA vez a mano después de pegar V2.2: convierte los orígenes anteriores al formato de texto nuevo.
function migrarOrigenes(){
  const lock=LockService.getScriptLock(); lock.waitLock(30000);
  try {
    const h=libro_().getSheetByName('Citas'); if(h.getLastRow()<2){console.log('No hay citas que migrar.');return;}
    const col=COL.indexOf('Origen solicitud')+1, rango=h.getRange(2,col,h.getLastRow()-1,1), v=rango.getValues(), d=rango.getDisplayValues();
    let n=0;
    // Solo se reescriben las celdas que cambian; las vacías (V1) y las ya migradas no se tocan.
    v.forEach((x,i)=>{if(x[0]==='')return;const o=normalizarOrigen_(x[0],d[i][0]);if(/^S\d+-F\d+$/.test(o)&&o!==x[0]){h.getRange(i+2,col).setNumberFormat('@').setValue(o);n++;}});
    evento_('','Migración de orígenes','OK',n+' identificadores normalizados.');
    console.log(n+' identificadores normalizados.');
  } finally { SpreadsheetApp.flush(); lock.releaseLock(); }
}
function evento_(folio,accion,resultado,detalle){libro_().getSheetByName('Bitácora').appendRow([new Date(),folio,accion,resultado,detalle]);}

// 8. Utilidades compartidas.
function fmt_(d,patron){return Utilities.formatDate(d,TZ,patron);}
function fechaValida_(d){return d instanceof Date&&!isNaN(d.getTime());}
function normalizar_(v){return String(v??'').trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').toUpperCase();}
function limpiar_(v){return String(v??'').trim();}
function textoCelda_(v){return protegerTexto_(limpiar_(v));}
// Única regla contra fórmulas: un texto que empieza con = + - @ se guarda como texto, no como fórmula.
function protegerTexto_(s){return /^[=+\-@]/.test(s)?"'"+s:s;}
function correoValido_(v){return /^[^@\s,;]+@[^@\s,;]+\.[a-z]{2,}$/i.test(limpiar_(v));}
function mismo_(a,b){return fechaValida_(a)&&fechaValida_(b)&&a.getTime()===b.getTime();}
function puedeReintentar_(ultimo){return !fechaValida_(ultimo)||new Date()-ultimo>=15*60000;}
function hash_(s){return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,s,Utilities.Charset.UTF_8).map(b=>('0'+(b&255).toString(16)).slice(-2)).join('');}
function juntarFechaHora_(fecha,hora){
  let dia;
  if(fechaValida_(fecha))dia=fmt_(fecha,'yyyy-MM-dd');
  else {const m=limpiar_(fecha).match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);if(!m)return null;dia=m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0');}
  const h=limpiar_(hora).toLowerCase().replace(/\./g,'').replace(/\s+/g,' ').match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(am|pm|a m|p m)?$/);
  if(!h)return null;let hh=Number(h[1]), mm=Number(h[2]);
  if(h[4]){if(hh<1||hh>12)return null;hh=hh%12+(h[4].startsWith('p')?12:0);}
  if(hh>23||mm>59||(h[3]&&Number(h[3])!==0))return null;
  const texto=dia+' '+String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0');
  try{const d=Utilities.parseDate(texto,TZ,'yyyy-MM-dd HH:mm');return fmt_(d,'yyyy-MM-dd HH:mm')===texto?d:null;}catch(e){return null;}
}
