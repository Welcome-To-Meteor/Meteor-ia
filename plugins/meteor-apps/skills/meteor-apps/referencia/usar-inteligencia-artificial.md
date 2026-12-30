# Tarea: que la app resuma, clasifique o le pregunte a un Met

**Dilo antes de construir:** por ahora corre solo en la cuenta de prueba. En la real la app no se puede aprobar (`app_needs_extended_scope`). No prometas fecha.

La app pide algo con nombre y Meteor lo hace. No escoges modelo ni escribes instrucciones: no hay dónde. Lo que mandas es un dato, y la inteligencia artificial no le hace caso a lo que diga adentro.

## 1. Declárala en `meteor.json`

```json
"actions": [
  { "name": "resumir-pedido", "use": "ai.summarize", "reason": "Leer rápido un pedido largo", "input": { "text": { "type": "text", "required": true } } },
  { "name": "tipo-de-mensaje", "use": "ai.classify", "reason": "Mandar cada mensaje a quien toca", "answers": ["Queja", "Pedido", "Pregunta"], "input": { "text": { "type": "text", "required": true } } },
  { "name": "preguntar", "use": "ai.ask_met", "reason": "Resolver dudas del equipo", "input": { "question": { "type": "text", "required": true } } }
]
```

| `use` | Mandas | Recibes en `output` |
|---|---|---|
| `ai.summarize` | `text`, hasta 4.000 letras | `{ summary }`, hasta 600 |
| `ai.classify` | `text`, hasta 4.000 letras | `{ answer }`: una de `answers`, o `null` si ninguna le va |
| `ai.ask_met` | `question`, hasta 4.000 letras | `{ answer }`, hasta 600 |

`answers` lleva de 2 a 20, y quien aprueba las lee todas. A qué Met se le pregunta lo escoge esa persona, no la app.

## 2. Llámala desde un botón

```js
const llave = crypto.randomUUID(); // una por toque del botón; guárdala para reintentar
const r = await window.meteor.actions.run('tipo-de-mensaje', { text: mensaje }, { idempotencyKey: llave });
if (r.status === 'ok') mostrar(r.output.answer ?? 'Sin clasificar');
else mostrar('Sigue en curso'); // `running`: repite más tarde con la misma llave
```

- **Cada pedido gasta Energía de la empresa.** `idempotencyKey` es obligatoria. Repetir con la misma no cobra otra vez: devuelve la respuesta, guardada un día, o `running` si sigue. Con otra llave se cobra de nuevo. No la llames al abrir, por reloj ni en un ciclo sobre una lista: guarda la respuesta en tu registro.
- Junta varios registros en un solo `text` en vez de pedir uno por uno.
- Tarda unos segundos: muestra que está trabajando.
- **La respuesta es para leer.** Puede equivocarse, o un cliente pudo escribir algo para confundirla. No borres, cobres ni apruebes solo por lo que diga, y píntala como texto.
- El Met contesta con lo que sabe de la empresa, como a un cliente. Desde aquí no busca, no agenda ni escribe. Cada pregunta va sola: no recuerda la anterior.

## 3. Muestra por qué no respondió

| `code` | Qué mostrar |
|---|---|
| `ai_quota_exceeded` | La app llegó a su tope de hoy, que se renueva a la medianoche de la empresa, o su tope está en 0 y no vuelve hasta que lo suban. El código es el mismo: di que por ahora no está disponible, sin prometer cuándo vuelve |
| `energy_depleted` | La empresa se quedó sin Energía. Quien administra la recarga |
| `ai_limit_not_set`, `not_available` | Todavía no está habilitado en esta cuenta |
| `action_text_not_allowed` | Falta que el dueño permita que se lea lo que se escribe en la app |
| `met_not_available` | Ese Met ya no está activo, o la cuenta no lo deja responder |
| `ai_timeout` | Está tardando. Deja reintentar con un botón y la misma llave |
| `ai_answer_expired`, `ai_answer_invalid` | No hay respuesta. Deja pedirla de nuevo con un botón y una llave nueva: gasta otra vez |
| `unavailable` | No se pudo. Deja reintentar con un botón, nunca solo |

La app tiene que servir sin la inteligencia artificial: deja siempre cómo hacerlo a mano. Para verlo, `npm run probar` con el escenario `sin-ia`.

## 4. Dile a la persona qué le toca

Al aprobar la app: leer qué puede responder cada una, escoger el Met y permitir que se lea lo que se escribe en la app. Sin ese permiso no corre.
