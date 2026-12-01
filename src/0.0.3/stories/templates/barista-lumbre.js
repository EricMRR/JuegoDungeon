// Datos de una plantilla. Editar aquí no cambia las reglas del motor.
globalThis.StoryCatalog.register({
  "kind": "extra",
  "name": "Barista",
  "description": "Historia y rutina de una barista. Después de cargarla puedes crear tantos personajes como necesites.",
  "template": {
    "id": "barista-lumbre",
    "name": "Barista del Café Lumbre",
    "story": [
      {
        "id": "primera-taza",
        "priority": 100,
        "once": true,
        "entryPoint": true,
        "autoClose": false,
        "oncePerDay": true,
        "cooldownGroup": "turno",
        "choices": [
          {
            "id": "sin-prisa",
            "text": "Un café. Sin prisa, parece que llevas una mañana larga.",
            "next": "turno",
            "effects": {
              "stats": {
                "happiness": 4
              },
              "relationship": {
                "affinity": 4
              }
            }
          },
          {
            "id": "libreta",
            "text": "¿Qué estabas escribiendo en esa libreta?",
            "next": "libreta",
            "effects": {
              "stats": {
                "happiness": -3
              },
              "relationship": {
                "affinity": 2
              }
            }
          },
          {
            "id": "rapido",
            "text": "Algo rápido. Espero que aquí no hagan esperar.",
            "next": "limites",
            "effects": {
              "stats": {
                "happiness": -10
              },
              "relationship": {
                "affinity": -4
              }
            }
          }
        ],
        "next": null,
        "trigger": {
          "clock": {
            "hour": {
              "min": 8,
              "max": 15
            }
          },
          "location": {
            "id": "cafe-lumbre",
            "radius": 2
          }
        },
        "text": "El letrero dice «Café Lumbre». Detrás de la barra, una chica de delantal verde aparta una libreta salpicada de café.\n\n—Soy {{npc.name}}. La máquina hace más ruido que yo, pero el café suele salir mejor. ¿Qué te preparo?"
      },
      {
        "id": "turno",
        "priority": 0,
        "once": false,
        "entryPoint": false,
        "autoClose": false,
        "oncePerDay": false,
        "cooldownGroup": null,
        "choices": [
          {
            "id": "escuchar",
            "text": "Si quieres contarme, te escucho mientras preparas el café.",
            "next": "sueno",
            "effects": {
              "stats": {
                "happiness": 6
              },
              "relationship": {
                "affinity": 6
              }
            }
          },
          {
            "id": "cafe",
            "text": "Cuéntame mejor qué café me recomendarías.",
            "next": "oficio",
            "effects": {
              "stats": {
                "happiness": 2
              },
              "relationship": {
                "affinity": 3
              }
            }
          }
        ],
        "next": null,
        "trigger": {},
        "text": "{{npc.name}} afloja los hombros y deja de mirar el reloj.\n\n—Abrí sola hoy. A veces siento que solo apago incendios… aunque no huele tan mal para ser un incendio."
      },
      {
        "id": "libreta",
        "priority": 0,
        "once": false,
        "entryPoint": false,
        "autoClose": false,
        "oncePerDay": false,
        "cooldownGroup": null,
        "choices": [
          {
            "id": "respetar",
            "text": "Entonces me esperaré a que quieras contármelas.",
            "next": "respeto",
            "effects": {
              "stats": {
                "happiness": 3
              },
              "relationship": {
                "affinity": 5
              }
            }
          },
          {
            "id": "insistir",
            "text": "Vamos, solo es una libreta. Déjame verla.",
            "next": "distancia",
            "effects": {
              "stats": {
                "happiness": -6
              },
              "relationship": {
                "affinity": -6
              }
            }
          }
        ],
        "next": null,
        "trigger": {},
        "text": "{{npc.name}} tapa la página con la mano. Alcanzas a ver el dibujo de una ventana llena de plantas.\n\n—Ideas. Todavía no son para enseñarlas."
      },
      {
        "id": "limites",
        "priority": 0,
        "once": false,
        "entryPoint": false,
        "autoClose": false,
        "oncePerDay": false,
        "cooldownGroup": null,
        "choices": [
          {
            "id": "disculpa",
            "text": "Tienes razón. Perdona, traía la prisa de fuera.",
            "next": "respeto",
            "effects": {
              "stats": {
                "happiness": 3
              },
              "relationship": {
                "affinity": 2
              }
            }
          },
          {
            "id": "exigir",
            "text": "Yo solo quiero mi café. No una explicación.",
            "next": "distancia",
            "effects": {
              "stats": {
                "happiness": -10
              },
              "relationship": {
                "affinity": -8
              }
            }
          }
        ],
        "next": null,
        "trigger": {},
        "text": "La sonrisa de {{npc.name}} se queda a medio camino.\n\n—Puedo hacerlo bien o hacerlo corriendo. Prefiero lo primero."
      },
      {
        "id": "sueno",
        "priority": 0,
        "once": false,
        "entryPoint": false,
        "autoClose": true,
        "oncePerDay": false,
        "cooldownGroup": null,
        "choices": [],
        "next": null,
        "trigger": {},
        "text": "—Quiero abrir un sitio propio algún día. Pequeño, con una ventana grande. Y que nadie sienta que tiene que irse en cuanto termina la taza.\n\n{{npc.name}} se ríe, algo avergonzada.\n\n—Bueno. De momento tengo esta barra. Gracias por escuchar.\n\nDeja tu café sobre el mostrador y vuelve a la máquina; esta vez tararea."
      },
      {
        "id": "oficio",
        "priority": 0,
        "once": false,
        "entryPoint": false,
        "autoClose": true,
        "oncePerDay": false,
        "cooldownGroup": null,
        "choices": [],
        "next": null,
        "trigger": {},
        "text": "{{npc.name}} gira un frasco hacia la luz.\n\n—Este tiene un toque de naranja. Sin jarabes, te lo prometo.\n\nTe explica el origen de los granos con una seguridad que no tenía al empezar. Cuando vuelve al trabajo, parece menos cansada."
      },
      {
        "id": "respeto",
        "priority": 0,
        "once": false,
        "entryPoint": false,
        "autoClose": true,
        "oncePerDay": false,
        "cooldownGroup": null,
        "choices": [],
        "next": null,
        "trigger": {},
        "text": "{{npc.name}} aparta la mano de la libreta, pero la deja cerrada.\n\n—Gracias por entender. Hay cosas que necesitan un poco más de tiempo.\n\nTe sirve el café y vuelve a sus tazas sin aquella tensión en los hombros."
      },
      {
        "id": "distancia",
        "priority": 0,
        "once": false,
        "entryPoint": false,
        "autoClose": true,
        "oncePerDay": false,
        "cooldownGroup": null,
        "choices": [],
        "next": null,
        "trigger": {},
        "text": "—Aquí tienes.\n\n{{npc.name}} deja la taza en el borde de la barra. Guarda la libreta bajo el mostrador y se concentra en lavar una jarra. El silencio ya no invita a quedarse."
      },
      {
        "id": "otra-manana",
        "priority": 40,
        "once": false,
        "entryPoint": true,
        "autoClose": false,
        "oncePerDay": true,
        "cooldownGroup": "turno",
        "choices": [
          {
            "id": "probar",
            "text": "Claro. Cuéntame qué intentabas conseguir.",
            "next": "receta",
            "effects": {
              "stats": {
                "happiness": 5
              },
              "relationship": {
                "affinity": 4
              }
            }
          },
          {
            "id": "desanimar",
            "text": "¿Otra de tus ideas? Mejor lo de siempre.",
            "next": "distancia",
            "effects": {
              "stats": {
                "happiness": -12
              },
              "relationship": {
                "affinity": -8
              }
            }
          }
        ],
        "next": null,
        "trigger": {
          "relationship": {
            "affinity": {
              "min": 15,
              "max": 100
            }
          },
          "clock": {
            "hour": {
              "min": 8,
              "max": 15
            }
          },
          "location": {
            "id": "cafe-lumbre",
            "radius": 2
          }
        },
        "text": "{{npc.name}} te reconoce antes de que llegues a la barra. La libreta está abierta junto al molino.\n\n—Estaba probando algo distinto. ¿Te animas a ser mi primera opinión sincera?"
      },
      {
        "id": "receta",
        "priority": 0,
        "once": false,
        "entryPoint": false,
        "autoClose": true,
        "oncePerDay": false,
        "cooldownGroup": null,
        "choices": [],
        "next": null,
        "trigger": {},
        "text": "—Quería que supiera a esas tardes en que nadie mira la hora.\n\nPruebas el café. {{npc.name}} anota tu opinión y dibuja una taza diminuta junto a la ventana de su libreta.\n\n—Mañana ajustaré la mezcla. Si vuelves, te cuento cómo salió."
      },
      {
        "id": "saludo-diario",
        "priority": 20,
        "once": false,
        "entryPoint": true,
        "autoClose": false,
        "oncePerDay": true,
        "cooldownGroup": "turno",
        "choices": [
          {
            "id": "amable",
            "text": "Me alegra verte. ¿Cómo va tu día?",
            "next": "charla",
            "effects": {
              "stats": {
                "happiness": 5
              },
              "relationship": {
                "affinity": 4
              }
            }
          },
          {
            "id": "frio",
            "text": "Solo sirve el café, por favor.",
            "next": "breve",
            "effects": {
              "stats": {
                "happiness": -5
              },
              "relationship": {
                "affinity": -3
              }
            }
          }
        ],
        "next": null,
        "trigger": {
          "clock": {
            "hour": {
              "min": 8,
              "max": 15
            }
          },
          "location": {
            "id": "cafe-lumbre",
            "radius": 2
          }
        },
        "text": "{{npc.name}} levanta la vista cuando oye tus pasos.\n\n—Buenos días. Hoy la máquina está de mi lado… por ahora."
      },
      {
        "id": "charla",
        "priority": 0,
        "once": false,
        "entryPoint": false,
        "autoClose": true,
        "oncePerDay": false,
        "cooldownGroup": null,
        "choices": [],
        "next": null,
        "trigger": {},
        "text": "—Un poco mejor ahora.\n\n{{npc.name}} te cuenta una pequeña catástrofe con una bolsa de granos y termina riéndose de sí misma. Después recoge las tazas pendientes. Todavía le queda turno, pero ya no pesa tanto."
      },
      {
        "id": "breve",
        "priority": 0,
        "once": false,
        "entryPoint": false,
        "autoClose": true,
        "oncePerDay": false,
        "cooldownGroup": null,
        "choices": [],
        "next": null,
        "trigger": {},
        "text": "—Claro.\n\nEl café llega sin más conversación. {{npc.name}} se ocupa del siguiente pedido."
      },
      {
        "id": "ocupada",
        "priority": 5,
        "once": false,
        "entryPoint": true,
        "autoClose": true,
        "oncePerDay": false,
        "cooldownGroup": null,
        "choices": [],
        "next": null,
        "trigger": {
          "clock": {
            "hour": {
              "min": 8,
              "max": 15
            }
          },
          "location": {
            "id": "cafe-lumbre",
            "radius": 2
          }
        },
        "text": "{{npc.name}} señala tu taza con una sonrisa breve.\n\n—Tengo que seguir con esto. Nos vemos mañana, ¿sí?\n\nSe vuelve hacia la máquina. La conversación ha terminado; su turno continúa."
      },
      {
        "id": "fuera-turno",
        "priority": 0,
        "once": false,
        "entryPoint": true,
        "autoClose": true,
        "oncePerDay": false,
        "cooldownGroup": null,
        "choices": [],
        "next": null,
        "trigger": {},
        "text": "{{npc.name}} lleva el delantal doblado bajo el brazo.\n\n—Ahora no estoy atendiendo. Trabajo de ocho a cuatro; pásate cuando esté detrás de la barra.\n\nSigue su camino."
      }
    ],
    "states": [
      {
        "id": "en-casa",
        "name": "Descansando en casa",
        "priority": 0,
        "trigger": {},
        "userId": null,
        "route": [
          {
            "point": "home",
            "waitTicks": 6
          }
        ],
        "loop": true,
        "objective": null
      },
      {
        "id": "trabajando",
        "name": "Preparando café",
        "priority": 10,
        "trigger": {
          "clock": {
            "hour": {
              "min": 8,
              "max": 15
            }
          }
        },
        "userId": null,
        "route": [
          {
            "point": "cafe",
            "waitTicks": 2
          }
        ],
        "loop": true,
        "objective": null
      },
      {
        "id": "agotada",
        "name": "Atendiendo un turno difícil",
        "priority": 30,
        "trigger": {
          "stats": {
            "happiness": {
              "min": 0,
              "max": 39
            }
          },
          "clock": {
            "hour": {
              "min": 8,
              "max": 15
            }
          }
        },
        "userId": null,
        "route": [
          {
            "point": "cafe",
            "waitTicks": 8
          }
        ],
        "loop": true,
        "objective": null
      },
      {
        "id": "ilusionada",
        "name": "Probando una receta para alguien de confianza",
        "priority": 20,
        "trigger": {
          "stats": {
            "happiness": {
              "min": 50,
              "max": 100
            }
          },
          "relationship": {
            "affinity": {
              "min": 15,
              "max": 100
            }
          },
          "clock": {
            "hour": {
              "min": 8,
              "max": 15
            }
          }
        },
        "userId": null,
        "route": [
          {
            "point": "cafe",
            "waitTicks": 4
          },
          {
            "point": "despensa",
            "waitTicks": 1
          },
          {
            "point": "cafe",
            "waitTicks": 2
          }
        ],
        "loop": true,
        "objective": null
      }
    ],
    "mapBindings": {
      "home": {
        "objectId": "cafe-lumbre",
        "radius": 8,
        "minRadius": 3
      },
      "cafe": {
        "objectId": "cafe-lumbre",
        "radius": 2,
        "minRadius": 0
      },
      "despensa": "despensa-lumbre"
    },
    "initialStats": {
      "happiness": 55
    },
    "initialAffinity": 5,
    "spawnPoint": "home"
  },
  "preparation": []
});
