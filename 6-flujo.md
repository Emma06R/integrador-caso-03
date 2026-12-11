# Misión 6 · Prueba de funcionamiento

**Empresa:** Cadencia.  
**Cliente ficticio:** Consultorio Dental Sonrisa Clara.  
**Caso:** 03 · Automatización de citas odontológicas.

## 1. Propósito y alcance

Automatizar la gestión de citas desde la recepción de una solicitud hasta su confirmación, liberación o reasignación, sin intervención administrativa durante el flujo ordinario. El consultorio recibe un reporte de la agenda del día siguiente. Se conservan los procesos P1–P8, los casos de uso CU01–CU10 y los requisitos definidos en las misiones 3 y 4.

Este documento describe el flujo implementado en la versión V2.2 de [flujo/Codigo.gs](flujo/Codigo.gs), que corre en la nube con los activadores de Apps Script. El historial de versiones está en [flujo/versiones.md](flujo/versiones.md) y los resultados de las pruebas, en [7-calidad.md](7-calidad.md).

## 2. Entradas, almacenamiento y salidas

| Elemento | Herramienta | Responsabilidad |
|---|---|---|
| Solicitudes | Google Forms: Pedir cita | Recibir datos ficticios y fecha/hora solicitada. |
| Respuestas | Google Forms: Confirmar cita | Recibir folio, credencial privada, decisión y marca temporal. |
| Disparador de formulario | ScriptApp | Ejecutar `alEnviarFormulario(e)` al llegar una respuesta vinculada. |
| Disparador temporal | ScriptApp | Ejecutar `revisarPlazos()` cada 15 minutos. |
| Motor | Apps Script V8 | Validar, registrar, decidir, notificar y gestionar excepciones. |
| Entradas originales | Respuestas de formulario 1 y 2 | Conservar las respuestas y detectar registros pendientes. |
| Agenda | Citas | Conservar registros, estados, plazos y orden de espera. |
| Parámetros | Configuración | Horario, días, anticipación, plazo, hora de reporte y referencias autorizadas a formularios. |
| Eventos | Bitácora | Registrar fecha, folio, acción, resultado y reintentos sin credenciales privadas. |
| Avisos | Notificaciones | Cola de correos pendientes; cada aviso tiene hasta tres intentos separados 15 minutos. |
| Salidas | MailApp y Sheets | Notificaciones, estados actualizados y reporte diario. |

## 3. Flujo A · Recepción de solicitudes (P1–P4)

```mermaid
flowchart TD
    A([Formulario Pedir cita enviado]) --> B[P1 Identificar respuesta y marca temporal]
    B --> C[Obtener bloqueo y verificar si ya fue procesada]
    C --> D{Respuesta nueva}
    D -->|No| Z([Terminar sin duplicar])
    D -->|Si| E[P2 Validar datos y fecha]
    E --> F{Datos validos}
    F -->|No| G[Registrar Con error]
    F -->|Si| H{Cumple reglas y anticipacion}
    H -->|No| I[Registrar Rechazada]
    H -->|Si| J[P3 Consultar disponibilidad y espera previa]
    J --> K{Horario disponible y sin espera prioritaria}
    K -->|Si| L[Registrar Agendada]
    K -->|No| M[Registrar En espera por orden de llegada]
    G --> N[P4 Preparar aviso si hay correo valido]
    I --> N
    L --> N
    M --> N
    N --> O[Registrar evento y resultado de envio]
    O --> P{Fallo de envio recuperable}
    P -->|Si| Q[Programar reintento controlado]
    P -->|No| R([Fin de ejecucion])
    Q --> R
```

**Reglas:** domingo y 14:00–16:00 prohibidos; atención de lunes a sábado, 08:00–14:00 y 16:00–20:00; citas de una hora en hora cerrada. Las solicitudes ordinarias requieren al menos 24 h de anticipación. Los valores operativos se leen de Configuración, pero no pueden desactivar las restricciones obligatorias del caso. Los errores no deben impedir el procesamiento de otras solicitudes.

El bloqueo protege la comprobación de disponibilidad y el registro frente a ejecuciones simultáneas. Se utiliza un identificador de origen para impedir duplicaciones si un mismo evento se procesa de nuevo.

## 4. Flujo B · Confirmación o rechazo (P6–P7)

```mermaid
flowchart TD
    A([Formulario Confirmar cita enviado]) --> B[Obtener bloqueo e identificar respuesta original]
    B --> C{Respuesta ya procesada}
    C -->|Si| Z([Fin sin duplicar])
    C -->|No| D[P6 Buscar cita por folio]
    D --> E{Credencial y estado autorizados}
    E -->|No| F[Registrar respuesta invalida sin cambiar cita]
    E -->|Si| G{Marca temporal dentro del plazo y antes de la cita}
    G -->|No| H[Registrar respuesta vencida sin recuperar horario]
    G -->|Si| I{Decision reconocida}
    I -->|No| F
    I -->|Si confirma| J[Confirmar e invalidar credencial]
    I -->|No acepta| K[Cancelar e invalidar credencial]
    K --> L[P7 Gestionar horario liberado]
    J --> M[P4 Notificar confirmacion]
    L --> N[P4 Notificar resultado y ofrecer si procede]
    F --> O[Registrar evento]
    H --> O
    M --> O
    N --> O
    O --> P([Fin de ejecucion])
```

Una aceptación válida de una oferta confirma directamente la cita. Una respuesta inválida, repetida o tardía no modifica indebidamente la agenda. El folio es una referencia; la credencial privada aleatoria se vincula a la cita y al ciclo de confirmación u oferta. Se valida del lado del script, no se confía en que el formulario esté prellenado. El límite de respuesta es exclusivo: a partir del vencimiento la respuesta es tardía.

## 5. Flujo C · Revisión temporal (P5–P8)

```mermaid
flowchart TD
    A([Activador cada 15 minutos]) --> B[Obtener bloqueo y leer configuracion]
    B --> C[Procesar respuestas pendientes en orden de recepcion]
    C --> D[P5 Buscar citas agendadas con recordatorio debido]
    D --> E[Intentar enviar recordatorio con enlace autorizado]
    E --> F{Envio satisfactorio}
    F -->|Si| G[Marcar Recordada y guardar inicio y vencimiento]
    F -->|No| H[Registrar fallo y conservar estado para reintento]
    G --> I[P7 Revisar confirmaciones y ofertas vencidas]
    H --> I
    I --> J{Existe vencimiento sin respuesta oportuna}
    J -->|Si| K[Liberar cita o cerrar oferta e invalidar credencial]
    J -->|No| L[Conservar estados vigentes]
    K --> M[Revisar horarios libres con espera elegible]
    L --> M
    M --> N{Horario libre y candidato con plazo suficiente}
    N -->|Si| O[Seleccionar primero por marca temporal y desempate estable]
    O --> P[Intentar enviar oferta reservando el horario de forma exclusiva]
    P --> Q{Envio satisfactorio}
    Q -->|Si| R[Marcar Ofrecida y guardar vencimiento]
    Q -->|No| S[Registrar fallo y conservar prioridad para reintento]
    N -->|No| T[Cerrar pendientes que ya no son viables]
    R --> U[Procesar reintentos pendientes y registrar resultados]
    S --> U
    T --> U
    U --> V{P8 Hora del reporte alcanzada y reporte no enviado}
    V -->|Si| W[Generar agenda de manana y enviar reporte]
    W --> X[Registrar resultado y marca de envio satisfactorio]
    V -->|No| Y([Fin de ejecucion])
    X --> Y
```

El diagrama representa una revisión de todos los registros elegibles; cada ciclo se repite para las citas correspondientes. Los fallos individuales se aíslan y se registran. La configuración inicial debe comprobarse antes de activar el flujo.

- Recordatorio: programado a 24 h de la cita, con ventana objetivo de hasta 15 min posteriores; el plazo de 2 h comienza cuando MailApp acepta el envío, no cuando el paciente lo lee. El envío no garantiza recepción efectiva en bandeja de entrada.
- Vencimiento: se usa la marca temporal de la respuesta, no la hora del siguiente activador. Antes de liberar, se procesan las respuestas oportunas pendientes. No se emiten nuevas ofertas si ya no cabe el plazo antes de la cita.
- Lista de espera: se ofrece al primer candidato elegible del horario; un rechazo válido o vencimiento permite avanzar al siguiente. Una oferta activa bloquea el horario. Si no hay candidatos, queda libre.
- Reintentos: se registran los errores, se evita un bucle continuo y se controla el número de intentos. Una notificación fallida no inicia un plazo ni provoca una cancelación por falta de respuesta. Las incidencias no resueltas se conservan para supervisión posterior.
- Reporte: a partir de las 20:00, una sola vez por fecha local tras envío satisfactorio, con ventana objetivo de 15 min. Contiene la agenda del siguiente día calendario, incluso si no hay citas. La ejecución exacta no está garantizada por Google.

## 6. Estados y ocupación de horarios

| Estado | Significado | Ocupa horario futuro |
|---|---|---|
| Agendada | Reserva registrada, pendiente de recordatorio. | Sí |
| Recordada | Recordatorio enviado, espera confirmación. | Sí |
| Confirmada | Respuesta válida de aceptación. | Sí |
| En espera | Solicitud pendiente de un horario ocupado. | No |
| Ofrecida | Oferta enviada, pendiente de respuesta. | Sí |
| Liberada | Reserva vencida sin respuesta oportuna. | No |
| Cancelada | Rechazo válido. | No |
| Sin respuesta | Oferta vencida o sin oportunidad de aceptación, con motivo registrado. | No |
| Rechazada | Incumplimiento de reglas de negocio. | No |
| Con error | Datos inválidos. | No |

## 7. Correspondencia con el modelo de análisis

| Paso | Caso de uso | Requisitos | Funciones de V2.2 |
|---|---|---|---|
| P1 Recibir | CU01 | RF01, RNF01, RNF02 | `alEnviarFormulario`, `ciclo_`, `consumir_`, `origenId_` |
| P2 Validar | CU02, CU09 | RF02, RNF02, RNF03 | `revisarDatos_`, `revisarRestriccion_`, `leerConfig_`, `juntarFechaHora_` |
| P3 Disponibilidad | CU03 | RF01, RF03 | `procesarSolicitud_`, `horarioOcupado_`, `espera_`, `actualizarLugares_` |
| P4 Notificar | CU04, CU10 | RF04, RNF02 | `encolarRegistro_`, `encolar_`, `procesarAvisos_`, `enviarCorreo_` |
| P5 Recordatorio | CU05 | RF05, RNF01 | `revisarPlazos`, `revisarCitas_`, `enviarAutorizacion_`, `enlaceConfirmar_` |
| P6 Respuesta | CU06 | RF06, RNF03 | `procesarConfirmacion_`, `validarRespuesta_` |
| P7 Vencimientos | CU07, CU10 | RF07, RNF01, RNF02 | `revisarCitas_`, `cerrarPlazo_`, `gestionarEspera_`, `enviarAutorizacion_` |
| P8 Reporte | CU08 | RF08, RNF01 | `reporteDiario_` |

## 8. Instalación y actualización

1. **Instalación inicial (una vez):** ejecutar `prepararEntorno()` y después `configurar()` desde la cuenta del consultorio. Se crean las hojas Citas, Bitácora y Notificaciones y dos activadores: al enviar un formulario y cada 15 minutos.
2. **Actualización a V2.2:** pegar el código nuevo en Apps Script, guardar y ejecutar `migrarOrigenes()` una sola vez. Los activadores, las hojas y los formularios se conservan; no se vuelve a ejecutar `configurar()`.
3. **Sincronización:** cada cambio del código activo se copia a `/flujo` y se registra con su commit en [flujo/versiones.md](flujo/versiones.md).
4. **Pruebas:** las pruebas en vivo usan datos ficticios; si se reduce un plazo para una demostración (por ejemplo, `horas_recordatorio`), se anota y se restaura el valor normal al terminar.

## 9. Evidencias

- Código fuente y manifiesto: [flujo/](flujo/).
- Versión final: [Cadencia V2.2](flujo/versiones.md).
- Pruebas de regresión y recuperación: [pruebas/resultados.md](pruebas/resultados.md).
- Requisitos: [3-requisitos.md](3-requisitos.md).
- Modelo de análisis: [4-planos.md](4-planos.md).
- Herramientas: [5-herramientas.md](5-herramientas.md).
- Pruebas y mediciones: [7-calidad.md](7-calidad.md).
- Video: [Demostración de Cadencia](https://youtu.be/Cg82hqvKNJo).

**Estado:** automatización desplegada en la nube, código exportado y versionado en GitHub, con evidencias del funcionamiento del ciclo principal y resultados de calidad documentados.
