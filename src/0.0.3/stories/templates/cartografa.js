// Datos de una plantilla. Editar aquí no cambia las reglas del motor.
globalThis.StoryCatalog.register({
  "kind": "default",
  "template": {
    "id": "cartografa",
    "name": "Cartógrafa errante",
    "story": [
      {
        "id": "presentacion",
        "priority": 0,
        "once": false,
        "entryPoint": true,
        "autoClose": false,
        "oncePerDay": false,
        "cooldownGroup": null,
        "choices": [],
        "next": null,
        "trigger": {},
        "text": "Dibujo este laberinto para que nadie vuelva a perderse. Mis mapas empiezan en el lugar al que siempre puedo regresar."
      },
      {
        "id": "confianza",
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
        "text": "Confío en ti para comprobar mis rutas. Cuando termine el siguiente croquis, te esperaré en nuestro punto de encuentro."
      }
    ],
    "states": [
      {
        "id": "explorando",
        "name": "Explorando el mapa",
        "priority": 0,
        "trigger": {},
        "userId": null,
        "route": [
          {
            "point": "patrol",
            "waitTicks": 1
          },
          {
            "point": "home",
            "waitTicks": 1
          }
        ],
        "loop": true,
        "objective": null
      },
      {
        "id": "dibujando",
        "name": "Dibujando en casa",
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
            "waitTicks": 6
          }
        ],
        "loop": true,
        "objective": null
      },
      {
        "id": "compartiendo",
        "name": "Esperando a su compañero",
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
              "min": 16,
              "max": 100
            }
          }
        },
        "userId": null,
        "route": [
          {
            "point": "home",
            "waitTicks": 1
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
