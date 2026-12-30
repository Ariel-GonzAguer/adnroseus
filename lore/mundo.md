# Mundo y datos reales

## Escenario

Un laboratorio abandonado junto a chimeneas hidrotermales, en el fondo abisal. Paleta de
abisal: negro azulado para el vacío, rosa sanguis para la mutación y el daño, cian
bioluminiscente para la vida y las señales. Textura de líneas CRT, como un monitor viejo.

El fondo es un lugar habitable: en 1977 se descubrieron chimeneas a unos 2500 metros que
escupen fluidos de más de 400 °C, con ecosistemas enteros alimentados por quimiosíntesis y no
por luz.

## Estrés del océano

El HUD mide el deterioro del agua con dos cifras de la oleada en curso:

- **pH**: 8.1 en la oleada 1 y baja hasta 7.7 al saturar el medidor (oleada 10).
- **Anomalía térmica**: 0.0 °C en la oleada 1 y sube hasta +2.0 °C al saturar.

Las oleadas suben el estrés del océano y el estrés acelera la mutación de los organismos. Es
una metáfora medida con números reales: el pH del océano bajó de 8.2 a 8.1 desde 1850, un
aumento de acidez de alrededor del 30%.

## Bitácoras de campo

Son el único lugar donde el juego cita datos reales. Se recogen en el mapa, se guardan por
navegador y cada una lleva su fuente (todas https). Son seis:

| #   | Id              | Tema                                                           | Fuente                        |
| --- | --------------- | -------------------------------------------------------------- | ----------------------------- |
| 1   | `acidificacion` | Acidificación del océano                                       | NOAA PMEL                     |
| 2   | `arrecifes`     | Pérdida de corales                                             | IPCC SR15                     |
| 3   | `calor-oxigeno` | Calor absorbido y desoxigenación                               | IUCN                          |
| 4   | `vents`         | Chimeneas hidrotermales                                        | NOAA Ocean Exploration        |
| 5   | `adn-atcg`      | Las letras del ADN                                             | NHGRI                         |
| 6   | `avisos`        | Avisos tempranos a los gobiernos ignorados frente al beneficio | Science (Supran et al., 2022) |

El texto completo y las cifras viven en `src/content/climateLogs.ts`.

## Regla de tono

El clima es contexto, nunca villano ni culpa del jugador. Las bitácoras informan y citan; no
dan órdenes, no usan imperativos morales y no insinúan que disparar arregle el clima. La lista
negra de tono está en `src/content/climateCopy.test.ts`.
