# Misión 7 · Calidad del software

**Empresa:** Cadencia.  
**Cliente ficticio:** Consultorio Dental Sonrisa Clara.  
**Caso:** 03 · Automatización de citas odontológicas.  
**Equipo:** José Ricardo Orozco Sauceda y Josué Emmanuel Ramírez Cruz.  
**Versiones evaluadas:** V2 ([ab67399](https://github.com/Emma06R/integrador-caso-03/commit/ab67399bf10018dcbab5e597723bdf997405a8a6)) y V2.1 ([3ae5409](https://github.com/Emma06R/integrador-caso-03/commit/3ae5409f856a3bd7e89e1f9d24ec696d8213faad)). V2.1 modifica la presentación de los avisos en texto plano, no las reglas de asignación.  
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

## 5. Revisión cruzada del código

**Revisión reportada por Josué Emmanuel Ramírez Cruz:** recibió el código fuente V2.1 y comunicó a Ricardo que lo consideraba correcto, sin observaciones. No se dispone de una lista individual de comprobaciones o correcciones de esa revisión.  
**Alcance de la revisión entre integrantes:** se cuenta con la valoración comunicada por Emmanuel; no existe evidencia de una revisión recíproca independiente de Ricardo al corte.

Como complemento, se consignan observaciones de una revisión técnica asistida del código y la configuración publicada. Esta revisión no sustituye la revisión entre integrantes solicitada en la guía.

| Criterio | Resultado de la inspección | Ubicación | Commit de corrección |
|---|---|---|---|
| Lógica repetida | Sí: existe una comprobación semejante de prefijos de fórmulas en dos funciones. Posible centralización con pruebas de regresión. | `Codigo.gs`, `cambiar_()` y `textoCelda_()` | Sin cambio aplicado |
| Archivos o código innecesarios | No se identificaron archivos de interfaz ni dependencias externas innecesarias en los archivos revisados; no se certifica cobertura completa de código muerto. | `/flujo`, manifiesto | No aplica |
| Versiones y ficha del stack | Coinciden las versiones locales documentadas y el manifiesto V8; V2.1 queda registrada en versiones.md. | `5-herramientas.md`, `flujo/versiones.md`, `appsscript.json` | No aplica |
| HTML o interfaz propia | No en el código V2.1 revisado; los correos usan `body` de texto plano. | `enviarCorreo_()`, `formatoCorreoCadencia_()` | No aplica |
| Contraseñas o secretos fijos | No se identificaron secretos explícitos en el código fuente revisado. `.gitignore` excluye archivos locales de autenticación. No es una auditoría completa del historial o de permisos. | `Codigo.gs`, `.gitignore` | No aplica |

### Hallazgo adicional de recuperación de entradas

El código intenta reconocer una solicitud ya procesada comparando estrictamente `Origen solicitud` con `d.id`, que se construye como texto con el identificador de hoja y el número de fila. En la inspección de Citas, O10 y O11 contienen valores efectivos numéricos y se muestran como `406281885:10:00` y `406281885:11:00`, respectivamente. Por tanto, si falla la actualización del cursor después de registrar una solicitud, existe riesgo de que el mecanismo de reconocimiento no encuentre el registro previo. No se observó esa duplicación en las pruebas normales, ni se reprodujo una interrupción controlada. Se propone conservar el identificador inequívocamente como texto (por ejemplo, con prefijo no numérico), contemplar la migración de registros existentes y probar recuperación en un entorno aislado. No se aplicó un cambio al motor activo para este cierre.

Además, Sheets y MailApp no ofrecen conjuntamente una transacción indivisible: un fallo después del envío y antes de guardar su resultado podría causar inconsistencias. No se afirma una garantía absoluta de envío exactamente una vez. Las cuotas y la puntualidad de activadores también son limitaciones de la plataforma.

## 6. Alcance de la validación experimental y consideraciones técnicas

La columna «Pasa el escenario» se refiere a la entrada y al resultado efectivamente observados, no a una certificación de todos los criterios del requisito. RF01, RF02 y RF03 se acreditan mediante sus escenarios definidos; RF08 mediante CP13. RF06 acredita tres aceptaciones en menos de dos minutos, rechazo válido y rechazo de credenciales inválidas, duplicadas y tardías tras liberación.

| Requisito | Alcance no cubierto por los ensayos de esta entrega |
|---|---|
| RF04 y RF05 | Fallo controlado de envío y reintentos; revisión individual del contenido de todos los avisos. |
| RF06 | Respuesta vencida antes de la revisión que libera la cita, como escenario temporal aislado. |
| RF07 (CP30) | Liberación sin candidato elegible o sin aceptación en un ensayo aislado. |
| RNF01 | Verificación independiente de que todos los equipos estén apagados durante un evento temporal. |
| RNF02 | Lote controlado de cinco solicitudes válidas con horarios libres y cinco inválidas, más fallo simulado de correo. |
| RNF03 (CP32) | Ensayo del cambio de hora de cierre a las 19:00 y auditoría completa de historial y permisos. |

Los resultados se circunscriben a las pruebas observadas. Las mejoras de recuperación y la centralización de la validación de texto descritas en la revisión técnica son recomendaciones, no cambios implementados.

## 7. Conclusión

Cadencia demuestra el ciclo principal de automatización: registro de solicitudes, aplicación de restricciones, prioridad de espera, recordatorios, confirmaciones, liberación y reasignación de horarios, y reporte diario. La evidencia acumulada incluye 26 solicitudes con sus 26 avisos iniciales aceptados por MailApp en el primer intento, tres confirmaciones válidas procesadas en tres segundos cada una y el reporte diario recibido y conciliado.

La comparación de cinco registros evidencia una reducción del tiempo del 95.74%, una disminución de registros no conformes de 60% a 0% y la eliminación de la reserva duplicada observada en la muestra, con las limitaciones metodológicas indicadas. Cadencia constituye un prototipo funcional de automatización en la nube, con código exportado y video de demostración; no se declara una validación exhaustiva ni disponibilidad para producción clínica real.
