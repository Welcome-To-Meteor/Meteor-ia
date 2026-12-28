/**
 * Lo que la app tendría guardado, para probarla con algo adentro: lo lee `npm run datos`. Del más viejo al
 * más nuevo. Hace falta mientras la app no declare `data`: sin campos declarados no se pueden inventar solos.
 * Todo es inventado. `de` es el lugar en esta lista, desde 1.
 */
const HORA = 3600e3;
const FILAS = [
  [75, { clase: 'visita', texto: 'Visita al local del centro. Quieren cambiar dos lámparas antes de fin de mes.', pendiente: true, contact_id: 3 }],
  [52, { clase: 'entrega', texto: 'Entregadas 12 cajas de repuestos en la bodega.', pendiente: false, contact_id: 8 }],
  [50, { clase: 'resuelta', de: 1 }],
  [29, { clase: 'novedad', texto: 'La puerta del depósito no cierra bien. Hay que llamar al cerrajero.', pendiente: true }],
  [26, { clase: 'visita', texto: 'Medidas tomadas para el estante grande.', pendiente: false, contact_id: 12 }],
  [5, { clase: 'entrega', texto: 'Faltó una silla alta en el pedido. Prometimos llevarla mañana.', pendiente: true, contact_id: 21 }],
  [2, { clase: 'novedad', texto: 'Llegó la mercancía nueva. Ya está contada.', pendiente: false }],
  [1, { clase: 'visita', texto: 'Revisión de la instalación. Todo funciona.', pendiente: false, contact_id: 5 }],
];
export default (hoy) => FILAS.map(([horas, data]) => ({ data, created_at: new Date(hoy - horas * HORA).toISOString() }));
