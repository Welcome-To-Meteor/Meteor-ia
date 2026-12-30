# Tarea: que cada cliente entre y vea lo suyo

Un alumno ve sus clases; un cliente del taller, sus arreglos; un comprador, sus pedidos. Es la misma app: el equipo ve todo y cada cliente, solo lo suyo. **Se habilita por cuenta, y se pide en Soporte.** Si no lo está, `met_app_validate` responde `not_available` en ese tipo: dilo y ofrece la pantalla para el equipo.

**Tú no armas la entrada.** Meteor identifica al cliente con un enlace personal o un código a su correo, en una pantalla suya. Una app que pida contraseña, código o tarjeta no se puede abrir a clientes.

**Hay una hecha:** [`ejemplos/academia-para-clientes/`](../ejemplos/LEEME.md). Lo que hace la persona en Meteor está en la guía, [en español](../guias/publicar-para-tus-clientes.md) y [en inglés](../guias/publish-for-your-customers.md): síguela con ella.

## 1. Un tipo de clientes

Un cliente **solo lee registros suyos, de tipos `customer`**. Lo del equipo (`clase`, `puesto`) no lo puede leer aunque la app lo pida. Por eso cada cliente tiene su copia, con lo justo:

```json
"mi_clase": {
  "label": "Mis clases",
  "access": "customer",
  "customer": { "can": ["read", "update"], "write": ["respuesta"], "hide": ["clase"] },
  "key": { "required": true, "hint": "número de la clase" },
  "fields": {
    "clase": { "type": "ref", "to": "clase", "index": true },
    "nombre": { "type": "text", "required": true, "max": 60 },
    "inicio": { "type": "datetime", "required": true, "index": true },
    "estado": { "type": "select", "required": true, "options": ["programada", "cancelada"] },
    "respuesta": { "type": "select", "options": ["voy", "no_puedo"] }
  }
},
"pedido": {
  "label": "Lo que pides",
  "access": "customer",
  "customer": { "can": ["read", "create"], "write": ["que"] },
  "fields": {
    "que": { "type": "text", "required": true, "max": 160 },
    "estado": { "type": "select", "options": ["listo", "no_hay"], "index": true }
  }
}
```

- `write` son los únicos campos que el cliente escribe. La hora no está ahí: no la puede cambiar.
- Si `can` lleva `create`, todo campo obligatorio va en `write`: sin eso, el dueño no lo puede abrir.
- El `label` lo lee el dueño al abrir la app. La `key` la ve el cliente: no escribas ahí nada interno.
- Pide `me.get`, `records.query`, `records.insert`, `records.update` y `records.batch`, además de `contacts.list` para el equipo.

## 2. Quién la abrió

```js
const { data } = await window.meteor.datos.call('me.get');
const esCliente = data.type === 'customer'; // el equipo es 'team'
```

Con eso escoges la pantalla. No es la seguridad: a un cliente, Meteor no le entrega lo demás.

## 3. La copia la guarda el equipo

La crea o la corrige la app cuando la abre alguien del equipo, con `for_contact`:

```js
await call('records.batch', { operations: [
  { op: 'insert', type: 'mi_clase', key: String(clase.id), for_contact: contacto, data: { clase: clase.id, nombre, inicio, estado: 'programada' } },
] });
```

**Meteor no las mantiene al día solo.** Si cambia la clase, la copia sigue diciendo lo de antes hasta que tu app la corrija. En la academia, la app compara y muestra «Los alumnos no ven los últimos cambios», con el botón «Mostrárselos» (`porMostrar` y `mostrarles`, en `src/para-alumnos.js`): así alguien mira antes. Es de la app, no de Meteor: si haces la tuya, constrúyelo. Si quitas a alguien, marca la copia como cancelada en vez de borrarla, para que no desaparezca sin explicación.

Al corregirla, conserva lo que respondió el cliente: del lado del equipo, `records.update` reemplaza `data` entero.

## 4. Probarla abierta por un cliente

Si algún tipo es `customer`, `npm run probar` agrega la situación «La abrió uno de tus clientes» y deja `meteor/fotos/cliente.png`. Ahí el kit niega lo mismo que Meteor.

1. En `pruebas/ejemplos.mjs` di quién es, y dale algo que ver: `cliente: 1` al lado de `records`, y registros con `for_contact: 1`, con fechas de mañana en adelante. Sin eso puede salir en verde con la pantalla vacía: **mira la foto.**
2. La situación solo abre la pantalla. Lo prohibido va en una prueba, con `crearKit({ manifiesto, escenario: 'cliente', datos })`: leer lo de otro no lo trae, tocarlo da `not_found`, cambiar un campo que no es suyo da `data_invalid`, y leer un tipo del equipo da `operation_not_granted`. Copia la de `pruebas/para-alumnos.test.mjs`.
3. El kit imita a Meteor. La prueba de verdad la hace la persona: entrar desde su celular con un contacto suyo.

## 5. Una página que se ve sin entrar (opcional)

Precios, horarios o cursos. Va en un tipo `team`, con `public`. También se habilita por cuenta.

```json
"plan": {
  "label": "Precios",
  "access": "team",
  "public": { "title": "nombre", "price": "valor", "currency": "COP", "text": "detalle" },
  "fields": {
    "nombre": { "type": "text", "required": true, "max": 60 },
    "valor": { "type": "number", "required": true, "min": 0 },
    "detalle": { "type": "text", "max": 160 }
  }
}
```

En la clase: `"public": { "title": "nombre", "date": "inicio", "show": ["cupo"], "only": { "estado": ["programada"] } }`. `title`, `date`, `price` y `text` nombran un campo; `only` dice qué opciones de un `select` salen. «Solo lo que viene, desde hoy» ya sale encendido cuando hay `date`; el dueño lo puede apagar. Nada de personas: [las reglas](manifiesto.md).

`npm run probar` no revisa `public`: lo hace `met_app_validate`. Dile a la persona que un nombre dentro de un texto, como «Clase de Ana», sí se vería.

## 6. Lo que le dices a la persona

- **Qué marcar al abrirla.** Al marcar un tipo, Meteor ofrece solo mirar: que el cliente escriba se marca aparte, campo por campo, y ahí salen con su nombre en la app. Escríbele la lista. En la academia: «Mis clases», con «Pueden cambiar los suyos» y «Lo escribe» en `respuesta`; «Lo que pides», con «Pueden crear uno nuevo» y «Lo escribe» en `que` y `dia`.
- **Qué marcar en la página pública.** Al marcar un tipo entran solo `title` y `date`: el precio y el texto se marcan aparte. En la academia: `valor` y `detalle` en «Precios», y `cupo` en las clases, que es el total de puestos, no los libres.
- Al aprobar una versión nueva, los clientes la reciben: que la pruebe antes. Un tipo o un campo nuevo no lo ven hasta que la persona lo marque en «Clientes» y guarde. Si Meteor no la pudo revisar completa, nadie entra hasta que la mire y guarde.
- **La dirección.** La de `met_app_status` es la de la cuenta de prueba; la de la cuenta real es otra. No se la des para sus clientes: la guía dice cómo verla.
- Entrar con un código al correo se habilita aparte. Sin eso no sale «Cómo entran», y cada cliente entra con el enlace de su ficha.
- **Cuánto dura el acceso.** Con enlace, 72 horas si el dueño no lo cambia, y se corta tras un día sin uso. Con código, hasta 30 días, o 7 sin uso. Si vuelven cada semana, recomiéndale el código.
- A un cliente no se le avisa nada solo, y no puede adjuntar archivos, correr flujos ni pedir acciones.
- Para adultos: ninguna app guarda datos de menores, de salud, documentos ni tarjetas.
