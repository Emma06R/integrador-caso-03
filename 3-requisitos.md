# Misión 3 · Requisitos

**Proceso:** citas del Consultorio Dental Sonrisa Clara con confirmación y recordatorio 24 h antes; si el paciente no confirma en 2 h, el horario se libera y se ofrece al primero de la lista de espera.

**Reglas del consultorio (datos inventados):**

- Atiende de **lunes a sábado**, de **8:00 a 14:00** y de **16:00 a 20:00**. Cada cita dura **1 hora** y empieza en hora cerrada (8:00, 9:00…).
- **Restricción del caso:** no hay citas de **14:00 a 16:00** ni en **domingo** (RF2).
- Las horas de anticipación (24 h y 2 h), el horario y los correos del consultorio se guardan en la hoja «Configuración», no en el código.

## Requisitos funcionales

| ID | Requisito | Se cumple si… | Prioridad |
|---|---|---|---|
| RF1 | El sistema registra cada solicitud de cita que llega por el formulario «Pedir cita», sin que nadie la capture. | Al enviar 10 solicitudes de prueba válidas, las 10 aparecen en la hoja «Citas» con folio y estado en menos de 2 minutos cada una. | Debe |
| RF2 | El sistema rechaza las citas en domingo, de 14:00 a 16:00 o fuera del horario del consultorio, y le avisa al paciente el motivo. **(Restricción del caso)** | De 6 solicitudes de prueba (2 en domingo, 2 a las 14:00 y 15:00, 2 a las 7:00 y 21:00), ninguna se agenda y las 6 reciben un correo con el motivo. | Debe |
| RF3 | El sistema no agenda dos citas en el mismo horario: si el horario ya está ocupado, el paciente entra a la lista de espera de ese horario en orden de llegada. | Con 3 solicitudes para el mismo día y hora, 1 queda «Agendada» y 2 quedan «En espera» con lugar 1 y 2. | Debe |
| RF4 | Al agendar, el paciente recibe un correo con su folio, fecha y hora de la cita. | Cada cita «Agendada» de la prueba de RF1 tiene «Correo enviado» en la hoja y el correo llega con folio, fecha y hora correctos. | Debe |
| RF5 | 24 h antes de la cita, el paciente recibe un recordatorio con un enlace para confirmar. | Una cita agendada para mañana a las 10:00 recibe el recordatorio hoy entre las 10:00 y las 10:15, y su estado cambia a «Recordada». | Debe |
| RF6 | Cuando el paciente confirma con el enlace, la cita queda «Confirmada» con la fecha y hora de la confirmación. | Al confirmar 3 citas de prueba con su enlace, las 3 cambian a «Confirmada» en menos de 2 minutos. | Debe |
| RF7 | Si pasan 2 h desde el recordatorio y el paciente no confirmó, el sistema libera el horario y se lo ofrece al primero de la lista de espera; si este no acepta en 2 h, pasa al siguiente. | Con una cita sin confirmar y 2 pacientes en espera: a las 2 h la cita queda «Liberada» y el lugar 1 recibe la oferta; si no acepta en 2 h, el lugar 2 recibe la oferta. | Debe |
| RF8 | Cada día a las 20:00, el consultorio recibe por correo el reporte de las citas del día siguiente: confirmadas, pendientes, liberadas y en espera. | El correo del reporte llega entre las 20:00 y las 20:15 y sus totales coinciden con la hoja «Citas». | Debería |

## Requisitos no funcionales

| ID | Requisito | Se cumple si… | Prioridad |
|---|---|---|---|
| RNF1 | El proceso corre en la nube, sin ninguna computadora del equipo encendida. | Con las laptops del equipo apagadas, una solicitud enviada desde un celular se registra y recibe su correo (RF1 y RF4). | Debe |
| RNF2 | El proceso no se detiene con datos que traen errores: correo inválido, fecha pasada o campos vacíos. Esos registros se marcan con su error y el resto se procesa. | Con 10 solicitudes mezcladas (5 válidas y 5 con errores), las 5 válidas se agendan y las 5 con errores quedan «Con error» con el motivo escrito. | Debe |
| RNF3 | El horario del consultorio y los tiempos de 24 h y 2 h se cambian en la hoja «Configuración», sin modificar el código. Ninguna contraseña ni dato personal va en el código. | Al cambiar la hora de cierre de 20:00 a 19:00 en «Configuración», una solicitud a las 19:00 se rechaza sin tocar el código; y la revisión de código (Misión 7) no encuentra contraseñas ni correos escritos en el código. | Debe |

## Estados de una cita

`Agendada` → `Recordada` → `Confirmada` · o bien `Recordada` → `Liberada` · y para quien espera: `En espera` → `Ofrecida` → `Agendada` (si acepta) o `Sin respuesta` (si no). Las solicitudes rechazadas quedan `Rechazada` (RF2) o `Con error` (RNF2).
