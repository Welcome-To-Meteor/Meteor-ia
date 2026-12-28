# Tarea: que la app cree o use un cliente

**Primero, busca.** Si el cliente ya le escribió a la empresa, ya está en Meteor. Pide `contacts.list` y guarda en tu registro solo el `contact_id`. Es lo que conviene casi siempre.

## Si de verdad es nuevo

**La acción [`contacts.find_or_create`](acciones.md#contactsfind_or_create)** lo busca por teléfono y, si no está, lo crea listo para WhatsApp. Es lo que conviene. Se habilita por cuenta: [acciones.md](acciones.md). **El nombre es solo un nombre:** hasta 60 letras, 8 palabras y 4 números, con un espacio después de cada punto, sin direcciones web ni otros signos. El correo, corto. Si no, `input_invalid`: enséñale el campo a la persona.

### Con un flujo

También puedes pedírselo a un flujo con un paso `item.upsert` sobre la colección de contactos (los campos del paso los da `met_list_flow_nodes`), y hoy eso tiene límites que debes decir:

- **No queda listo para WhatsApp.** El registro nace sin canal, y enviarle una plantilla responde «Este contacto no tiene un canal vinculado». Si la app tiene que escribirle, que el cliente le escriba primero a la línea de la empresa, o que una persona lo cree en Meteor.
- **Puede repetirse.** Compara el texto exacto: `+57 300 123 4567` y `573001234567` serían dos clientes.
- **Pide un permiso aparte,** porque nombre y teléfono son texto que los Mets pueden leer.
- **No lo puedes probar desde aquí:** los contactos están cerrados para las herramientas de construir. Lo prueba la persona.
- **En la cuenta real corre solo si está habilitado ahí,** como cualquier flujo pedido por una app, y quien aprueba lo enlaza. Si no lo está, la app no se puede aprobar (`app_needs_extended_scope`).

Si la app solo necesita a quién atendió y no va a escribirle, guarda un registro propio con un nombre corto o un número de turno, sin teléfono ni correo, y dilo: ese cliente no aparece en las conversaciones ni lo ve un Met.

Nunca guardes documento, tarjeta, datos de salud ni de menores.
