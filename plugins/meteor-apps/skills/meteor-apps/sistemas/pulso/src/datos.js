/**
 * Datos inventados de una academia de música, para ver Pulso lleno. Al construir, bórralos: los tuyos salen de `records.query`.
 * Los retratos (`look`) son dibujos de muestra. Con personas de verdad, `look` lo escoge alguien o no va.
 * @import { DayEvent, Need, PersonRow } from './pulso/pulso.jsx'
 */

/** Las 4:12 de la tarde, para que la muestra siempre se vea igual. En tu app: `minutesOf(useNow())`. */
export const AHORA = 972;
export const ROOMS = [
  { id: 'clara', name: 'Salón Clara', detail: 'Piano de cola' },
  { id: 'bravo', name: 'Salón Bravo', detail: 'Cuerdas' },
  { id: 'cabina', name: 'Cabina', detail: 'Voz y grabación' },
  { id: 'ensamble', name: 'Ensamble', detail: 'Hasta 14' },
  { id: 'ritmo', name: 'Percusión', detail: 'Dos baterías' },
];

const tomas = { name: 'Tomás Rincón', look: 120 };
const sofia = { name: 'Sofía Paz', look: 925 };
const irene = { name: 'Irene Valdés', look: 1684 };
const leo = { name: 'Leo Marín', look: 536 };
const ana = { name: 'Ana Correa', look: 162 };
const marco = { name: 'Marco Tello', look: 2404 };
/** `Nombre|retrato|estado`, para que quepa. */
const gente = (/** @type {string} */ t) => t.split(', ').map((x) => { const [name, look, state] = x.split('|'); return { id: name, name, look: Number(look), state: /** @type {'here' | 'coming' | 'unsure' | 'absent'} */ (state) }; });

/** @type {DayEvent[]} */
export const EVENTS = [
  { id: 'p1', room: 'clara', start: 840, end: 900, title: 'Piano inicial', tone: 'blue', host: tomas, seats: 4, people: gente('Valentina Rojas|1642|here, Lucía Ñungo|537|here, Pablo Duarte|1256|here, Inés Cano|2176|here') },
  { id: 'p2', room: 'clara', start: 910, end: 960, title: 'Lectura', tone: 'blue', host: tomas, seats: 3, people: gente('Samuel Díaz|800|here, Renata Gil|890|here, Julián Ortiz|1296|here') },
  { id: 'p3', room: 'clara', start: 960, end: 1020, title: 'Piano II', tone: 'blue', host: tomas, seats: 5, people: gente('Emilia Torres|961|here, Juan Vélez|2480|here, Antonia Marín|1257|here, Gabriel Quintero|423|coming') },
  { id: 'p4', room: 'clara', start: 1035, end: 1080, title: 'Piano inicial', tone: 'blue', host: sofia, seats: 3, people: gente('Martín Ospina|1256|coming, Sara León|1337|coming, David Mora|880|coming') },
  { id: 'p5', room: 'clara', start: 1080, end: 1170, title: 'Jazz al piano', tone: 'blue', host: sofia, seats: 5, people: gente('Juli Soto|2442|coming, Andrés Peña|80|unsure, Laura Ruiz|989|coming, Diego Lara|40|coming, Elisa Rey|681|unsure') },
  { id: 'p6', room: 'clara', start: 1185, end: 1245, title: 'Piano adultos', tone: 'blue', host: sofia, seats: 4, people: gente('Marta Lince|538|coming, Raúl Toro|800|coming, Nora Vega|98|coming, Iván Cruz|880|coming') },
  { id: 'g1', room: 'bravo', start: 870, end: 930, title: 'Violín I', tone: 'pink', host: irene, seats: 3, people: gente('Mateo Ríos|1128|here, Alma Cely|2481|here, Elena Suárez|2482|here') },
  { id: 'g2', room: 'bravo', start: 945, end: 1005, title: 'Guitarra II', tone: 'green', host: sofia, seats: 6, people: gente('Nicolás Prada|1760|here, Daniela Roa|257|here, Felipe Arce|580|here, Luna Mejía|123|here, Óscar Pino|2688|here, Paula Nieto|1218|coming') },
  { id: 'g3', room: 'bravo', start: 1020, end: 1080, title: 'Ukelele', tone: 'green', host: leo, seats: 6, people: gente('Abril Sáenz|800|coming, Tomás Gil|920|coming, Juana Ferro|2525|coming') },
  { id: 'g4', room: 'bravo', start: 1110, end: 1200, title: 'Cuarteto', tone: 'pink', host: irene, seats: 4, people: gente('Clara Ibáñez|1337|coming, Hugo Plata|1724|coming, Vera Molina|1257|coming, Simón Rey|1300|coming') },
  { id: 'v1', room: 'cabina', start: 855, end: 900, title: 'Canto', tone: 'violet', host: ana, seats: 1, people: gente('Rosa Acosta|122|here') },
  { id: 'v2', room: 'cabina', start: 960, end: 1010, title: 'Canto a dos voces', tone: 'violet', host: leo, seats: 2, people: gente('Olivia Reina|2842|here, Bruno Sáenz|120|here') },
  { id: 'v3', room: 'cabina', start: 1020, end: 1110, title: 'Grabación', tone: 'violet', host: ana, seats: 3, people: gente('Mía Landa|1605|coming, Joel Cano|880|coming, Isabel Hoyos|1258|unsure') },
  { id: 'v4', room: 'cabina', start: 1140, end: 1200, title: 'Canto', tone: 'violet', host: ana, seats: 1, people: gente('Gael Pardo|336|coming') },
  { id: 'e1', room: 'ensamble', start: 900, end: 960, title: 'Coro de la tarde', tone: 'violet', host: ana, seats: 9, people: gente('Zoe Lara|2860|here, Ana Mora|2817|here, Luis Vera|800|here, Eva Pinto|1765|here, Leo Díaz|536|here, Noa Ruiz|581|here, Mar Gil|1088|here, Teo Paz|456|here, Lía Cruz|1221|here') },
  { id: 'e2', room: 'ensamble', start: 960, end: 1080, title: 'Orquesta de cuerdas', tone: 'pink', host: irene, seats: 12, people: gente('Mateo Lara|884|here, Alma Ríos|2|here, Celia Prado|122|here, Iker Soto|1336|absent, Nina Rey|418|here, Pedro Cano|2176|here, Violeta Gil|802|here, Adrián Mora|120|here, Lola Vera|537|coming, Marco Díaz|580|coming, Sol Peña|2562|here') },
  { id: 'e3', room: 'ensamble', start: 1110, end: 1230, title: 'Banda', tone: 'yellow', host: marco, seats: 10, people: gente('Emma Toro|2937|coming, Ian Vega|1300|coming, Juan Lince|924|unsure, Sara Pino|177|coming, Dante Roa|1680|coming, Lina Arce|581|coming, Tomás Nieto|160|unsure, Olga Plata|1685|unsure') },
  { id: 'b1', room: 'ritmo', start: 840, end: 930, title: 'Batería', tone: 'yellow', host: marco, seats: 2, people: gente('Kevin Sáenz|0|here, Aura Ferro|53|here') },
  { id: 'b2', room: 'ritmo', start: 960, end: 1020, title: 'Batería', tone: 'yellow', host: marco, seats: 3, people: gente('Bastián Rojas|536|here, Carla Duque|1298|here') },
  { id: 'b3', room: 'ritmo', start: 1050, end: 1100, title: 'Percusión latina', tone: 'yellow', host: marco, seats: 5, people: gente('Milena Coll|2858|coming, Rubén Tapia|258|coming, Ada Luna|1258|coming, Joaquín Bernal|1720|coming, Pilar Gómez|880|coming') },
  { id: 'b4', room: 'ritmo', start: 1230, end: 1260, title: 'Batería', tone: 'yellow', host: marco, seats: 1, people: gente('Nico Salas|47|coming') },
];

/** @type {Need[]} */
export const NEEDS = [
  { id: 'd1', event: 'v2', who: { name: 'Leo Marín', look: 536 }, label: 'Leo llega a las 4:35', title: 'Leo llega en 23 minutos', detail: 'Olivia y Bruno ya están en Cabina. Ana está libre hasta las 5:00 y conoce la canción.', yes: 'Que empiece Ana', no: 'Esperar y terminar a las 5:00' },
  { id: 'd2', event: 'p3', who: { name: 'Mariana Cely', look: 2857 }, label: 'Un cupo libre en Piano II', pill: 'Un cupo libre', title: 'Mariana espera un cupo hace 6 días', detail: 'Piano II tiene un puesto. Pidió martes o viernes a las 4: le sirve desde el viernes.', yes: 'Darle el cupo', no: 'Ver otra persona' },
  { id: 'd3', event: 'e2', who: { name: 'Iker Soto', look: 1336 }, label: 'Iker lleva 3 semanas sin venir', pill: 'Iker no vino', title: 'Iker venía siempre y paró', detail: 'Van tres semanas. La última vez escribió que cambió de horario. Conviene llamarlo.', yes: 'Llamar hoy a las 6', no: 'Esperar una semana' },
];

/** @type {PersonRow[]} */
export const PEOPLE = [
  { id: 'Valentina Rojas', name: 'Valentina Rojas', look: 1642, tone: 'blue', detail: 'Piano inicial · con Tomás', weeks: [0.56, 0.5, 0.85, 0.61, 0.96, 0.86, 0, 0.64, 0.93, 0.72, 0.81, 0.51, 1, 0.78], note: '22 meses' },
  { id: 'Lucía Ñungo', name: 'Lucía Ñungo', look: 537, tone: 'blue', detail: 'Piano inicial · con Tomás', weeks: [0.89, 0.74, 0.87, 0.98, 0.59, 0.5, 0, 0.99, 0.62, 0, 0.56, 0.59, 0.73, 0.96], note: '17 meses' },
  { id: 'Pablo Duarte', name: 'Pablo Duarte', look: 1256, tone: 'blue', detail: 'Piano inicial · con Tomás', weeks: [0.74, 0.68, 0.46, 0, 0.51, 0, 0.88, 0.86, 0.65, 0.51, 0.51, 0.72, 0.99, 0.78], note: '6 meses' },
  { id: 'Inés Cano', name: 'Inés Cano', look: 2176, tone: 'blue', detail: 'Piano inicial · con Tomás', weeks: [0.36, 0.66, 0, 0.54, 0.7, 0, 0.79, 0.51, 0.77, 0.88, 0.89, 0.41, 0.58, 0.48], note: '2 meses' },
  { id: 'Samuel Díaz', name: 'Samuel Díaz', look: 800, tone: 'blue', detail: 'Lectura · con Tomás', weeks: [0.59, 0, 0.97, 0.45, 0.63, 0.99, 0.53, 0.36, 0.45, 0, 0, 0, 0, 0], alert: true, note: '5 semanas sin venir' },
  { id: 'Renata Gil', name: 'Renata Gil', look: 890, tone: 'blue', detail: 'Lectura · con Tomás', weeks: [0, 0.56, 0.8, 0, 0.61, 0.94, 0.57, 0, 0.9, 0.5, 0.9, 0, 0.93, 0.62], note: '29 meses' },
  { id: 'Julián Ortiz', name: 'Julián Ortiz', look: 1296, tone: 'blue', detail: 'Lectura · con Tomás', weeks: [0.95, 0, 0, 0.77, 0.97, 0.75, 0, 0.97, 0, 0.78, 0.96, 0.97, 0.78, 0.55], note: '16 meses' },
  { id: 'Emilia Torres', name: 'Emilia Torres', look: 961, tone: 'blue', detail: 'Piano II · con Tomás', weeks: [0.81, 0.77, 0.59, 0, 0.44, 0.53, 0.99, 0.75, 0.99, 0.67, 0.48, 0.96, 0.91, 0.74], note: '14 meses' },
  { id: 'Juan Vélez', name: 'Juan Vélez', look: 2480, tone: 'blue', detail: 'Piano II · con Tomás', weeks: [0, 0.57, 0.83, 0.82, 0.97, 0.88, 0.4, 0.68, 0.55, 0.75, 0, 0.5, 0.64, 0.68], note: '18 meses' },
  { id: 'Antonia Marín', name: 'Antonia Marín', look: 1257, tone: 'blue', detail: 'Piano II · con Tomás', weeks: [0.91, 0, 0, 0, 0.72, 0.69, 0.48, 0.65, 0.9, 0.6, 0.35, 0.72, 0.5, 0.77], note: '16 meses' },
  { id: 'Gabriel Quintero', name: 'Gabriel Quintero', look: 423, tone: 'blue', detail: 'Piano II · con Tomás', weeks: [0.81, 0.46, 0.91, 0, 0.68, 0.72, 0.76, 0.38, 0.46, 0, 0.91, 0.47, 0.57, 0.86], note: '22 meses' },
  { id: 'Martín Ospina', name: 'Martín Ospina', look: 1256, tone: 'blue', detail: 'Piano inicial · con Sofía', weeks: [0.88, 0.78, 0.81, 0.44, 0.98, 0.68, 0.88, 0.68, 0.87, 0.4, 0.82, 0.65, 0.35, 0], note: '24 meses' },
  { id: 'Sara León', name: 'Sara León', look: 1337, tone: 'blue', detail: 'Piano inicial · con Sofía', weeks: [0, 0.7, 0.39, 0, 0.98, 0.67, 0.63, 0.88, 0.69, 0.91, 0, 0.82, 0.48, 0.69], note: '31 meses' },
  { id: 'David Mora', name: 'David Mora', look: 880, tone: 'blue', detail: 'Piano inicial · con Sofía', weeks: [0.57, 0.42, 0.83, 0.59, 0.85, 0.95, 0.51, 0.86, 0.75, 0.62, 0.73, 0, 0, 0], alert: true, note: '3 semanas sin venir' },
  { id: 'Juli Soto', name: 'Juli Soto', look: 2442, tone: 'blue', detail: 'Jazz al piano · con Sofía', weeks: [0.45, 0.61, 0.44, 0.5, 0.84, 0.38, 0.7, 0.68, 0.7, 0.84, 0.87, 0.69, 0.95, 0.86], note: '5 meses' },
  { id: 'Andrés Peña', name: 'Andrés Peña', look: 80, tone: 'blue', detail: 'Jazz al piano · con Sofía', weeks: [0.4, 0.71, 0.52, 0.57, 0.4, 0.76, 0.77, 0.96, 0.53, 0.45, 0.79, 0.55, 0, 0.73], note: '8 meses' },
  { id: 'Laura Ruiz', name: 'Laura Ruiz', look: 989, tone: 'blue', detail: 'Jazz al piano · con Sofía', weeks: [0.38, 0.44, 0.38, 0.48, 0.39, 0, 0.93, 0.55, 0.59, 0.74, 0.95, 0.66, 0.98, 0.93], note: '3 meses' },
  { id: 'Diego Lara', name: 'Diego Lara', look: 40, tone: 'blue', detail: 'Jazz al piano · con Sofía', weeks: [0.76, 0.77, 0.67, 0.55, 0.85, 0.58, 0, 0, 0.96, 0, 0.9, 0.86, 0.45, 0.37], note: '2 meses' },
  { id: 'Elisa Rey', name: 'Elisa Rey', look: 681, tone: 'blue', detail: 'Jazz al piano · con Sofía', weeks: [0.69, 0.39, 0.56, 0.58, 0.47, 0.93, 0.63, 0.98, 0.57, 0.55, 0.69, 0.85, 0, 0.36], note: '12 meses' },
  { id: 'Marta Lince', name: 'Marta Lince', look: 538, tone: 'blue', detail: 'Piano adultos · con Sofía', weeks: [0.9, 0.66, 0.41, 0, 0.95, 0.89, 0.61, 0.56, 0.47, 0.99, 0.62, 0.87, 0.83, 0], note: '6 meses' },
  { id: 'Raúl Toro', name: 'Raúl Toro', look: 800, tone: 'blue', detail: 'Piano adultos · con Sofía', weeks: [0, 0.56, 0.95, 0.85, 0, 0.35, 0.73, 0.38, 0, 0, 0.5, 0, 0, 0], alert: true, note: '3 semanas sin venir' },
  { id: 'Nora Vega', name: 'Nora Vega', look: 98, tone: 'blue', detail: 'Piano adultos · con Sofía', weeks: [0.63, 0.95, 0.39, 0.92, 0.45, 0.84, 0.95, 0.43, 0.85, 0.45, 0, 0.62, 0.63, 0.38], note: '6 meses' },
  { id: 'Iván Cruz', name: 'Iván Cruz', look: 880, tone: 'blue', detail: 'Piano adultos · con Sofía', weeks: [0.47, 0, 0.97, 0.42, 0.59, 0.58, 0.49, 0.5, 0.4, 0.48, 0.38, 0, 0, 0], alert: true, note: '3 semanas sin venir' },
  { id: 'Mateo Ríos', name: 'Mateo Ríos', look: 1128, tone: 'pink', detail: 'Violín I · con Irene', weeks: [0, 0.54, 0.54, 0.49, 0.45, 0.75, 0.57, 0.76, 0.73, 0.83, 0.38, 0.85, 0.38, 0.78], note: '19 meses' },
  { id: 'Alma Cely', name: 'Alma Cely', look: 2481, tone: 'pink', detail: 'Violín I · con Irene', weeks: [0.36, 0.67, 0.82, 0, 0.97, 0, 0.38, 0.41, 0.78, 0.87, 0.99, 0.62, 0.37, 0.61], note: '24 meses' },
  { id: 'Elena Suárez', name: 'Elena Suárez', look: 2482, tone: 'pink', detail: 'Violín I · con Irene', weeks: [0.39, 0.63, 0.4, 0.72, 0, 0, 0, 0, 0, 0.6, 0.57, 0, 0.52, 0.58], note: '14 meses' },
  { id: 'Nicolás Prada', name: 'Nicolás Prada', look: 1760, tone: 'green', detail: 'Guitarra II · con Sofía', weeks: [0.64, 0.95, 0.37, 0.45, 0.61, 0.4, 0.53, 0.94, 0.38, 0, 0.47, 0.91, 0.43, 0], note: '16 meses' },
  { id: 'Daniela Roa', name: 'Daniela Roa', look: 257, tone: 'green', detail: 'Guitarra II · con Sofía', weeks: [0.75, 0.76, 0.57, 0.47, 0.38, 0.51, 0.82, 0.91, 0.96, 0.49, 0, 0.54, 0, 0.65], note: '7 meses' },
  { id: 'Felipe Arce', name: 'Felipe Arce', look: 580, tone: 'green', detail: 'Guitarra II · con Sofía', weeks: [0.46, 0.74, 0, 0, 0.86, 0.7, 0.48, 0.4, 0.83, 0.77, 0.57, 0.38, 0.4, 0.65], note: '29 meses' },
  { id: 'Luna Mejía', name: 'Luna Mejía', look: 123, tone: 'green', detail: 'Guitarra II · con Sofía', weeks: [0.92, 0.75, 0.98, 0.65, 0.64, 0.65, 0, 0.68, 0.43, 0.87, 0.44, 0.58, 0.88, 0.52], note: '24 meses' },
  { id: 'Óscar Pino', name: 'Óscar Pino', look: 2688, tone: 'green', detail: 'Guitarra II · con Sofía', weeks: [0.63, 0.83, 0.87, 0.75, 0.4, 0.5, 0.85, 0.87, 0.54, 0.94, 0.46, 0.84, 0.63, 0.46], note: '3 meses' },
  { id: 'Paula Nieto', name: 'Paula Nieto', look: 1218, tone: 'green', detail: 'Guitarra II · con Sofía', weeks: [0.38, 0.37, 0.42, 0.91, 0.63, 0.56, 0.9, 0.41, 0.43, 0.8, 0.35, 0.52, 0.49, 0.4], note: '3 meses' },
  { id: 'Abril Sáenz', name: 'Abril Sáenz', look: 800, tone: 'green', detail: 'Ukelele · con Leo', weeks: [0, 0.42, 0.86, 0.9, 0.79, 0.38, 0.53, 0.39, 0.52, 0.93, 0.9, 0.7, 0.87, 0.7], note: '9 meses' },
  { id: 'Tomás Gil', name: 'Tomás Gil', look: 920, tone: 'green', detail: 'Ukelele · con Leo', weeks: [0.4, 0.62, 0.77, 0.47, 0, 0.8, 0.43, 0.86, 0.46, 0.48, 0, 0, 0, 0], alert: true, note: '4 semanas sin venir' },
  { id: 'Juana Ferro', name: 'Juana Ferro', look: 2525, tone: 'green', detail: 'Ukelele · con Leo', weeks: [0.72, 0.6, 0.67, 0.88, 0.39, 0.8, 0.55, 0.58, 0.47, 0.81, 0.68, 0.58, 0.53, 0.36], note: '16 meses' },
  { id: 'Clara Ibáñez', name: 'Clara Ibáñez', look: 1337, tone: 'pink', detail: 'Cuarteto · con Irene', weeks: [0.74, 0.43, 0, 0.42, 0, 0.47, 0, 0.42, 0.82, 0.78, 0.53, 0.81, 0.37, 0.96], note: '30 meses' },
  { id: 'Hugo Plata', name: 'Hugo Plata', look: 1724, tone: 'pink', detail: 'Cuarteto · con Irene', weeks: [0.99, 0.49, 0.58, 0.6, 0.45, 0.76, 0.49, 0.44, 0.49, 0.69, 0.99, 0.99, 0.53, 0.84], note: '28 meses' },
  { id: 'Vera Molina', name: 'Vera Molina', look: 1257, tone: 'pink', detail: 'Cuarteto · con Irene', weeks: [0.94, 0.97, 0.48, 0.36, 0.97, 0.67, 0.69, 0.75, 0.91, 0.72, 0, 1, 0.87, 0.7], note: '22 meses' },
  { id: 'Simón Rey', name: 'Simón Rey', look: 1300, tone: 'pink', detail: 'Cuarteto · con Irene', weeks: [0.8, 0.78, 0.54, 0.42, 0.62, 0.64, 0.44, 0, 0, 0.59, 0.48, 0.75, 0.96, 0.63], note: '14 meses' },
  { id: 'Rosa Acosta', name: 'Rosa Acosta', look: 122, tone: 'violet', detail: 'Canto · con Ana', weeks: [0.54, 0.97, 0.74, 0.92, 0.7, 0.43, 0.83, 0.4, 0.49, 0.98, 0.44, 0.89, 0.47, 0.49], note: '11 meses' },
  { id: 'Olivia Reina', name: 'Olivia Reina', look: 2842, tone: 'violet', detail: 'Canto a dos voces · con Leo', weeks: [0.52, 0.78, 0.57, 0.44, 0.54, 0.56, 0.69, 0.57, 0.45, 0.44, 0.78, 0, 0.59, 0.39], note: '12 meses' },
  { id: 'Bruno Sáenz', name: 'Bruno Sáenz', look: 120, tone: 'violet', detail: 'Canto a dos voces · con Leo', weeks: [0.41, 0.67, 0.48, 0.49, 0.87, 0.7, 0.59, 0.76, 0.43, 0.93, 0.41, 0, 0, 0.81], note: '28 meses' },
  { id: 'Mía Landa', name: 'Mía Landa', look: 1605, tone: 'violet', detail: 'Grabación · con Ana', weeks: [0.96, 0.8, 0.97, 0.57, 0.43, 0.75, 0.8, 0.72, 0.52, 0.74, 0.79, 0.37, 0.54, 0.5], note: '23 meses' },
  { id: 'Joel Cano', name: 'Joel Cano', look: 880, tone: 'violet', detail: 'Grabación · con Ana', weeks: [0.61, 0.46, 0, 0.87, 0.93, 0.73, 0, 0.99, 0.4, 0.61, 0.71, 0.77, 0.97, 0.66], note: '11 meses' },
  { id: 'Isabel Hoyos', name: 'Isabel Hoyos', look: 1258, tone: 'violet', detail: 'Grabación · con Ana', weeks: [0.54, 0.37, 0.97, 0.43, 0.65, 0.75, 0, 0.82, 0.99, 0.46, 0.94, 0.46, 0.55, 0.73], note: '13 meses' },
  { id: 'Gael Pardo', name: 'Gael Pardo', look: 336, tone: 'violet', detail: 'Canto · con Ana', weeks: [0.94, 0.47, 0.49, 0, 0.38, 0.66, 0.95, 0, 0.43, 0.77, 0.46, 1, 0.46, 0.8], note: '4 meses' },
  { id: 'Zoe Lara', name: 'Zoe Lara', look: 2860, tone: 'violet', detail: 'Coro de la tarde · con Ana', weeks: [0.69, 0.73, 0, 0.52, 0.77, 0, 0.73, 0, 0.79, 0.53, 0.78, 0, 0, 0], alert: true, note: '3 semanas sin venir' },
  { id: 'Ana Mora', name: 'Ana Mora', look: 2817, tone: 'violet', detail: 'Coro de la tarde · con Ana', weeks: [0.7, 0.89, 0.96, 0.82, 0.53, 0.7, 0.5, 0.57, 0.69, 0, 0.89, 0.83, 0.36, 0.56], note: '22 meses' },
  { id: 'Luis Vera', name: 'Luis Vera', look: 800, tone: 'violet', detail: 'Coro de la tarde · con Ana', weeks: [0.47, 0, 0.54, 0.74, 0.49, 0.48, 0, 0.58, 0.87, 0.59, 0, 0.9, 0.48, 0.66], note: '3 meses' },
  { id: 'Eva Pinto', name: 'Eva Pinto', look: 1765, tone: 'violet', detail: 'Coro de la tarde · con Ana', weeks: [0.66, 0.5, 0.65, 0.91, 0.51, 0.84, 0.97, 0.87, 0.73, 0.81, 0.96, 0, 0, 0], alert: true, note: '3 semanas sin venir' },
  { id: 'Leo Díaz', name: 'Leo Díaz', look: 536, tone: 'violet', detail: 'Coro de la tarde · con Ana', weeks: [0.46, 0.97, 0.42, 0.76, 0.76, 0.43, 0.44, 0.74, 0.57, 0.9, 0, 0.65, 0.43, 0.83], note: '25 meses' },
  { id: 'Noa Ruiz', name: 'Noa Ruiz', look: 581, tone: 'violet', detail: 'Coro de la tarde · con Ana', weeks: [0, 0.45, 0.4, 0.89, 0.42, 0, 0.63, 0.79, 0.99, 0.85, 0.56, 0.81, 0.96, 0.69], note: '6 meses' },
  { id: 'Mar Gil', name: 'Mar Gil', look: 1088, tone: 'violet', detail: 'Coro de la tarde · con Ana', weeks: [0.4, 0.47, 0.99, 0.41, 0, 0.95, 0.43, 0, 0.36, 0.96, 0.87, 0.62, 0.4, 0], note: '23 meses' },
  { id: 'Teo Paz', name: 'Teo Paz', look: 456, tone: 'violet', detail: 'Coro de la tarde · con Ana', weeks: [0.63, 0.74, 0.58, 0.51, 0, 0.77, 0.43, 0.36, 0.99, 0.9, 0.68, 0.55, 0.98, 0.39], note: '25 meses' },
  { id: 'Lía Cruz', name: 'Lía Cruz', look: 1221, tone: 'violet', detail: 'Coro de la tarde · con Ana', weeks: [0, 0.37, 0.68, 0.82, 0.97, 0.39, 0.85, 0.86, 0.63, 0.62, 0.46, 0.51, 0.66, 0.9], note: '3 meses' },
  { id: 'Mateo Lara', name: 'Mateo Lara', look: 884, tone: 'pink', detail: 'Orquesta de cuerdas · con Irene', weeks: [0.48, 0.77, 0.76, 0.97, 0.5, 0.47, 0.52, 0.98, 0.84, 0.42, 0.88, 0.45, 0.6, 0.84], note: '4 meses' },
  { id: 'Alma Ríos', name: 'Alma Ríos', look: 2, tone: 'pink', detail: 'Orquesta de cuerdas · con Irene', weeks: [0.76, 0.81, 0.91, 0.92, 0.76, 0.99, 0.89, 0.47, 0.6, 0.64, 0.57, 0, 0.66, 0.88], note: '19 meses' },
  { id: 'Celia Prado', name: 'Celia Prado', look: 122, tone: 'pink', detail: 'Orquesta de cuerdas · con Irene', weeks: [0.69, 0.76, 0.37, 0.85, 0.68, 0.51, 0.75, 0.4, 0.68, 0, 0.39, 0.89, 0.94, 0.74], note: '7 meses' },
  { id: 'Iker Soto', name: 'Iker Soto', look: 1336, tone: 'pink', detail: 'Orquesta de cuerdas · con Irene', weeks: [0.79, 0.83, 0.37, 0.97, 0.98, 0.7, 0, 0.37, 0.65, 0.74, 0.82, 0, 0, 0], alert: true, note: '3 semanas sin venir' },
  { id: 'Nina Rey', name: 'Nina Rey', look: 418, tone: 'pink', detail: 'Orquesta de cuerdas · con Irene', weeks: [0.95, 0.92, 0.78, 0.36, 0.52, 0.97, 0.74, 0.44, 0.42, 0.38, 0.39, 0.87, 0.68, 0.58], note: '30 meses' },
  { id: 'Pedro Cano', name: 'Pedro Cano', look: 2176, tone: 'pink', detail: 'Orquesta de cuerdas · con Irene', weeks: [0, 0.44, 0.37, 0.88, 0.98, 0.85, 0.35, 0, 0.43, 0, 0.38, 0.83, 0.35, 0.97], note: '5 meses' },
  { id: 'Violeta Gil', name: 'Violeta Gil', look: 802, tone: 'pink', detail: 'Orquesta de cuerdas · con Irene', weeks: [0.59, 0.71, 0.43, 0.58, 0.88, 0.6, 0.91, 0.35, 0.95, 0.78, 0.46, 0.87, 0.65, 0.46], note: '12 meses' },
  { id: 'Adrián Mora', name: 'Adrián Mora', look: 120, tone: 'pink', detail: 'Orquesta de cuerdas · con Irene', weeks: [0, 0.46, 0.7, 0.55, 0.9, 0.83, 0.85, 0.67, 0.75, 0.94, 0.67, 0.54, 0.7, 0.82], note: '7 meses' },
  { id: 'Lola Vera', name: 'Lola Vera', look: 537, tone: 'pink', detail: 'Orquesta de cuerdas · con Irene', weeks: [0, 0.94, 0.66, 0.45, 0.93, 0.42, 0.9, 0.88, 0.64, 0.57, 0.75, 0.8, 0.63, 0.42], note: '12 meses' },
  { id: 'Marco Díaz', name: 'Marco Díaz', look: 580, tone: 'pink', detail: 'Orquesta de cuerdas · con Irene', weeks: [0.41, 0.7, 0, 0.9, 0.94, 0, 0, 0.68, 0.59, 0.66, 0.47, 0.75, 0.7, 0.62], note: '12 meses' },
  { id: 'Sol Peña', name: 'Sol Peña', look: 2562, tone: 'pink', detail: 'Orquesta de cuerdas · con Irene', weeks: [0.58, 0.82, 0.45, 0.77, 0, 0.67, 0.5, 0.65, 0.7, 0.86, 0.7, 0.54, 0.38, 0], note: '28 meses' },
  { id: 'Emma Toro', name: 'Emma Toro', look: 2937, tone: 'yellow', detail: 'Banda · con Marco', weeks: [0.43, 0.39, 0.4, 0, 0.58, 0.9, 0, 0.63, 0.37, 0.74, 0.66, 0.91, 0.73, 0.82], note: '17 meses' },
  { id: 'Ian Vega', name: 'Ian Vega', look: 1300, tone: 'yellow', detail: 'Banda · con Marco', weeks: [0.87, 0.4, 0.47, 0.53, 0, 0.98, 0.72, 0.72, 0, 0.56, 0, 0, 0, 0], alert: true, note: '4 semanas sin venir' },
  { id: 'Juan Lince', name: 'Juan Lince', look: 924, tone: 'yellow', detail: 'Banda · con Marco', weeks: [0.47, 0.41, 0, 0.93, 0, 0.44, 0, 0.79, 0.64, 0.99, 0, 0.83, 0, 0.77], note: '28 meses' },
  { id: 'Sara Pino', name: 'Sara Pino', look: 177, tone: 'yellow', detail: 'Banda · con Marco', weeks: [0.64, 0, 0.51, 0.82, 0.82, 0.57, 0.94, 0.7, 0.37, 0.36, 0.44, 0.72, 0.51, 0], note: '7 meses' },
  { id: 'Dante Roa', name: 'Dante Roa', look: 1680, tone: 'yellow', detail: 'Banda · con Marco', weeks: [0.5, 0.78, 0.54, 0.8, 0, 0.59, 0, 0.62, 0.44, 0.57, 0.41, 0.66, 0.99, 0.38], note: '4 meses' },
  { id: 'Lina Arce', name: 'Lina Arce', look: 581, tone: 'yellow', detail: 'Banda · con Marco', weeks: [0.72, 0.56, 0, 0.98, 0.58, 0.99, 0.5, 0.55, 0.61, 0.86, 0.64, 0.5, 0.58, 0], note: '17 meses' },
  { id: 'Tomás Nieto', name: 'Tomás Nieto', look: 160, tone: 'yellow', detail: 'Banda · con Marco', weeks: [0.56, 0.77, 0.59, 0.43, 0.91, 0.96, 0.92, 0, 0.8, 0.4, 0.85, 0, 0, 0], alert: true, note: '3 semanas sin venir' },
  { id: 'Olga Plata', name: 'Olga Plata', look: 1685, tone: 'yellow', detail: 'Banda · con Marco', weeks: [0.93, 0.43, 0, 0, 0.68, 0.89, 0, 0, 0.74, 0.6, 0.76, 0.65, 0.68, 0.4], note: '28 meses' },
  { id: 'Kevin Sáenz', name: 'Kevin Sáenz', look: 0, tone: 'yellow', detail: 'Batería · con Marco', weeks: [0.8, 0.81, 0.58, 0.55, 0.73, 0.62, 0, 0.82, 0.85, 0.4, 0, 0, 0.47, 0.67], note: '13 meses' },
  { id: 'Aura Ferro', name: 'Aura Ferro', look: 53, tone: 'yellow', detail: 'Batería · con Marco', weeks: [0.78, 0.49, 0.86, 0.45, 0.62, 0, 0.87, 0.36, 0.66, 0.77, 0.71, 0.77, 0.62, 0.66], note: '29 meses' },
  { id: 'Bastián Rojas', name: 'Bastián Rojas', look: 536, tone: 'yellow', detail: 'Batería · con Marco', weeks: [0.59, 0.55, 0.87, 0.45, 0, 0.51, 0.48, 0.8, 0.6, 0.41, 0.81, 0.72, 0.91, 0.74], note: '3 meses' },
  { id: 'Carla Duque', name: 'Carla Duque', look: 1298, tone: 'yellow', detail: 'Batería · con Marco', weeks: [0.93, 0.91, 0.4, 0.47, 0, 0.45, 0.38, 0.81, 0, 0, 0.81, 0.59, 0.41, 0.61], note: '12 meses' },
  { id: 'Milena Coll', name: 'Milena Coll', look: 2858, tone: 'yellow', detail: 'Percusión latina · con Marco', weeks: [0.5, 0.97, 0.39, 0.59, 0.65, 0, 0, 0.83, 0.95, 0, 0.48, 0.5, 0.97, 0.93], note: '28 meses' },
  { id: 'Rubén Tapia', name: 'Rubén Tapia', look: 258, tone: 'yellow', detail: 'Percusión latina · con Marco', weeks: [0.89, 0.8, 0.75, 0.48, 0.59, 0, 0.87, 0.69, 0.49, 0.94, 0.93, 0, 0.48, 0.85], note: '24 meses' },
  { id: 'Ada Luna', name: 'Ada Luna', look: 1258, tone: 'yellow', detail: 'Percusión latina · con Marco', weeks: [0, 0.43, 0.86, 0.88, 0.72, 0.68, 0.44, 0.91, 0.7, 0, 0.87, 0.51, 0.5, 0.58], note: '26 meses' },
  { id: 'Joaquín Bernal', name: 'Joaquín Bernal', look: 1720, tone: 'yellow', detail: 'Percusión latina · con Marco', weeks: [0, 0.95, 0.84, 0.96, 0.86, 0.59, 0.98, 0.76, 1, 0.89, 0.56, 0.74, 0.4, 0.57], note: '19 meses' },
  { id: 'Pilar Gómez', name: 'Pilar Gómez', look: 880, tone: 'yellow', detail: 'Percusión latina · con Marco', weeks: [0, 0.64, 0, 0.71, 0.82, 0.44, 0.81, 0.75, 0.41, 0.44, 0, 0.47, 0, 0.76], note: '3 meses' },
  { id: 'Nico Salas', name: 'Nico Salas', look: 47, tone: 'yellow', detail: 'Batería · con Marco', weeks: [0.39, 0.68, 0.51, 0.63, 0.61, 0, 0.42, 0, 0.98, 0.56, 0.52, 0.36, 0.78, 0], note: '28 meses' },
];
