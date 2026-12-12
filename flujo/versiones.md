# Versiones y exportación · CADENCIA V2.2

**Empresa:** Cadencia  
**Cliente ficticio:** Consultorio Dental Sonrisa Clara  
**Caso:** 03 · Automatización de citas odontológicas  
**Fecha de verificación:** 6 de diciembre de 2026.

## 1. Versiones comprobadas

| Herramienta | Versión o identificación | Evidencia | Uso |
|---|---|---|---|
| Google Apps Script | Runtime V8 | [appsscript.json](appsscript.json) | Ejecución en la nube |
| JavaScript | Runtime V8; edición ECMAScript no fijada | [Codigo.gs](Codigo.gs) y manifiesto | Lógica de negocio |
| Node.js | 24.15.0 | `node -v` | Entorno local de exportación |
| npm | 11.12.1 | `npm -v` | Instalación de clasp |
| Git | 2.55.0.windows.5 | `git --version` | Control de versiones |
| clasp (@google/clasp) | 3.4.1 | `clasp --version` | Exportación desde Apps Script |
| Google Forms, Google Sheets y servicios integrados | Servicios gestionados; sin versión instalable fijada por el equipo | [Ficha del stack](../5-herramientas.md) | Entrada, almacenamiento y notificaciones |

El manifiesto establece la zona horaria `America/Mexico_City`, el runtime `V8`, el registro de excepciones `STACKDRIVER` y ninguna dependencia externa declarada. Node.js, npm, Git y clasp son herramientas de desarrollo, no dependencias del flujo en ejecución.

## 2. Registro de exportación

| Fecha | Versión | Archivos | Commit |
|---|---|---|---|
| 06/12/2026 | V2 | `flujo/Codigo.gs`, `flujo/appsscript.json` | [ab67399](https://github.com/Emma06R/integrador-caso-03/commit/ab67399bf10018dcbab5e597723bdf997405a8a6) |
| 06/12/2026 | V2.1 | Mejoras de presentación de correos en texto plano, sin HTML ni CSS | [3ae5409](https://github.com/Emma06R/integrador-caso-03/commit/3ae5409f856a3bd7e89e1f9d24ec696d8213faad) |
| 10/12/2026 | V2.2 | Lógica repetida centralizada (`protegerTexto_`, `cerrarPlazo_`, `espera_`), origen guardado como texto `S<hoja>-F<fila>` y función `migrarOrigenes()` para los registros anteriores | [d831bd5](https://github.com/Emma06R/integrador-caso-03/commit/d831bd5) |

La exportación se realizó con clasp 3.4.1 mediante `clasp clone-script` en una carpeta independiente. Se descargaron dos archivos fuente: `Código.js` y `appsscript.json`. El primero se incorporó al repositorio como `Codigo.gs` para conservar el nombre original. La comprobación local `node --check` no mostró errores. El commit se publicó en la rama `main` y se verificó en GitHub. No se ejecutó `clasp push` como parte de la exportación.

V2.2 se aplicó al revés: el cambio se escribió y probó primero en el repositorio con las pruebas de [pruebas/](../pruebas/resultados.md), después se pegó en Apps Script, se ejecutó `migrarOrigenes()` una vez y se probó en vivo el 10/12/2026 antes de registrar el commit. El código de `/flujo` es el mismo que corre en Apps Script.

Esta evidencia acredita la exportación y publicación; no se adjunta una comparación independiente de hashes entre la nube y el repositorio ni se afirma que todas las pruebas funcionales estén aprobadas.

## 3. Reproducción del procedimiento

Con Node.js y Git disponibles, instalar la versión utilizada:

```powershell
npm install -g @google/clasp@3.4.1
clasp --version
clasp login
```

Habilitar la API de Apps Script en la cuenta autorizada, crear una carpeta vacía y descargar el proyecto:

```powershell
clasp clone-script "ID_DEL_PROYECTO_AUTORIZADO"
```

Revisar el código, ejecutar `node --check` sobre el archivo JavaScript exportado, trasladar únicamente el código y el manifiesto a `/flujo` y revisar las diferencias antes de crear el commit. Cada cambio posterior en el flujo activo debe exportarse de nuevo, publicarse y registrarse en esta tabla con su commit.

## 4. Protección de datos

El archivo [.gitignore](../.gitignore) excluye archivos locales de configuración y autenticación, credenciales y respaldos privados. No publicar contraseñas, tokens, enlaces de confirmación privados ni registros de pacientes. Solo se emplean datos ficticios y buzones autorizados en las pruebas.

La ejecución ordinaria depende de los activadores de Google Apps Script, no de la computadora del equipo ni de GitHub. Los resultados funcionales se documentan por separado en la Misión 7.


## 5. Verificación de sincronización V2.2

El 12 de diciembre de 2026 se descargó el código activo de Google Apps Script mediante `clasp pull` y se comparó con la versión publicada en GitHub.

Resultados:

- Codigo.gs: coincidencia del contenido al ignorar diferencias de saltos de línea.
- appsscript.json: coincidencia exacta de hashes.
- Comparación mediante Git: código de salida 0.
- No fue necesario modificar el código desplegado.

![Evidencia de sincronización V2.2](../sincronizacion-v22.png)

![Versiones de herramientas instaladas](../versiones-herramientas.png)
