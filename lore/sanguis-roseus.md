# Sanguis roseus

Nombre de trabajo: "sangre rosada". Organismo colonial que aparece junto a las chimeneas
hidrotermales y se vuelve el enemigo del juego.

## Genoma

- Tiene un genoma de **15 bases** escritas con las cuatro letras del ADN: **A** (adenina),
  **T** (timina), **C** (citosina) y **G** (guanina). Se emparejan A con T y C con G.
- Cada base pesa en un stat distinto, de forma determinista: el mismo genoma da siempre los
  mismos stats.

| Base                 | Stat      | Efecto                            | Rango    |
| -------------------- | --------- | --------------------------------- | -------- |
| C + G (contenido GC) | Vida      | Resiliencia: aguanta más disparos | 60 - 120 |
| T (timina)           | Daño      | Agresividad: pega más fuerte      | 8 - 25   |
| A (adenina)          | Velocidad | Agilidad: se mueve más rápido     | 70 - 120 |

Fórmulas exactas en `src/logic/stats.ts`:

```
vida     = 60 + (C + G) / 15 * 60
daño     = 8  + T / 15 * 17
velocidad = 70 + A / 15 * 50
```

## Mutación

- Cada disparo que un ejemplar recibe y sobrevive cambia **una** base de su genoma por otra
  distinta y recalcula sus stats. El ADN es la barra de vida del enemigo: mutar es sobrevivir.
- El estrés del océano suma mutaciones extra al inicio de cada oleada a partir de la oleada 3,
  con tope explícito. La tasa de mutación depende de la oleada, no del azar.

## Comportamiento

- Vive en colonia y aparece en oleadas que recorren el mapa del laboratorio abandonado.
- Las chimeneas y el arrecife son su hábitat: el jugador defiende ese mismo terreno.
- En el mapa se encuentran bitácoras de campo que explican su biología y el contexto real del
  océano (ver [Mundo y datos reales](./mundo.md)).

## Por qué se extermina

Es una colonia que se adapta: tolera el oxígeno, sobrevive fuera del agua y puede alcanzar la
costa. El objetivo es contenerla en el fondo. El juego no pide juzgarla, solo frenarla antes de
que mute una vez más.
