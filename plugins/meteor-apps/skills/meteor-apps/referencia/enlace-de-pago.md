# Tarea: que la app pida un enlace de pago

La app pide un enlace por un monto y un concepto. Una persona de la empresa lo aprueba en Meteor, y ahí se crea con la pasarela que la empresa ya tiene conectada (Wompi o Mercado Pago). El cliente paga en la página de la pasarela y el dinero va directo a la cuenta de la empresa.

**Se habilita por cuenta, y hoy ninguna cuenta real lo tiene:** falta probarlo con un cobro de verdad. Dilo antes de construir y no prometas fecha.

## Declárala

```json
"actions": [
  { "name": "cobrar", "use": "payments.link", "reason": "Cobrar el anticipo de un pedido",
    "input": { "amount": { "type": "number", "required": true }, "concept": { "type": "select", "required": true, "options": ["Anticipo", "Saldo"] } } },
  { "name": "ver-pago", "use": "payments.status", "reason": "Saber si ya pagaron",
    "input": { "payment_id": { "type": "text", "required": true }, "transaction_id": { "type": "text" } } }
]
```

- `amount` va en **pesos colombianos, entero**: `150000` son ciento cincuenta mil pesos. No son centavos. Es la única moneda.
- `concept` es una de tus opciones, no un texto libre. Quien aprueba la app las lee todas, y el cliente la ve al pagar.
- El dueño pone el máximo por enlace y quién aprueba.

## Pídelo y pregunta cómo va

```js
const r = await window.meteor.actions.run('cobrar', { amount: 150000, concept: 'Anticipo' }, { idempotencyKey: `anticipo-pedido-${pedido}` });
// Guarda r.output.payment_id en tu registro.
const p = await window.meteor.actions.run('ver-pago', { payment_id });
if (p.output.status === 'pending') mostrarEnlace(p.output.url);
```

Arma la llave con el pedido, no con la hora: si dos personas tocan a la vez, sale un solo enlace. Pregunta al abrir la pantalla o con un botón «Actualizar», nunca por reloj.

| `status` | Qué es |
|---|---|
| `awaiting_approval`, `rejected`, `expired` | Falta que lo aprueben, no lo aprobaron o se venció sin respuesta |
| `creating` | Aprobado; el enlace sale en segundos |
| `not_created` | No se creó. Se puede pedir otro, con otra llave |
| `outcome_unknown` | No se sabe si la pasarela lo creó. No pidas otro: que alguien lo revise allá |
| `pending` | El enlace está en `url` y no se ha pagado |
| `paid` | La pasarela confirmó el pago, por ese monto |
| `test_paid` | Se pagó con una cuenta de prueba de la pasarela. **No entró dinero** |
| `refunded`, `partially_refunded` | Se devolvió todo, o una parte |
| `link_expired` | El de Mercado Pago vence a los tres días y nadie lo pagó. Pide otro, con otra llave |
| `unverifiable` | La empresa cambió o desconectó la cuenta de cobro y no se puede saber si lo pagaron. **No lo muestres como pendiente:** que alguien lo revise en la pasarela |

**No guardes «pagado» porque alguien lo diga.** Vale solo lo que responde `payments.status`, que se lo pregunta a la pasarela cada vez.

**Con Wompi, `needs_transaction_id` llega en `true`:** Wompi solo se consulta por el número de la transacción, que sale en el comprobante del cliente. Pide ese número en la pantalla y mándalo en `transaction_id`. Si es de otro enlace o de otro monto, responde `transaction_mismatch`. Con Mercado Pago no hace falta.

**`url` llega solo mientras el enlace se pueda pagar.** Un enlace de Mercado Pago admite más de un pago, así que no guardes la dirección ni la sigas mostrando cuando el estado cambie. Si entra más de un pago, Meteor le avisa al dueño.

## Si falla

| `code` | Qué hacer |
|---|---|
| `not_available`, `action_not_linked` | La cuenta no lo tiene, o falta que quien administra lo permita (también si cambió la cuenta de cobro) en Empresa › Apps en revisión |
| `amount_above_limit` | Pasa del máximo que puso la empresa. Muéstralo |
| `input_invalid` | El monto no es un entero de pesos, o la opción no está en tu lista |
| `no_approver` | No hay otra persona que lo pueda aprobar |
| `provider_unavailable` | La pasarela no respondió. Ofrece intentar de nuevo |
| `outcome_unknown` | No lo repitas, ni con otra llave |
