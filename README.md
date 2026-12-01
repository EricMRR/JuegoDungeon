# JuegoDungeon

Prototipo de mundo roguelike con NPC autónomos e historias configuradas como datos.

- **Versión actual:** [index-0.0.3.html](index-0.0.3.html).
- **Espejo 3D de solo lectura:** [index-3d-0.0.3.html](index-3d-0.0.3.html), para abrir junto a la vista superior.
- **Versión anterior:** [index-0.0.2.html](index-0.0.2.html).
- **Arquitectura y estructura de archivos:** [docs/arquitectura-0.0.3.md](docs/arquitectura-0.0.3.md).

La 0.0.3 separa generación, simulación, historias, persistencia y representación. Cada historia tiene su propio archivo en `src/0.0.3/stories/templates/`.

Para jugar, abrir `index-0.0.3.html` conservando la carpeta `src`, o servir el repositorio con un servidor estático. No requiere compilación ni dependencias externas. Las partidas de la 0.0.2 siguen siendo compatibles.

Para verificar el proyecto con Node:

```sh
node tests/run.cjs
```

Para comparar ambas versiones:

```sh
node tests/run.cjs --both
```

El espejo 3D observa la misma partida guardada y permite mover únicamente la cámara. La simulación permanece en la vista superior. Para sincronizar pestañas, abrir ambas páginas desde el mismo origen (por ejemplo GitHub Pages); [detalles del visor](docs/visor-3d.md).
