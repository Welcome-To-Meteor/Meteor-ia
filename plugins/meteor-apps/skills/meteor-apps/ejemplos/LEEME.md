# Empezar desde una app hecha

La plantilla sola (`plantilla/`) ya es una app: el equipo anota visitas, entregas y novedades, las busca y marca lo que falta por resolver. **Usa solo lo que se aprueba en toda cuenta real.** Empieza por ella.

**Las de esta carpeta piden más.** Guardan con campos, cambian lo guardado y corren flujos o reciben fotos: eso se habilita por cuenta, y se pide en Soporte. Si a la cuenta real le falta algo, Meteor no deja aprobarlas ahí. Dilo antes de escoger una.

| Carpeta | Qué hace | Qué enseña |
|---|---|---|
| `plantilla-completa/` | Reservas de sillas, y un aviso al confirmar | `data` con sus campos, filtrar y ordenar en la base, una clave para no vender dos veces, un cambio que no pisa el de otra persona, y un flujo |
| `academia/` | El día de una academia: clases por salón, lista, cupos, clases de prueba y cancelaciones | Todo junto, con el diseño Pulso: guardar, cambiar, borrar y deshacer; cupos que no se venden dos veces y salones que no se cruzan; agendar, avisar al equipo, pedir aprobación y una foto |
| `academia-para-clientes/` | La misma academia, y cada alumno entra a ver sus clases, dice si va y pide otra. Trae precios | Va **encima de `academia/`**. Tipos de clientes, la copia que ve cada uno, probarla abierta por un alumno, y lo que se muestra en la página pública |
| `caja-menor/` | El equipo anota gastos pequeños con la foto del recibo y se ve cuánto falta por revisar | Sumar por grupo en la base, una foto con `files.pick`, un cambio que no pisa el de otra persona, leer un valor escrito a mano, y qué decir cuando se corta la conexión al guardar |

## Cómo

1. Copia `plantilla/` al proyecto y borra `src/novedades.js`, `pruebas/novedades.test.mjs` y `pruebas/ejemplos.mjs`.
2. Copia encima la carpeta del ejemplo. Reemplaza `marca.json`, `public/meteor.json`, `src/App.jsx` y `src/estilos.css`. **`academia/` va sobre un sistema:** copia primero `sistemas/pulso/`, después `academia/`, y borra `src/datos.js`. **`academia-para-clientes/` va sobre esa,** de última: sirve solo encima de ella. Si ya sabes que los clientes van a entrar, empieza con las dos; después, reemplaza `App.jsx`, `estilos.css`, `meteor.json` y `pruebas/ejemplos.mjs`, y hay que volver a poner lo que hayas cambiado ahí.
3. Cambia `id`, `name`, `description` y `surfaces.menu.label` en `public/meteor.json`, y `nombre` en `marca.json`: si no, sale la marca del ejemplo. El `id` queda fijo desde la primera versión.
4. `npm install`, `npm run tipos`, `npm run datos -- --otra-vez` y `npm run probar`.

## Antes de mostrar `academia/`

- Usa cinco acciones. Se habilitan por cuenta, y se piden en Soporte: si a la cuenta real le faltan, Meteor no la aprueba ahí.
- Al aprobarla se escoge quién recibe los avisos, quién aprueba y **un solo** tipo de cita.
- Es para alumnos adultos: ninguna app guarda datos de menores.
- A los alumnos no les avisa nada. Cancelar tampoco: si lo piden, súmale `whatsapp.notify`, que manda uno por cliente al día y pide que la cuenta tenga WhatsApp.
- **Los salones** están en `SALONES`, en `src/academia.js`, y en las opciones de `salon` de `meteor.json`: una en `data` y dos en `actions`. Cámbialos en los cuatro sitios, y en `pruebas/`.
- **El horario** (`HORARIO`, en `src/academia.js`) solo se ve en un día sin clases. Con clases, la línea va de la primera a la última, y se puede crear una a cualquier hora: si no debe, valídalo en «Nueva clase» (`src/hojas.jsx`).
- **«Clase de prueba»** es una cita en la agenda de Meteor y no ocupa un cupo. Si te piden marcar la primera clase de alguien, eso es un campo más en `puesto`. Pregunta cuál de las dos es.

## Antes de mostrar `academia-para-clientes/`

- Lo de `academia/`, y además abrir la app a clientes y la página pública, que se piden en Soporte aparte. Si solo falta la página, quita `public` de `clase` y de `plan`: lo demás sirve igual. Si falta lo de clientes, usa `academia/` sola. Las acciones: [acciones.md](../referencia/acciones.md).
- Cómo está hecha y cómo se prueba: [para-tus-clientes.md](../referencia/para-tus-clientes.md). Lo que hace la persona en Meteor: [la guía](../guias/publicar-para-tus-clientes.md).
- **Si nadie toca «Mostrárselos», el alumno ve lo de antes.** Se corrige de a un día. Hoy una clase no se cambia de hora, de salón ni de día: se cancela y se crea otra. Si le agregas cambiar de día, corrige también la copia del día anterior.
- El alumno no se inscribe solo: pide, y el equipo le ocupa el cupo.

Las dos son un punto de partida: quita lo que no pidieron, campos y permisos incluidos. En `academia/`, cada acción va con su botón: si quitas uno, quita su entrada en `actions`. El material es el campo `material` de `clase`, y los retratos, el tipo `alumno`: ninguno de los dos pide un permiso propio.
