# Encuadernador — Cartas sin destino

Segunda novela del catálogo **Plantillas extra**. El contenido se incorpora como un JSON; el motor de historias, la simulación, el cargador, la persistencia y la interfaz permanecen iguales.

## Base de diseño

- [Tailor Tales, encuesta de 2018](https://tailortales.wordpress.com/2018/12/03/an-in-depth-look-at-what-otome-players-want/): 800 respuestas; 73% seleccionó personajes maduros y atentos, y 63% el tipo reservado que muestra afecto al ganar confianza. Era una pregunta de selección múltiple. La muestra era principalmente femenina (93%) y el cuestionario estaba en inglés.
- [Encuesta de r/visualnovels, octubre de 2021](https://www.reddit.com/r/visualnovels/comments/qigvkk/rvisualnovels_demographics_and_feedback_survey/): 537 participantes en total. En la pregunta de géneros, el organizador reportó romance 58,3% (303 selecciones), misterio 54,6% (284) y drama 53,7% (279). El número de respuestas varía entre preguntas y los géneros no son excluyentes.

Son muestras comunitarias autoseleccionadas de años concretos, no estadísticas representativas de todo el mercado. Apoyan la elección de romance y misterio y de un personaje atento y reservado; no demuestran que exista una trama universalmente ganadora. El misterio postal, el argumento y los personajes son creación original para esta prueba.

## Personaje e historia

El personaje es un encuadernador adulto, competente y cuidadoso. Su nombre pertenece a cada instancia: por ejemplo, Elías o Tomás. Restaura unas cartas encontradas dentro de un libro y teme que una de ellas confirme un error que lleva años reprochándose. Investigar con él revela que su miedo no cuenta toda la historia.

La cercanía puede acabar en amistad o en un primer acercamiento romántico. Ambas decisiones tienen consecuencias positivas equivalentes; el romance no es obligatorio. Invadir su privacidad o decidir por él lo distancia, pero visitas respetuosas permiten recuperar la confianza.

## Datos que ejercita

- Extra: `encuadernador-cartas`; selector: **Encuadernador**.
- Preparación: un objeto `archivo-postal` en suelo aleatorio alcanzable, mediante `placeObject` y `randomFloor`. No crea NPC ni cambia las celdas del terreno. El lugar aparece con sus coordenadas en **Lugares y reloj**.
- Clase: 23 entradas y seis estados, sin código ejecutable dentro de la plantilla.
- Perfil inicial por instancia: felicidad 48, resolución 20 y afinidad 0 con cada usuario presente.
- Resolución es una estadística del NPC. Afinidad, decisiones, entradas vistas y conversación pendiente pertenecen a su relación con cada usuario.
- Puntos por instancia: casa, taller y patio. Se asignan con `mapBindings` alrededor del archivo, sin coordenadas específicas de una semilla.
- Horario: archivo de 09:00 a 18:00; patio de 18:00 a 22:00; casa fuera de ese horario. Un ánimo bajo puede hacerle abandonar el trabajo para serenarse.
- Con suficiente resolución y afinidad, busca al usuario al atardecer. La conversación detiene su itinerario hasta terminar; luego sigue al patio.

## Recorrido de prueba

1. Cargar Barista y Encuadernador desde el mismo selector. Crear Vera y Elías con sus respectivas clases.
2. Visitar el archivo después de las 09:00. Elegir ordenar las cartas y respetar el sobre azul: afinidad 10 y resolución 30.
3. Volver otro día durante el horario de trabajo. Comparar el registro, pulsar Continuar para leer la pista y ayudarle a escribir su respuesta: afinidad 20 y resolución 55.
4. Entre las 18:00 y las 22:00 puede buscar al usuario. Visitar el patio del archivo permite completar la escena del buzón y elegir amistad o romance.
5. Las dos rutas dejan afinidad 25 y resolución 85. El estado nocturno cambia y deja de buscar al jugador por esa carta.
6. Recargar durante una decisión o una línea sin opciones, y repetir con una segunda instancia para comprobar la separación de progreso.

Los encuentros principales y las visitas de recuperación tienen límites diarios. Esconder la segunda carta no bloquea permanentemente la investigación: se puede volver a ella tras recuperar confianza.

## Validación

```sh
node tests/bookbinder-story.test.cjs
node tests/cafe-ui.test.cjs
```

Se comprueban ambas rutas, recuperación después de respuestas negativas, horarios, búsqueda automática, nombres contextuales, recarga, instancias independientes y carga en ambos órdenes. La prueba de convivencia procesa Barista y Encuadernador en 80 mapas distintos, además de las pruebas existentes. La interfaz se prueba con DOM simulado; no se añade una representación especial para esta clase.
