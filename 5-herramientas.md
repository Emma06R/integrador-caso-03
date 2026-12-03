# Misión 5 · Las herramientas

Elegimos **Google Apps Script con Google Forms y Google Sheets**: es la única de las tres opciones que tiene a la vez el disparador por formulario, los disparadores por hora para los plazos de 24 h y 2 h, y la ejecución en la nube gratis.

## 1. Comparación de 3 opciones

Calificación del 1 al 5, multiplicada por el peso. Las tres opciones salen del catálogo de la práctica.

- **A · Google Apps Script** + Google Forms + Google Sheets + Gmail.
- **B · Make** + Google Forms + Google Sheets.
- **C · Python con GitHub Actions** + Google Sheets (por API) + correo SMTP.

| Criterio | Peso | A · Apps Script | B · Make | C · Python + GitHub Actions |
|---|---|---|---|---|
| Cumple la restricción del caso (validar día y hora) | 3 | 5 → 15 | 4 → 12 | 5 → 15 |
| Corre en la nube, sin mi computadora encendida | 3 | 5 → 15 | 5 → 15 | 5 → 15 |
| Tiene el disparador que necesito (formulario + revisión cada 15 min) | 3 | 5 → 15 | 3 → 9 | 3 → 9 |
| La sabemos usar o aprender en el tiempo del proyecto | 2 | 4 → 8 | 3 → 6 | 3 → 6 |
| Es gratis o su versión de prueba alcanza | 1 | 5 → 5 | 2 → 2 | 5 → 5 |
| Se puede exportar y guardar en el repositorio | 1 | 4 → 4 | 4 → 4 | 5 → 5 |
| **Criterio propio:** respeta los plazos de 24 h y 2 h con precisión de minutos | 2 | 5 → 10 | 2 → 4 | 2 → 4 |
| **Total ponderado** | | **72** | **52** | **59** |

**Por qué cada calificación:**

- **Disparador:** Apps Script tiene el activador «al enviar el formulario» (inmediato) y activadores por hora cada 15 min. En Make el horario mínimo gratis es **cada 15 min**, también para leer el formulario. En GitHub Actions el horario mínimo es cada 5 min y **puede retrasarse en horas de mucha carga**, y no hay un disparador directo desde Google Forms.
- **Precisión de plazos (criterio propio):** con 2 h para confirmar, un retraso de horas rompe la regla. Make gasta un crédito por paso: revisar cada 15 min durante un mes consume más que los **1,000 créditos gratis**. GitHub Actions puede retrasarse.
- **Gratis:** Apps Script con cuenta de Gmail da **100 destinatarios de correo al día** y **90 min al día de disparadores**; nuestro volumen de prueba es de menos de 30 correos al día.
- **Lo sabemos usar:** ya hicimos una validación automática con Apps Script en la práctica anterior; Make y GitHub Actions serían nuevos para el equipo.
- **Exportar:** el código de Apps Script se copia a `/flujo/Codigo.gs` y su manifiesto a `/flujo/appsscript.json`; en Python todo vive directamente en el repositorio.

## 2. Ficha del stack

| Pieza | Tipo | Versión exacta | Qué hace en mi proyecto | Qué otra opción descarté y por qué |
|---|---|---|---|---|
| Google Apps Script | Servicio o API | Runtime V8 (`"runtimeVersion": "V8"` en `appsscript.json`) | Ejecuta el flujo en los servidores de Google: valida, registra, envía correos y revisa los plazos. | Make: su plan gratis no alcanza para revisar cada 15 min todo el mes. |
| JavaScript | Lenguaje de programación | ECMAScript 2017+, el que soporta el runtime V8 de Apps Script | Es el lenguaje en que está escrito `Codigo.gs`. | Python: obligaría a usar GitHub Actions, que no tiene disparador directo desde el formulario. |
| Google Forms | Herramienta sin código | Servicio web sin número de versión (consultado el 02/12/2026) | Formulario «Pedir cita» (dispara el flujo) y formulario «Confirmar cita» (el paciente confirma con su folio). | Página web propia: la práctica no permite HTML ni interfaz. |
| Google Sheets | Servicio o API | Servicio web sin número de versión (consultado el 02/12/2026) | Guarda las citas, la lista de espera y la hoja «Configuración»; el consultorio la consulta sin instalar nada. | SQLite o CSV: en la nube se borran o hay que subirlos con un commit en cada ejecución. |
| Gmail (MailApp) | Servicio o API | Servicio de Apps Script; cuota de 100 destinatarios al día con cuenta Gmail | Envía al paciente el registro, el recordatorio con el enlace, la oferta de lista de espera y al consultorio el reporte. | Telegram: los pacientes de un consultorio no siempre lo usan y un bot no puede recibir órdenes. |
| Activadores de Apps Script (ScriptApp) | Servicio o API | Parte del runtime V8 | `onFormSubmit` dispara el registro; un activador cada 15 min revisa los plazos de 24 h y 2 h; otro diario manda el reporte. | Activadores de un solo uso por cita: Apps Script limita a 20 activadores por usuario. |
| JSON | Formato de datos | RFC 8259 | `appsscript.json`: manifiesto con la zona horaria y la versión del runtime (archivo de versiones del proyecto). | — |
| Markdown | Formato de datos | GitHub Flavored Markdown | Los archivos `.md` de la documentación. | Documento de Word: la práctica pide todo en el repositorio. |
| Mermaid | Formato de datos | El que interpreta GitHub (dic 2026) | Diagramas de casos de uso, clases y flujo dentro de los `.md`. | Imágenes: no se pueden editar ni revisar en los commits. |
| PNG | Formato de datos | PNG 1.2 (ISO/IEC 15948) | `img/cadencia-logo.png`: logotipo de nuestra empresa en la portada. | JPG: pierde nitidez en las letras del logotipo. |
| GitHub | Servicio o API | Servicio web (dic 2026) | Repositorio, tablero de Projects, hitos e issues. | GitLab: el docente pide GitHub. |

## 3. Decisiones de diseño

| Decisión | Opciones | Elegimos | Consecuencia |
|---|---|---|---|
| Cómo confirma el paciente | Responder el correo con «SÍ»; página web con botón (doGet); formulario de Google con el folio ya escrito | Formulario «Confirmar cita» con el folio prellenado en el enlace | La confirmación queda registrada en una hoja sin páginas web; el paciente necesita dar un clic más que con un botón. |
| Cómo se vigilan los plazos de 24 h y 2 h | Un activador por cita; un activador cada hora; un activador cada 15 min que revisa todas las citas | Un activador cada 15 min | Los avisos pueden llegar hasta 15 min después de la hora exacta (está en los criterios de RF5 y RF7); usa menos de 5 de los 90 min diarios de activadores. |
| Dónde se guardan las reglas del consultorio | Escritas en el código; en la hoja «Configuración» | Hoja «Configuración» | El consultorio cambia horario y plazos sin programar (RNF3) y podemos atender el cambio del cliente de la revisión 2 sin reescribir el código. |

## Reglas de construcción que cumplimos

- **Un solo lenguaje:** JavaScript en Apps Script.
- **Versiones fijadas** en `/flujo/appsscript.json`, igual que en la ficha.
- **Sin páginas web:** el disparador es un formulario de Google y los resultados llegan por correo y hoja de cálculo.
- **Sin contraseñas en el código:** el script usa la cuenta de Google del consultorio; los correos y horarios están en «Configuración».
- **El repositorio siempre tiene la versión que está corriendo:** cada cambio en Apps Script se copia a `/flujo` y se sube con un commit.
