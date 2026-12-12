# Pruebas de regresión y recuperación · Cadencia V2.2

**Fecha de ejecución:** 10 de diciembre de 2026.  
**Versión probada:** V2.2, `flujo/Codigo.gs` (commit d831bd5).  
**Versión anterior comparada:** V2.1, commit [3ae5409](https://github.com/Emma06R/integrador-caso-03/commit/3ae5409f856a3bd7e89e1f9d24ec696d8213faad).

Estas pruebas ejecutan el código real de `flujo/Codigo.gs` dentro de un entorno simulado de Apps Script ([entorno.js](entorno.js)). El entorno imita Sheets, Forms, MailApp, PropertiesService y el reloj, e incluye la conversión automática de textos como `406281885:10` en duración. Permite provocar fallos de correo e interrupciones a voluntad, que en la nube no se pueden forzar con seguridad. No sustituye la prueba en vivo: la complementa.

**Cómo repetirlas** (Node.js 20 o posterior, desde la raíz del repositorio):

```bash
TZ=America/Mexico_City node pruebas/ejecutar.js flujo/Codigo.gs
```

Para comparar con otra versión se agrega su ruta como segundo argumento.

## Resultados

| Prueba | Requisito | Escenario | Obtenido | Pasa | Versión anterior |
|---|---|---|---|---|---|
| P01 | RF01–RF03 | Registro, restricción del caso y lista de espera (12 solicitudes) | Agendada, En espera, En espera, Rechazada, Rechazada, Rechazada, Rechazada, Rechazada, Rechazada, Rechazada, Agendada, Agendada; lugares 1 y 2; reservas activas a las 10:00 = 1; 12 avisos enviados | Sí | Sí |
| P02 | RNF02 | Lote de 5 solicitudes válidas y 5 con datos inválidos | 5 Agendada y 5 Con error; motivos: Teléfono inválido. / Correo inválido. / Faltan datos obligatorios. / La fecha y hora ya pasaron. / Fecha u hora inválida. | Sí | Sí |
| P03 | RF05, RF06 | Recordatorio 24 h antes, confirmación y confirmación repetida | 09:50 Agendada; 10:05 Recordada con plazo de 2 h; 10:20 Confirmada; repetida ignorada; estado final Confirmada | Sí | Sí |
| P04 | RF06 | Credencial incorrecta y respuesta enviada después del plazo, antes de la revisión que libera | falsa → Recordada (Credencial inválida.); tardía 12:10 → Recordada (Respuesta fuera de plazo.); revisión 12:15 → Liberada | Sí | Sí |
| P05 | RF07 | Vencimiento, oferta al primero, rechazo, oferta al segundo, sin doble asignación | vence: Liberada/Ofrecida/En espera; B rechaza: Liberada/Cancelada/Ofrecida; C acepta y A responde tarde: Liberada/Cancelada/Confirmada; reservas activas por paso 1, 1, 1, 1 | Sí | Sí |
| P06 | RF07 | Liberación sin nadie en lista de espera | Liberada; 0 ofertas; 0 errores en Bitácora | Sí | Sí |
| P07 | RF04 | Fallo de correo en el aviso de registro: un fallo y tres fallos seguidos | un fallo: Pendiente/1 → Enviado/2; tres fallos: Error final/3 | Sí | Sí |
| P08 | RF05 | Fallo de correo en el recordatorio y reintento a los 15 min | 11:05 Agendada, intentos 1, Error de envío; 11:20 Recordada, vence 13:20 (2 h desde el envío real) | Sí | Sí |
| P09 | RNF02 | Interrupción después de registrar y antes de guardar el avance | error registrado: sí; al reintentar hay 1 cita(s) y 1 aviso(s) de registro | Sí | Sí |
| P10 | RNF02 | Interrupción cuando Sheets convierte el origen en hora (caso observado en O10 y O11) | origen guardado como «S406281885-F10»; al reintentar hay 1 cita(s) de las 10:00: Agendada | Sí | No |
| P11 | RNF02 | Migración de una fila anterior con origen convertido | antes «406281885:02:00»; al releer la respuesta hay 1 cita; después «S406281885-F2»; migraciones: 1 identificadores normalizados. / 0 identificadores normalizados. | Sí | No aplica |
| P12 | RNF03 | Cambio del cliente: cierre a las 19:00 y descanso configurado a 15:00–16:00 | 19:00 Rechazada; 18:00 Agendada; 14:00 con descanso configurado 15–16: Rechazada (Horario de descanso.) | Sí | Sí |
| P13 | RF08 | Reporte diario: una sola vez entre 20:00 y 20:15 | 19:50 0, 20:05 1, 20:20 1 reportes; asunto «Reporte de citas · 2026-12-16» | Sí | Sí |

Resultado: 13 de 13 pruebas pasan; versión anterior: 11 de 12.

Versión anterior, P10: origen guardado como «406281885:10:00»; al reintentar hay 2 cita(s) de las 10:00: Agendada, En espera

## Ampliación de pruebas — 12 de diciembre de 2026

Como resultado de la revisión cruzada realizada por José Ricardo, se incorporó la prueba P14 para ampliar la cobertura del reporte diario.

| Prueba | Requisito | Escenario | Resultado | Pasa |
|---|---|---|---|---|
| P14 | RF04, RF08, RNF02 | Lote de cinco solicitudes válidas y cinco inválidas, fallos simulados de correo y conciliación del reporte | 10 registros procesados, aviso recuperado, fallo registrado, reporte único, totales y detalles correctos | Sí |

**Resultado actualizado: 14 de 14 pruebas satisfactorias en V2.2.**

**Commit de la ampliación:** bcbcd4f.

![Resultados finales de las pruebas](../pruebas-finales-v22.png)

Las pruebas se ejecutaron localmente mediante Node.js en un entorno simulado, sin modificar el sistema desplegado.
