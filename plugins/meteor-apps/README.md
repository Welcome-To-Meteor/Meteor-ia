# Apps de Meteor para Claude Code

Le enseña a tu Claude a construir una app para tu empresa sobre Meteor: pantallas, datos, colecciones, flujos y Mets. La construye y la prueba en una cuenta de prueba. **Ponerla en línea lo decides tú, dentro de Meteor.**

> Se habilita por cuenta. Si en Meteor no ves **Empresa › Agregar app**, tu cuenta todavía no la tiene.

## Qué necesitas

- Una cuenta de Meteor con las apps habilitadas.
- [Claude Code](https://code.claude.com/docs) con tu propia cuenta de Claude.
- Node 22 o más nuevo, y Chrome o Edge para las pruebas.

No necesitas GitHub, un servidor ni una llave de API.

## Instalarlo en cuatro pasos

**1. Crea tu cuenta de prueba.** En Meteor, desde la cuenta de tu empresa: **Empresa › Agregar app › Con tu asistente de IA › Ver cómo › Crear mi cuenta de prueba**. En cerca de un minuto queda lista. Si el botón dice «Pedir mi cuenta de prueba», pídela y espera a que te avisemos.

**2. Instala el plugin.** En una terminal:

```bash
claude plugin marketplace add Welcome-To-Meteor/meteor-ia
claude plugin install meteor-apps@meteor
```

**3. Conéctalo.** En Meteor, vuelve a dejar abierta la cuenta de tu empresa, no la de prueba. Crea una carpeta vacía, abre ahí Claude Code, escribe `/mcp`, elige `meteor-apps` e inicia sesión. La pantalla debe decir que autorizas tu **cuenta de prueba**. Si no lo dice, no autorices.

**4. Pide tu primera app:**

> Usa meteor-apps. Arma la plantilla básica, «Novedades del equipo», sin cambiarle nada. Pruébala, súbela a mi cuenta de prueba y dime qué datos pide antes de enviarla a revisión.

Es una bitácora: el equipo anota visitas, entregas y novedades, y se ve qué falta por resolver. Cuando esté en revisión, apruébala en Meteor, en **Empresa › Apps en revisión**: primero en tu cuenta de prueba y después en la de tu empresa.

Si tienes conectado el conector general de Meteor, desconéctalo mientras construyes: ese alcanza tu cuenta real.

## Qué hace y qué no

- Trabaja solo en tu cuenta de prueba. No aprueba ni activa apps.
- Una app que solo muestra listas, o que anota sin cambiar lo anotado, sirve en toda cuenta con apps. Buscar, filtrar, sumar, cambiar, borrar, las fotos, los flujos y pedirle a Meteor un aviso, una cita u otra acción se habilitan por cuenta: pídelo en Soporte. Recuperar lo borrado y aprobar publicaciones: todavía no está disponible en la cuenta de tu empresa; en la de prueba sí. Si a la app le falta algo, Meteor te dice qué y no la pone en línea.
- Lo que hoy no se puede está escrito en la [guía del agente](skills/meteor-apps/SKILL.md), en «Qué no hacer».
- El código de tu app lo descarga el navegador de quien la abre: no pongas llaves en él.

## Actualizarlo o quitarlo

```bash
claude plugin marketplace update meteor
claude plugin update meteor-apps@meteor
claude plugin uninstall meteor-apps@meteor
```

Al terminar, abre una sesión nueva de Claude Code. ¿Algo falló? Repórtalo en Soporte, dentro de Meteor.
