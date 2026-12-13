// PRUEBAS DE REGRESIÓN Y RECUPERACIÓN DE CADENCIA
// ¿Qué hace este archivo? Define 14 escenarios (P01–P14). Cada uno:
//   1. crea un entorno simulado limpio (entorno.js) con el Codigo.gs real,
//   2. hace lo que haría un paciente o el reloj (pedir cita, responder, pasar el tiempo),
//   3. compara lo que quedó en las hojas y en los correos con lo esperado y dice si «pasa».
// Regresión = comprobar que una corrección no rompió lo que ya funcionaba.
// Recuperación = comprobar que el flujo se repone después de un fallo (correo caído, interrupción).
//
// Uso: TZ=America/Mexico_City node pruebas/ejecutar.js <ruta Codigo.gs> [ruta Codigo.gs anterior]
// Con la segunda ruta, corre las mismas pruebas sobre otra versión y agrega una columna para comparar.
'use strict';
const { crearEntorno } = require('./entorno');
// Todas las pruebas empiezan el lunes 14/12/2026 a las 09:00, con citas para el miércoles 16/12.
// Así las fechas siempre están en el futuro y cumplen las 24 h de anticipación.
const INICIO = '14/12/2026 09:00'; // lunes

// Crea el entorno de una prueba y pone el reloj en la hora de inicio.
function nuevo(ruta) {
  const t = crearEntorno(ruta, { inicio: 0 });
  t.poner(INICIO);
  return t;
}
// Ayudas de lectura: estados = lista de estados de las citas; activas = cuántas reservas ocupan
// un horario (sirve para comprobar que nunca hay doble asignación); ultima = la cita más reciente.
const estados = t => t.citas().map(c => c.Estado);
const activas = (t, dia, hora) => t.citas().filter(c => ['Agendada', 'Recordada', 'Confirmada', 'Ofrecida'].includes(c.Estado) && c['Fecha#'].startsWith(dia) && c['Hora#'] === hora).length;
const ultima = t => t.citas().at(-1);

const escenarios = [
  // P01 · RF01–RF03. Doce solicitudes que cubren la restricción del caso: domingo, 14:00, 15:00,
  // fuera de horario, hora no cerrada y menos de 24 h. Tres piden el mismo horario: una se agenda
  // y dos quedan en espera (lugares 1 y 2). Pasa si cada estado es el esperado y hay 12 avisos.
  { id: 'P01', req: 'RF01–RF03', nombre: 'Registro, restricción del caso y lista de espera (12 solicitudes)', correr(t) {
    const casos = [
      ['16/12/2026', '10:00', 'Agendada'], ['16/12/2026', '10:00', 'En espera'], ['16/12/2026', '10:00', 'En espera'],
      ['20/12/2026', '10:00', 'Rechazada'], ['16/12/2026', '14:00', 'Rechazada'], ['16/12/2026', '15:00', 'Rechazada'],
      ['16/12/2026', '07:00', 'Rechazada'], ['16/12/2026', '20:00', 'Rechazada'], ['16/12/2026', '09:30', 'Rechazada'],
      ['15/12/2026', '08:00', 'Rechazada'], ['16/12/2026', '13:00', 'Agendada'], ['16/12/2026', '16:00', 'Agendada'],
    ];
    casos.forEach(([dia, hora]) => t.pedir({ dia, hora }));
    const c = t.citas();
    const ok = casos.every(([, , e], i) => c[i].Estado === e);
    const lugares = c[1]['Lugar en espera'] === 1 && c[2]['Lugar en espera'] === 2;
    const folios = new Set(c.map(x => x.Folio)).size === 12;
    return { obtenido: `${estados(t).join(', ')}; lugares ${c[1]['Lugar en espera']} y ${c[2]['Lugar en espera']}; reservas activas a las 10:00 = ${activas(t, '16/12/2026', '10:00')}; ${t.correos.length} avisos enviados`,
      pasa: ok && lugares && folios && activas(t, '16/12/2026', '10:00') === 1 && t.correos.length === 12 };
  } },
  // P02 · RNF02. Lote de 5 solicitudes válidas y 5 con datos malos (teléfono, correo, nombre, fecha
  // pasada, hora 25:00). Pasa si las válidas se agendan y las malas quedan «Con error» sin detener el flujo.
  { id: 'P02', req: 'RNF02', nombre: 'Lote de 5 solicitudes válidas y 5 con datos inválidos', correr(t) {
    ['09:00', '10:00', '11:00', '12:00', '13:00'].forEach(hora => t.pedir({ dia: '16/12/2026', hora }));
    t.pedir({ dia: '17/12/2026', hora: '10:00', tel: 'abc' });
    t.pedir({ dia: '17/12/2026', hora: '11:00', correo: 'sin-arroba' });
    t.pedir({ dia: '17/12/2026', hora: '12:00', nombre: '' });
    t.pedir({ dia: '10/12/2026', hora: '10:00' });
    t.pedir({ dia: '17/12/2026', hora: '25:00' });
    const e = estados(t);
    const ok = e.slice(0, 5).every(x => x === 'Agendada') && e.slice(5).every(x => x === 'Con error') && e.length === 10;
    return { obtenido: `${e.filter(x => x === 'Agendada').length} Agendada y ${e.filter(x => x === 'Con error').length} Con error; motivos: ${t.citas().slice(5).map(x => x.Notas).join(' / ')}`, pasa: ok };
  } },
  // P03 · RF05 y RF06. A las 09:50 del día anterior faltan más de 24 h: no debe haber recordatorio.
  // A las 10:05 sí. Luego el paciente confirma y vuelve a confirmar: la segunda se ignora.
  { id: 'P03', req: 'RF05, RF06', nombre: 'Recordatorio 24 h antes, confirmación y confirmación repetida', correr(t) {
    t.pedir({ dia: '16/12/2026', hora: '10:00' });
    t.poner('15/12/2026 09:50'); t.revisar();
    const antes = ultima(t).Estado;
    t.poner('15/12/2026 10:05'); t.revisar();
    const r = ultima(t), plazo = (r.Vence - r['Recordatorio enviado']) / 3600000;
    const cred = t.credencial(r.Folio);
    t.poner('15/12/2026 10:20'); t.responder(r.Folio, cred, 'Sí, confirmo');
    const conf = ultima(t).Estado;
    t.poner('15/12/2026 10:30'); t.responder(r.Folio, cred, 'Sí, confirmo');
    const ign = t.bitacora().some(b => b.resultado === 'IGNORADA');
    return { obtenido: `09:50 ${antes}; 10:05 ${r.Estado} con plazo de ${plazo} h; 10:20 ${conf}; repetida ${ign ? 'ignorada' : 'aceptada'}; estado final ${ultima(t).Estado}`,
      pasa: antes === 'Agendada' && r.Estado === 'Recordada' && plazo === 2 && conf === 'Confirmada' && ign && ultima(t).Estado === 'Confirmada' && t.correos.some(c => c.subject.startsWith('Cita confirmada')) };
  } },
  // P04 · RF06. Una respuesta con credencial falsa y otra enviada a las 12:10 cuando el plazo venció
  // a las 12:05, ANTES de que la revisión libere la cita. Ambas se ignoran por el filtro de validarRespuesta_.
  { id: 'P04', req: 'RF06', nombre: 'Credencial incorrecta y respuesta enviada después del plazo, antes de la revisión que libera', correr(t) {
    t.pedir({ dia: '16/12/2026', hora: '10:00' });
    t.poner('15/12/2026 10:05'); t.revisar();
    const f = ultima(t).Folio, cred = t.credencial(f);
    t.poner('15/12/2026 10:30'); t.responder(f, 'credencial-falsa', 'Sí, confirmo');
    const tras1 = ultima(t).Estado;
    t.poner('15/12/2026 12:10'); t.responder(f, cred, 'Sí, confirmo');
    const tras2 = ultima(t).Estado;
    const motivos = t.bitacora().filter(b => b.resultado === 'IGNORADA').map(b => b.detalle);
    t.poner('15/12/2026 12:15'); t.revisar();
    return { obtenido: `falsa → ${tras1} (${motivos[0]}); tardía 12:10 → ${tras2} (${motivos[1]}); revisión 12:15 → ${ultima(t).Estado}`,
      pasa: tras1 === 'Recordada' && tras2 === 'Recordada' && /Credencial/.test(motivos[0]) && /fuera de plazo/.test(motivos[1]) && ultima(t).Estado === 'Liberada' };
  } },
  // P05 · RF07. Tres pacientes para el mismo horario. A no confirma (se libera), B recibe la oferta y la
  // rechaza, C la recibe y acepta; A responde tarde. En cada paso solo puede haber 1 reserva activa.
  { id: 'P05', req: 'RF07', nombre: 'Vencimiento, oferta al primero, rechazo, oferta al segundo, sin doble asignación', correr(t) {
    ['A', 'B', 'C'].forEach(n => t.pedir({ nombre: 'Paciente ' + n, dia: '16/12/2026', hora: '10:00' }));
    t.poner('15/12/2026 10:05'); t.revisar();
    const [a] = t.citas(); const credA = t.credencial(a.Folio);
    const maximo = []; const medir = () => maximo.push(activas(t, '16/12/2026', '10:00'));
    t.poner('15/12/2026 12:20'); t.revisar(); medir();
    const paso1 = estados(t).join('/');
    const b = t.citas()[1]; t.poner('15/12/2026 12:30'); t.responder(b.Folio, t.credencial(b.Folio), 'No'); medir();
    const paso2 = estados(t).join('/');
    const c = t.citas()[2]; t.poner('15/12/2026 12:40'); t.responder(c.Folio, t.credencial(c.Folio), 'Sí, confirmo'); medir();
    t.poner('15/12/2026 12:50'); t.responder(a.Folio, credA, 'Sí, confirmo'); medir();
    const fin = estados(t).join('/');
    return { obtenido: `vence: ${paso1}; B rechaza: ${paso2}; C acepta y A responde tarde: ${fin}; reservas activas por paso ${maximo.join(', ')}`,
      pasa: paso1 === 'Liberada/Ofrecida/En espera' && paso2 === 'Liberada/Cancelada/Ofrecida' && fin === 'Liberada/Cancelada/Confirmada' && maximo.every(x => x === 1) };
  } },
  // P06 · RF07 (CP30). La cita vence y no hay nadie en espera: queda Liberada, sin ofertas ni errores.
  { id: 'P06', req: 'RF07', nombre: 'Liberación sin nadie en lista de espera', correr(t) {
    t.pedir({ dia: '16/12/2026', hora: '10:00' });
    t.poner('15/12/2026 10:05'); t.revisar();
    const antes = t.correos.length;
    t.poner('15/12/2026 12:20'); t.revisar();
    const ofertas = t.correos.slice(antes).filter(c => c.subject.startsWith('Horario disponible')).length;
    const errores = t.bitacora().filter(b => b.resultado === 'ERROR').length;
    return { obtenido: `${ultima(t).Estado}; ${ofertas} ofertas; ${errores} errores en Bitácora`, pasa: ultima(t).Estado === 'Liberada' && ofertas === 0 && errores === 0 };
  } },
  // P07 · RF04. El aviso de registro falla 1 vez (se reintenta a los 15 min y sale) y luego otro falla
  // 3 veces seguidas (queda «Error final»). Comprueba la cola de Notificaciones y MAX_INTENTOS.
  { id: 'P07', req: 'RF04', nombre: 'Fallo de correo en el aviso de registro: un fallo y tres fallos seguidos', correr(t) {
    t.fallarCorreo(1); t.pedir({ dia: '16/12/2026', hora: '10:00' });
    const a1 = t.avisos()[0].estado + '/' + t.avisos()[0].intentos;
    t.avanzar(15); t.revisar();
    const a2 = t.avisos()[0].estado + '/' + t.avisos()[0].intentos;
    t.fallarCorreo(3); t.pedir({ dia: '16/12/2026', hora: '11:00' });
    t.avanzar(15); t.revisar(); t.avanzar(15); t.revisar(); t.avanzar(15); t.revisar();
    const b = t.avisos()[1].estado + '/' + t.avisos()[1].intentos;
    return { obtenido: `un fallo: ${a1} → ${a2}; tres fallos: ${b}`, pasa: a1 === 'Pendiente/1' && a2 === 'Enviado/2' && b === 'Error final/3' };
  } },
  // P08 · RF05. El recordatorio falla: la cita sigue Agendada y el plazo de 2 h NO empieza.
  // A los 15 min se reintenta; el plazo se cuenta desde el envío real.
  { id: 'P08', req: 'RF05', nombre: 'Fallo de correo en el recordatorio y reintento a los 15 min', correr(t) {
    t.pedir({ dia: '16/12/2026', hora: '11:00' });
    t.poner('15/12/2026 11:05'); t.fallarCorreo(1); t.revisar();
    const r1 = ultima(t);
    t.poner('15/12/2026 11:20'); t.revisar();
    const r2 = ultima(t), plazo = (r2.Vence - r2['Recordatorio enviado']) / 3600000;
    return { obtenido: `11:05 ${r1.Estado}, intentos ${r1['Intentos acción']}, ${r1['Resultado correo']}; 11:20 ${r2.Estado}, vence ${r2['Vence#'].slice(11, 16)} (${plazo} h desde el envío real)`,
      pasa: r1.Estado === 'Agendada' && r1['Intentos acción'] === 1 && r2.Estado === 'Recordada' && plazo === 2 };
  } },
  // P09 · RNF02. El script registra la cita pero se «interrumpe» antes de guardar el marcador de fila.
  // Al reintentar debe reconocer la solicitud por su origen y NO duplicarla.
  { id: 'P09', req: 'RNF02', nombre: 'Interrupción después de registrar y antes de guardar el avance', correr(t) {
    t.interrumpirCursor('CAD_SOL'); t.pedir({ dia: '16/12/2026', hora: '10:00' });
    const err = t.bitacora().some(b => b.accion === 'Procesar entrada' && b.resultado === 'ERROR');
    t.avanzar(15); t.revisar();
    const n = t.citas().length, av = t.avisos().filter(a => a.tipo.startsWith('Solicitud')).length;
    return { obtenido: `error registrado: ${err ? 'sí' : 'no'}; al reintentar hay ${n} cita(s) y ${av} aviso(s) de registro`, pasa: err && n === 1 && av === 1 };
  } },
  // P10 · RNF02. Igual que P09 pero con el origen convertido en hora por Sheets (caso O10/O11).
  // V2.1 duplica la solicitud; V2.2 no, porque su origen (S…-F…) no se puede convertir.
  { id: 'P10', req: 'RNF02', nombre: 'Interrupción cuando Sheets convierte el origen en hora (caso observado en O10 y O11)', correr(t) {
    t.convertirSiempre(true);
    ['08:00', '09:00', '11:00', '12:00', '13:00', '16:00', '17:00', '18:00'].forEach(hora => t.pedir({ dia: '16/12/2026', hora })); // filas 2 a 9
    t.interrumpirCursor('CAD_SOL'); t.pedir({ dia: '16/12/2026', hora: '10:00' });              // fila 10, como O10
    const origen = ultima(t)['Origen solicitud#'];
    t.avanzar(15); t.revisar();
    const n = t.citas().filter(c => c['Hora#'] === '10:00').length;
    return { obtenido: `origen guardado como «${origen}»; al reintentar hay ${n} cita(s) de las 10:00: ${t.citas().filter(c => c['Hora#'] === '10:00').map(c => c.Estado).join(', ')}`, pasa: n === 1 };
  } },
  // P11 · RNF02 (solo V2.2). Una fila antigua con el origen convertido: al releer la respuesta no se
  // duplica, migrarOrigenes() la corrige y una segunda migración ya no cambia nada.
  { id: 'P11', req: 'RNF02', nombre: 'Migración de una fila anterior con origen convertido', soloNueva: true, correr(t) {
    t.pedir({ dia: '16/12/2026', hora: '10:00' });
    const h = t.hoja('Citas'), sol = t.hoja('Respuestas de formulario 1');
    h.escribir(2, 15, { duracion: true, h: sol.getSheetId(), m: 2 });           // así quedaron O10 y O11
    const antes = h.mostrar(2, 15);
    t.props.CAD_SOL = '1'; t.avanzar(15); t.revisar();                           // se vuelve a leer la misma respuesta
    const n = t.citas().length;
    t.api.migrarOrigenes();
    const despues = h.mostrar(2, 15);
    t.api.migrarOrigenes();
    const veces = t.bitacora().filter(b => b.accion === 'Migración de orígenes').map(b => b.detalle);
    return { obtenido: `antes «${antes}»; al releer la respuesta hay ${n} cita; después «${despues}»; migraciones: ${veces.join(' / ')}`,
      pasa: n === 1 && /^S\d+-F2$/.test(despues) && /^1 /.test(veces[0]) && /^0 /.test(veces[1]) };
  } },
  // P12 · RNF03. El cliente cambia el cierre a las 19:00 desde Configuración: 19:00 se rechaza y 18:00
  // se acepta. Aunque configure el descanso de 15 a 16, las 14:00 siguen bloqueadas (regla fija del caso).
  { id: 'P12', req: 'RNF03', nombre: 'Cambio del cliente: cierre a las 19:00 y descanso configurado a 15:00–16:00', correr(t) {
    t.configurar('hora_cierre', 19);
    t.pedir({ dia: '16/12/2026', hora: '19:00' }); t.pedir({ dia: '16/12/2026', hora: '18:00' });
    t.configurar('inicio_descanso', 15);
    t.pedir({ dia: '16/12/2026', hora: '14:00' });
    const e = estados(t);
    return { obtenido: `19:00 ${e[0]}; 18:00 ${e[1]}; 14:00 con descanso configurado 15–16: ${e[2]} (${t.citas()[2].Notas})`,
      pasa: e[0] === 'Rechazada' && e[1] === 'Agendada' && e[2] === 'Rechazada' };
  } },
  // P13 · RF08. Revisiones a las 19:50, 20:05 y 20:20: el reporte sale una sola vez, desde las 20:00,
  // gracias a la marca CAD_REPORTE_OK que se guarda en PropertiesService.
  { id: 'P13', req: 'RF08', nombre: 'Reporte diario: una sola vez entre 20:00 y 20:15', correr(t) {
    t.pedir({ dia: '16/12/2026', hora: '10:00' }); t.pedir({ dia: '16/12/2026', hora: '10:00' }); t.pedir({ dia: '20/12/2026', hora: '10:00' });
    const rep = () => t.correos.filter(c => c.to === 'consultorio@prueba.mx').length;
    t.poner('15/12/2026 19:50'); t.revisar(); const r1 = rep();
    t.poner('15/12/2026 20:05'); t.revisar(); const r2 = rep();
    t.poner('15/12/2026 20:20'); t.revisar(); const r3 = rep();
    const cuerpo = t.correos.find(c => c.to === 'consultorio@prueba.mx');
    return { obtenido: `19:50 ${r1}, 20:05 ${r2}, 20:20 ${r3} reportes; asunto «${cuerpo ? cuerpo.subject : '—'}»`, pasa: r1 === 0 && r2 === 1 && r3 === 1 && cuerpo && /2026-12-16/.test(cuerpo.subject) };
  } },
    // P14 · RF04, RF08 y RNF02 (agregada por José Ricardo). Lote mixto, fallo de un aviso y fallo del
    // primer envío del reporte. Pasa si el reporte sale una sola vez y sus totales y su detalle coinciden
    // con la hoja Citas.
    { id: 'P14', req: 'RF04, RF08, RNF02', nombre: 'Reporte conciliado tras lote mixto y fallos de correo', correr(t) {
    const dia = '16/12/2026';

    // Cinco solicitudes válidas, con una en lista de espera.
    t.fallarCorreo(1);
    t.pedir({ dia, hora: '09:00' });
    const falloInicial = t.avisos()[0].estado === 'Pendiente';

    ['10:00', '10:00', '11:00', '12:00'].forEach(
      hora => t.pedir({ dia, hora })
    );

    // Cinco solicitudes inválidas.
    ['14:00', '15:00', '09:30'].forEach(
      hora => t.pedir({ dia, hora })
    );
    t.pedir({ dia, hora: '16:00', tel: 'abc' });
    t.pedir({ dia, hora: '17:00', nombre: '' });

    // Recuperar el aviso inicial.
    t.avanzar(15);
    t.revisar();
    const recuperado = t.avisos()[0].estado === 'Enviado'
      && t.avisos()[0].intentos === 2;

    // Procesar recordatorios antes del reporte.
    t.poner('15/12/2026 19:50');
    t.revisar();

    const reportes = () => t.correos.filter(
      c => c.to === 'consultorio@prueba.mx'
    );

    // Simular un fallo en el primer envío del reporte.
    t.poner('15/12/2026 20:00');
    t.fallarCorreo(1);
    t.revisar();
    const falloReporte = reportes().length === 0
      && t.bitacora().some(
        b => b.accion === 'Reporte' && b.resultado === 'ERROR'
      );

    // Reintentar y comprobar que no se duplique.
    t.poner('15/12/2026 20:15');
    t.revisar();
    t.poner('15/12/2026 20:30');
    t.revisar();

    const citas = t.citas();
    const esperados = {
      Agendada: 0,
      Recordada: 4,
      Confirmada: 0,
      'En espera': 1,
      Ofrecida: 0,
      Liberada: 0,
      Cancelada: 0,
      'Sin respuesta': 0,
      Rechazada: 3,
      'Con error': 2
    };

    const correo = reportes()[0];
    const lineas = correo ? correo.body.split('\n') : [];

    const totalesOK = Object.entries(esperados).every(
      ([estado, cantidad]) =>
        citas.filter(c => c.Estado === estado).length === cantidad
        && lineas.includes(estado + ': ' + cantidad)
    );

    const detallesEsperados = citas.map(
      c => c['Hora#'] + ' | ' + c.Folio + ' | ' + c.Estado
    ).sort();

    const detallesCorreo = lineas.filter(
      l => /^\d{2}:\d{2} \| /.test(l)
    ).sort();

    const detalleOK = JSON.stringify(detallesEsperados)
      === JSON.stringify(detallesCorreo);

    return {
      obtenido: `Registros: ${citas.length}; aviso recuperado: ${recuperado}; fallo de reporte registrado: ${falloReporte}; reportes: ${reportes().length}; totales correctos: ${totalesOK}; detalle correcto: ${detalleOK}`,
      pasa: citas.length === 10 && falloInicial && recuperado
        && falloReporte && reportes().length === 1
        && totalesOK && detalleOK
    };
  } },
];

// Corre todos los escenarios sobre una versión del código. Si uno lanza un error, cuenta como «No pasa».
function correrTodo(ruta) {
  return escenarios.map(e => {
    let r;
    try { r = e.correr(nuevo(ruta)); } catch (err) { r = { obtenido: 'Error: ' + err.message, pasa: false }; }
    return { ...e, ...r };
  });
}

// Lee las rutas de la línea de comandos, corre las pruebas e imprime la tabla en Markdown
// (la misma que está en resultados.md).
const [ruta, rutaAnterior] = process.argv.slice(2);
const nueva = correrTodo(ruta);
const anterior = rutaAnterior ? correrTodo(rutaAnterior) : null;
const lineas = ['| Prueba | Requisito | Escenario | Obtenido | Pasa |' + (anterior ? ' Versión anterior |' : ''), '|---|---|---|---|---|' + (anterior ? '---|' : '')];
nueva.forEach((r, i) => {
  const ant = anterior ? (r.soloNueva ? ' No aplica |' : ` ${anterior[i].pasa ? 'Sí' : 'No'} |`) : '';
  lineas.push(`| ${r.id} | ${r.req} | ${r.nombre} | ${r.obtenido.replace(/\|/g, '/')} | ${r.pasa ? 'Sí' : 'No'} |${ant}`);
});
console.log(lineas.join('\n'));
console.log(`\nResultado: ${nueva.filter(r => r.pasa).length} de ${nueva.length} pruebas pasan` + (anterior ? `; versión anterior: ${anterior.filter((r, i) => !nueva[i].soloNueva && r.pasa).length} de ${nueva.filter(r => !r.soloNueva).length}` : '') + '.');
if (anterior) anterior.forEach((r, i) => { if (!r.pasa && !nueva[i].soloNueva) console.log(`\nVersión anterior, ${r.id}: ${r.obtenido}`); });
