/** Datos inventados de una distribuidora, para ver Foco lleno. Al construir, bórralos: los tuyos salen de `records.query`. */

export const CUPO_DEL_CAMION = 180;
/** Lo que ya va cargado en cada camión. */
export const CARGADO = [103, 119, 124];
export const DIAS = ['hoy', 'vie', 'sáb', 'lun', 'mar', 'mié', 'jue'];

export const PEDIDOS = [
  { id: 17, tienda: 'La Canasta', producto: 'Aceite 900 ml', cajas: 14, valor: 812000, ruta: 'Sur' },
  { id: 24, tienda: 'La Puntual', producto: 'Atún 170 g', cajas: 6, valor: 342000, ruta: 'Norte' },
  { id: 31, tienda: 'La Bendita', producto: 'Café 250 g', cajas: 4, valor: 180000, ruta: 'Centro' },
  { id: 25, tienda: 'Tienda Ángel', producto: 'Aceite 900 ml', cajas: 10, valor: 530000, ruta: 'Centro' },
  { id: 28, tienda: 'La Terraza', producto: 'Detergente 1 kg', cajas: 5, valor: 270000, ruta: 'Centro' },
  { id: 13, tienda: 'La 45', producto: 'Atún 170 g', cajas: 30, valor: 1410000, ruta: 'Sur' },
  { id: 19, tienda: 'Superete Norte', producto: 'Atún 170 g', cajas: 8, valor: 352000, ruta: 'Centro' },
  { id: 22, tienda: 'Abastos Lina', producto: 'Detergente 1 kg', cajas: 10, valor: 560000, ruta: 'Centro' },
  { id: 1, tienda: 'Superete Mar', producto: 'Aceite 900 ml', cajas: 20, valor: 800000, ruta: 'Centro' },
  { id: 10, tienda: 'El Portal', producto: 'Panela', cajas: 12, valor: 636000, ruta: 'Centro' },
  { id: 27, tienda: 'Granero Lili', producto: 'Atún 170 g', cajas: 7, valor: 371000, ruta: 'Norte' },
  { id: 7, tienda: 'Granero Unión', producto: 'Atún 170 g', cajas: 22, valor: 902000, ruta: 'Centro' },
  { id: 6, tienda: 'La Cosecha', producto: 'Atún 170 g', cajas: 21, valor: 1281000, ruta: 'Norte' },
  { id: 23, tienda: 'Mi Barrio', producto: 'Arroz 500 g', cajas: 6, valor: 342000, ruta: 'Sur' },
  { id: 29, tienda: 'Don Jairo', producto: 'Detergente 1 kg', cajas: 7, valor: 329000, ruta: 'Sur' },
  { id: 9, tienda: 'Merca Ya', producto: 'Panela', cajas: 10, valor: 490000, ruta: 'Norte' },
  { id: 0, tienda: 'La Esquina', producto: 'Aceite 900 ml', cajas: 40, valor: 1920000, ruta: 'Centro' },
  { id: 21, tienda: 'Tienda Real', producto: 'Café 250 g', cajas: 18, valor: 900000, ruta: 'Centro' },
  { id: 14, tienda: 'Víveres Pacho', producto: 'Aceite 900 ml', cajas: 19, valor: 741000, ruta: 'Sur' },
  { id: 11, tienda: 'Tienda Lucho', producto: 'Café 250 g', cajas: 20, valor: 820000, ruta: 'Sur' },
  { id: 5, tienda: 'Minimercado Sol', producto: 'Arroz 500 g', cajas: 7, valor: 273000, ruta: 'Sur' },
  { id: 15, tienda: 'El Trébol', producto: 'Aceite 900 ml', cajas: 11, valor: 418000, ruta: 'Norte' },
  { id: 33, tienda: 'Tienda Clara', producto: 'Atún 170 g', cajas: 12, valor: 732000, ruta: 'Norte' },
  { id: 26, tienda: 'El Ahorro', producto: 'Café 250 g', cajas: 4, valor: 216000, ruta: 'Sur' },
  { id: 2, tienda: 'Tienda Doña Flor', producto: 'Café 250 g', cajas: 17, valor: 799000, ruta: 'Sur' },
  { id: 8, tienda: 'Tienda Nueva', producto: 'Arroz 500 g', cajas: 12, valor: 540000, ruta: 'Norte' },
  { id: 4, tienda: 'El Vecino', producto: 'Panela', cajas: 14, valor: 742000, ruta: 'Centro' },
  { id: 20, tienda: 'El Cruce', producto: 'Detergente 1 kg', cajas: 4, valor: 228000, ruta: 'Sur' },
  { id: 3, tienda: 'Autoservicio Real', producto: 'Detergente 1 kg', cajas: 13, valor: 741000, ruta: 'Norte' },
  { id: 30, tienda: 'El Mango', producto: 'Atún 170 g', cajas: 8, valor: 440000, ruta: 'Norte' },
  { id: 32, tienda: 'Punto Fresco', producto: 'Detergente 1 kg', cajas: 26, valor: 1222000, ruta: 'Sur' },
  { id: 16, tienda: 'Rancho Sur', producto: 'Panela', cajas: 14, valor: 700000, ruta: 'Centro' },
  { id: 18, tienda: 'Tienda Mili', producto: 'Panela', cajas: 4, valor: 208000, ruta: 'Norte' },
  { id: 12, tienda: 'Autoservicio Ébano', producto: 'Detergente 1 kg', cajas: 11, valor: 605000, ruta: 'Norte' },
];

/** `inventario` y `uso` son cajas en bodega y por día; `entra`, [día, cajas] de lo que llega. */
export const CASOS = [
  {
    id: 0, tienda: 'La Esquina', quien: { name: 'Rosa Acosta', look: 122 }, titulo: 'La Esquina pide *40 cajas* y debe *$\u00a01.840.000*.', porque: 'Paga tarde, pero siempre paga: seis días después, en promedio.',
    prueba: 'pagos', pagos: [5, 7, 4, 9, 6, 5, 8, 4], camion: 1, producto: 'Aceite 900 ml', inventario: 96, uso: 14, cupo: 3000000,
    salidas: [
      { id: 'a', label: 'Mandar 24 y el resto cuando pague', detail: 'Rosa ya dijo por WhatsApp que le sirve.', cajas: 24, debe: 2992000 },
      { id: 'b', label: 'Mandar las 40', detail: 'Queda debiendo $\u00a03.760.000. Su cupo es de $\u00a03.000.000.', cajas: 40, debe: 3760000 },
      { id: 'c', label: 'No mandar hasta que pague', detail: 'La tienda se queda sin aceite el jueves.', cajas: 0, debe: 1840000 },
    ],
  },
  {
    id: 13, tienda: 'La 45', quien: { name: 'Óscar Pino', look: 2688 }, titulo: 'La 45 pide *30 cajas* de atún y solo hay *22*.', porque: 'Llegan 200 cajas el lunes. Es el mejor pagador de la ruta sur.',
    prueba: 'pagos', pagos: [-2, 0, -1, -3, 0, -1, -2, 0], camion: 2, producto: 'Atún 170 g', inventario: 22, uso: 9, entra: [3, 200], cupo: 4000000,
    salidas: [
      { id: 'a', label: 'Mandar 22 hoy y 8 el lunes', detail: 'Sin cobrarle el segundo viaje.', cajas: 22, debe: 1034000 },
      { id: 'b', label: 'Cambiar 8 por sardina', detail: 'Óscar la aceptó en octubre.', cajas: 30, cambia: 8, debe: 1370000 },
      { id: 'c', label: 'Todo junto el lunes', detail: 'El Camión 3 sale con espacio.', cajas: 0, debe: 0 },
    ],
  },
  {
    id: 8, tienda: 'Tienda Nueva', quien: { name: 'Luna Mejía', look: 123 }, titulo: 'Tienda Nueva hace su *primer pedido*: *12 cajas* a crédito.', porque: 'Abrió hace dos meses. Tres tiendas de su cuadra ya te compran.',
    prueba: 'vecinos', pagos: [], camion: 0, producto: 'Arroz 500 g', inventario: 310, uso: 26, cupo: 600000,
    salidas: [
      { id: 'a', label: 'Mandarlo y cobrar al entregar', detail: 'Luna puede pagar con transferencia.', cajas: 12, debe: 0 },
      { id: 'b', label: 'Darle crédito de 8 días', detail: 'Arranca con un cupo de $\u00a0600.000.', cajas: 12, debe: 540000 },
      { id: 'c', label: 'Pedirle referencias primero', detail: 'Entraría en la ruta del jueves.', cajas: 0, debe: 0 },
    ],
  },
  {
    id: 21, tienda: 'Tienda Real', quien: { name: 'Hugo Plata', look: 1724 }, titulo: 'Tienda Real pidió *18 cajas* de café. Siempre pide *6*.', porque: 'Escribió a las 11:40 de la noche. Puede ser un cero de más o una fiesta.',
    prueba: 'habito', pagos: [0, 1, -1, 0, 2, 0, 1, 0], camion: 1, producto: 'Café 250 g', inventario: 74, uso: 8, cupo: 1500000,
    salidas: [
      { id: 'a', label: 'Preguntarle antes de cargar', detail: 'El mensaje está listo. Hay 50 minutos.', cajas: 6, debe: 300000 },
      { id: 'b', label: 'Mandar las 18', detail: 'Si sobra, la devolución cuesta un viaje.', cajas: 18, debe: 900000 },
      { id: 'c', label: 'Mandar 6 y avisarle', detail: 'Lo de siempre.', cajas: 6, debe: 300000 },
    ],
  },
];
