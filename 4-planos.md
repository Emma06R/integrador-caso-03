# Misión 4 · Modelo de análisis

**Empresa:** Cadencia.  
**Cliente ficticio:** Consultorio Dental Sonrisa Clara.  
**Caso:** 03 · Automatización de citas odontológicas.

Este modelo se deriva de [3-requisitos.md](3-requisitos.md). Representa el comportamiento objetivo de Cadencia; no certifica que las mejoras ya estén implementadas. Los pasos P1–P8 conservan los identificadores de la Misión 3 y servirán de base para [6-flujo.md](6-flujo.md).

## 1. Diagrama de casos de uso

El límite del sistema comprende la lógica de Cadencia y su almacenamiento. Los pacientes, el responsable del consultorio, Google Forms, el activador temporal y el servicio de correo interactúan con ese límite. La configuración inicial y la consulta de resultados no forman parte del procesamiento administrativo ordinario de las citas.

```mermaid
flowchart LR
    PA[Paciente]
    FO[Google Forms]
    TI[Activador temporal]
    CO[Responsable del consultorio]
    EM[Servicio de correo]

    subgraph SYS[CADENCIA]
        CU01([CU01 Registrar solicitud])
        CU02([CU02 Validar datos y horarios])
        CU03([CU03 Gestionar disponibilidad y espera])
        CU04([CU04 Notificar resultado])
        CU05([CU05 Enviar recordatorio])
        CU06([CU06 Procesar confirmacion u oferta])
        CU07([CU07 Liberar y ofrecer horario])
        CU08([CU08 Generar reporte diario])
        CU09([CU09 Configurar reglas operativas])
        CU10([CU10 Registrar y gestionar errores])
    end

    PA --- CU01
    PA --- CU04
    PA --- CU05
    PA --- CU06
    PA --- CU07
    FO --- CU01
    FO --- CU06
    TI --- CU05
    TI --- CU07
    TI --- CU08
    TI --- CU10
    CO --- CU08
    CO --- CU09
    EM --- CU04
    EM --- CU05
    EM --- CU07
    EM --- CU08

    CU01 -.->|include| CU02
    CU03 -.->|extend: solicitud valida| CU01
    CU04 -.->|extend: correo valido| CU01
    CU07 -.->|extend: rechazo autorizado| CU06

    classDef usecase fill:#FAF4EE,stroke:#49284F,color:#2D2A28,stroke-width:1px;
    class CU01,CU02,CU03,CU04,CU05,CU06,CU07,CU08,CU09,CU10 usecase;
```

**Notación:** representación de casos de uso mediante Mermaid compatible con GitHub: actores fuera del límite, casos en forma de óvalo y asociaciones mediante líneas. `include` indica un comportamiento obligatorio reutilizado; `extend` indica un comportamiento condicional. CU10 es transversal a todos los procesos, no una operación que deba ocurrir solo cuando se produce un error. El activador temporal permite además reintentar envíos pendientes. El paciente interactúa con el motor a través de Forms y correo, no mediante una interfaz propia.

### Descripción de los casos de uso

| ID | Caso de uso | Actor o servicio | Resultado y condiciones principales |
|---|---|---|---|
| CU01 | Registrar solicitud | Paciente, Google Forms | Registra la solicitud con folio único, marca temporal y estado; evita reprocesar la misma entrada. |
| CU02 | Validar datos y horarios | Integrado en CU01 | Verifica datos, fecha futura, anticipación y horario. Rechaza domingos, descanso y horarios no autorizados. |
| CU03 | Gestionar disponibilidad y espera | Paciente, mediante CU01 | Reserva solo si el horario está libre; en caso contrario registra al paciente en espera por orden de llegada. |
| CU04 | Notificar resultado | Paciente, servicio de correo | Comunica el estado y folio de la solicitud y registra el resultado del envío cuando existe correo válido. |
| CU05 | Enviar recordatorio | Activador temporal, servicio de correo, paciente | Localiza citas próximas a 24 h, envía enlace autorizado y registra el vencimiento a partir del envío satisfactorio. |
| CU06 | Procesar confirmación u oferta | Paciente, Google Forms | Comprueba credencial, estado, decisión y marca temporal; confirma o procesa el rechazo válido sin duplicar operaciones. |
| CU07 | Liberar y ofrecer horario | Activador temporal, paciente, servicio de correo | Considera respuestas oportunas pendientes, libera al vencer el plazo o ante rechazo válido y ofrece al primero elegible. Repite el ciclo si procede. |
| CU08 | Generar reporte diario | Activador temporal, consultorio, servicio de correo | Resume los estados de las citas del día siguiente y envía el reporte una vez al día como objetivo. |
| CU09 | Configurar reglas operativas | Responsable del consultorio | Consulta y establece parámetros válidos sin modificar el código ni permitir que se eliminen las restricciones obligatorias. |
| CU10 | Registrar y gestionar errores | Activador temporal y procesos internos | Registra resultados, aísla fallos individuales y gestiona reintentos controlados sin detener las demás operaciones. |

## 2. Diagrama de clases

El siguiente es un **modelo lógico de análisis**, no un diagrama de clases ya existentes en el código. Corresponde a la versión implementada V2.2; la sección 4 indica qué funciones cumplen cada responsabilidad. El archivo [flujo/Codigo.gs](flujo/Codigo.gs) usa funciones JavaScript y filas de Google Sheets. Las clases representan datos y responsabilidades que pueden implementarse mediante objetos, funciones y hojas sin convertir el proyecto a programación orientada a objetos.

```mermaid
classDiagram
    direction TB
    class Solicitud {
        +String idOrigen
        +Date recibidaEn
        +String nombre
        +String correo
        +String telefono
        +String motivo
        +Date inicioSolicitado
        +validarDatos() boolean
    }
    class Cita {
        +String folio
        +Date inicio
        +Date registradaEn
        +String estado
        +Date ordenIngreso
        +Date recordatorioEnviadoEn
        +Date ofertaEnviadaEn
        +Date venceEn
        +Date confirmadaEn
        -String credencialHash
        +ocupaHorario() boolean
        +estaVencida(fecha) boolean
        +cambiarEstado(estado)
    }
    class Respuesta {
        +String idOrigen
        +String folio
        -String credencial
        +String decision
        +Date recibidaEn
        +esAutorizada(cita) boolean
        +esOportuna(cita) boolean
    }
    class Agenda {
        +String hojaCitas
        +registrar(solicitud, estado) Cita
        +buscarPorFolio(folio) Cita
        +buscarPorOrigen(idOrigen) Cita
        +estaOcupado(inicio) boolean
        +primeroElegible(inicio, fecha) Cita
        +buscarPorFecha(fecha) Cita[]
        +actualizar(cita)
    }
    class Configuracion {
        +String diasAtencion
        +int horaApertura
        +int inicioDescanso
        +int finDescanso
        +int horaCierre
        +int horasRecordatorio
        +int horasConfirmacion
        +int horaReporte
        +String correoConsultorio
        +String zonaHoraria
        +cargar()
        +validarParametros() boolean
        +validarHorario(inicio) boolean
    }
    class MotorCadencia {
        +procesarSolicitud(solicitud)
        +procesarRespuesta(respuesta)
        +revisarPlazos()
        +liberarYOfrecer(cita)
        +generarReporte()
        +reintentarPendientes()
        +configurar()
        +migrarOrigenes()
    }
    class Notificador {
        +String servicioCorreo
        +crearEnlace(folio, credencial) String
        +encolar(cita, clave)
        +procesarPendientes()
        +enviar(destino, mensaje) boolean
    }
    class Bitacora {
        +String hojaEventos
        +registrar(fecha, folio, accion, resultado, detalle)
    }
    class Reporte {
        +Date fechaAgenda
        +Date generadoEn
        +int confirmadas
        +int pendientes
        +int liberadas
        +int enEspera
        +int ofrecidas
        +generar(citas)
        +formatear() String
    }

    Solicitud "1" --> "0..1" Cita : origina
    Agenda "1" o-- "0..*" Cita : administra
    Cita "1" <-- "0..*" Respuesta : respuestas asociadas
    MotorCadencia ..> Solicitud : procesa
    MotorCadencia ..> Respuesta : valida
    MotorCadencia ..> Agenda : consulta y actualiza
    MotorCadencia ..> Configuracion : consulta
    MotorCadencia ..> Notificador : solicita envios
    MotorCadencia ..> Bitacora : registra eventos
    MotorCadencia ..> Reporte : genera
    Notificador ..> Configuracion : usa parametros
    Reporte ..> Cita : resume

    style Cita fill:#F0E4ED,stroke:#49284F,color:#2D2A28
    style MotorCadencia fill:#FAF4EE,stroke:#49284F,color:#2D2A28
```

### Responsabilidad de cada clase

| Clase | Responsabilidad |
|---|---|
| Solicitud | Representar los datos originales y su identificación para procesarlos una sola vez. |
| Cita | Conservar la reserva, el estado, los plazos y la credencial vinculada al ciclo de respuesta. |
| Respuesta | Representar la decisión recibida, su marca temporal y su autorización. |
| Agenda | Consultar, registrar y actualizar citas y ordenar la espera de un mismo horario. |
| Configuracion | Leer y validar los parámetros modificables manteniendo las reglas obligatorias. |
| MotorCadencia | Coordinar los disparadores, decisiones, cambios de estado, reintentos y reportes. |
| Notificador | Preparar enlaces y mensajes y comunicar el resultado del intento de envío. |
| Bitacora | Guardar evidencias de acciones, errores y eventos procesados o pendientes, sin exponer credenciales. |
| Reporte | Calcular y presentar los estados de las citas de la fecha consultada. |

### Relaciones y decisiones del modelo

- Una solicitud puede originar como máximo un registro de cita; si no es válida se conserva un registro de rechazo o error cuando corresponda.
- La agenda administra cero o más citas. La lista de espera no necesita una clase ni una hoja independiente: se representa mediante citas en estado `En espera` y su orden cronológico.
- Una cita puede recibir varias respuestas, pero solo una respuesta válida produce la transición correspondiente. Las respuestas inválidas o duplicadas no deben cambiar su estado.
- El motor utiliza la configuración, la agenda, las notificaciones, la bitácora y los reportes; no es un actor humano.
- Las credenciales privadas no se publican en GitHub ni se incluyen en los registros de eventos. El modelo propone guardar su verificador (hash) y asociarlo al ciclo de confirmación u oferta.
- El envío satisfactorio significa que el servicio aceptó el envío sin reportar error; no garantiza que el destinatario lo haya leído. Se registran intentos y fallos, y se evitan duplicados en la medida permitida por el servicio.
- Los datos y métodos son responsabilidades conceptuales. La implementación puede conservar las funciones existentes en Apps Script y añadir únicamente lo necesario.

## 3. Tabla de trazabilidad

La columna «Paso del flujo» utiliza los procesos P1–P8 definidos en la Misión 3. Las actividades transversales se vinculan a los procesos en los que se aplican. La tabla se actualizará si cambia un requisito o el diseño.

| Requisito | Caso de uso | Clase o clases | Paso del flujo |
|---|---|---|---|
| RF01 | CU01 Registrar solicitud | Solicitud, Cita, Agenda, MotorCadencia | P1 Recibir; P3 registrar con folio y estado. |
| RF02 | CU02 Validar datos y horarios | Solicitud, Configuracion, MotorCadencia, Notificador | P2 validar restricciones; P4 notificar rechazo. |
| RF03 | CU03 Gestionar disponibilidad y espera | Agenda, Cita, MotorCadencia | P3 consultar reservas y registrar por orden de llegada. |
| RF04 | CU04 Notificar resultado | Notificador, Cita, Bitacora | P4 enviar y registrar resultado. |
| RF05 | CU05 Enviar recordatorio | MotorCadencia, Configuracion, Agenda, Cita, Notificador, Bitacora | P5 detectar recordatorio, emitir enlace y establecer vencimiento. |
| RF06 | CU06 Procesar confirmacion u oferta | Respuesta, Cita, Agenda, MotorCadencia, Bitacora | P6 comprobar autorización, recepción, estado y decisión. |
| RF07 | CU07 Liberar y ofrecer horario | MotorCadencia, Respuesta, Agenda, Cita, Configuracion, Notificador, Bitacora | P6 rechazo válido; P7 vencimiento, liberación y oferta al siguiente. |
| RF08 | CU08 Generar reporte diario | Reporte, Agenda, Configuracion, Notificador, MotorCadencia, Bitacora | P8 calcular y enviar resumen diario. |
| RNF01 | CU01, CU05, CU07, CU08 | MotorCadencia, Agenda | P1–P8 ejecución por eventos en la nube. |
| RNF02 | CU02, CU04, CU10 | Solicitud, MotorCadencia, Notificador, Bitacora | P1–P8 validación, manejo de fallos y reintentos. |
| RNF03 | CU09, CU02, CU06, CU10 | Configuracion, Cita, Respuesta, MotorCadencia, Bitacora | Configuración inicial; P2 y P5–P8 uso de parámetros; P6 autorización; protección de datos en todo el flujo. |

**Verificación documental:** 11 de 11 requisitos asociados a casos de uso y pasos del flujo; 9 de 9 clases asociadas al menos a un requisito. La cobertura documental no significa que las pruebas de funcionamiento hayan sido aprobadas.

## 4. Correspondencia con el código implementado (V2.2)

Cada clase del modelo se cumple con funciones de [flujo/Codigo.gs](flujo/Codigo.gs). Todas las funciones del archivo aparecen en esta tabla.

| Clase del modelo | Funciones en Codigo.gs (V2.2) | Cómo cumplen la responsabilidad |
|---|---|---|
| Solicitud | `consumir_`, `procesarSolicitud_`, `revisarDatos_`, `juntarFechaHora_`, `origenId_` | Leen cada respuesta una sola vez desde el último punto guardado, la identifican con su origen (`S<hoja>-F<fila>`) y validan sus datos. |
| Cita | `cambiar_`, `cerrarPlazo_`, `hash_` | Cambian estado y plazos en una sola escritura; la credencial se guarda solo como hash SHA-256. |
| Respuesta | `procesarConfirmacion_`, `validarRespuesta_` | Comprueban estado, credencial, marca temporal y decisión antes de confirmar o cancelar. |
| Agenda | `citas_`, `horarioOcupado_`, `espera_`, `actualizarLugares_`, `normalizarOrigen_`, `mismo_` | Consultan las citas, las reservas activas, la cola de espera por orden de llegada y el origen de cada registro. |
| Configuracion | `leerConfig_`, `revisarRestriccion_`, `prepararEntorno`, `configurar`, `libro_`, `prepararHoja_`, `validarEncabezados_` | Validan los parámetros de la hoja Configuración y preparan hojas y activadores. El domingo y el descanso de 14:00 a 16:00 se aplican también de forma fija. |
| MotorCadencia | `alEnviarFormulario`, `revisarPlazos`, `ciclo_`, `revisarCitas_`, `gestionarEspera_`, `enviarAutorizacion_`, `migrarOrigenes` | Coordinan el ciclo con candado: respuestas, solicitudes, recordatorios, vencimientos y ofertas. `migrarOrigenes` normaliza los registros anteriores una sola vez. |
| Notificador | `enlaceConfirmar_`, `camposConfirmacion_`, `encolar_`, `encolarRegistro_`, `procesarAvisos_`, `enviarCorreo_`, `formatoCorreoCadencia_` | Crean el enlace prellenado, mantienen la cola de avisos con hasta tres intentos y envían correos en texto plano. |
| Bitacora | `evento_` | Registra cada acción y resultado sin credenciales ni datos de contacto. |
| Reporte | `reporteDiario_` | Envía una vez al día, desde las 20:00, el resumen de las citas del día siguiente. |
| Apoyo compartido | `textoCelda_`, `protegerTexto_`, `limpiar_`, `normalizar_`, `correoValido_`, `fechaValida_`, `fmt_`, `puedeReintentar_` | Reglas comunes usadas por varias clases; cada una existe en un solo lugar. |

## 5. Validación y alcance

- Los diagramas mantienen las restricciones del caso 03: sin citas en domingo ni de 14:00 a 16:00; recordatorio 24 h antes y dos horas de confirmación con recuperación de horarios liberados.
- No se introduce una página web, aplicación móvil, expediente clínico ni intervención administrativa en el flujo ordinario.
- Se conserva una sola agenda y las citas de una hora definidas por el equipo.
- No se exige crear clases JavaScript físicas: se modela el comportamiento y se conserva el enfoque funcional de Apps Script.
- Las mejoras propuestas en la Misión 3 están implementadas en V2.2; sus pruebas se documentan en [7-calidad.md](7-calidad.md) y [pruebas/resultados.md](pruebas/resultados.md).

**Referencias internas:** guía del proyecto integrador, p. 12 (Misión 4); [3-requisitos.md](3-requisitos.md); [5-herramientas.md](5-herramientas.md); [flujo/Codigo.gs](flujo/Codigo.gs).
