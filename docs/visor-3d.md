# Espejo 3D de Juego 0.0.3

Abrir `index-3d-0.0.3.html` junto a `index-0.0.3.html`. La vista superior conserva los controles del juego y del tick. El espejo solo lee el mundo activo del mismo repositorio `juego.terrain.v1` y mueve su cámara.

## Qué representa

- Las celdas `(x,y)` pasan al plano visual `(x,z)`. La altura de las figuras pertenece únicamente al dibujo.
- Suelo, roca y los lugares del mapa forman la geometría estática.
- El jugador, usuarios adicionales y NPC usan figuras sencillas. Se distingue al jugador, a los NPC en conversación y a los deshabilitados.
- Los nombres se muestran como etiquetas opcionales. El inspector permite consultar la plantilla, el estado, estadísticas y afinidades de un NPC.
- Las plantillas cargadas y los lugares existentes se leen del mundo guardado, incluidas las historias propias; el visor no prepara extras ni crea personajes.

## Cámara

- Arrastrar: girar.
- Rueda o botones ＋/−: acercar y alejar.
- Mayús + arrastrar, o botón derecho + arrastrar: desplazar.
- Ver todo: encuadrar el mapa.
- Centrar jugador o personaje: observar esa posición sin mover al actor.

En pantalla táctil se puede arrastrar para girar y usar los botones para acercar. Los botones también permiten manejar la cámara con teclado.

## Un único motor

El visor no ejecuta `advanceTick`, no guarda en el repositorio y no envía comandos de movimiento o diálogo. Los eventos de almacenamiento de otra pestaña hacen que lea un nuevo snapshot y lo dibuje. También vuelve a leer al recuperar el foco o pulsar Actualizar.

`requestAnimationFrame` organiza únicamente los dibujos de la cámara. La geometría de terreno se reutiliza mientras las celdas y los lugares no cambien; la de actores se actualiza al recibir un nuevo mundo. El formato guardado y las reglas de simulación no se modifican.

Si el motor está detenido o se cierra la vista superior, el mundo no avanza por abrir el espejo. No hay un segundo reloj, física o simulación 3D.

## Archivos

- `presentation/3d/scene.js`: geometría a partir de datos, sin DOM ni almacenamiento.
- `presentation/3d/camera.js`: cámara, matrices y proyección de etiquetas.
- `presentation/3d/renderer.js`: adaptador WebGL y buffers de dibujo.
- `presentation/3d/app.js`: lectura, sincronización entre pestañas, inspector y controles de cámara.
- `presentation/3d/styles.css`: presentación del visor.

Las dos páginas deben abrirse desde el mismo origen y perfil de navegador, por ejemplo dentro del mismo GitHub Pages o servidor local. El almacenamiento de páginas `file://` depende del navegador y no ofrece una base fiable para sincronizar dos archivos. El visor necesita WebGL; si no está disponible muestra un mensaje y no modifica el guardado. Una lectura corrupta conserva el último estado válido en pantalla.

Referencias de plataforma: [WebGL](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/Tutorial/Getting_started_with_WebGL) , [localStorage](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage) y [evento storage](https://developer.mozilla.org/en-US/docs/Web/API/Window/storage_event).

## Validación

```sh
node tests/viewer-3d.test.cjs
node tests/run.cjs
```

La prueba comprueba geometría y matrices, cámara sin cambios del mundo, reutilización de buffers, lectura de NPC/plantillas, snapshots externos, errores de guardado y ausencia de escrituras o ticks. Usa un DOM y un contexto WebGL simulados: la revisión visual y la compilación de sombreadores en una GPU real quedan pendientes.
