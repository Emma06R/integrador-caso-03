# Misión 5 · Las herramientas

**Empresa:** Cadencia.  
**Cliente ficticio:** Consultorio Dental Sonrisa Clara.  
**Caso:** 03 · Automatización de citas odontológicas.

Se conserva Google Apps Script como motor, Google Forms como entrada, Google Sheets como almacenamiento y MailApp como canal de salida. La arquitectura responde a los requisitos de [3-requisitos.md](3-requisitos.md) y al modelo de [4-planos.md](4-planos.md). La selección es una decisión de diseño; el cumplimiento se demostrará en las misiones 6 y 7.

## 1. Comparación de tres opciones

Las tres alternativas aparecen en el catálogo de la guía (pp. 13–15):

- A: Google Apps Script + Google Forms + Google Sheets + MailApp.
- B: Make + Google Forms + Google Sheets + correo.
- C: Python + GitHub Actions + Google Sheets mediante API + correo SMTP.

Escala: 1 = muy desfavorable; 5 = muy favorable. Cada calificación se multiplica por su peso. Se conserva la matriz original del equipo, ajustando únicamente la precisión temporal de A de 5 a 4 porque los activadores no garantizan puntualidad exacta.

| Criterio | Peso | A · Apps Script | B · Make | C · Python + Actions |
|---|---:|---:|---:|---:|
| Cumple la restricción del caso | 3 | 5 × 3 = 15 | 4 × 3 = 12 | 5 × 3 = 15 |
| Corre en la nube | 3 | 5 × 3 = 15 | 5 × 3 = 15 | 5 × 3 = 15 |
| Disparador de formulario y revisión temporal | 3 | 5 × 3 = 15 | 3 × 3 = 9 | 3 × 3 = 9 |
| Facilidad de aprendizaje para el equipo | 2 | 4 × 2 = 8 | 3 × 2 = 6 | 3 × 2 = 6 |
| Costo para el prototipo | 1 | 5 × 1 = 5 | 2 × 1 = 2 | 5 × 1 = 5 |
| Exportación al repositorio | 1 | 4 × 1 = 4 | 4 × 1 = 4 | 5 × 1 = 5 |
| Criterio propio: precisión de recordatorios y vencimientos | 2 | 4 × 2 = 8 | 2 × 2 = 4 | 2 × 2 = 4 |
| **Total ponderado** | **15** | **70/75** | **52/75** | **59/75** |

Las calificaciones son estimaciones comparativas, no resultados de pruebas. Todas las opciones pueden implementar las restricciones de horario; la menor calificación de Make refleja el esfuerzo de expresar y mantener las reglas mediante módulos.

**Justificación:** Apps Script permite recibir respuestas mediante activadores instalables de Sheets, validar con JavaScript y consultar la agenda sin integrar servicios de terceros. Make tiene 1,000 créditos mensuales y un intervalo mínimo de 15 minutos en el plan gratuito. Un sondeo cada 15 minutos supone 2,880 revisiones en 30 días: si cada una consume al menos un crédito, supera el plan antes de contabilizar las demás acciones. GitHub Actions permite programar cada 5 minutos y puede sufrir retrasos; integrar Forms requeriría una consulta periódica o un puente externo. Los ejecutores estándar de GitHub Actions son gratuitos para repositorios públicos. La facilidad de aprendizaje se basa en la experiencia con Apps Script indicada por el equipo en la versión anterior del documento.

## 2. Arquitectura seleccionada

```mermaid
flowchart LR
    P[Paciente] --> F[Google Forms]
    F --> S[(Respuestas en Sheets)]
    S -->|Activador al enviar| A[Apps Script V8]
    T[Activador cada 15 min] --> A
    A <-->|Lectura y escritura| D[(Citas, Configuracion y Bitacora)]
    A --> M[MailApp]
    M --> P
    M --> C[Consultorio]
    A -.->|Exportacion por el equipo| G[GitHub / flujo]
```

GitHub conserva el código y las evidencias; no ejecuta la automatización. El flujo ordinario funciona en los servidores de Google. La exportación y configuración inicial son tareas de desarrollo, no pasos manuales de cada cita. La bitácora persistente y las credenciales privadas son mejoras pendientes de implementar.

## 3. Ficha del stack

La versión del runtime y la zona horaria se verificaron en [flujo/appsscript.json](flujo/appsscript.json). Los servicios web gestionados no publican un número fijo de versión instalable en el proyecto. No se atribuyen versiones locales sin consultar las herramientas del equipo.

| Pieza | Tipo | Versión exacta o identificación verificable | Qué hace en el proyecto | Alternativa descartada y motivo |
|---|---|---|---|---|
| Google Apps Script | Servicio o API | Runtime V8, confirmado en el manifiesto | Ejecuta las reglas y coordina el flujo. | Make: límites del plan gratuito para sondeos frecuentes. |
| JavaScript | Lenguaje de programación | JavaScript del runtime V8; sin número de edición ECMAScript fijado por el manifiesto | Implementa las funciones de negocio en Codigo.gs. | Python: requiere otra integración con Forms. |
| Google Forms / FormApp | Herramienta sin código | Servicio web gestionado; FormApp integrado en Apps Script | Recibe solicitudes y respuestas; permite generar enlaces prellenados. | Interfaz propia: no permitida por la guía. |
| Google Sheets / SpreadsheetApp | Servicio o API | Servicio web gestionado; API integrada | Guarda solicitudes, citas, espera, configuración y bitácora propuesta. | CSV local: no persiste por sí solo entre ejecuciones en la nube. |
| MailApp | Servicio o API | Servicio integrado en Apps Script V8 | Envía avisos, recordatorios, ofertas y reportes; registra el resultado. | SMTP externo: requiere integración y gestión adicional de credenciales. |
| ScriptApp | Servicio o API | Servicio integrado en Apps Script | Instala el activador de formulario y el temporal. | Un activador por cita: aumenta la cantidad de activadores. |
| LockService | Servicio o API | Servicio integrado en Apps Script | Serializa las operaciones que modifican reservas compartidas. | Escrituras sin bloqueo: riesgo de conflictos. |
| Utilities | Servicio o API | Servicio integrado en Apps Script | Formatea fechas y genera identificadores; se prevé el uso de resumen criptográfico para verificar credenciales. | Dependencia externa: innecesaria para el prototipo. |
| PropertiesService | Servicio o API | Servicio integrado en Apps Script; uso propuesto | Conserva propiedades operativas no públicas cuando sea necesario, como el control del reporte diario. | Variables en memoria: no sobreviven a nuevas ejecuciones. |
| JSON | Formato de datos | RFC 8259; manifiesto appsscript.json | Declara V8, zona horaria y dependencias. | Configuración sin archivo: dificulta el control de versiones. |
| Markdown | Formato de datos | GitHub Flavored Markdown | Documenta misiones y evidencias. | Word: la guía solicita documentación en el repositorio. |
| Mermaid | Formato de datos | Renderizador gestionado por GitHub; versión no fijada por el equipo | Representa diagramas editables en Markdown. | Diagramas exclusivamente rasterizados: más difíciles de modificar. |
| PNG | Formato de datos | PNG; edición de la especificación del archivo no verificada | Presenta el logotipo de Cadencia. | JPEG: puede introducir artefactos en texto y bordes. |
| GitHub | Servicio o API | Servicio web gestionado; rama main | Control de versiones, issues, hitos y tablero. | GitLab: la guía solicita GitHub. |
| clasp | Herramienta sin código | Pendiente de verificar con `clasp --version` en la terminal del equipo | Exporta el proyecto Apps Script para conservarlo en GitHub. No participa en la ejecución de citas. | Copiado manual: riesgo de omitir cambios o el manifiesto. |

**Dependencia de desarrollo:** Node.js (20 o posterior, según la documentación de clasp) es el entorno local necesario para la utilidad de exportación. No es un servicio del flujo ni un lenguaje adicional. Su versión real se comprobará con `node --version`. clasp se clasifica como herramienta auxiliar sin código porque su uso de exportación no requiere escribir otro programa. Ambas versiones se anotarán después de comprobarlas. No se incluyen librerías externas en el código de negocio.

## 4. Decisiones de diseño

| Decisión | Opciones | Elegimos | Consecuencia |
|---|---|---|---|
| Cómo confirma el paciente | Responder correo; interfaz propia; formulario prellenado | Formulario con folio y credencial privada aleatoria, específica del recordatorio u oferta | El paciente puede confirmar sin interfaz propia. Se valida la credencial, decisión, estado y marca temporal; el folio solo identifica. No se registran credenciales en GitHub ni en la bitácora. |
| Cómo vigilar los plazos y el reporte | Activador por cita; activador diario separado; revisión periódica centralizada | Activador de formulario y revisión temporal centralizada cada 15 min | Los eventos programados se detectan en la siguiente revisión; la ventana objetivo es de 15 min, no una garantía. La confirmación vence exactamente a las 2 h según su marca temporal. El reporte se genera desde las 20:00 y se controla para evitar repeticiones ordinarias. |
| Dónde guardar las reglas y estados | Código fijo; CSV; Google Sheets | Hojas Citas y Configuración, más Bitácora propuesta | Permite cambiar parámetros autorizados sin editar código. Las restricciones obligatorias del caso se conservan incluso si cambia la configuración. Se protegen accesos y se registra cada resultado sin datos personales reales. |

## 5. Frecuencia y viabilidad del plan gratuito

Cuotas de referencia de una cuenta de consumidor según Google: 100 destinatarios de correo al día, 90 minutos diarios de ejecución de activadores, 6 minutos por ejecución y 20 activadores por usuario y script. Las cuotas pueden cambiar y dependen de la cuenta; no son mediciones del proyecto.

- Cada 15 min: 96 revisiones nominales al día. Si duran 10 segundos en promedio, consumirían 16 minutos diarios. A esto se agregan los activadores de formulario y demás operaciones. El tiempo real se medirá en la Misión 7.
- Escenario ilustrativo: 10 solicitudes, 10 recordatorios, 10 confirmaciones y 1 reporte a un destinatario = 31 destinatarios contabilizados; faltaría sumar ofertas, rechazos y reintentos. Verificar disponibilidad mediante `MailApp.getRemainingDailyQuota()` antes del envío.
- La hora de aceptación se determina con la marca temporal de recepción y el límite persistido. Una revisión tardía no amplía las 2 horas. Antes de liberar, se procesan las respuestas oportunas que estén pendientes.
- El plazo empieza cuando MailApp acepta el envío sin excepción. Eso no garantiza recepción en la bandeja del paciente. Los fallos detectados se registran y reintentan según las reglas de requisitos.
- El reporte se comprueba dentro del mismo activador periódico desde la hora configurada. Un activador `atHour(20)` por sí solo no garantiza la ventana de 20:00 a 20:15. El código deberá modificarse para cumplir este diseño.

## 6. Reglas de construcción y control de versiones

| Regla | Situación o compromiso |
|---|---|
| Un lenguaje por necesidad | JavaScript para la lógica del flujo. Markdown, Mermaid y JSON son formatos de documentación/configuración, no otros lenguajes de ejecución del negocio. |
| Versiones | V8 y zona horaria comprobados en appsscript.json del repositorio. Versiones locales de clasp y Node.js pendientes. |
| Reutilización | Centralizar validación de horarios, envíos, lectura de datos, control de estados y errores; verificar duplicación en la Misión 7. |
| Sin páginas web | Forms como entrada y correo/Sheets como salida. Las plantillas HTML de correo no constituyen una interfaz web propia. |
| Ejecución en nube | Arquitectura seleccionada; demostrar con equipos apagados y activadores instalados. |
| Código sincronizado | Exportar con clasp a /flujo y registrar un commit por cada modificación. La coincidencia con el código activo todavía debe comprobarse. |
| Protección de información | No subir contraseñas, claves, credenciales de confirmación, datos personales ni archivos locales de autorización. Agregar `.clasprc.json` y `.clasp.json` a `.gitignore` antes de usar clasp. Solo datos ficticios y buzones de prueba controlados por el equipo. |
| Comprensión del equipo | Ambos integrantes explican las funciones, decisiones y pruebas; ningún archivo se incorpora sin propósito. |

Antes de exportar, comprobar las versiones instaladas:

```bash
node --version
clasp --version
```

El equipo autorizado ejecutará la exportación desde una carpeta local de trabajo controlada. Se debe respaldar la versión activa, revisar las diferencias con el repositorio y evitar `clasp push` mientras no se haya validado la corrección. Documentar las versiones reales y el commit sincronizado en `/flujo/versiones.md` al completar la implementación. Los comandos de consulta anteriores no modifican el proyecto.

## 7. Referencias y estado de validación

Guía del proyecto integrador, pp. 12–16. Documentación oficial consultada el 05/12/2026:

- [Cuotas de Apps Script](https://developers.google.com/apps-script/guides/services/quotas).
- [Activadores instalables](https://developers.google.com/apps-script/guides/triggers/installable).
- [ClockTriggerBuilder](https://developers.google.com/apps-script/reference/script/clock-trigger-builder).
- [Runtime V8](https://developers.google.com/apps-script/guides/v8-runtime).
- [MailApp](https://developers.google.com/apps-script/reference/mail/mail-app).
- [FormResponse](https://developers.google.com/apps-script/reference/forms/form-response).
- [Lock](https://developers.google.com/apps-script/reference/lock/lock).
- [clasp](https://developers.google.com/apps-script/guides/clasp).
- [Make: planes](https://www.make.com/en/pricing).
- [GitHub Actions: eventos programados](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule).
- [GitHub Actions: facturación](https://docs.github.com/en/actions/concepts/billing-and-usage).

**Estado:** selección y decisiones de diseño documentadas; pendientes la comprobación de versiones locales, la sincronización con el proyecto activo y las pruebas de ejecución. Las correcciones de código, formularios y hojas corresponden a la Misión 6; sus resultados y mediciones a la Misión 7.
