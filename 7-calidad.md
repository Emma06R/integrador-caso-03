# Misión 7 · Calidad del software

**Empresa:** Cadencia.  
**Cliente ficticio:** Consultorio Dental Sonrisa Clara.  
**Caso:** 03 · Automatización de citas odontológicas.  
**Equipo:** José Ricardo Orozco Sauceda y Josué Emmanuel Ramírez Cruz.  
**Versión evaluada:** V2, publicada en el [commit ab67399](https://github.com/Emma06R/integrador-caso-03/commit/ab67399bf10018dcbab5e597723bdf997405a8a6).  
**Corte de evidencias automáticas:** 6 de diciembre de 2026, 10:39:04 (hora de Ciudad de México).  
**Medición manual:** 6 de diciembre de 2026; cinco registros y evidencias del proyecto.  
**Estado:** borrador actualizado con medición manual; faltan escenarios temporales y revisión cruzada.

## 1. Método de evaluación

Se usan datos ficticios y buzones de prueba autorizados. La evaluación contrasta los criterios de [3-requisitos.md](3-requisitos.md) con las marcas temporales de las hojas Citas, Bitácora y Notificaciones. Las filas históricas de V1 no se incluyen. Se diferencia la respuesta inválida del usuario de un fallo de procesamiento: rechazar una solicitud que incumple las reglas no es un error del motor.

La comparación manual se realizó con los mismos cinco escenarios CP01–CP05, en una agenda independiente y con fecha de referencia simulada 05/12/2026 a las 21:00. Se simuló el trabajo de recepción del consultorio y se registró el tiempo de cada operación mediante cronómetro. La medición fue autocronometrada y no cuenta con verificación independiente. El procedimiento previsto comprende validación de horario y disponibilidad, generación de folio, registro y redacción/envío del aviso. Se utilizan los tiempos finales anotados en la captura de Sheets, no las lecturas intermedias de las capturas de Gmail. Las tres capturas de correo muestran la redacción antes de enviar; no acreditan por sí solas el envío efectivo de los cinco mensajes. Los tiempos manuales corresponden a los registros del cronometraje experimental. Los tiempos automáticos terminan cuando MailApp acepta el envío, no cuando llega a la bandeja del destinatario. Por ello la comparación es descriptiva y limitada a esta muestra.

| Prueba | Entrada (diciembre 2026) | Resultado esperado | Resultado manual observado | Tiempo manual (s) | Tiempo automático (s) | Registro manual conforme |
|---|---|---|---|---:|---:|---|
| CP01 / M-001 | 07/12, 10:00, primera solicitud | Agendada | Agendada | 178.63 | 8 | Sí |
| CP02 / M-002 | 07/12, 10:00, segunda solicitud | En espera, lugar 1 | Agendada | 176.76 | 8 | No |
| CP03 / M-003 | 07/12, 10:00, tercera solicitud | En espera, lugar 2 | Pendiente, lugar 2 | 194.66 | 9 | No: estado y coherencia de espera |
| CP04 / M-004 | 13/12, 10:00, domingo | Rechazada | Agendada | 204.91 | 10 | No |
| CP05 / M-005 | 07/12, 15:00, descanso | Rechazada | Rechazada | 255.06 | 8 | Sí |
| **Total** | | | | **1010.02** | **43** | **2/5 conformes** |
| **Promedio** | | | | **202.004** | **8.60** | |

### Hallazgos del proceso manual

Se conservan los registros originales y se evalúan sin corregirlos retrospectivamente. Los hallazgos se agrupan por registro afectado para evitar contar varias veces un mismo error.

| Evidencia | Hallazgo | Consecuencia | Relación |
|---|---|---|---|
| M-002, hoja manual | Segunda reserva activa para 07/12 10:00; no se asignó espera 1. | Doble reserva del mismo horario. | RF3 |
| M-003, hoja manual | Estado «Pendiente» no pertenece al catálogo de estados; figura espera 2 sin un registro en espera 1. | Inconsistencia de la cola. El lugar 2 sí corresponde al escenario esperado si M-002 estuviera en espera 1. | RF3 |
| M-004, hoja manual y correo | Se agendó y se comunicó como aceptada una cita en domingo 13/12/2026. | Incumplimiento de una restricción obligatoria. | RF2 |
| M-001, correo redactado | No aparece folio en el cuerpo ni en el asunto; «día» sin tilde. | Aviso menos trazable; detalle de redacción. | RF4 |
| M-004, correo redactado | No aparece folio; comunica una aceptación incorrecta y anuncia confirmación «En una horas» en vez de indicar el recordatorio programado 24 h antes; faltan tildes en «día», «estará» y «confirmación», entre otros detalles. | Mensaje contradictorio con la regla de negocio y comunicación imprecisa. | RF2, RF4, RF5 |
| M-005, correo redactado | Motivo de rechazo correcto; contiene «ha sido rechaza», «porfavor de solicitar» y «15:00pm» (mezcla formatos de 24 y 12 h); falta tilde en «día». | Errores de redacción y formato, sin alterar la decisión correcta. | RF4 |

La hoja manual contiene dos decisiones de negocio incorrectas (M-002 y M-004) y un estado no estandarizado (M-003). En total hay tres de cinco registros no conformes y una reserva activa adicional duplicada. No se cuentan como fallos del sistema los rechazos correctos. Los tres correos visibles presentan al menos un hallazgo de contenido o redacción; no se extrapola el resultado a los otros dos mensajes, cuyo contenido no se aportó. Las omisiones y redacción de los avisos se analizan aparte del indicador de registros no conformes. No se afirma que la automatización tenga cero errores de redacción: no se revisaron todos sus mensajes.

Las evidencias son una captura de la hoja manual y tres capturas de correos en redacción, correspondientes a M-001, M-004 y M-005. En las capturas de correo se observan tiempos intermedios 02:45, 03:16 y 04:06, respectivamente; los tiempos finales reportados son los anotados en Sheets. Las imágenes originales contienen direcciones de correo y deben mantenerse privadas; si se agregan al repositorio, se deben ocultar los datos personales y las credenciales antes de publicar.

## 2. Indicadores de calidad

| Indicador | Antes (a mano) | Después (automatizado) | Cómo se midió |
|---|---|---|---|
| Tiempo promedio por operación | 202.004 s (1010.02 s / 5) | 8.60 s (43 s / 5) | Cronometraje manual reportado y diferencia entre recepción y envío del aviso de CP01–CP05. |
| Errores de procesamiento: registros no conformes | 3 de 5 (60%); dos decisiones incorrectas y un estado inconsistente | 0 de 5 (0%) en los registros observados | Contraste de estados y orden de espera contra el resultado esperado de CP01–CP05. Los hallazgos de correo se registran aparte. |
| Reservas activas duplicadas (indicador propio) | 1 | 0 | Contar reservas activas adicionales para una misma fecha y hora; CP01–CP03 incluyen un conflicto intencional. |

La reducción observada de tiempo es `(202.004 - 8.60) / 202.004 × 100 = 95.74%`. El tiempo manual fue 23.49 veces el automático. En cinco operaciones se observaron 967.02 s de ahorro (16 min 7.02 s). Los registros no conformes disminuyeron 60 puntos porcentuales en esta muestra, y se evitó la única reserva duplicada observada. Los cinco minutos estimados en la Misión 2 no se presentan como medición experimental. Los resultados no constituyen una garantía para toda operación futura.

### Evidencia complementaria acumulada

Al corte se registraron 23 solicitudes V2: 13 válidas (9 aceptadas inicialmente y 4 en espera), 8 rechazadas y 2 clasificadas Con error por datos o fechas inválidos. Los estados iniciales no equivalen a la agenda actual, pues después se procesaron recordatorios y una confirmación.

| Medición | Resultado |
|---|---:|
| Solicitudes registradas | 23 |
| Avisos de solicitud registrados como enviados | 23/23, primer intento |
| Tiempo promedio de registro | 4.83 s (111 s / 23) |
| Tiempo máximo de registro | 6 s |
| Tiempo promedio hasta el envío | 8.39 s (193 s / 23) |
| Tiempo máximo hasta el envío | 10 s |

Los tiempos se calculan a partir de las marcas registradas, con resolución de segundos. No se incluyen recordatorios, confirmaciones u ofertas en el promedio de las solicitudes iniciales. Las notificaciones de solicitud se distinguen de los demás correos. La ausencia de errores observados en esta muestra no garantiza ausencia de errores futuros.

## 3. Tabla de pruebas

| Prueba | Requisito | Datos de entrada | Esperado | Obtenido | Pasa |
|---|---|---|---|---|---|
| CP01, CP02, CP03, CP14–CP18, CP20, CP19-R | RF1 | Diez solicitudes válidas | Folios únicos, registro y estado en menos de 120 s | Diez registros; tiempos respectivos 5, 5, 5, 5, 5, 4, 4, 4, 5 y 5 s | Sí |
| CP04 | RF2 | Domingo 13/12, 10:00 | Rechazada | Rechazada: el consultorio no atiende ese día | Sí |
| CP05, CP21 | RF2 | 15:00 y 14:00 | Rechazadas | Rechazadas por descanso | Sí |
| CP22, CP23 | RF2 | 07:00 y 20:00 | Rechazadas | Fuera de atención | Sí |
| CP06 | RF2 | 09:30 | Rechazada | Hora no cerrada | Sí |
| CP20, CP14 | RF2 | 13:00 y 16:00 disponibles | Agendadas | Agendadas | Sí |
| CP27-R | RF2 | Solicitud 06/12 10:19:44; cita 07/12 09:00 | Rechazada por menos de 24 h | Rechazada, 22 h 40 min 16 s de anticipación | Sí |
| CP01–CP03 | RF3 | Tres solicitudes para 07/12 10:00 | Una reserva, espera 1 y 2 | Agendada, En espera 1 y En espera 2 | Sí |
| CP01 y registro de 23 avisos | RF4 | Solicitudes de prueba | Aviso con folio, estado, fecha y hora; registro del resultado | Captura de CP01 con datos correctos; 23 envíos registrados | Parcial: comprobar contenido restante y fallo/reintento |
| CP07 | RF5 | Cita 07/12 10:00 | Recordatorio 06/12 10:00–10:15, plazo 2 h | Recordada 10:09:27; vencimiento aproximado 12:09:27 | Parcial: falta fallo de envío |
| CP08-A | RF6 | Cita 07/12 08:00, enlace recibido | Aceptación válida en menos de 120 s | Respuesta 10:08:01, confirmación 10:08:04; 3 s | Sí para este escenario |
| CP09 | RF6 | Folio de 07/12 10:00 y credencial inválida | Ignorar sin alterar cita ni espera | 10:39:04: IGNORADA, Credencial inválida; estado Recordada y espera intactos | Sí |
| CP08-B/C | RF6 | Otras dos confirmaciones válidas | Tres confirmaciones válidas acumuladas, cada una en menos de 120 s | Pendiente | Pendiente |
| CP28/29 | RF6 | Respuesta vencida y respuesta duplicada | Ignorar sin cambios indebidos | Pendiente | Pendiente |
| CP10/11 | RF7 | Cita 07/12 10:00 sin confirmar y dos en espera | Liberación y oferta al primero | Pendiente al corte | Pendiente |
| CP12 | RF7/RF6 | Rechazo de primera oferta y aceptación de segunda | Oferta al siguiente y cita Confirmada | Pendiente | Pendiente |
| CP30 | RF7 | Cita sin candidato elegible o sin aceptación | Horario libre | Pendiente | Pendiente |
| CP13 | RF8 | Reporte del día siguiente | Uno, 20:00–20:15, consistente con agenda | Reporte 05/12 a las 20:54:27, tras instalación; falta comprobar ventana y contenido | Parcial |
| CP31 | RNF1 | Computadoras apagadas y formulario desde otro dispositivo | Solicitud y evento temporal automáticos | Activadores observados; prueba con equipos apagados no documentada | Parcial |
| CP26, CP25-R y solicitudes válidas | RNF2 | Teléfono inválido y fecha pasada, más registros válidos | Registrar errores sin detener el flujo | Con error con motivo; otras solicitudes procesadas | Parcial: falta lote controlado de 5 válidas/5 inválidas y fallo simulado de correo |
| CP32 | RNF3 | Cierre configurado a 19:00, restricciones y revisión de secretos | Rechazar 19:00 sin editar código; conservar restricciones y proteger datos | Configuración y .gitignore existentes; falta prueba de cambio y revisión cruzada | Parcial |

Pruebas con entrada distinta al plan original: CP19 ingresó a las 00:00 y fue correctamente rechazada; CP19-R confirmó las 12:00. CP24 y CP25 ingresaron el 09/12 y quedaron en espera; la restricción de domingo quedó cubierta por CP04 y la fecha pasada por CP25-R. CP27 inicialmente se hizo con más de 24 h y fue agendada; CP27-R comprobó la regla. No se contabilizan las entradas distintas como aprobaciones de los escenarios originalmente previstos.

## 4. Evidencias temporales verificadas

| Fecha/hora (06/12/2026) | Folio de prueba | Evento | Resultado |
|---|---|---|---|
| 08:09:27 | C2-FC1F53FA-A31 | Recordatorio de la cita del 07/12 08:00 | OK, 9 min 27 s después del objetivo |
| 10:08:01–10:08:04 | C2-FC1F53FA-A31 | Respuesta válida | Confirmada dentro de plazo; 3 s |
| 10:08:08 | C2-FC1F53FA-A31 | Aviso de confirmación | OK |
| 10:09:27 | C2-16EDAA87-D39 | Recordatorio de la cita del 07/12 10:00 | OK, 9 min 27 s después del objetivo |
| 10:19:44–10:19:53 | C2-E004D011-FF2 | Solicitud de anticipación insuficiente | Rechazada y notificada |
| 10:39:01–10:39:04 | C2-16EDAA87-D39 | Respuesta con credencial inválida | IGNORADA; reserva y espera conservadas |

No se publican credenciales de confirmación, direcciones de correo de prueba ni datos personales. La evidencia detallada se conserva en el entorno de pruebas privado.

## 5. Revisión cruzada del código

La guía requiere que cada integrante revise lo que hizo el otro. Esta sección se completa después de la revisión real; no se atribuyen revisiones ni correcciones que todavía no se han realizado. Referencia del código: [Codigo.gs](flujo/Codigo.gs), [appsscript.json](flujo/appsscript.json), [versiones.md](flujo/versiones.md), [.gitignore](.gitignore).

| Revisión | Sí / No | Dónde (archivo y línea) | Commit de la corrección |
|---|---|---|---|
| Hay lógica repetida en dos o más lugares | Pendiente | Por revisar | — |
| Hay archivos o código que no se usan | Pendiente | Por revisar | — |
| Las versiones del archivo coinciden con la ficha del stack | Pendiente de revisión cruzada | flujo/versiones.md, flujo/appsscript.json, 5-herramientas.md | — |
| Hay páginas web, HTML o archivos de interfaz que el proyecto no pide | Pendiente | Por revisar | — |
| Hay contraseñas o datos fijos escritos dentro del código | Pendiente | Por revisar; distinguir constantes operativas de secretos | — |

**Revisó el trabajo de Ricardo:** pendiente de registrar por Emmanuel.  
**Revisó el trabajo de Emmanuel:** pendiente de registrar por Ricardo.  
**Fecha y hallazgos:** pendientes. Cualquier corrección del flujo activo requiere nueva exportación, commit y actualización de versiones.

## 6. Cierre

La evidencia al corte acredita la recepción automática, las restricciones, el orden de espera, los recordatorios observados y una confirmación válida e inválida correctamente procesadas. Todavía no acredita por completo los requisitos RF4–RF8 ni RNF1–RNF3. La comparación de cinco registros evidencia mejoras de tiempo y consistencia en el escenario evaluado, con las limitaciones metodológicas descritas en la sección 1. El resultado forma parte del trabajo integrador del equipo Cadencia. Completar las pruebas pendientes, la revisión cruzada y la evidencia del video antes de declarar cerrada la misión.
