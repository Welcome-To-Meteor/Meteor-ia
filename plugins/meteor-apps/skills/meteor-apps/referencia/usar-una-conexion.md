# Tarea: que la app muestre datos de un sistema que la empresa ya conectó

La empresa ya conectó su tienda o su programa de facturas en Meteor. La app puede consultarlo sin pedir ni ver ninguna llave: nombra una consulta y los campos que necesita, el dueño lo permite, y Meteor hace la llamada.

**Se habilita por cuenta, y se pide en Soporte.** Dilo antes de construir.

## Declárala

```json
"actions": [
  {
    "name": "existencias",
    "use": "connections.read",
    "reason": "Mostrar qué productos se están acabando",
    "connection": { "operation": "shopify.products.list", "fields": ["name", "stock"] },
    "input": { "search": { "type": "text" }, "cursor": { "type": "text" } }
  }
]
```

En `input` pon solo lo que tu app manda. Pide solo los campos que muestras: quien aprueba los lee uno por uno.

## Pídela

```js
const r = await window.meteor.actions.run('existencias', { search: 'camisa' });
if (r.status === 'ok') pintar(r.output.items); // [{ name: 'Camisa azul', stock: 4 }]
// ¿Hay más? Repite con { cursor: r.output.next_cursor } mientras no sea null.
```

Es una lectura: no lleva `idempotencyKey` ni gasta de las acciones del plan. Un campo que el otro sistema no trae llega en `null`.

## Las consultas que hay

| `operation` | Qué trae | Puedes mandar | Campos |
|---|---|---|---|
| `shopify.orders.list` | Ver los pedidos de tu tienda | `number`, `from`, `to`, `limit`, `cursor` | `id`, `number`, `total`, `currency`, `payment_status`, `shipping_status`, `items`, `created_at`, `updated_at` |
| `shopify.products.list` | Ver los productos y existencias de tu tienda | `search`, `limit`, `cursor` | `id`, `name`, `status`, `stock`, `price_from`, `price_to`, `currency`, `updated_at` |
| `woocommerce.products.list` | Ver los productos y existencias de tu tienda | `search`, `sku`, `limit`, `cursor` | `id`, `name`, `sku`, `status`, `price`, `regular_price`, `sale_price`, `stock_status`, `stock` |
| `alegra.invoices.list` | Ver tus facturas de venta | `from`, `to`, `limit`, `cursor` | `id`, `number`, `date`, `due_date`, `total`, `balance`, `status` |
| `siigo.invoices.list` | Ver tus facturas de venta | `from`, `to`, `limit`, `cursor` | `id`, `number`, `date`, `due_date`, `total`, `balance`, `voided` |

`limit` va hasta 30 en `alegra.invoices.list` y 50 en las demás; sin él, son 20. `from` y `to` son fechas, y `to` entra completa.

Ninguna trae el nombre, el correo, el teléfono ni el documento de un cliente. Ninguna cambia nada en el otro sistema. Si la persona necesita otra consulta, otro sistema o escribir allá, va por un flujo de su cuenta: [flujos-y-archivos.md](flujos-y-archivos.md).

## Si falla

| `code` | Qué hacer |
|---|---|
| `not_available` | La cuenta no lo tiene habilitado. Dilo en la pantalla |
| `action_not_linked` | Falta que quien administra la permita, o la empresa conectó otra cuenta y hay que permitirla otra vez, en Empresa › Apps en revisión |
| `connection_disconnected` | La empresa desconectó ese sistema. Se conecta otra vez en Conexiones, en Meteor |
| `permission_required` | Esta persona no puede ver esos datos. Los pedidos y las facturas piden ver el ERP; los productos, ver colecciones o el ERP |
| `provider_unavailable` | El otro sistema no respondió. Ofrece intentar de nuevo |
| `rate_limited` | Son 20 pedidos por minuto por persona. No consultes por reloj |
