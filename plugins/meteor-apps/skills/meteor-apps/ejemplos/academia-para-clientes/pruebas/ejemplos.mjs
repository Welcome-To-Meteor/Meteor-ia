/**
 * Los datos inventados de `npm run datos`: un día completo, con clases antes, durante y después de este momento.
 * Los `id` van en orden: primero las clases, después los puestos y los alumnos, como los numera el kit de prueba.
 */
const NOMBRES = [
  ['Emilia Torres', 961],
  ['Juan Vélez', 2480],
  ['Antonia Marín', 1257],
  ['Gabriel Quintero', 423],
  ['Nicolás Prada', 1760],
  ['Daniela Roa', 257],
  ['Felipe Arce', 580],
  ['Luna Mejía', 123],
  ['Óscar Pino', 2688],
  ['Paula Nieto', 1218],
  ['Olivia Reina', 2842],
  ['Bruno Sáenz', 120],
  ['Celia Prado', 122],
  ['Pedro Cano', 2176],
  ['Violeta Gil', 802],
  ['Adrián Mora', 120],
  ['Marco Díaz', 580],
  ['Sol Peña', 2562],
  ['Mariana Cely', 2857],
  ['Iker Soto', 1336],
  ['Valentina Rojas', 1642],
  ['Samuel Díaz', 800],
  ['Renata Gil', 890],
  ['Julián Ortiz', 1296],
  ['Martín Ospina', 1256],
  ['Juli Soto', 2442],
  ['Andrés Peña', 80],
  ['Laura Ruiz', 989],
  ['Diego Lara', 40],
  ['Elisa Rey', 681],
];
/** salón, minutos desde ahora, duración, nombre, profesor, cupo y quiénes van (su número en NOMBRES) */
const CLASES = [
  ['clara', -130, 60, 'Piano inicial', 'Tomás Rincón', 4, [20, 21, 22, 23]],
  ['clara', -12, 60, 'Piano II', 'Tomás Rincón', 5, [0, 1, 2, 3]],
  ['clara', 78, 75, 'Jazz al piano', 'Sofía Paz', 5, [25, 26, 27, 28, 29]],
  ['bravo', -100, 60, 'Violín I', 'Irene Valdés', 4, [12, 13, 14]],
  ['bravo', -27, 60, 'Guitarra II', 'Sofía Paz', 6, [4, 5, 6, 7, 8, 9]],
  ['bravo', 48, 60, 'Ukelele', 'Leo Marín', 6, [18, 24, 25]],
  ['cabina', -12, 50, 'Canto a dos voces', 'Leo Marín', 2, [10, 11]],
  ['cabina', 48, 90, 'Grabación', 'Ana Correa', 3, [16, 17]],
  ['ensamble', -12, 120, 'Orquesta de cuerdas', 'Irene Valdés', 10, [12, 13, 14, 15, 16, 17, 19]],
  ['ensamble', 138, 90, 'Banda', 'Marco Tello', 8, [4, 8, 11, 28]],
];
const PLANES = [['Clase suelta', 55000, 'Una clase de una hora, con instrumento incluido'], ['Mensualidad', 180000, 'Cuatro clases al mes'], ['Trimestre', 480000, 'Doce clases, con una de recuperación al mes']];
const dos = (n) => String(n).padStart(2, '0');
const diaDe = (t) => { const d = new Date(t); return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`; };

export default function ejemplos(ahora) {
  const base = Math.round(ahora / 9e5) * 9e5; // al cuarto de hora
  const a = (min) => new Date(base + min * 6e4).toISOString();
  const clase = CLASES.map(([salon, desde, dura, nombre, profesor, cupo]) => ({ key: `${salon}|${a(desde)}`, data: { nombre, salon, inicio: a(desde), fin: a(desde + dura), cupo, profesor, estado: 'programada' } }));
  const puesto = CLASES.flatMap(([, desde, dura, , , , quienes], c) => quienes.map((q, i) => ({
    key: `${c + 1}|${i + 1}`,
    data: { clase: c + 1, contacto: q + 1, dia: diaDe(base + desde * 6e4), asistencia: desde + dura <= 0 ? 'llego' : desde <= 0 ? (q === 19 ? 'falto' : q % 4 === 3 ? 'viene' : 'llego') : q % 3 ? 'viene' : 'sin_confirmar' },
  })));
  // Semanas anteriores, para que se vea el ritmo de cada quien. El 20 y el 22 dejaron de venir.
  const antes = NOMBRES.flatMap((_, q) => Array.from({ length: 11 }, (__, s) => s + 1).filter((s) => ([19, 21].includes(q) ? s > 3 : (q * 7 + s * 3) % 5 !== 0)).map((s) => ({ key: `antes|${q}|${s}`, data: { clase: (q % CLASES.length) + 1, contacto: q + 1, dia: diaDe(base - s * 7 * 864e5), asistencia: 'llego' } })));
  // Lo que ve el alumno 1 (Emilia): la de hoy, dos que vienen, una cancelada, y lo que pidió. El kit abre como ella en la situación «cliente».
  const suya = (n, min, dura, nombre, salon, estado, respuesta) => ({ key: String(n), for_contact: 1, data: { ...(n <= clase.length ? { clase: n } : {}), nombre, salon, inicio: a(min), fin: a(min + dura), estado, ...(respuesta ? { respuesta } : {}) } });
  const mi_clase = [suya(2, -12, 60, 'Piano II', 'Salón Clara', 'programada', 'voy'), suya(901, 2 * 1440, 60, 'Piano II', 'Salón Clara', 'programada'), suya(902, 4 * 1440, 75, 'Jazz al piano', 'Salón Clara', 'cancelada'), suya(903, 7 * 1440, 60, 'Piano II', 'Salón Clara', 'programada')];
  const pedido = [{ for_contact: 1, data: { que: 'Reponer la clase del jueves, ojalá en la tarde', dia: diaDe(base + 3 * 864e5) } }, { for_contact: 1, data: { que: 'Una clase de ukelele para probar', estado: 'listo' } }];
  const plan = PLANES.map(([nombre, valor, detalle]) => ({ data: { nombre, valor, detalle } }));
  return {
    cliente: 1,
    records: { clase, mi_clase, pedido, plan, puesto: [...puesto, ...antes], alumno: NOMBRES.map(([, retrato], i) => ({ key: String(i + 1), data: { contacto: i + 1, retrato } })) },
    contacts: NOMBRES.map(([name], i) => ({ id: i + 1, name, phone: null, email: null, tags: [], last_message_at: null, created_at: new Date(ahora - i * 864e5).toISOString() })),
  };
}
