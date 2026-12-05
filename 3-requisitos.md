
# Misión 3 · Ingeniería de requisitos

**Empresa:** Cadencia.  
**Cliente ficticio:** Consultorio Dental Sonrisa Clara.  
**Caso:** 03 · Automatización de citas odontológicas.

## 1. Problema y alcance

La gestión manual de citas requiere revisar disponibilidad,
registrar solicitudes, confirmar asistencias, enviar recordatorios
y buscar reemplazos cuando se libera un horario.

Cadencia automatiza estas actividades sin intervención
administrativa durante el flujo ordinario.

El proceso comienza al recibir una solicitud, una respuesta
de confirmación o un evento temporal y termina con la agenda
actualizada y las notificaciones correspondientes.

No incluye diagnósticos, expedientes clínicos, tratamientos
ni procesamiento de pagos.

## 2. Procesos identificados

| ID | Proceso | Entrada | Salida |
|---|---|---|---|
| P1 | Recibir solicitud | Datos del formulario | Solicitud recibida |
| P2 | Validar solicitud | Datos y configuración | Validación o rechazo |
| P3 | Gestionar disponibilidad | Fecha, hora y agenda | Cita agendada o en espera |
| P4 | Notificar registro | Folio y estado | Correo al paciente |
| P5 | Gestionar recordatorios | Agenda y hora actual | Solicitud de confirmación |
| P6 | Procesar respuesta | Credencial y decisión | Confirmación o rechazo |
| P7 | Gestionar vencimientos | Plazos y lista de espera | Liberación y nueva oferta |
| P8 | Generar reporte | Agenda del día siguiente | Reporte administrativo |

## 3. Datos principales

| Dato | Descripción |
|---|---|
| Folio | Identificador único de una cita. |
| Paciente | Nombre y datos de contacto. |
| Solicitud | Datos recibidos y marca temporal. |
| Fecha y hora | Momento solicitado para la consulta. |
| Estado | Situación de la cita. |
| Orden de espera | Orden de llegada para el mismo horario. |
| Recordatorio | Fecha y hora de envío satisfactorio. |
| Límite de confirmación | Momento de vencimiento de la respuesta. |
| Oferta | Horario liberado y plazo de aceptación. |
| Credencial | Identificador privado asociado a una respuesta autorizada. |
| Configuración | Horarios y parámetros operativos. |
| Registro de operaciones | Acciones, resultados y errores. |
| Reporte | Resumen de citas del día siguiente. |

## 4. Reglas de negocio

| ID | Regla | Origen |
|---|---|---|
| R1 | No se permiten citas los domingos. | Guía del proyecto |
| R2 | No se permiten citas de 14:00 a 16:00. | Guía del proyecto |
| R3 | El recordatorio se programa 24 horas antes de la cita. | Guía del proyecto |
| R4 | El paciente dispone de dos horas para confirmar, desde el envío satisfactorio del recordatorio. | Guía e interpretación del equipo |
| R5 | Al vencer el plazo sin confirmación se libera el horario. | Guía del proyecto |
| R6 | El horario liberado se ofrece al primero de la lista de espera. | Guía del proyecto |
| R7 | El consultorio atiende de lunes a sábado, de 08:00 a 14:00 y de 16:00 a 20:00. | Escenario ficticio |
| R8 | Cada cita dura una hora y comienza en hora cerrada. | Escenario ficticio |
| R9 | No pueden existir dos reservas activas del mismo horario. | Diseño del equipo |
| R10 | Se rechazan datos inválidos y fechas pasadas. | Diseño del equipo |
| R11 | La lista de espera se ordena cronológicamente; el rechazo o vencimiento de una oferta da paso al siguiente paciente. | Diseño del equipo |
| R12 | Las confirmaciones y ofertas requieren una credencial privada válida, asociada a la cita y al plazo correspondiente. | Diseño del equipo |
| R13 | Las operaciones y los resultados de envío quedan registrados. | Diseño del equipo |
| R14 | Las solicitudes ordinarias requieren al menos 24 horas de anticipación. Las ofertas de espera requieren tiempo suficiente para responder antes de la cita. | Diseño del equipo |
| R15 | Se genera un reporte diario de las citas del día siguiente a partir de las 20:00. | Diseño del equipo |

## 5. Diagramas de análisis

### Contexto

```mermaid
flowchart LR
    PA[Paciente] -->|Solicitud y respuesta| CA[Cadencia]
    CA -->|Avisos y ofertas| PA
    CO[Consultorio] -->|Configuracion inicial| CA
    CA -->|Agenda y reporte| CO
    TI[Activador temporal] -->|Evento programado| CA
    CA -->|Notificaciones| EM[Servicio de correo]
```

### Flujo general

```mermaid
flowchart TD
    A[P1 Recibir solicitud] --> B{P2 Datos y horario validos}
    B -->|No| C[Registrar rechazo o error y avisar]
    B -->|Si| D{P3 Horario disponible}
    D -->|No| E[Registrar en lista de espera]
    D -->|Si| F[Registrar cita]
    E --> G[P4 Notificar registro]
    F --> G
    H[Activador temporal] --> I[P5 Revisar recordatorios]
    I --> J{Envio satisfactorio}
    J -->|No| K[Registrar error y reintentar]
    J -->|Si| L[Establecer plazo]
    M[Respuesta del paciente] --> N{P6 Credencial y plazo validos}
    N -->|No| O[Ignorar respuesta invalida y registrar]
    N -->|Si| P{Acepta o confirma}
    P -->|Si| Q[Confirmar cita]
    P -->|No| R[P7 Liberar horario]
    H --> S{Plazo vencido sin confirmacion}
    S -->|Si| R
    S -->|No| T[Conservar estado]
    R --> U{Existe paciente elegible en espera}
    U -->|Si| V[Enviar oferta al primero]
    U -->|No| W[Horario libre]
    V --> L
    H --> X[P8 Generar reporte diario]
```

### Flujo de datos (DFD nivel 1)

```mermaid
flowchart LR
    PA[Paciente] -->|Solicitud| P1((P1 Recibir))
    P1 --> P2((P2 Validar))
    D1[(D1 Configuracion)] --> P2
    P2 -->|Datos validados| P3((P3 Disponibilidad))
    D2[(D2 Citas y espera)] --> P3
    P3 --> D2
    P3 --> P4((P4 Notificar))
    P2 -->|Rechazo o error| P4
    TI[Activador temporal] --> P5((P5 Recordatorios))
    D1 --> P5
    D2 --> P5
    P5 --> D2
    PA -->|Respuesta| P6((P6 Confirmar))
    D2 --> P6
    P6 --> D2
    TI --> P7((P7 Vencimientos))
    D2 --> P7
    D1 --> P7
    P6 -->|Rechazo valido| P7
    P7 --> D2
    P7 --> P4
    P5 --> P4
    P6 --> P4
    P4 -->|Avisos| PA
    P4 --> D3[(D3 Registro de operaciones)]
    P7 --> D3
    D2 --> P8((P8 Reporte))
    TI --> P8
    P8 -->|Reporte| CO[Consultorio]
    P8 --> D3
```

Los diagramas representan el comportamiento objetivo
del sistema. Su implementación se verifica en las misiones
6 y 7.

## 6. Requisitos funcionales

| ID | Requisito | Nace de | Se cumple si... | Prioridad |
|---|---|---|---|---|
| RF1 | Registrar automáticamente cada solicitud con folio único, marca temporal y estado. | P1, P3 | Diez solicitudes válidas generan diez registros identificables en menos de dos minutos cada una, sin captura administrativa. | Debe |
| RF2 | Rechazar solicitudes en domingo, durante el descanso de 14:00 a 16:00, fuera del horario autorizado, en horas no cerradas o sin la anticipación requerida; comunicar el motivo cuando exista un correo válido. | P2, R1, R2, R7, R8, R14 | Se rechazan solicitudes en domingo, a las 14:00, 15:00, 07:00, 20:00, 09:30 y con menos de 24 h de anticipación. Las solicitudes a las 13:00 y 16:00 se aceptan cuando cumplen las demás condiciones y hay disponibilidad. | Debe |
| RF3 | Reservar un horario únicamente cuando esté disponible y registrar las solicitudes restantes en la lista de espera de ese horario por orden de llegada. | P3, R9, R11 | Tres solicitudes válidas para el mismo horario generan una reserva activa y dos registros en espera, ordenados por su marca temporal y un criterio estable de desempate. | Debe |
| RF4 | Notificar al paciente el resultado de su solicitud, indicando folio, estado y fecha y hora cuando proceda; registrar el resultado del envío. | P4, R13 | Las notificaciones válidas contienen los datos correctos. Un fallo de envío queda registrado y se reintenta de manera controlada. | Debe |
| RF5 | Enviar un recordatorio programado 24 h antes de la cita con un enlace de confirmación autorizado e iniciar el plazo de dos horas únicamente después de un envío satisfactorio. | P5, R3, R4, R12, R13 | Una cita para las 10:00 del día siguiente recibe un recordatorio en la ventana objetivo de 10:00 a 10:15. Se registra el envío y su vencimiento. Si el envío falla, no inicia el plazo y se registra el error. | Debe |
| RF6 | Procesar únicamente respuestas autorizadas, vigentes y correspondientes a la cita u oferta. Confirmar las aceptaciones válidas y gestionar los rechazos sin duplicar operaciones. | P6, R4, R12 | Tres confirmaciones válidas actualizan sus citas en menos de dos minutos cada una. Las credenciales incorrectas, respuestas vencidas y duplicadas no producen cambios indebidos. La vigencia se comprueba con la marca temporal de recepción. | Debe |
| RF7 | Liberar el horario por rechazo válido o vencimiento sin confirmación y ofrecerlo al primer paciente elegible en espera. Si este rechaza o no responde en el plazo, continuar con el siguiente sin duplicar reservas. | P7, R5, R6, R9, R11, R14 | Una cita sin confirmar se libera tras vencer el plazo, en la siguiente revisión programada. El primer paciente recibe la oferta; si vence o la rechaza, se ofrece al siguiente. Si nadie acepta o no existe un candidato elegible, queda libre. | Debe |
| RF8 | Enviar automáticamente al consultorio un reporte diario de las citas del día siguiente y sus estados. | P8, R15 | Se genera un solo reporte diario, con ventana objetivo de 20:00 a 20:15, cuyos datos coinciden con la agenda al momento de generarlo. | Debería |

## 7. Requisitos no funcionales

| ID | Requisito | Nace de | Se cumple si... | Prioridad |
|---|---|---|---|---|
| RNF1 | La automatización debe ejecutarse en la nube sin depender de las computadoras del equipo ni de acciones administrativas durante el flujo ordinario. | P1 a P8, guía del proyecto | Con las computadoras apagadas, una solicitud se procesa y los eventos programados continúan ejecutándose automáticamente. | Debe |
| RNF2 | El sistema debe tolerar datos inválidos y fallos individuales de procesamiento sin detener las operaciones restantes. Debe registrar los errores. | P1 a P8, R10, R13 | De diez solicitudes mezcladas, cinco válidas con horarios libres se agendan y cinco inválidas se registran con su motivo. Un fallo simulado de correo no impide procesar las demás solicitudes. | Debe |
| RNF3 | El sistema debe mantener los parámetros operativos en Configuración y proteger las credenciales y los datos de pacientes. | R7, R12, R13 | Cambiar la hora de cierre a las 19:00 rechaza solicitudes a esa hora sin editar código. Las restricciones obligatorias permanecen vigentes y el repositorio no contiene contraseñas, credenciales privadas ni registros personales de pacientes. | Debe |

## 8. Estados de una cita

```mermaid
stateDiagram-v2
    [*] --> Agendada
    [*] --> EnEspera
    [*] --> Rechazada
    [*] --> ConError
    Agendada --> Recordada: Recordatorio enviado
    Recordada --> Confirmada: Respuesta valida y vigente
    Recordada --> Liberada: Plazo vencido
    Recordada --> Cancelada: Rechazo valido
    EnEspera --> Ofrecida: Horario disponible
    Ofrecida --> Confirmada: Oferta aceptada
    Ofrecida --> SinRespuesta: Oferta vencida
    Ofrecida --> Cancelada: Oferta rechazada
```

La aceptación de una oferta confirma la cita directamente.
No requiere un segundo ciclo de confirmación.

Las citas agendadas, recordadas, confirmadas y ofrecidas
ocupan temporalmente su horario.

## 9. Excepciones y decisiones

- Una confirmación vencida no puede recuperar un horario.
- Antes de liberar un horario se consideran las respuestas
  recibidas oportunamente que estén pendientes de procesar.
- Las respuestas inválidas no cancelan citas.
- La prioridad de espera se determina por fecha y hora de
  ingreso, con desempate estable.
- Un envío fallido no inicia el plazo de confirmación.
- Los fallos se registran y se reintentan de forma controlada.
  No se cancela una cita por un recordatorio que el sistema
  no logró enviar.
- Si se alcanza la hora de una cita, se cierran las ofertas
  pendientes y se registran las incidencias que correspondan.
- La revisión temporal se plantea inicialmente cada 15 min.
  La tolerancia objetivo de ejecución es de 15 min, sujeta
  a pruebas; no amplía la vigencia de las confirmaciones.
- Los parámetros adicionales al caso son decisiones del equipo
  y se revisarán durante la validación.

## 10. Validación de requisitos

Se conservan ocho requisitos funcionales y tres no funcionales,
con identificadores, origen, prioridad y criterios verificables.

La restricción del caso se encuentra en RF2. El ciclo
obligatorio de recordatorio, confirmación y lista de espera
se encuentra en RF5, RF6 y RF7.

La trazabilidad con casos de uso, clases y pasos del flujo
se completará en la Misión 4. Las pruebas y resultados
se registrarán en la Misión 7.

**Estado:** requisitos propuestos para validación del equipo;
su cumplimiento todavía no se ha comprobado mediante pruebas.
