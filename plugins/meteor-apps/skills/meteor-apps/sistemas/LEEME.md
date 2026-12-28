# Cuatro puntos de partida: escoge por el trabajo que resuelve la pantalla

No son colores: cada uno es una pantalla completa, con su versión de celular, su tema claro y oscuro y sus piezas propias. La marca de la empresa (nombre, color, letra y logo) se le pone después, en `marca.json`.

**Antes de escoger, contesta:** ¿quién la abre, para decidir qué, y qué tiene que ver primero?

| Si la persona… | Sistema | Lo que ve primero | Le sirve a |
|---|---|---|---|
| Coordina varias cosas que pasan a la vez y necesita saber qué va mal | `pulso` | Una frase, y el día por lugares con las personas adentro | Academias, consultorios, canchas, salones de belleza, talleres, eventos |
| Tiene una fila de casos y decide uno tras otro | `foco` | Un caso, tres salidas y cómo quedaría todo con cada una | Pedidos, cartera, reclamos, compras, solicitudes |
| Está de pie, con el celular en una mano, y hace una sola cosa | `bolsillo` | Su próxima hora, enorme, y un gesto para confirmar | Quien entrena, reparte, visita o atiende un turno |
| Escoge algo que está en un sitio | `lugar` | El sitio mismo, y una frase que lo filtra | Edificios, bodegas, salones con mesas, parqueaderos, fincas |

**¿La persona trae su propio estilo o una referencia?** Manda la suya; los cuatro son un punto de partida, no un límite: [con una referencia](../plantilla/src/kit/GUIA.md#con-una-referencia).

**¿Ninguno?** Si la persona llena y consulta una lista, no necesita un sistema: usa las piezas de [GUIA.md](../plantilla/src/kit/GUIA.md) con `"sistema": "foco"` en `marca.json`. Ante dos posibles, muéstrale a la persona las dos fotos.

## Cómo

1. Copia `plantilla/` al proyecto y borra `src/novedades.js`, `pruebas/novedades.test.mjs` y `pruebas/ejemplos.mjs`.
2. Copia encima la carpeta del sistema. Trae `marca.json`, `src/App.jsx`, `src/datos.js` y sus piezas en `src/<sistema>/`.
3. Pon la marca de la empresa en `marca.json`: [cómo](../plantilla/src/kit/GUIA.md#1-la-marca-en-marcajson).
4. `npm install` y `npm run ver`: ya funciona, con datos inventados.
5. Cambia `src/datos.js` por los de verdad: escribe `data` en `public/meteor.json`, corre `npm run tipos` y lee con `records.query`. Mientras no lea nada de Meteor, `npm run probar` lo marca: una pantalla con datos inventados no se sube. Quita del manifiesto lo que no uses. [`ejemplos/academia/`](../ejemplos/LEEME.md) es Pulso con todo conectado.

## Las piezas

Cada archivo dice, arriba de cada pieza, qué recibe. No guardan ni consultan nada: les pasas datos y avisan qué tocó la persona. Quedan copiadas en tu proyecto y son tuyas: si falta mostrar un dato, agrégalo ahí, en la vista ancha y en la del celular.

**`pulso/pulso.jsx`** · `PulsoFrame` (barra, y en el celular lo que te necesita en el centro) · `Headline` (cómo va todo, en una frase) · `Day` (la línea del día: el tiempo cerca de ahora se ve grande y se puede arrastrar; en el celular, tarjetas) · `EventDetail` (tomar lista tocando caras) · `NeedsBar` y `NeedCard` (qué decidir, al lado de lo que lo causa) · `PeopleList`, `PersonPage` y `Rhythm` (quién viene y quién dejó de venir).
Las horas van en minutos: `minutesOf(iso)`. `now` es `minutesOf(useNow())`. Lo que «te necesita» lo calculas tú de los datos: nunca pongas uno inventado.

**`foco/foco.jsx`** · `FocoFrame` · `Strip` (toda la jornada en una tira; en color, lo que espera) · `Decision` (la pregunta, la prueba y las salidas; teclas 1, 2, 3, flechas y Enter; en el celular se desliza al siguiente) · la prueba: `PaymentDots`, `HabitBars`, `FactLine` · el efecto: `Capacity` (lo que cabe, con o sin camión), `Runway` (cuánto alcanza), `Limit` (contra un tope) · `AllDone`.
De dos a cuatro salidas, y siempre una que sea esperar o decir que no. Si no puedes calcular un efecto con datos reales, no lo muestres.

**`bolsillo/bolsillo.jsx`** · `PocketFrame` · `Moment` (la hora sobre una imagen) · `SlideToConfirm` · `Pass` (lo que queda al confirmar) · `PickSheet` (otra hora) · `LiftSet` (contar con una mano; es de gimnasio: para otro oficio, dibuja el tuyo) · `StackChart` (el avance hecho con las cosas mismas) · `WeekDots`.
Hoy la abre el equipo de la empresa. **Que cada cliente entre y vea lo suyo todavía no está:** no lo prometas.

**`lugar/lugar.jsx`** · `PlaceFrame` · `Place` (la imagen, con lo que se toca encima) · `PhraseFilter` y `PhraseResults` · `DayDial` (la luz a otra hora) · `PlacePanel`, `Legend`, `InterestRow` y `SunBand`.
Necesitas una imagen del sitio, horizontal y vertical, y el contorno de cada cosa en porcentaje (`[[x, y], …]`): pídele a la persona el plano o el render. Con una sola imagen, deja un solo `lights` y quita `DayDial`. Una app no se abre al público: la usa el equipo.

**De todos** (`kit/vivo.jsx`): `Avatar`, `AvatarStack`, `LookPicker`, `Icon`, `Sheet`, `CommandPalette` (⌘K), `Rolling`, `spring`, `useNow` y `useMedia`.

## Personas

- `Avatar` muestra la foto (`photo`), un retrato dibujado (`look`) o las iniciales. **`look` lo escoge una persona, con `LookPicker`.** Nunca lo saques del nombre: estarías suponiendo cómo es alguien.
- Los retratos y nombres de `datos.js` son inventados. Bórralos: ninguno llega a la app de verdad.

## Las imágenes

Las del edificio y del disco las dibujó Meteor por computador, para estos ejemplos, y van con la licencia del plugin. Cámbialas por las de la empresa: en `src/img/`, en WebP, de menos de 150 KB cada una, y solo si tiene derecho a usarlas.
