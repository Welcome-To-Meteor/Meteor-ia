# Publica tu app para tus clientes, hablando con Claude

> **Se habilita por cuenta, y se pide en Soporte.** Son cuatro cosas aparte: abrir la app a tus clientes, que entren con un código a su correo, la página pública y tu dominio. In English: [publish-for-your-customers.md](publish-for-your-customers.md).

El ejemplo es una academia de música. Al terminar, tu equipo lleva las clases y cada alumno entra desde su celular, ve **solo las suyas**, dice si va y pide otra. Sirve igual para un taller, un gimnasio o un salón de belleza.

## Qué hace cada quien

| Tú | Claude | Meteor |
|---|---|---|
| Dices qué necesitas y qué puede ver un cliente | Construye la app y la prueba | Guarda los datos, deja entrar a cada quien y separa lo de cada uno |
| Apruebas, abres y cierras | Nunca publica solo | Envía los códigos de entrada |

## Antes de empezar

- Ten lista tu cuenta de prueba y Claude conectado con `meteor-apps`. Es lo que explica la página donde lo instalaste.
- Pide en Soporte que tu cuenta tenga las apps abiertas a clientes. Pregunta también por lo que use la tuya: guardar y cambiar datos, avisos, citas y aprobaciones se habilitan por cuenta.
- Ten a mano la dirección de tu **aviso de datos**: la página donde explicas cómo tratas la información. Sin ella no se puede abrir.
- **Solo adultos.** Ninguna app guarda datos de menores, de salud, documentos ni tarjetas.

## 1 · Pídele la app a Claude

> Usa meteor-apps y parte del ejemplo de la academia. Se llama «Corchea» y tiene cuatro salones. Mi equipo crea las clases, inscribe alumnos y toma lista. Después cada alumno va a entrar a ver lo suyo. Muéstrame qué va a guardar antes de construir.

Mira la lista de lo que guarda. Si hay algo que no necesitas, dile que lo quite. Dile también cómo se llaman tus salones.

## 2 · Pídele la pantalla de tus clientes

> Ahora la parte del alumno. Cuando la abre un alumno, ve solo sus próximas clases: día, hora y salón. Puede decir «Voy» o «No puedo», y pedir una clase con un texto corto. No ve a los demás alumnos, ni la lista del equipo. Hazla para celular. Cuando mi equipo inscriba a alguien o cancele una clase, que alguien toque un botón para mostrársela a los alumnos.

Después pídele la prueba que importa:

> Pruébala abierta por un alumno y muéstrame la foto. Comprueba que no pueda leer lo de otro alumno, ni cambiar la hora de su clase.

**Quién ve qué, en esta app:**

| | Tu equipo | El alumno |
|---|---|---|
| Todas las clases, la lista y los cupos | Sí | No |
| Sus propias clases | Sí | Sí, y responde si va |
| Lo que pidió | Sí, y marca «Ya está» o «No se puede» | Sí, solo lo suyo, con esa respuesta |
| Los precios | Los cambia | Solo si enciendes la página pública |

Meteor no le entrega a un alumno lo de otro, aunque la app se equivoque y lo pida.

## 3 · Pruébala y apruébala

1. Cuando Claude te diga qué datos pide, dile que la envíe a revisión. Cámbiate a la cuenta de prueba, actívala en **Empresa › Apps en revisión** y ábrela desde el menú. Crea una clase e inscribe a un contacto inventado.
2. Arriba sale «Los alumnos no ven los últimos cambios». Tócalo y pulsa «Mostrárselos». Muestra los cambios del día que estás viendo: si cambiaste tres días, tócalo en cada uno. **Hasta que lo haces, el alumno no ve el cambio.** No le llega ningún mensaje. Es un botón de la app: si Claude le puso otro nombre, pregúntale cuál.
3. Si todo está bien, cámbiate a la cuenta de tu empresa. Entra a **Empresa › Apps en revisión**, lee qué datos pide y pulsa «Aprobar y activar».

Aprobarla **no** la abre a tus clientes.

## 4 · Ábrela a tus clientes

En **Apps en revisión**, junto a la app, toca **Clientes**.

1. Enciende «Abierta a tus clientes».
2. En «Qué pueden ver y hacer», marca «Mis clases» y «Lo que pides». Lo que no marques, no lo ven.
3. Marcar algo deja **solo mirarlo**. Para que respondan y pidan:
   - En «Mis clases», marca «Pueden cambiar los suyos» y, en `respuesta`, «Lo escribe».
   - En «Lo que pides», marca «Pueden crear uno nuevo» y, en `que` y `dia`, «Lo escribe».
   - ¿Tu app tiene otros nombres? Pídele a Claude: «Dime qué marco en Clientes, campo por campo».
4. Pon la dirección de tu aviso de datos y toca «Guardar».
5. Ya guardada, ahí mismo sale **«Cómo entran»**. Si no te sale, tu cuenta solo tiene la entrada con enlace: pide los códigos en Soporte. Escoge:

| Opción | Para quién |
|---|---|
| **Solo con el enlace que les das** | Pocos clientes. En la ficha de cada uno tocas «Crear enlace», lo copias y se lo mandas. Su acceso dura 72 horas, o lo que pongas en «Horas que dura cada enlace», y se corta tras un día sin abrirla: después hay que mandarle otro |
| **También solos, si ya son contactos tuyos** | Lo normal, y lo que conviene si vuelven cada semana. Escriben su correo y reciben un código. Siguen adentro hasta 30 días, o 7 sin abrirla. Tiene que ser el correo de su ficha |
| **También solos, y puede entrar cualquiera** | Para recibir gente nueva. Cada uno queda como contacto tuyo, hasta 100 al día. Solo lo puede escoger el dueño de la cuenta |

**¿Dónde escriben su correo?** En la dirección de tu app, la misma para todos tus clientes. Lleva `metapps.app`, o es tu dominio si lo conectas en el paso 6. En la cuenta de tu empresa, al escoger una de las dos últimas opciones, sale debajo de «Cómo entran» con el botón «Copiar dirección». No uses la dirección que te dé Claude: es la de la cuenta de prueba, y es otra.

El código lo pide siempre una pantalla de Meteor. **Tu app nunca pide correos, claves ni códigos.** Si Claude te propone una entrada con contraseña, dile que no.

**Haz la prueba tú:** crea un contacto con un correo tuyo, inscríbelo en una clase, toca «Mostrárselos» y entra desde tu celular. Di «Voy», pide una clase y mira que las dos cosas le salgan a tu equipo. Solo entonces cuéntales a tus clientes.

## 5 · Muestra tus precios sin que nadie entre (opcional)

> Agrega una sección de precios y declara qué se puede mostrar en la página pública: los precios y las próximas clases. Nada de alumnos ni profesores.

Aprueba la versión nueva y toca **Página pública**.

1. En «Qué se ve», marca «Precios» y, debajo, también `valor` y `detalle`: al marcar algo entran solo el nombre y la fecha. Marca las clases y, si quieres mostrar cuántos puestos tiene cada una, `cupo`. Deja encendido «Solo lo que viene, desde hoy».
2. Escribe el título y toca «Ver cómo queda». Míralo en «Así la verá un desconocido»: que ningún texto diga el nombre de una persona, como «Clase de Ana».
3. Toca «Publicar esto mismo». Lo hace el dueño de la cuenta la primera vez y cuando cambies qué se muestra.

La página queda en la dirección de tu app, sin `/__meteor/cliente/`, con un botón para que tus clientes entren, si entran con código. No tiene el diseño de tu app: la arma Meteor.

## 6 · Usa tu dominio (opcional)

Tu dominio abre todo en un solo lugar: quien llega ve la página pública, si la publicaste, y tus clientes entran por ahí mismo.

**¿Entran con código?** Antes de conectarlo, escríbele a Soporte y espera su respuesta: hay que sumar tu dominio a la prueba contra robots. Sin eso, si puede entrar cualquiera, nadie recibe el código, tampoco tus clientes de siempre. Si entran solo tus contactos, algunos se quedan sin poder pedirlo. Y la dirección anterior los lleva a tu dominio, así que tampoco entran por ahí.

Toca **Usar mi dominio** y escribe, por ejemplo, `clases.tuempresa.com`. Toca «Continuar», copia los dos registros donde compraste el dominio y toca «Verificar». El candado de seguridad suele tardar unos minutos. No borres ninguno de los dos: si falta uno, la app deja de abrir ahí.

## Cuántos clientes caben

| | Taller | Estudio | Oficina |
|---|---|---|---|
| Clientes por app | 20 | 100 | 500 |
| Códigos de entrada al mes, en toda la cuenta | 400 | 2.000 | 10.000 |

- **Se llenaron los clientes:** los que ya entran siguen entrando. Al nuevo le sale que tu empresa llegó al límite de clientes de esa app. Quítale el acceso a quien ya no viene, o cambia de plan.
- **Se acabaron los códigos:** quien ya entró sigue adentro hasta que se le venza el acceso, y a los demás les mandas un enlace. Te avisamos antes, al 80 %.
- **Gente nueva:** quienes no son contactos tuyos usan máximo la mitad de los códigos del mes. La otra mitad queda para tus clientes.
- **En la cuenta de prueba,** cada app llega a 10 clientes.

## El día a día

- **Cambiaste algo en la app:** al aprobar la versión nueva, tus clientes la reciben. Pruébala antes en la cuenta de prueba. Si trae datos nuevos para ellos, no los ven hasta que los marques en «Clientes» y guardes. Si Meteor no la pudo revisar completa, nadie entra hasta que la mires y guardes ahí. Si cambió lo que muestra la página pública, publícala otra vez.
- **Un alumno pide una clase:** le sale a tu equipo arriba, junto a lo pendiente. Primero ocúpale el cupo y después marca «Ya está».
- **Alguien se va:** «Quitar acceso». Deja de ver la app en ese momento; lo que guardó se conserva.
- **Algo salió mal:** en «Clientes», apaga «Abierta a tus clientes», toca «Guardar» y confirma con «Cerrar a los clientes». Salen todos de una vez y no se borra nada. Después cuéntalo en Soporte.

## Lo que todavía no hace

- **No le avisa al alumno** cuando le cambias una clase: lo ve al abrir la app.
- **El alumno no se inscribe solo** en un cupo. Lo pide, y tu equipo lo inscribe.
- **No cobra.** Los precios se muestran; el pago va por donde cobras hoy.
