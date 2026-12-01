// Datos de una plantilla. Editar aquí no cambia las reglas del motor.
globalThis.StoryCatalog.register({
  "kind": "extra",
  "name": "Encuadernador",
  "description": "Cartas sin destino: un hombre reservado, un misterio postal y una relación que puede crecer como amistad o romance. Cargar prepara un archivo en el mapa; después crea tus personajes.",
  "template": {
    "id": "encuadernador-cartas",
    "name": "Encuadernador · Cartas sin destino",
    "story": [
      {
        "id": "primera-caja",
        "priority": 120,
        "once": true,
        "entryPoint": true,
        "autoClose": false,
        "oncePerDay": true,
        "cooldownGroup": "cartas",
        "choices": [
          {
            "id": "ordenar",
            "text": "Puedo ordenar los sobres sin leerlos. Tú me dices por dónde empiezo.",
            "next": "silla",
            "effects": {
              "stats": {
                "happiness": 4,
                "resolve": 5
              },
              "relationship": {
                "affinity": 6
              }
            }
          },
          {
            "id": "marcas",
            "text": "Hay tres agujeritos iguales en varios sobres. ¿Podemos mirarlos juntos?",
            "next": "tres-marcas",
            "effects": {
              "stats": {
                "happiness": 1,
                "resolve": 8
              },
              "relationship": {
                "affinity": 4
              }
            }
          },
          {
            "id": "abrir",
            "text": "Si las abrimos, acabamos antes con el misterio.",
            "next": "limite",
            "effects": {
              "stats": {
                "happiness": -12,
                "resolve": -10
              },
              "relationship": {
                "affinity": -6
              }
            }
          }
        ],
        "next": null,
        "trigger": {
          "clock": {
            "hour": {
              "min": 9,
              "max": 17
            }
          },
          "location": {
            "id": "archivo-postal",
            "radius": 3
          }
        },
        "text": "Una caja de cartas ocupa la mesa del archivo. El hombre del chaleco remienda un sobre antes de levantar la vista.\n\n—{{npc.name}}. Encuaderno libros y reparo papel. Las conversaciones no siempre se me dan tan bien.\n\nAparta una silla para ti sin dejar de trabajar.\n\n—Estas cartas aparecieron dentro de un libro que nadie había abierto en años. Me gustaría devolverlas sin convertir sus secretos en un espectáculo."
      },
      {
        "id": "silla",
        "priority": 0,
        "once": false,
        "entryPoint": false,
        "autoClose": false,
        "oncePerDay": false,
        "cooldownGroup": null,
        "choices": [
          {
            "id": "esperar",
            "text": "Ese sobre puede esperar hasta que tú quieras abrirlo.",
            "next": "confianza",
            "effects": {
              "stats": {
                "happiness": 3,
                "resolve": 5
              },
              "relationship": {
                "affinity": 4
              }
            }
          },
          {
            "id": "preguntar",
            "text": "¿Te preocupa lo que pueda decir? No tienes que responderme.",
            "next": "confianza",
            "effects": {
              "stats": {
                "happiness": 2,
                "resolve": 5
              },
              "relationship": {
                "affinity": 4
              }
            }
          }
        ],
        "next": null,
        "trigger": {},
        "text": "{{npc.name}} te pasa una bandeja vacía.\n\n—Por fechas. Y gracias por preguntar antes de tocar.\n\nMientras apartas los sobres, notas que ha reservado uno azul. En lugar de una dirección pone: «Para quien siempre deja su propia carta para el final»."
      },
      {
        "id": "tres-marcas",
        "priority": 0,
        "once": false,
        "entryPoint": false,
        "autoClose": false,
        "oncePerDay": false,
        "cooldownGroup": null,
        "choices": [
          {
            "id": "permiso",
            "text": "Antes de sacar conclusiones, ¿quieres que sigamos juntos?",
            "next": "confianza",
            "effects": {
              "stats": {
                "happiness": 3,
                "resolve": 2
              },
              "relationship": {
                "affinity": 6
              }
            }
          },
          {
            "id": "broma",
            "text": "Prometo no acusar de nada al libro hasta escuchar su versión.",
            "next": "confianza",
            "effects": {
              "stats": {
                "happiness": 4,
                "resolve": 2
              },
              "relationship": {
                "affinity": 6
              }
            }
          }
        ],
        "next": null,
        "trigger": {},
        "text": "—No son mordiscos —dice, con una sonrisa pequeña—. Son agujeros de cosido. Alguien encuadernó las cartas dentro de un libro para conservarlas.\n\nSu sonrisa desaparece al llegar al sobre azul. Tiene las mismas marcas, pero ninguna dirección."
      },
      {
        "id": "limite",
        "priority": 0,
        "once": false,
        "entryPoint": false,
        "autoClose": false,
        "oncePerDay": false,
        "cooldownGroup": null,
        "choices": [
          {
            "id": "disculpa",
            "text": "Tienes razón. Me pudo la curiosidad. Perdona.",
            "next": "distancia-suave",
            "effects": {
              "stats": {
                "happiness": 5,
                "resolve": 5
              },
              "relationship": {
                "affinity": 2
              }
            }
          },
          {
            "id": "insistir",
            "text": "Son solo cartas viejas. No hace falta ponerse así.",
            "next": "distancia",
            "effects": {
              "stats": {
                "happiness": -12,
                "resolve": -5
              },
              "relationship": {
                "affinity": -6
              }
            }
          }
        ],
        "next": null,
        "trigger": {},
        "text": "{{npc.name}} pone la mano sobre la caja, sin apartarte la tuya a la fuerza.\n\n—Que nadie haya venido a reclamarlas no las hace nuestras.\n\nGuarda el sobre azul bajo una hoja de papel."
      },
      {
        "id": "confianza",
        "priority": 0,
        "once": false,
        "entryPoint": false,
        "autoClose": false,
        "oncePerDay": false,
        "cooldownGroup": null,
        "choices": [],
        "next": null,
        "trigger": {},
        "text": "—Hace años debía entregar una carta. Tuve miedo de su respuesta y la dejé en un cajón. Desde entonces, cada sobre sin abrir parece que viene a pedirme cuentas.\n\n{{npc.name}} vuelve a colocar el azul sobre la mesa.\n\n—Hoy ya has ayudado bastante, {{user.name}}. Si vuelves mañana, buscaremos de qué libro salieron.\n\nPor primera vez deja una herramienta fuera de su caja, como si contara con que habrá otra persona trabajando a su lado."
      },
      {
        "id": "distancia-suave",
        "priority": 0,
        "once": false,
        "entryPoint": false,
        "autoClose": false,
        "oncePerDay": false,
        "cooldownGroup": null,
        "choices": [],
        "next": null,
        "trigger": {},
        "text": "—Gracias por decirlo.\n\nNo vuelve a esconder la caja, aunque conserva el sobre azul cerca de su mano.\n\n—Podemos volver a intentarlo otro día. Hoy necesito ordenar un poco todo esto."
      },
      {
        "id": "distancia",
        "priority": 0,
        "once": false,
        "entryPoint": false,
        "autoClose": false,
        "oncePerDay": false,
        "cooldownGroup": null,
        "choices": [],
        "next": null,
        "trigger": {},
        "text": "—Entonces será mejor dejarlo aquí.\n\nNo alza la voz. Cierra la caja con cuidado y sale a tomar aire. Esta vez no te invita a seguirlo."
      },
      {
        "id": "segunda-carta",
        "priority": 160,
        "once": false,
        "entryPoint": true,
        "autoClose": false,
        "oncePerDay": true,
        "cooldownGroup": "cartas",
        "choices": [
          {
            "id": "cotejar",
            "text": "Comparemos la copia y el registro. Primero los hechos; después las culpas.",
            "next": "registro",
            "effects": {
              "stats": {
                "happiness": 4,
                "resolve": 15
              },
              "relationship": {
                "affinity": 5
              }
            }
          },
          {
            "id": "acompanar",
            "text": "Lo miramos a tu ritmo. No tienes que cargar con esto solo.",
            "next": "registro",
            "effects": {
              "stats": {
                "happiness": 6,
                "resolve": 15
              },
              "relationship": {
                "affinity": 5
              }
            }
          },
          {
            "id": "ocultar",
            "text": "Podemos esconder la copia y fingir que no la encontramos.",
            "next": "cajon",
            "effects": {
              "stats": {
                "happiness": -6,
                "resolve": -10
              },
              "relationship": {
                "affinity": -3
              }
            }
          }
        ],
        "next": null,
        "trigger": {
          "stats": {
            "resolve": {
              "min": 30,
              "max": 54
            }
          },
          "relationship": {
            "affinity": {
              "min": 10,
              "max": 100
            }
          },
          "clock": {
            "hour": {
              "min": 9,
              "max": 17
            }
          },
          "location": {
            "id": "archivo-postal",
            "radius": 3
          }
        },
        "text": "Hay un libro abierto junto a la caja. {{npc.name}} señala el hueco que las cartas dejaron en el lomo.\n\n—Era el registro de Nerea, la antigua encargada del correo. Los sobres no estaban abandonados: ella anotó quién había cambiado de domicilio para encontrarlos después.\n\nBajo el registro asoma una copia de aquella carta que él nunca llegó a entregar."
      },
      {
        "id": "registro",
        "priority": 0,
        "once": false,
        "entryPoint": false,
        "autoClose": false,
        "oncePerDay": false,
        "cooldownGroup": null,
        "choices": [],
        "next": "respuesta",
        "trigger": {},
        "text": "Nerea había entregado otra copia a su destinataria. Al margen escribió: «Recibida. Que el muchacho deje de castigarse y venga a hablar conmigo».\n\n{{npc.name}} recorre la nota con el dedo.\n\n—Pasé años respondiendo a una condena que nadie había escrito.\n\nEl sobre azul contiene una hoja en blanco y una dirección de regreso. Nerea le había dejado sitio para que él escribiera su propia respuesta."
      },
      {
        "id": "respuesta",
        "priority": 0,
        "once": false,
        "entryPoint": false,
        "autoClose": false,
        "oncePerDay": false,
        "cooldownGroup": null,
        "choices": [
          {
            "id": "verdad",
            "text": "Empieza por la verdad. Lo demás puede esperar.",
            "next": "carta-lista",
            "effects": {
              "stats": {
                "happiness": 5,
                "resolve": 10
              },
              "relationship": {
                "affinity": 5
              }
            }
          },
          {
            "id": "presente",
            "text": "Cuéntale quién eres ahora. No eres solo aquel error.",
            "next": "carta-lista",
            "effects": {
              "stats": {
                "happiness": 7,
                "resolve": 10
              },
              "relationship": {
                "affinity": 5
              }
            }
          }
        ],
        "next": null,
        "trigger": {},
        "text": "{{npc.name}} prepara una hoja nueva.\n\n—No sé cómo empezar una carta que no sea una disculpa interminable."
      },
      {
        "id": "carta-lista",
        "priority": 0,
        "once": false,
        "entryPoint": false,
        "autoClose": false,
        "oncePerDay": false,
        "cooldownGroup": null,
        "choices": [],
        "next": null,
        "trigger": {},
        "text": "Escribe despacio y deja de tachar cada frase.\n\n—Esta vez no quiero que otro cajón decida por mí.\n\nDobla la carta y mira hacia el buzón del patio.\n\n—Cuando cierre el archivo, entre las seis y las diez, me gustaría echarla. Si vienes, te estaré esperando. Y si me entra miedo… quizá vaya a buscarte."
      },
      {
        "id": "cajon",
        "priority": 0,
        "once": false,
        "entryPoint": false,
        "autoClose": false,
        "oncePerDay": false,
        "cooldownGroup": null,
        "choices": [],
        "next": null,
        "trigger": {},
        "text": "El cajón queda abierto. {{npc.name}} mira la copia y después vuelve a dejarla sobre la mesa.\n\n—Eso ya lo intenté una vez. No quiero aprender a esconderme mejor.\n\nLa conversación termina con una distancia que antes no estaba. Aún puedes volver y escuchar sin decidir por él."
      },
      {
        "id": "volver-a-intentarlo",
        "priority": 300,
        "once": false,
        "entryPoint": true,
        "autoClose": false,
        "oncePerDay": true,
        "cooldownGroup": "cartas",
        "choices": [
          {
            "id": "silencio",
            "text": "Me quedo un rato. Sin preguntas.",
            "next": "respiro",
            "effects": {
              "stats": {
                "happiness": 12,
                "resolve": 5
              },
              "relationship": {
                "affinity": 4
              }
            }
          },
          {
            "id": "espacio",
            "text": "Te dejo espacio. Gracias por decirme lo que necesitas.",
            "next": "respiro",
            "effects": {
              "stats": {
                "happiness": 12,
                "resolve": 5
              },
              "relationship": {
                "affinity": 3
              }
            }
          },
          {
            "id": "presionar",
            "text": "No podemos dejarlo así cada vez que te agobias.",
            "next": "distancia",
            "effects": {
              "stats": {
                "happiness": -8,
                "resolve": -5
              },
              "relationship": {
                "affinity": -4
              }
            }
          }
        ],
        "next": null,
        "trigger": {
          "stats": {
            "happiness": {
              "min": 0,
              "max": 34
            }
          },
          "location": {
            "id": "archivo-postal",
            "radius": 8
          }
        },
        "text": "{{npc.name}} ha dejado el trabajo y está sentado lejos de la caja.\n\n—Hoy todo suena más fuerte de lo que debería. Si vas a quedarte, prefiero que no tengamos que arreglar nada durante un rato."
      },
      {
        "id": "respiro",
        "priority": 0,
        "once": false,
        "entryPoint": false,
        "autoClose": false,
        "oncePerDay": false,
        "cooldownGroup": null,
        "choices": [],
        "next": null,
        "trigger": {},
        "text": "El silencio no resuelve el pasado, pero deja de parecer una amenaza.\n\n—Gracias por no convertir esto en una prueba que tenía que superar para que te quedaras.\n\n{{npc.name}} recoge las herramientas cuando vuelve a tener pulso para trabajar."
      },
      {
        "id": "trabajar-juntos",
        "priority": 30,
        "once": false,
        "entryPoint": true,
        "autoClose": false,
        "oncePerDay": true,
        "cooldownGroup": "cartas",
        "choices": [
          {
            "id": "ayudar",
            "text": "Me quedo a ayudarte. Puedes enseñarme.",
            "next": "tarde-tranquila",
            "effects": {
              "stats": {
                "happiness": 5,
                "resolve": 5
              },
              "relationship": {
                "affinity": 4
              }
            }
          },
          {
            "id": "respetar",
            "text": "Hoy solo pasaba a saludarte. Nos vemos con más tiempo.",
            "next": "tarde-tranquila",
            "effects": {
              "stats": {
                "happiness": 3,
                "resolve": 3
              },
              "relationship": {
                "affinity": 2
              }
            }
          }
        ],
        "next": null,
        "trigger": {
          "stats": {
            "happiness": {
              "min": 35,
              "max": 100
            }
          },
          "clock": {
            "hour": {
              "min": 9,
              "max": 17
            }
          },
          "location": {
            "id": "archivo-postal",
            "radius": 3
          }
        },
        "text": "{{npc.name}} te reconoce y acerca otra silla a la mesa.\n\n—Hoy toca reparar los lomos. Ningún secreto se va a escapar si tardamos un poco más."
      },
      {
        "id": "tarde-tranquila",
        "priority": 0,
        "once": false,
        "entryPoint": false,
        "autoClose": false,
        "oncePerDay": false,
        "cooldownGroup": null,
        "choices": [],
        "next": null,
        "trigger": {},
        "text": "Entre hilos, papel y alguna broma seca, el archivo empieza a parecer menos un escondite.\n\n—Las cosas pequeñas también cuentan, {{user.name}}. Gracias por volver.\n\nRetoma el trabajo y deja la silla en su sitio para otra visita."
      },
      {
        "id": "buscar-testigo",
        "priority": 100,
        "once": false,
        "entryPoint": true,
        "autoClose": false,
        "oncePerDay": true,
        "cooldownGroup": "invitacion",
        "choices": [],
        "next": null,
        "trigger": {
          "stats": {
            "resolve": {
              "min": 55,
              "max": 84
            }
          },
          "relationship": {
            "affinity": {
              "min": 20,
              "max": 100
            }
          },
          "clock": {
            "hour": {
              "min": 18,
              "max": 21
            }
          }
        },
        "text": "{{npc.name}} llega con una carta cerrada en la mano.\n\n—La he escrito. Y me he sorprendido buscando una excusa para no ir al buzón.\n\nRespira, sin pedirte que decidas por él.\n\n—Voy al patio del archivo. Me gustaría que me acompañaras, si te apetece."
      },
      {
        "id": "junto-al-buzon",
        "priority": 240,
        "once": true,
        "entryPoint": true,
        "autoClose": false,
        "oncePerDay": false,
        "cooldownGroup": null,
        "choices": [
          {
            "id": "amistad",
            "text": "Me alegra estar aquí como tu amigo. No tienes que hacerlo solo.",
            "next": "final-amistad",
            "effects": {
              "stats": {
                "happiness": 8,
                "resolve": 30
              },
              "relationship": {
                "affinity": 5
              }
            }
          },
          {
            "id": "romance",
            "text": "He venido por la carta… y porque me gustaría conocerte fuera de estas paredes.",
            "next": "final-romance",
            "effects": {
              "stats": {
                "happiness": 8,
                "resolve": 30
              },
              "relationship": {
                "affinity": 5
              }
            }
          },
          {
            "id": "elegir",
            "text": "Esto es tuyo. Te acompaño hasta donde tú quieras.",
            "next": "final-amistad",
            "effects": {
              "stats": {
                "happiness": 8,
                "resolve": 30
              },
              "relationship": {
                "affinity": 5
              }
            }
          }
        ],
        "next": null,
        "trigger": {
          "stats": {
            "resolve": {
              "min": 55,
              "max": 84
            }
          },
          "relationship": {
            "affinity": {
              "min": 20,
              "max": 100
            }
          },
          "clock": {
            "hour": {
              "min": 18,
              "max": 21
            }
          },
          "location": {
            "id": "archivo-postal",
            "radius": 3
          }
        },
        "text": "El buzón del patio tiene una pequeña abolladura donde todos apoyan la mano antes de soltar una carta. {{npc.name}} alisa una última vez el sobre.\n\n—No sé si habrá respuesta. Pero ya no quiero que el miedo sea quien escriba por mí.\n\nTe mira. Esta vez no busca permiso para hacerlo, solo compañía."
      },
      {
        "id": "final-amistad",
        "priority": 0,
        "once": false,
        "entryPoint": false,
        "autoClose": false,
        "oncePerDay": false,
        "cooldownGroup": null,
        "choices": [],
        "next": null,
        "trigger": {},
        "text": "La carta cae al otro lado de la ranura. {{npc.name}} deja escapar una risa incrédula.\n\n—Entonces tenemos un trato: si alguno vuelve a esconderse detrás de un cajón, el otro llama a la puerta.\n\nRegresáis despacio. No todas las historias de cercanía necesitan convertirse en una historia de amor para importar."
      },
      {
        "id": "final-romance",
        "priority": 0,
        "once": false,
        "entryPoint": false,
        "autoClose": false,
        "oncePerDay": false,
        "cooldownGroup": null,
        "choices": [],
        "next": null,
        "trigger": {},
        "text": "La carta cae al otro lado de la ranura. Cuando {{npc.name}} vuelve a mirarte, ya no tiene nada entre las manos con lo que distraerse.\n\n—A mí también me gustaría. Despacio, y sin adivinar lo que el otro no ha dicho.\n\nTe ofrece la mano, esperando tu gesto antes de acercarse. El camino de vuelta puede durar un poco más esta noche."
      },
      {
        "id": "despues-de-la-carta",
        "priority": 200,
        "once": false,
        "entryPoint": true,
        "autoClose": false,
        "oncePerDay": true,
        "cooldownGroup": null,
        "choices": [],
        "next": null,
        "trigger": {
          "stats": {
            "resolve": {
              "min": 85,
              "max": 100
            }
          },
          "relationship": {
            "affinity": {
              "min": 20,
              "max": 100
            }
          },
          "location": {
            "id": "archivo-postal",
            "radius": 3
          }
        },
        "text": "{{npc.name}} ha abierto las ventanas del archivo. La caja sigue allí, pero ya no ocupa toda la mesa.\n\n—No ha llegado respuesta todavía. Eso antes me habría parecido una sentencia. Hoy solo significa que el correo tarda.\n\nDeja una silla a tu lado.\n\n—Cuéntame algo de tu día, {{user.name}}."
      },
      {
        "id": "ocupado",
        "priority": 5,
        "once": false,
        "entryPoint": true,
        "autoClose": false,
        "oncePerDay": false,
        "cooldownGroup": null,
        "choices": [],
        "next": null,
        "trigger": {
          "clock": {
            "hour": {
              "min": 9,
              "max": 17
            }
          },
          "location": {
            "id": "archivo-postal",
            "radius": 3
          }
        },
        "text": "{{npc.name}} coloca un peso sobre el papel recién encolado.\n\n—Si seguimos ahora, voy a estropear el lomo. Prefiero escucharte cuando pueda prestarte atención de verdad.\n\nVuelve a sus herramientas. Habrá otra conversación cuando ambos tengáis tiempo."
      },
      {
        "id": "fuera-del-archivo",
        "priority": 0,
        "once": false,
        "entryPoint": true,
        "autoClose": false,
        "oncePerDay": false,
        "cooldownGroup": null,
        "choices": [],
        "next": null,
        "trigger": {},
        "text": "{{npc.name}} lleva un cuaderno pequeño bajo el brazo.\n\n—Trabajo en el archivo de nueve a seis. Si me buscas después, suelo pasar por el patio antes de volver a casa.\n\nTe saluda con una inclinación de cabeza y sigue su camino."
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
        "id": "restaurando",
        "name": "Restaurando cartas en el archivo",
        "priority": 10,
        "trigger": {
          "clock": {
            "hour": {
              "min": 9,
              "max": 17
            }
          }
        },
        "userId": null,
        "route": [
          {
            "point": "taller",
            "waitTicks": 4
          },
          {
            "point": "patio",
            "waitTicks": 2
          }
        ],
        "loop": true,
        "objective": null
      },
      {
        "id": "necesita-aire",
        "name": "Necesita espacio para serenarse",
        "priority": 200,
        "trigger": {
          "stats": {
            "happiness": {
              "min": 0,
              "max": 34
            }
          }
        },
        "userId": null,
        "route": [
          {
            "point": "home",
            "waitTicks": 8
          }
        ],
        "loop": true,
        "objective": null
      },
      {
        "id": "pensando",
        "name": "Ordenando sus ideas en el patio",
        "priority": 20,
        "trigger": {
          "stats": {
            "resolve": {
              "min": 0,
              "max": 54
            }
          },
          "clock": {
            "hour": {
              "min": 18,
              "max": 21
            }
          }
        },
        "userId": null,
        "route": [
          {
            "point": "patio",
            "waitTicks": 5
          },
          {
            "point": "home",
            "waitTicks": 3
          }
        ],
        "loop": true,
        "objective": null
      },
      {
        "id": "buscando-testigo",
        "name": "Buscando a alguien de confianza",
        "priority": 80,
        "trigger": {
          "stats": {
            "resolve": {
              "min": 55,
              "max": 84
            }
          },
          "relationship": {
            "affinity": {
              "min": 20,
              "max": 100
            }
          },
          "clock": {
            "hour": {
              "min": 18,
              "max": 21
            }
          }
        },
        "userId": null,
        "route": [
          {
            "point": "patio",
            "waitTicks": 8
          }
        ],
        "loop": true,
        "objective": {
          "type": "user",
          "id": "$user"
        }
      },
      {
        "id": "en-paz",
        "name": "Regresando sin esconderse",
        "priority": 70,
        "trigger": {
          "stats": {
            "resolve": {
              "min": 85,
              "max": 100
            }
          },
          "clock": {
            "hour": {
              "min": 18,
              "max": 21
            }
          }
        },
        "userId": null,
        "route": [
          {
            "point": "patio",
            "waitTicks": 5
          },
          {
            "point": "home",
            "waitTicks": 3
          }
        ],
        "loop": true,
        "objective": null
      }
    ],
    "mapBindings": {
      "home": {
        "objectId": "archivo-postal",
        "radius": 8,
        "minRadius": 4
      },
      "taller": {
        "objectId": "archivo-postal",
        "radius": 2,
        "minRadius": 0
      },
      "patio": {
        "objectId": "archivo-postal",
        "radius": 3,
        "minRadius": 1
      }
    },
    "initialStats": {
      "happiness": 48,
      "resolve": 20
    },
    "initialAffinity": 0,
    "spawnPoint": "home"
  },
  "preparation": [
    {
      "type": "placeObject",
      "id": "archivo-postal",
      "name": "Archivo postal y patio",
      "kind": "archive",
      "position": "randomFloor"
    }
  ]
});
