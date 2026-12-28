# Librerías probadas

Medido el 2026-12-25 en Chrome 159.0.8154.113, con la política real de Meteor. Cada prueba mira una función de la librería, no la librería entera. Las versiones son las que se probaron.

**Escoge de aquí antes de buscar otra.** Una que no está puede servir: instálala, corre `npm run probar` y mira las fotos.

## No funcionan

| Librería | Qué pasa y qué usar |
|---|---|
| `leaflet` 1.9.4 | Las imágenes de OpenStreetMap y de cualquier otro dominio no cargan. Usa un plano propio como imagen |
| `maplibre-gl` 5.24.2 | No arranca. Usa Leaflet con un plano propio |
| `maplibre-gl` 6.23.1 | No arranca. Usa Leaflet con un plano propio |
| `html2canvas` 1.4.1 | Falla siempre: intenta leer la página de Meteor. Dibuja en un `<canvas>` propio |
| `react-router` 8.5.5 | Con `BrowserRouter` la app se cae en Safari. Usa `HashRouter` |
| `zustand` 5.1.1 | Con `persist` no guarda: el navegador no deja. Úsalo sin `persist`, y guarda con `records.insert` |

## Funcionan

### Aspecto y piezas

| Librería | Para saber |
|---|---|
| `tailwindcss` 4.3.5 |  |
| `radix-ui` 1.10.0 | La base de shadcn/ui |
| `vaul` 1.1.2 | El cajón de shadcn/ui |
| `sonner` 2.0.8 | Los avisos de shadcn/ui |
| `cmdk` 1.1.1 | El buscador de shadcn/ui |
| `react-hot-toast` 2.6.1 |  |
| `react-select` 5.10.2 |  |
| `@mui/material` 9.6.0 |  |
| `antd` 6.7.5 | Pesa unos 215 KB comprimido |
| `@mantine/core` 9.9.2 | Importa su `styles.css` |
| `styled-components` 6.7.0 |  |
| `next-themes` 0.4.6 | No recuerda el tema: tómalo de `meteor.ready` |
| Letra propia dentro del paquete | El `.woff2` va dentro del paquete |
| `swiper` 14.5.0 |  |

### Gráficas y diagramas

| Librería | Para saber |
|---|---|
| `recharts` 3.11.3 |  |
| `chart.js` 4.6.4 |  |
| `echarts` 6.1.0 |  |
| `apexcharts` 8.10.1 |  |
| `@xyflow/react` 13.1.0 |  |

### Tablas y listas

| Librería | Para saber |
|---|---|
| `@tanstack/react-table` 8.21.3 | Con `@tanstack/react-virtual`, 5.000 filas |
| `ag-grid-community` 37.0.0 |  |
| `@dnd-kit/core` 6.3.1 |  |

### Calendarios

| Librería | Para saber |
|---|---|
| `@fullcalendar/react` 7.2.0 | Sus piezas van en `@fullcalendar/react/daygrid` y sus tres hojas de CSS se importan |
| `@fullcalendar/react` 6.1.22 | La versión 6. Sus íconos no salen: mejor la 7 |
| `react-big-calendar` 1.20.0 |  |
| `react-day-picker` 10.0.3 | El calendario de shadcn/ui |

### Formularios

| Librería | Para saber |
|---|---|
| `react-hook-form` 7.94.0 | Con Zod y un `<form>` normal |
| `react-hook-form` 7.94.0 | Con un botón y `onClick={handleSubmit(…)}`, sin `<form>` |

### Texto con formato

| Librería | Para saber |
|---|---|
| `@tiptap/react` 3.35.3 |  |
| `lexical` 0.54.0 |  |
| `quill` 2.0.3 |  |

### Mapas

| Librería | Para saber |
|---|---|
| `leaflet` 1.9.4 | Con dibujos e imágenes de tu paquete |

### Animación y 3D

| Librería | Para saber |
|---|---|
| `motion` 15.0.3 | Antes, Framer Motion |
| `gsap` 3.15.1 |  |
| `lottie-web` 5.13.0 | La animación va en un módulo `.js`, no por `fetch` |
| `three` 0.188.0 |  |
| `three` 0.188.0 | Con una imagen del paquete |
| `@react-three/fiber` 9.8.2 |  |

### Archivos, firma y códigos

| Librería | Para saber |
|---|---|
| `jspdf` 4.2.1 | Crea el PDF, pero la app no puede descargarlo |
| `pdfjs-dist` 6.5.438 | Para mostrar un PDF. Corre sin su ayudante, más lento |
| `signature_pad` 5.1.10 |  |
| `qrcode` 1.5.4 | Crear con `qrcode`, leer con `jsqr` |

### Rutas, datos e idioma

| Librería | Para saber |
|---|---|
| `react-router` 8.5.5 | Con `HashRouter` |
| `@tanstack/react-query` 5.108.10 | Sin `refetchInterval` |
| `i18next` 27.2.17 |  |

### Otras en lugar de React

| Librería | Para saber |
|---|---|
| `vue` 3.5.48 |  |
| `svelte` 5.63.0 |  |

## Con cualquier librería

- **Sus archivos van en el paquete:** letras, imágenes y hojas de CSS. Nada carga de otro dominio.
- **Sin ayudantes aparte (`Worker`) ni WebAssembly:** el marco no los deja arrancar.
- **Sin guardar en el navegador:** una opción como `persist` falla o no guarda.
- **El peso importa:** Chrome vuelve a bajar la app cada vez que se abre. Trae solo las piezas que usas.
