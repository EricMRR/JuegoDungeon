// Datos de una plantilla. Editar aquí no cambia las reglas del motor.
globalThis.StoryCatalog.register({
  "kind": "default",
  "template": {
    "id": "guardian-del-umbral",
    "name": "Guardián del umbral",
    "story": [
      {
        "id": "presentacion",
        "priority": 10,
        "once": true,
        "entryPoint": true,
        "autoClose": false,
        "oncePerDay": false,
        "cooldownGroup": null,
        "choices": [],
        "next": null,
        "trigger": {
          "relationship": {
            "affinity": {
              "min": 0,
              "max": 9
            }
          }
        },
        "text": "Llevo años vigilando este umbral. La última vez que sonó la campana, mi hermano entró en la mazmorra y no volvió. Si vas a cruzar, aprende primero a escuchar sus pasos."
      },
      {
        "id": "confianza-inicial",
        "priority": 100,
        "once": false,
        "entryPoint": true,
        "autoClose": false,
        "oncePerDay": false,
        "cooldownGroup": null,
        "choices": [],
        "next": null,
        "trigger": {
          "stats": {
            "happiness": {
              "min": 20,
              "max": 22
            }
          },
          "relationship": {
            "affinity": {
              "min": 10,
              "max": 15
            }
          }
        },
        "text": "Empiezo a confiar en ti. Mi hermano marcaba las puertas con una espiral antes de entrar. Nunca se lo cuento a los desconocidos; quizá tú puedas reconocer su rastro."
      },
      {
        "id": "abatido",
        "priority": 50,
        "once": false,
        "entryPoint": true,
        "autoClose": false,
        "oncePerDay": false,
        "cooldownGroup": null,
        "choices": [],
        "next": null,
        "trigger": {
          "stats": {
            "happiness": {
              "min": 0,
              "max": 19
            }
          }
        },
        "text": "Hoy no consigo recordar su voz. Dame un momento; no quiero que mi miedo decida por ti."
      },
      {
        "id": "confianza-firme",
        "priority": 20,
        "once": false,
        "entryPoint": true,
        "autoClose": false,
        "oncePerDay": false,
        "cooldownGroup": null,
        "choices": [],
        "next": null,
        "trigger": {
          "relationship": {
            "affinity": {
              "min": 16,
              "max": 100
            }
          }
        },
        "text": "Ya no te veo como a un visitante. Si encuentras la espiral, vuelve y cuéntamelo. Seguiré aquí, pero esta espera pesa menos cuando sé que alguien recuerda su nombre."
      },
      {
        "id": "reserva",
        "priority": 0,
        "once": false,
        "entryPoint": true,
        "autoClose": false,
        "oncePerDay": false,
        "cooldownGroup": null,
        "choices": [],
        "next": null,
        "trigger": {},
        "text": "Todavía vigilo el umbral. Hay cosas que solo puedo contar cuando conozco mejor a quien escucha."
      }
    ],
    "states": [
      {
        "id": "patrullando",
        "name": "Patrullando el umbral",
        "priority": 0,
        "trigger": {},
        "userId": null,
        "route": [
          {
            "point": "patrol",
            "waitTicks": 3
          },
          {
            "point": "home",
            "waitTicks": 2
          }
        ],
        "loop": true,
        "objective": null
      },
      {
        "id": "descansando",
        "name": "Descansando en casa",
        "priority": 100,
        "trigger": {
          "stats": {
            "happiness": {
              "min": 0,
              "max": 19
            }
          }
        },
        "userId": null,
        "route": [
          {
            "point": "home",
            "waitTicks": 5
          }
        ],
        "loop": true,
        "objective": null
      },
      {
        "id": "amistoso",
        "name": "Esperando a alguien de confianza",
        "priority": 50,
        "trigger": {
          "stats": {
            "happiness": {
              "min": 20,
              "max": 100
            }
          },
          "relationship": {
            "affinity": {
              "min": 10,
              "max": 100
            }
          }
        },
        "userId": null,
        "route": [
          {
            "point": "home",
            "waitTicks": 2
          }
        ],
        "loop": true,
        "objective": {
          "type": "user",
          "id": "$user"
        }
      }
    ],
    "mapBindings": {},
    "initialStats": {
      "happiness": 20
    },
    "initialAffinity": 0,
    "spawnPoint": null
  }
});
