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

GitHub conserva el código y las evidencias; no ejecuta la automatización. El flujo ordinario funciona en los servidores de Google. La exportación y configuración inicial son tareas de desarrollo, no pasos manuales de cada cita. La bitácora persistente (hoja Bitácora), las credenciales privadas de confirmación, la hoja Notificaciones y el uso de PropertiesService ya están implementados en la versión V2 del código.

## 3. Ficha del stack

La versión del runtime y la zona horaria se verificaron en [flujo/appsscript.json](flujo/appsscript.json). Las versiones de las herramientas locales se comprobaron en la terminal del equipo el 6 de diciembre de 2026. Los servicios web gestionados no publican un número fijo de versión instalable en el proyecto.

| Pieza | Tipo | Versión exacta o identificación verificable | Qué hace en el proyecto | Alternativa descartada y motivo |
|---|---|---|---|---|
| Google Apps Script | Servicio o API | Runtime V8, confirmado en el manifiesto | Ejecuta las reglas y coordina el flujo. | Make: límites del plan gratuito para sondeos frecuentes. |
| JavaScript | Lenguaje de programación | JavaScript del runtime V8; sin número de edición ECMAScript fijado por el manifiesto | Implementa las funciones de negocio en Codigo.gs. | Python: requiere otra integración con Forms. |
| Google Forms / FormApp | Herramienta sin código | Servicio web gestionado; FormApp integrado en Apps Script | Recibe solicitudes y respuestas; permite generar enlaces prellenados. | Interfaz propia: no permitida por la guía. |
| Google Sheets / SpreadsheetApp | Servicio o API | Servicio web gestionado; API integrada | Guarda solicitudes, citas, espera, configuración, la hoja Bitácora y la hoja Notificaciones. | CSV local: no persiste por sí solo entre ejecuciones en la nube. |
| MailApp | Servicio o API | Servicio integrado en Apps Script V8 | Envía avisos, recordatorios, ofertas y reportes; registra el resultado. | SMTP externo: requiere integración y gestión adicional de credenciales. |
| ScriptApp | Servicio o API | Servicio integrado en Apps Script | Instala el activador de formulario y el temporal. | Un activador por cita: aumenta la cantidad de activadores. |
| LockService | Servicio o API | Servicio integrado en Apps Script | Serializa las operaciones que modifican reservas compartidas. | Escrituras sin bloqueo: riesgo de conflictos. |
| Utilities | Servicio o API | Servicio integrado en Apps Script | Formatea fechas, genera folios y credenciales con `getUuid()` y guarda solo el resumen SHA-256 de cada credencial (`computeDigest`). | Dependencia externa: innecesaria para el prototipo. |
| PropertiesService | Servicio o API | Servicio integrado en Apps Script; implementado | Conserva propiedades operativas no públicas, como el identificador del libro y el control del reporte diario para no repetirlo. | Variables en memoria: no sobreviven a nuevas ejecuciones. |
| JSON | Formato de datos | RFC 8259; manifiesto appsscript.json | Declara V8, zona horaria y dependencias. | Configuración sin archivo: dificulta el control de versiones. |
| Markdown | Formato de datos | GitHub Flavored Markdown | Documenta misiones y evidencias. | Word: la guía solicita documentación en el repositorio. |
| Mermaid | Formato de datos | Renderizador gestionado por GitHub; versión no fijada por el equipo | Representa diagramas editables en Markdown. | Diagramas exclusivamente rasterizados: más difíciles de modificar. |
| PNG | Formato de datos | PNG; edición de la especificación del archivo no verificada | Presenta el logotipo de Cadencia. | JPEG: puede introducir artefactos en texto y bordes. |
| Git | Herramienta sin código | 2.55.0.windows.5 | Registra los commits locales antes de publicarlos. | Subir archivos desde la web: no conserva bien el historial de cambios. |
| GitHub | Servicio o API | Servicio web gestionado; rama main | Control de versiones, issues, hitos y tablero. | GitLab: la guía solicita GitHub. |
| clasp | Herramienta sin código | 3.4.1 | Exporta el proyecto Apps Script para conservarlo en GitHub. No participa en la ejecución de citas. | Copiado manual: riesgo de omitir cambios o el manifiesto. |

**Dependencias de desarrollo:** Node.js **24.15.0** y npm **11.12.1** son el entorno local necesario para instalar y ejecutar clasp; Node.js también ejecuta las pruebas simuladas de [pruebas/](pruebas/resultados.md), escritas en el mismo JavaScript del flujo y sin librerías externas. No son servicios del flujo ni lenguajes adicionales. clasp se clasifica como herramienta auxiliar sin código porque su uso de exportación no requiere escribir otro programa. No se incluyen librerías externas en el código de negocio.

## 4. Decisiones de diseño

| Decisión | Opciones | Elegimos | Consecuencia |
|---|---|---|---|
| Cómo confirma el paciente | Responder correo; interfaz propia; formulario prellenado | Formulario con folio y credencial privada aleatoria, específica del recordatorio u oferta | El paciente puede confirmar sin interfaz propia. Se valida la credencial, decisión, estado y marca temporal; el folio solo identifica. No se registran credenciales en GitHub ni en la bitácora. |
| Cómo vigilar los plazos y el reporte | Activador por cita; activador diario separado; revisión periódica centralizada | Activador de formulario y revisión temporal centralizada cada 15 min | Los eventos programados se detectan en la siguiente revisión; la ventana objetivo es de 15 min, no una garantía. La confirmación vence exactamente a las 2 h según su marca temporal. El reporte se genera desde las 20:00 y se controla para evitar repeticiones ordinarias. |
| Dónde guardar las reglas y estados | Código fijo; CSV; Google Sheets | Hojas Citas y Configuración, más Bitácora y Notificaciones | Permite cambiar parámetros autorizados sin editar código. Las restricciones obligatorias del caso se conservan incluso si cambia la configuración. Se protegen accesos y se registra cada resultado sin datos personales reales. |

## 5. Frecuencia y viabilidad del plan gratuito

Cuotas de referencia de una cuenta de consumidor según Google: 100 destinatarios de correo al día, 90 minutos diarios de ejecución de activadores, 6 minutos por ejecución y 20 activadores por usuario y script. Las cuotas pueden cambiar y dependen de la cuenta; no son mediciones del proyecto.

- Cada 15 min: 96 revisiones nominales al día. Si duran 10 segundos en promedio, consumirían 16 minutos diarios. A esto se agregan los activadores de formulario y demás operaciones. El tiempo real se medirá en la Misión 7.
- Escenario ilustrativo: 10 solicitudes, 10 recordatorios, 10 confirmaciones y 1 reporte a un destinatario = 31 destinatarios contabilizados; faltaría sumar ofertas, rechazos y reintentos. El código verifica la cuota disponible con `MailApp.getRemainingDailyQuota()` antes de cada envío.
- La hora de aceptación se determina con la marca temporal de recepción y el límite persistido. Una revisión tardía no amplía las 2 horas. Antes de liberar, se procesan las respuestas oportunas que estén pendientes.
- El plazo empieza cuando MailApp acepta el envío sin excepción. Eso no garantiza recepción en la bandeja del paciente. Los fallos detectados se registran y reintentan según las reglas de requisitos.
- El reporte se comprueba dentro del mismo activador periódico desde la hora configurada. Un activador `atHour(20)` por sí solo no garantiza la ventana de 20:00 a 20:15; por eso la versión V2 ya no lo usa y controla con PropertiesService que el reporte se envíe una sola vez por día.

## 6. Reglas de construcción y control de versiones

| Regla | Situación o compromiso |
|---|---|
| Un lenguaje por necesidad | JavaScript para la lógica del flujo. Markdown, Mermaid y JSON son formatos de documentación/configuración, no otros lenguajes de ejecución del negocio. |
| Versiones | V8 y zona horaria comprobados en appsscript.json. Versiones locales comprobadas: Node.js 24.15.0, npm 11.12.1, Git 2.55.0.windows.5 y clasp 3.4.1. |
| Reutilización | Cada regla común existe en una sola función: `protegerTexto_` (fórmulas), `cerrarPlazo_` (liberación), `espera_` (lista de espera), `enviarCorreo_` (envíos) y `leerConfig_` (parámetros). La duplicación detectada en la Misión 7 se corrigió en V2.2 (commit `d831bd5`). |
| Sin páginas web | Forms como entrada y correo/Sheets como salida. Desde V2.1 los correos se envían en texto plano, sin HTML. |
| Ejecución en nube | Arquitectura seleccionada; demostrar con equipos apagados y activadores instalados. |
| Código sincronizado | El código de `/flujo` es el mismo que corre en Apps Script. V2 se exportó con clasp el 6 de diciembre de 2026 (commit `ab67399`); V2.1 (`3ae5409`) y V2.2 (`d831bd5`) se registran en [flujo/versiones.md](flujo/versiones.md). |
| Protección de información | No subir contraseñas, claves, credenciales de confirmación, datos personales ni archivos locales de autorización. El archivo `.gitignore` excluye `.clasprc.json`, `.clasp.json`, credenciales, variables de entorno y datos privados. Solo datos ficticios y buzones de prueba controlados por el equipo. |
| Comprensión del equipo | Ambos integrantes explican las funciones, decisiones y pruebas; ningún archivo se incorpora sin propósito. |

Versiones comprobadas en la terminal del equipo el 6 de diciembre de 2026:

| Comando | Resultado |
|---|---|
| `node --version` | v24.15.0 |
| `npm --version` | 11.12.1 |
| `git --version` | git version 2.55.0.windows.5 |
| `clasp --version` | 3.4.1 |

El proyecto activo de Apps Script se exportó con clasp a `/flujo` y se publicó en el commit `ab67399` (V2). Las versiones posteriores, V2.1 (`3ae5409`) y V2.2 (`d831bd5`), se registran con su commit en [flujo/versiones.md](flujo/versiones.md). Los archivos locales de autorización de clasp quedan fuera del repositorio por el `.gitignore`.

**Manifiesto entregado** ([flujo/appsscript.json](flujo/appsscript.json)), que fija el runtime V8 y la zona horaria del consultorio:

```json
{
  "timeZone": "America/Mexico_City",
  "dependencies": {},
  "exceptionLogging": "STACKDRIVER",
  "runtimeVersion": "V8"
}
```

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

**Estado:** herramientas seleccionadas y justificadas, versiones verificadas y automatización Cadencia V2.2 implementada en la nube. El código fuente se encuentra sincronizado con GitHub en el commit `d831bd5`. Los resultados de la evaluación experimental se documentan en [7-calidad.md](7-calidad.md).

## Evidencia de versiones instaladas

El 12 de diciembre de 2026 se verificaron nuevamente las versiones de las herramientas locales utilizadas en Cadencia:

- Node.js: 24.15.0.
- npm: 11.12.1.
- Git: 2.55.0.windows.5.
- clasp: 3.4.1.

Todas coinciden con la ficha tecnológica y el registro de versiones del proyecto.

![Evidencia de versiones instaladas](versiones-herramientas.png)

El entorno de ejecución en la nube se documenta en el [manifiesto de Apps Script](flujo/appsscript.json).
