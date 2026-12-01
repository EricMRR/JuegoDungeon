# Arquitectura de Juego 0.0.3

La entrada es `index-0.0.3.html`. El HTML contiene la estructura de la pantalla y referencias a los archivos de `src/0.0.3/`; no contiene reglas del juego, plantillas ni CSS inline. `index-0.0.2.html` se conserva como referencia y versión anterior.

## Responsabilidades

| Carpeta | Responsabilidad | Archivos principales |
| --- | --- | --- |
| `generation/` | Preparación explícita al crear, importar o migrar una partida; creación de instancias y preparación de extras | `terrain.js`, `new-game.js`, `npc-factory.js`, `extra-preparation.js` |
| `simulation/` | Vida del mundo existente: reloj lógico, selección de estado, movimiento, espera y encuentros | `clock.js`, `behavior.js`, `npc-tick.js`, `tick.js` |
| `stories/` | Reglas narrativas, condiciones, decisiones, afinidad y conversaciones | `engine.js`, `interactions.js`, `catalog.js` |
| `stories/templates/` | Una definición de datos por historia | `guardian-del-umbral.js`, `cartografa.js`, `barista-lumbre.js`, `encuadernador-cartas.js` |
| `world/` | Esquema, validación y modificaciones del estado canónico | `terrain.js`, `entities.js`, `npcs.js`, `player.js`, `state.js` |
| `persistence/` | Guardado, restauración y validación del repositorio | `world-repository.js` |
| `presentation/` | DOM, formularios, teclado, diálogos, canvas, texto y estilos | `app.js`, `map-renderer.js`, `styles.css` |
| `api.js` | Fachada pública para componer los módulos y mantener los nombres de las operaciones existentes | `WorldCore`, `TerrainCore`, `NpcCore` |

## Inicio y generación

`WorldInitialization.generateMap` genera salas, pasillos y lugares y prepara el estado inicial. `initializeWorld` también es el punto de entrada para restaurar o importar datos antiguos: asigna campos iniciales que falten y entrega un mundo canónico a `WorldState.validateWorld`.

La creación de un NPC se ejecuta mediante `NpcFactory.createNpcFromTemplate`: resuelve casa, puestos y puntos del mapa a partir de los datos de la clase. La preparación de un extra vive en `ExtraPreparation.loadExtraTemplate`, que valida y aplica sus pasos antes de registrar la clase.

Ninguna de estas acciones forma parte del tick. Crear otra instancia o cargar otro extra son comandos explícitos durante una partida.

## Un tick

`WorldTick.advanceTick(world)` recibe una partida ya inicializada y devuelve su siguiente estado:

1. Valida el mundo canónico.
2. Selecciona los estados narrativos correspondientes al siguiente instante lógico.
3. Procesa rutas, búsquedas, colisiones y esperas de los NPC.
4. Incrementa el tick y activa los encuentros con usuarios.

El tick no depende de generación, DOM, almacenamiento, canvas, visibilidad ni temporizadores. El modo automático de la interfaz decide cuándo llamar a esta función; un cliente de texto puede llamarla directamente.

## Plantillas individuales

Cada archivo de `stories/templates/` contiene un objeto JSON registrado mediante `StoryCatalog.register`. Ese registro solo aporta datos: no contiene ejecutores de acciones ni reglas especiales para el personaje.

- `kind: "default"` registra las clases iniciales del terreno.
- `kind: "extra"` aporta `name`, `description`, `template` y `preparation` opcional al selector Plantillas extra.

Para añadir una historia:

1. Crear su archivo de datos en `stories/templates/` con un ID propio.
2. Añadir su referencia `<script defer>` en `index-0.0.3.html`, junto a las demás plantillas y antes de `stories/engine.js`.
3. Cargarla como extra y crear las instancias desde Agregar NPC.

El registro no copia la historia dentro de cada NPC. Cada instancia conserva su `storyId`, estado, puntos del mapa, estadísticas, relaciones y progreso.

## Representación y controles

`MapRenderer.renderMap` dibuja el mundo en canvas o texto; no lo modifica. `presentation/app.js` conecta formularios, conversaciones, teclado, guardado y el temporizador con los comandos del dominio. No decide los movimientos ni evalúa las condiciones de las historias.

Los scripts son archivos JavaScript clásicos con orden explícito y `defer`. Esto conserva la apertura local con rutas relativas y no exige compilador, dependencias o peticiones `fetch` para leer plantillas. Los datos de las historias siguen siendo objetos JSON, dentro de archivos JavaScript que los registran al cargar.

## Persistencia y compatibilidad

Se conservan el contrato JSON de versión 1 y la clave de almacenamiento `juego.terrain.v1`. La 0.0.3 puede abrir las partidas de la 0.0.2 sin regenerar sus celdas ni perder NPC, decisiones, relaciones o conversaciones pendientes. Al compartir origen de navegador, ambas páginas acceden al mismo repositorio local.

La fachada pública mantiene las operaciones utilizadas por la interfaz y las pruebas. Los módulos de tick y representación pueden ejecutarse sin cargar un generador nuevo ni un navegador, respectivamente con sus adaptadores de prueba.

## Uso

Abrir `index-0.0.3.html` desde el repositorio completo, conservando la carpeta `src` y sus rutas. GitHub Pages sirve esa misma estructura. Descargar únicamente el HTML ya no incluye el programa completo.

También se puede servir el directorio con cualquier servidor estático. No se introduce un proceso de compilación.

## Verificación

```sh
node tests/run.cjs
node tests/run.cjs --both
```

El primer comando ejecuta las pruebas sobre 0.0.3; el segundo también las repite sobre 0.0.2. Las pruebas individuales usan por defecto 0.0.3, y el helper permite seleccionar 0.0.2 con `JUEGO_VERSION`.

`architecture-v003.test.cjs` compara los catálogos, la generación, comandos, 100 ticks y los guardados entre versiones. Comprueba la importación cruzada, los datos antiguos y la representación sin mutaciones. También desactiva las APIs de generación y confirma que el tick sigue funcionando.

Las pruebas de interfaz ejecutan los archivos externos del HTML en orden mediante un DOM simulado. La revisión visual en un navegador real es una comprobación adicional.
