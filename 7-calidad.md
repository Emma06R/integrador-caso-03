# Misión 7 · Calidad del software

**Empresa:** Cadencia.  
**Cliente ficticio:** Consultorio Dental Sonrisa Clara.  
**Caso:** 03 · Automatización de citas odontológicas.  
**Equipo:** José Ricardo Orozco Sauceda y Josué Emmanuel Ramírez Cruz.  
**Versiones evaluadas:** V2 ([ab67399](https://github.com/Emma06R/integrador-caso-03/commit/ab67399bf10018dcbab5e597723bdf997405a8a6)) y V2.1 ([3ae5409](https://github.com/Emma06R/integrador-caso-03/commit/3ae5409f856a3bd7e89e1f9d24ec696d8213faad)). V2.1 modifica la presentación de los avisos en texto plano, no las reglas de asignación. V2.2 ([d831bd5](https://github.com/Emma06R/integrador-caso-03/commit/d831bd5)) corrige los hallazgos de la revisión de código (sección 5) sin cambiar las reglas.  
**Corte de evidencias:** 6 de diciembre de 2026, 20:09:29 (hora de Ciudad de México, último evento registrado al consultar las hojas).  
**Documento:** informe final de calidad y resultados de la evaluación experimental del prototipo.

## 1. Método de evaluación

Se utilizan datos ficticios y buzones autorizados. Se contrastan los criterios de [3-requisitos.md](3-requisitos.md) con las marcas temporales de Citas, Bitácora, Notificaciones y las hojas originales de respuestas. Se excluyen los registros históricos de V1. Rechazar una solicitud por incumplir una regla no es un error del motor.

La comparación manual se realizó el 06/12/2026 con los cinco escenarios CP01–CP05 en una agenda independiente y con fecha de referencia simulada 05/12/2026 a las 21:00. Se simuló el trabajo de recepción: validar horario y disponibilidad, generar folio, registrar y preparar el aviso. El cronometraje fue realizado por el propio participante, sin verificación independiente. Se utilizan los tiempos finales anotados en Sheets; las tres capturas de Gmail muestran mensajes en redacción y no acreditan el envío efectivo de los cinco correos. Los tiempos automáticos terminan cuando MailApp acepta el envío, no cuando llega a la bandeja de entrada. La comparación es descriptiva y se limita a esta muestra.

| Prueba | Entrada (diciembre 2026) | Resultado esperado | Resultado manual | Manual (s) | Automático (s) | Manual conforme |
|---|---|---|---|---:|---:|---|
| CP01 / M-001 | 07/12, 10:00, primera solicitud | Agendada | Agendada | 178.63 | 8 | Sí |
| CP02 / M-002 | 07/12, 10:00, segunda solicitud | En espera, lugar 1 | Agendada | 176.76 | 8 | No |
| CP03 / M-003 | 07/12, 10:00, tercera solicitud | En espera, lugar 2 | Pendiente, lugar 2 | 194.66 | 9 | No |
| CP04 / M-004 | 13/12, 10:00, domingo | Rechazada | Agendada | 204.91 | 10 | No |
| CP05 / M-005 | 07/12, 15:00, descanso | Rechazada | Rechazada | 255.06 | 8 | Sí |
| **Total** | | | | **1010.02** | **43** | **2/5** |
| **Promedio** | | | | **202.004** | **8.60** | |

### Hallazgos del proceso manual

| Evidencia | Hallazgo | Consecuencia | Relación |
|---|---|---|---|
| M-002, hoja manual | Segunda reserva activa del 07/12 a las 10:00; falta espera 1. | Doble reserva. | RF03 |
| M-003, hoja manual | Estado «Pendiente» ajeno al catálogo; espera 2 sin espera 1. | Inconsistencia de la cola. | RF03 |
| M-004, hoja y correo | Se aceptó una cita en domingo. | Incumplimiento de restricción obligatoria. | RF02 |
| M-001, correo redactado | No aparece folio; falta tilde en «día». | Menor trazabilidad y detalle de redacción. | RF04 |
| M-004, correo redactado | Sin folio; aceptación incorrecta; «En una horas» en lugar de explicar el recordatorio de 24 h; faltan tildes. | Aviso contradictorio con las reglas. | RF02, RF04, RF05 |
| M-005, correo redactado | Rechazo correcto; «ha sido rechaza», «porfavor de solicitar», «15:00pm» y falta de tilde en «día». | Redacción y formato imprecisos. | RF04 |

Se identifican dos decisiones incorrectas, un estado inconsistente y una reserva activa duplicada adicional: tres de cinco registros no conformes. No se cuentan los errores de redacción como registros adicionales. Los tres correos manuales visibles tienen hallazgos, pero no se extrapolan a los otros dos. Las capturas de redacción registran tiempos intermedios de 02:45, 03:16 y 04:06 para M-001, M-004 y M-005; se utilizan los tiempos finales de Sheets. No se afirma que todos los correos automáticos estén libres de errores de redacción.

## 2. Indicadores de calidad

| Indicador | Antes (manual) | Después (automatizado) | Método |
|---|---|---|---|
| Tiempo promedio de procesamiento | 202.004 s (1010.02 / 5) | 8.60 s (43 / 5) | Cronometraje manual reportado y recepción hasta aceptación de aviso por MailApp, CP01–CP05. |
| Errores de procesamiento: registros no conformes | 3/5 (60%) | 0/5 (0%) | Comparación de estados y prioridad esperados frente a los observados. |
| Reservas activas duplicadas (indicador propio) | 1 | 0 | Reservas activas adicionales para la misma fecha y hora en CP01–CP03. |

**Reducción observada de tiempo:** `(202.004 - 8.60) / 202.004 × 100 = 95.74%`.

El proceso manual tomó 23.49 veces el tiempo automático. El ahorro total en los cinco registros fue 967.02 s (16 min 7.02 s). Los registros no conformes disminuyeron 60 puntos porcentuales en la muestra. No se utilizan los cinco minutos estimados en la Misión 2 como medición experimental ni se extrapolan los resultados a todas las operaciones futuras.

### Evidencia complementaria acumulada

Al corte se verificaron 26 solicitudes: 16 válidas (11 inicialmente Agendada y 5 En espera), 8 Rechazada y 2 Con error. Se incluyen dos solicitudes adicionales de la tarde del 06/12, una en espera y otra agendada para la demostración. Los estados iniciales se distinguen de los estados finales.

| Medición | Resultado |
|---|---:|
| Solicitudes registradas | 26 |
| Avisos iniciales aceptados por MailApp | 26/26, primer intento |
| Tiempo promedio de registro | 4.92 s (128 s / 26) |
| Tiempo máximo de registro | 6 s |
| Tiempo promedio hasta el envío | 8.54 s (222 s / 26) |
| Tiempo máximo hasta el envío | 11 s |
| Confirmaciones válidas de aceptación | 3, todas en 3 s |
| Rechazos autorizados de oferta | 1, en 3 s |
| Respuestas inválidas, repetidas o tardías ignoradas | 3 |

Estados de los 26 registros al consultar la agenda: 8 Agendada, 3 Confirmada, 3 En espera, 8 Rechazada, 2 Con error, 1 Liberada y 1 Cancelada. No se observaron dos reservas activas para la misma fecha y hora en esta muestra. Los tiempos tienen resolución de segundos; no incluyen confirmaciones, ofertas ni reportes dentro del promedio de solicitudes iniciales. La aceptación de correo por MailApp no garantiza recepción individual.

## 3. Tabla de pruebas ejecutadas

| Prueba | Requisito | Entrada | Esperado en el escenario | Obtenido | Pasa el escenario |
|---|---|---|---|---|---|
| CP01–CP03, CP14–CP18, CP20, CP19-R | RF01 | Diez solicitudes válidas | Folio único, registro y estado en menos de 120 s | Diez registros en 5, 5, 5, 5, 5, 4, 4, 4, 5 y 5 s | Sí |
| CP04 | RF02 | Domingo 13/12, 10:00 | Rechazada | Rechazada por día no laborable | Sí |
| CP05, CP21 | RF02 | 15:00 y 14:00 | Rechazadas | Rechazadas por descanso | Sí |
| CP22, CP23 | RF02 | 07:00 y 20:00 | Rechazadas | Fuera de atención | Sí |
| CP06 | RF02 | 09:30 | Rechazada | Hora no cerrada | Sí |
| CP20, CP14 | RF02 | 13:00 y 16:00 libres | Agendadas | Agendadas | Sí |
| CP27-R | RF02 | 06/12 10:19:44; cita 07/12 09:00 | Rechazada por anticipación insuficiente | Rechazada; 22 h 40 min 16 s de anticipación | Sí |
| CP01–CP03 | RF03 | Tres solicitudes para 07/12 10:00 | Una reserva y espera 1 y 2 | Agendada; En espera 1 y En espera 2 | Sí |
| CP01, CP31 y avisos acumulados | RF04 | Solicitudes de prueba | Aviso con datos y registro de envío | 26 avisos iniciales OK; recepción y contenido de casos seleccionados comprobados | Sí, para los envíos y contenidos comprobados |
| CP07, CP27, CP14 | RF05 | Citas del 07/12 a las 10:00, 08:00 y 16:00 | Recordatorio 24 h antes, ventana objetivo de 15 min; plazo de 2 h | 06/12 10:09:27, 08:09:27 y 16:09:28, respectivamente | Sí, para los recordatorios exitosos |
| CP08-A | RF06 | Confirmación de cita 07/12 08:00 | Aceptar en menos de 120 s | 10:08:01 → 10:08:04, 3 s | Sí |
| CP08-B / CP12-B | RF06 | Aceptación de oferta del tercer paciente | Confirmar en menos de 120 s | 12:33:18 → 12:33:21, 3 s | Sí |
| CP08-C | RF06 | Confirmación de cita 07/12 16:00 | Confirmar en menos de 120 s | 16:17:42 → 16:17:45, 3 s | Sí |
| CP09 | RF06 | Credencial incorrecta | Ignorar sin alterar cita | 10:39:04, IGNORADA: credencial inválida | Sí |
| CP29 | RF06 | Confirmación repetida | Ignorar | 11:47:12, IGNORADA; cita permaneció Confirmada | Sí |
| CP28 | RF06 | Respuesta tardía tras liberación | Ignorar sin recuperar horario | 12:35:49, IGNORADA por estado no autorizado o respuesta repetida; estados conservados | Sí para este escenario; no aísla el control temporal previo a liberar |
| CP10/11 | RF07 | Cita 07/12 10:00 no confirmada, dos en espera | Liberar y ofrecer al primero | Vencimiento 12:09:27; liberación 12:24:24; oferta 12:24:28 | Sí |
| CP12-A/B | RF07/RF06 | Rechazo de primera oferta y aceptación de segunda | Ofrecer al siguiente y confirmar | Segundo paciente Cancelada 12:31:30; tercero Ofrecida 12:31:34 y Confirmada 12:33:21 | Sí |
| CP13 | RF08 | Reporte del 07/12, enviado 06/12 | Uno, 20:00–20:15, consistente con agenda | 20:09:29, primer intento; 8 registros coincidentes y correo recibido | Sí |
| CP31 | RNF01 | Equipo local apagado, solicitud desde otro dispositivo | Procesar la solicitud en la nube | Solicitud 11:55:19, registro 11:55:25 y aviso 11:55:29; equipo local apagado según reporte del participante. Eventos temporales también registrados. | Sí, según evidencia y reporte del participante |
| CP26, CP25-R y solicitudes válidas | RNF02 | Teléfono inválido, fecha pasada y casos válidos | Registrar errores y continuar | Dos Con error con motivos; otras solicitudes procesadas | Sí, para los datos inválidos observados |
| Inspección de configuración | RNF03 | Hoja Configuración, código y exclusiones de Git | Separar parámetros operativos y excluir archivos privados | Configuración leída por el motor y exclusiones declaradas en .gitignore | Conforme en la inspección de los elementos indicados |

CP19 se ingresó a las 00:00 y fue correctamente rechazada; CP19-R comprobó las 12:00. CP24 y CP25 ingresaron el 09/12 y quedaron en espera; CP04 cubre el domingo y CP25-R la fecha pasada. CP27 inicialmente cumplía 24 h de anticipación y fue agendada; CP27-R comprobó la restricción. No se presentan entradas distintas como aprobaciones de los escenarios originales.

### Pruebas de regresión, recuperación y escenarios límite (V2.2)

Cubren los escenarios que no se habían ensayado: fallos de correo, reintentos, respuesta vencida antes de liberar, liberación sin candidato, lote mixto, cambio de configuración e interrupción a la mitad del proceso. Ejecutan el código real de `flujo/Codigo.gs` en un entorno simulado de Apps Script, porque un fallo de Gmail o una interrupción no se pueden provocar con seguridad en la nube. Detalle, entorno y forma de repetirlas: [pruebas/resultados.md](pruebas/resultados.md).

| Prueba | Requisito | Datos de entrada | Esperado | Obtenido | Pasa |
|---|---|---|---|---|---|
| P01 | RF01–RF03 | 12 solicitudes: tres al mismo horario, domingo, 14:00, 15:00, 07:00, 20:00, 09:30, con 23 h de anticipación, 13:00 y 16:00 | Una reserva y espera 1 y 2; siete rechazos; 12 avisos | Igual al esperado; una sola reserva activa a las 10:00 | Sí |
| P02 | RNF02 | 5 solicitudes válidas y 5 con teléfono, correo, nombre, fecha u hora inválidos | 5 Agendada, 5 Con error y el flujo continúa | 5 Agendada y 5 Con error, cada una con su motivo | Sí |
| P03 | RF05, RF06 | Cita a las 10:00 del día siguiente; revisiones a las 09:50 y 10:05; confirmación y confirmación repetida | Recordatorio solo dentro de las 24 h; plazo de 2 h; Confirmada; repetida ignorada | Agendada a las 09:50, Recordada a las 10:05, Confirmada; la repetida se ignoró | Sí |
| P04 | RF06 | Credencial falsa; respuesta enviada a las 12:10 con vencimiento a las 12:05, antes de la revisión que libera | Ambas ignoradas; la cita sigue Recordada y después se libera | Ignoradas por credencial y por estar fuera de plazo; Liberada a las 12:15 | Sí |
| P05 | RF07 | Tres pacientes al mismo horario; el primero no confirma, el segundo rechaza, el tercero acepta y el primero responde tarde | Oferta en orden, sin doble asignación | Liberada, Cancelada y Confirmada; una sola reserva activa en cada paso | Sí |
| P06 | RF07 | Cita sin confirmar y sin nadie en espera | Liberada, sin ofertas ni errores | Liberada, 0 ofertas, 0 errores | Sí |
| P07 | RF04 | Aviso de registro con un fallo de correo y con tres fallos seguidos | Reintento a los 15 min; Error final al tercer fallo | Pendiente → Enviado al segundo intento; Error final al tercero | Sí |
| P08 | RF05 | Fallo de correo en el recordatorio | No inicia el plazo; reintento a los 15 min; plazo desde el envío real | Agendada con 1 intento; Recordada a los 15 min con vencimiento 2 h después del envío real | Sí |
| P09 | RNF02 | Interrupción después de registrar y antes de guardar el avance | Al reintentar no se duplica la cita ni el aviso | 1 cita y 1 aviso | Sí |
| P10 | RNF02 | Igual que P09, con el origen convertido en hora por Sheets (caso de O10 y O11) | Sin duplicado | V2.2: 1 cita. V2.1: 2 citas (la misma solicitud quedó Agendada y En espera) | Sí en V2.2; No en V2.1 |
| P11 | RNF02 | Registro anterior con origen convertido; lectura repetida y `migrarOrigenes()` dos veces | Sin duplicado; origen convertido a texto; la segunda migración no cambia nada | 1 cita; `S406281885-F2`; 1 y 0 identificadores normalizados | Sí |
| P12 | RNF03 | Cierre cambiado a las 19:00 y descanso configurado a 15:00–16:00 | 19:00 rechazada, 18:00 aceptada; 14:00 sigue rechazada | Igual al esperado | Sí |
| P13 | RF08 | Revisiones a las 19:50, 20:05 y 20:20 | Un solo reporte, entre 20:00 y 20:15 | 0, 1 y 1 reportes | Sí |

**Prueba en vivo de V2.2 (10/12/2026):** se pegó V2.2 en Apps Script, se ejecutó `migrarOrigenes()` una vez y se comprobó en la nube el ciclo de recordatorio y confirmación. Para no esperar 24 h, `horas_recordatorio` se subió de forma temporal a 48 y se regresó a 24 al terminar.

## 4. Evidencias temporales verificadas

| Hora del 06/12/2026 | Folio de prueba | Evento | Resultado |
|---|---|---|---|
| 08:09:27 | C2-FC1F53FA-A31 | Recordatorio 07/12 08:00 | OK; 9 min 27 s después del objetivo; vence 10:09:27 |
| 10:08:01–10:08:04 | C2-FC1F53FA-A31 | Confirmación | Aceptada, 3 s |
| 10:08:08 | C2-FC1F53FA-A31 | Aviso de confirmación | OK |
| 10:09:27 | C2-16EDAA87-D39 | Recordatorio 07/12 10:00 | OK; vence 12:09:27 |
| 10:19:44–10:19:53 | C2-E004D011-FF2 | Solicitud sin anticipación suficiente | Rechazada y notificada |
| 10:39:01–10:39:04 | C2-16EDAA87-D39 | Credencial incorrecta | IGNORADA |
| 11:47:08–11:47:12 | C2-FC1F53FA-A31 | Confirmación repetida | IGNORADA |
| 11:55:19–11:55:29 | C2-6A8F4AB0-62A | Solicitud y aviso | Agendada; registro 6 s, aviso 10 s |
| 12:24:24 | C2-16EDAA87-D39 | Vencimiento y liberación | OK; 14 min 57 s después del vencimiento |
| 12:24:28 | C2-00F06E22-A9F | Primera oferta | OK; plazo de 2 h |
| 12:24:30 | C2-16EDAA87-D39 | Aviso de plazo vencido | OK |
| 12:31:27–12:31:30 | C2-00F06E22-A9F | Rechazo autorizado | Cancelada, 3 s |
| 12:31:34 | C2-6563B5B8-AA5 | Segunda oferta | OK, 4 s después de la cancelación |
| 12:31:36 | C2-00F06E22-A9F | Aviso de cancelación | OK |
| 12:33:18–12:33:21 | C2-6563B5B8-AA5 | Aceptación de oferta | Confirmada, 3 s |
| 12:33:26 | C2-6563B5B8-AA5 | Aviso de confirmación | OK |
| 12:35:46–12:35:49 | C2-16EDAA87-D39 | Respuesta tardía tras liberación | IGNORADA; no recupera el horario |
| 15:55:54–15:56:05 | C2-7C904D40-476 | Solicitud adicional | En espera, aviso OK |
| 16:05:40–16:05:48 | C2-8ADAA9F6-9F5 | Solicitud de demostración | Agendada, aviso OK |
| 16:09:28 | C2-E0D0D376-8E7 | Recordatorio 07/12 16:00 | OK; 9 min 28 s después del objetivo |
| 16:17:42–16:17:45 | C2-E0D0D376-8E7 | Confirmación | Aceptada, 3 s |
| 16:17:48 | C2-E0D0D376-8E7 | Aviso de confirmación | OK |
| 20:09:29 | — | Reporte 07/12/2026 | OK, primer intento; dentro de la ventana |

### CP13 · Conciliación del reporte diario

Se contrastó el correo recibido con la agenda. El correo presenta ocho registros del 07/12, con tres confirmaciones, tres rechazos, una liberación y una cancelación. Los demás estados tienen total cero. La bitácora registra un solo reporte satisfactorio para esa fecha objetivo al corte. El retraso respecto de las 20:00 fue de 9 min 29 s, dentro de la ventana prevista.

| Hora | Folio | Estado en Citas y correo |
|---|---|---|
| 08:00 | C2-FC1F53FA-A31 | Confirmada |
| 09:00 | C2-E004D011-FF2 | Rechazada |
| 09:30 | C2-7A030CB3-98C | Rechazada |
| 10:00 | C2-16EDAA87-D39 | Liberada |
| 10:00 | C2-00F06E22-A9F | Cancelada |
| 10:00 | C2-6563B5B8-AA5 | Confirmada |
| 15:00 | C2-F0A9FB05-F6E | Rechazada |
| 16:00 | C2-E0D0D376-8E7 | Confirmada |

Solo las tres citas confirmadas representan reservas activas en la agenda del 07/12; las demás filas documentan solicitudes y su resultado. El reporte incluye todos los estados para facilitar la trazabilidad, no ocho consultas confirmadas.

La evidencia se conserva en las hojas y buzones de prueba privados. Se evita publicar direcciones de correo, credenciales, enlaces de confirmación o datos personales. El [video de demostración](https://youtu.be/Cg82hqvKNJo) se encuentra enlazado desde el README.
### Evidencias complementarias posteriores a la entrega

Fecha de verificación: 12 de diciembre de 2026.

Se consultaron nuevamente las hojas Citas, Bitácora y Notificaciones para comprobar la continuidad operativa de Cadencia y la implementación de las correcciones V2.2.

| Fecha y hora | Evento | Resultado |
|---|---|---|
| 08/12/2026 10:24:26 | Vencimiento sin candidatos en espera | Horario liberado correctamente |
| 08/12/2026 11:24:34 | Reasignación de horario | Oferta enviada al paciente en espera |
| 08/12/2026 14:39:34 | Vencimiento de oferta anterior | Nueva oferta al siguiente candidato |
| 10/12/2026 19:13:17 | Migración de identificadores V2.2 | 26 identificadores normalizados |
| 10/12/2026 19:23:05 | Nueva solicitud V2.2 | Cita agendada en 5 segundos |
| 10/12/2026 19:23:07 | Notificación inicial | Envío aceptado en 7 segundos desde la solicitud |
| 11/12/2026 10:09:35 | Recordatorio automático | Envío satisfactorio |
| 11/12/2026 10:22:27 | Confirmación de cita | Procesada en 3 segundos |
| 11/12/2026 20:09:28 | Reporte diario | Generado correctamente |

#### Resultados acumulados

- 27 solicitudes registradas.
- 27 avisos iniciales aceptados por MailApp en el primer intento.
- 4 confirmaciones válidas.
- 26 identificadores anteriores migrados correctamente.
- 27 registros con identificadores normalizados.
- 6 reportes diarios consecutivos generados dentro de la ventana establecida, del 6 al 11 de diciembre.
- 14 de 14 pruebas de regresión y recuperación satisfactorias en un entorno simulado.

La prueba CP31 del 6 de diciembre acredita el procesamiento de una solicitud desde un dispositivo móvil con el equipo local apagado, según el reporte del participante y los registros temporales del sistema. La verificación independiente se contempla durante la demostración ante el docente.

Se conservan las mediciones y los 26 registros de la evaluación original. Las evidencias posteriores complementan dicha evaluación sin sustituir sus resultados históricos.
## 5. Revisión cruzada del código

Cada integrante revisa lo que hizo el otro, con la tabla de la guía. Lo que se encontró se corrigió y se anotó el commit.

### 5.1 Revisión de Josué al código de José Ricardo (`Codigo.gs` V2.1)

Revisión realizada el 10/12/2026, apoyada en una revisión técnica asistida del código y en las pruebas de [pruebas/](pruebas/resultados.md).

| Revisión | Sí / No | Dónde (archivo y línea) | Commit de la corrección |
|---|---|---|---|
| Hay lógica repetida en dos o más lugares | Sí | `Codigo.gs` V2.1: la misma regla contra fórmulas en `cambiar_` (línea 410) y `textoCelda_` (línea 419); el mismo cierre de plazo en `revisarCitas_` (líneas 179 y 187); la consulta de lista de espera repetida en `procesarSolicitud_` (línea 130) | [d831bd5](https://github.com/Emma06R/integrador-caso-03/commit/d831bd5): `protegerTexto_`, `cerrarPlazo_` y uso de `espera_` |
| Hay archivos o código que no se usan | No | Las 47 funciones de `Codigo.gs` se llaman desde otra función o se ejecutan a mano (`prepararEntorno`, `configurar`, `migrarOrigenes`); `/flujo` solo contiene código, manifiesto y registro de versiones | No aplica |
| Las versiones del archivo coinciden con la ficha del stack | No, se corrigió | `5-herramientas.md` citaba el commit `ab67399` en dos lugares y `3ae5409` en otro; el manifiesto no estaba anexado | [b97c997](https://github.com/Emma06R/integrador-caso-03/commit/b97c997) |
| Hay páginas web, HTML o archivos de interfaz que el proyecto no pide | No | Los correos se envían en texto plano (`body`) desde `enviarCorreo_`; no hay páginas ni archivos HTML | No aplica |
| Hallazgo adicional: el origen de la solicitud se guarda en un formato que Sheets convierte en hora | Sí | `consumir_` (líneas 116–117) y `procesarSolicitud_` (línea 124): `406281885:10` se mostró como `406281885:10:00` en O10 y O11, y la comparación estricta fallaba | [d831bd5](https://github.com/Emma06R/integrador-caso-03/commit/d831bd5): origen `S<hoja>-F<fila>`, comparación normalizada y `migrarOrigenes()`; comprobado en P10 y P11 |


### 5.2 Revisión de José Ricardo al trabajo de Josué

**Fecha de revisión:** 12 de diciembre de 2026.

Se revisaron con asistencia técnica las correcciones de Cadencia V2.2, la documentación actualizada y las pruebas de regresión y recuperación. Se reprodujeron localmente las 13 pruebas, obteniendo resultados satisfactorios en todos los escenarios evaluados.

| Revisión | Sí / No | Dónde (archivo y línea) | Commit de la corrección |
|---|---|---|---|
| Hay lógica repetida en dos o más lugares | No en los hallazgos revisados | Codigo.gs, líneas 199, 416, 447 y 449. Se centralizaron las reglas de vencimiento y protección de texto. | d831bd5 |
| Hay archivos o código que no se usan | No se identificaron en los componentes revisados | Codigo.gs y carpeta pruebas. Los archivos de simulación se utilizan para verificar el funcionamiento. | No aplica |
| Las versiones del archivo coinciden con la ficha del stack | Sí | 5-herramientas.md y flujo/versiones.md. Versiones comprobadas mediante PowerShell. | Evidencia de versiones y sincronización |
| Hay páginas web, HTML o archivos de interfaz que el proyecto no pide | No | Codigo.gs utiliza Forms, Sheets y correo en texto plano. | No aplica |
| Hallazgo adicional: cobertura del reporte diario | Sí | pruebas/ejecutar.js, líneas 152–160. P13 verifica la generación única del reporte, pero no concilia todo su contenido después de un lote mixto y un fallo de correo. | Ampliación de pruebas |

**Evidencia de reproducción independiente:**

![Resultados de las 13 pruebas de regresión](pruebas-regresion-v22.png)

La revisión confirma los resultados de las pruebas simuladas y la sincronización del código desplegado con el repositorio, sin diferencias de contenido al ignorar los saltos de línea.

#### Corrección del hallazgo de la revisión recíproca

Se incorporó la prueba P14 mediante el commit [bcbcd4f](https://github.com/Emma06R/integrador-caso-03/commit/bcbcd4f6d8ab2acbeb6ad0932b37a8daa08bd4ab).

La ejecución del 12 de diciembre confirmó la recuperación ante fallos de correo y la coincidencia de los totales, folios, horarios y estados del reporte con la agenda simulada.

**Resultado final: 14/14 pruebas satisfactorias.**

![Evidencia de la validación final](pruebas-finales-v22.png)

**Estado del hallazgo:** corregido y verificado mediante pruebas simuladas.
### Límites técnicos que no dependen del código

Sheets y MailApp no ofrecen una transacción única: si la plataforma falla justo después de enviar un correo y antes de guardar su resultado, ese aviso podría repetirse. Las cuotas diarias de correo y la puntualidad de los activadores (ventana de hasta 15 minutos) también son límites de la plataforma.

## 6. Alcance de la validación

La columna «Pasa» se refiere a la entrada y al resultado efectivamente observados. Los escenarios que en la entrega del 7 de diciembre no estaban cubiertos ya tienen prueba:

| Escenario pendiente en la entrega anterior | Cómo se cubre ahora |
|---|---|
| RF04 y RF05: fallo controlado de envío y reintentos | P07 y P08 |
| RF06: respuesta vencida antes de la revisión que libera | P04 |
| RF07 (CP30): liberación sin candidato elegible | P06 |
| RNF02: lote de 5 solicitudes válidas y 5 inválidas, y fallo simulado de correo | P02, P07 y P08 |
| RNF03 (CP32): cambio de la hora de cierre a las 19:00 | P12 |
| Recuperación ante interrupciones y regresión de la corrección | P09, P10 y P11, con comparación contra V2.1 |

Quedan para la demostración en vivo: el flujo completo con los datos nuevos del docente y la verificación independiente de que las computadoras del equipo están apagadas (RNF01). La medición manual de la sección 1 debe repetirse con un segundo observador que cronometre.

## 7. Conclusión

Cadencia demuestra el ciclo principal de automatización: registro de solicitudes, aplicación de restricciones, prioridad de espera, recordatorios, confirmaciones, liberación y reasignación de horarios, y reporte diario. La evidencia acumulada incluye 26 solicitudes con sus 26 avisos iniciales aceptados por MailApp en el primer intento, tres confirmaciones válidas procesadas en tres segundos cada una y el reporte diario recibido y conciliado.

La comparación de cinco registros evidencia una reducción del tiempo del 95.74%, una disminución de registros no conformes de 60% a 0% y la eliminación de la reserva duplicada observada en la muestra, con las limitaciones metodológicas indicadas. Con V2.2 se corrigieron los hallazgos de la revisión de código y se agregaron 13 pruebas de regresión y recuperación. Cadencia constituye un prototipo funcional de automatización en la nube, con código sincronizado con GitHub y video de demostración; no se declara una validación exhaustiva ni disponibilidad para producción clínica real.
