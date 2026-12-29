# Plantilla para juegos de mesa en la tele 📺📱

Base común para hacer juegos de mesa que se juegan con **la tele como tablero** y **cada móvil como mando privado**.
Sale de todo lo aprendido con *Colonos de la Isla*. Trae un juego de ejemplo muy sencillo, **Cerdito**, para comprobar que todo funciona.

Ejemplo en marcha: https://fnha.github.io/plantilla-juegos/

## Qué trae hecho

| Pieza | Qué hace | Archivo |
|---|---|---|
| Conexión de móviles | QR en el menú, varios servidores públicos MQTT (protocolo de mensajería) de reserva, cifrado AES-GCM, reconexión sola. La sala sobrevive a recargar la tele. | `src/core/net.js` |
| Privacidad | Cada móvil recibe solo lo suyo (`privateOf`). La tele enseña lo oculto como "?". | `src/core/core.js` |
| Menú | Número de jugadores, nombres, humano o bot (3 niveles), opciones del juego, límite de turno. Si un móvil coge un asiento, pasa a humano. | `core.js` |
| Sorteo del turno | Cada jugador tira sus dos dados (desde la tele o su móvil), los bots tiran solos y los empatados desempatan. | `core.js` |
| Dados animados | Cubos en CSS 3D que caen y ruedan en el centro. No necesitan gráfica. | `src/core/fx.js` |
| Cronómetro | Tiempo del turno en tele y móvil (amarillo a 2 min, rojo a 4) y límite opcional. | `core.js` |
| Emojis | Burbuja 💬 en el móvil; el emoji sale grande en la tele. | `core.js` |
| Reglas | Botón ❓ en la tele y 📖 en el móvil con las reglas del juego. | `core.js` |
| Guardado | Se guarda solo; botón "↩ Continuar" y "🔁 Revancha". | `core.js` |
| Ideas al final | Al salir de la pantalla final, la tele pregunta si alguien tiene una idea para mejorar el juego (se puede saltar); los móviles la mandan escrita. Se guardan en el navegador de la tele, junto a las de los demás juegos, y se leen en la página de inicio. `GAME.ideas` cambia las respuestas rápidas. | `src/core/ideas.js` |
| Actualización automática | La web comprueba `version.json` cada minuto y se recarga sola en un momento tranquilo, sin perder la partida. | `src/core/web.js` |
| Sin conexión | La tele guarda una copia completa (service worker) y se puede instalar como aplicación. | `web.js`, `sw_tpl.js` |
| Sonidos | Clics, dados, avisos y fanfarria sintetizados. | `fx.js` |

## Cómo hacer un juego nuevo

1. En GitHub, en este repositorio, pulsa **Use this template** y crea un repositorio nuevo (por ejemplo `FNHA/MiJuego`).
2. Cambia solo `src/juego/juego.js`. El objeto `GAME` define todo lo propio del juego:

| Campo | Para qué |
|---|---|
| `id`, `title`, `sub`, `minP`, `maxP` | Identificador (para guardar y para la sala), título, subtítulo y jugadores mínimo y máximo. |
| `options` | Desplegables del menú: `{id, label, vals:[[valor,'texto']], def}`. Se leen con `opt('id')`. |
| `rules` | Lista de reglas (admite HTML sencillo). |
| `setup(G)` | Crea el estado del juego en `G.s`. `G.players` ya tiene nombre, color y nivel de bot. |
| `onTurnStart(G, pi)` | Se llama al empezar cada turno. |
| `actions(G, pi)` | Botones del jugador en su turno: `{id, label, pri, off, why}`. `off` lo desactiva y `why` explica por qué (¡explica siempre por qué algo no se puede!). |
| `act(G, pi, id, done)` | Aplica la jugada. Al acabar llama a `done({msg, end, bad})`: `end:true` pasa el turno. Para animar dados usa `rollDice([valores], callback)`. |
| `winner(G)` | Índice del ganador o -1. |
| `ai(G, pi, nivel)` | Decide la jugada del bot (1 fácil, 2 medio, 3 difícil). **Nunca** debe mirar lo oculto de otros. |
| `onTimeout(G, pi)` | Qué hacer si se acaba el tiempo del turno. |
| `tvHTML(G)` | El tablero del centro de la tele. |
| `score(G, i)`, `hiddenBadge(G, i)`, `rankValue(G, i)` | Lo que se ve en la lista de jugadores y en la clasificación final. |
| `publicOf(G)` / `privateOf(G, pi)` | Lo que reciben los móviles: lo público lo ven todos, lo privado solo su dueño. |
| `padHTML(S, yo)` | Lo propio del juego en el móvil (las acciones y lo demás lo pone el núcleo). |
| `credits` | Créditos de sonidos o imágenes con licencia libre. |

3. Compila y prueba:

```bash
python3 build.py                 # crea dist/index.html (un solo archivo) y la web en docs/
cd tests && npm install
node sim.js                      # partidas completas con bots, sin navegador
node moviles.mjs                 # tele + 2 móviles en Chrome con un servidor MQTT local
```

4. Publica: en **Settings → Pages**, elige la rama `main` y la carpeta `/docs`. La prueba en directo contra los servidores públicos se lanza desde **Actions → prueba-en-directo**.

## Lecciones que ya están resueltas (no las rompas)

- Lo decorativo encima de botones o casillas lleva `pointer-events: none`, para que no se trague los toques.
- No redibujes un botón continuamente: si se repinta cada pocos milisegundos, el clic se pierde. Actualiza solo el texto que cambia (como la cuenta atrás del sorteo).
- Las animaciones van en una capa aparte (`#board`), y el contenido en `#boardc`, para que redibujar no las corte.
- Colores de jugador con contraste: gris en vez de blanco.
- Si algo no pasa (no cobra, no se puede jugar), di siempre por qué.
- Para sonidos largos (lluvia, mar, música) usa grabaciones reales con licencia libre y pon los créditos; el ruido sintético suena mal.
- Si el juego usa 3D (Three.js), mira cómo lo hace Colonos: calidad Alta por defecto en gráficas integradas, resolución dinámica con mínimo, renderizar justo después de cambiar el tamaño del lienzo y una alternativa 2D.
- Los móviles que entran por el QR no guardan la copia sin conexión: necesitan internet igualmente.

## Estructura

```
src/index.html        esqueleto y estilos (tele y móvil)
src/core/             núcleo común: qr.js, util.js, ideas.js, net.js, fx.js, core.js, web.js
src/juego/juego.js    el juego (lo único que cambia de un juego a otro)
build.py, sw_tpl.js   compilación y copia sin conexión
iconos/               iconos de la aplicación
tests/                pruebas automáticas
docs/                 la web publicada (la genera build.py)
```

La librería de códigos QR es *QR Code Generator for JavaScript* de Kazuhiko Arase (licencia MIT).
