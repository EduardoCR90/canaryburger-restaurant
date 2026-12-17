# CanaryBurger

Instancia Astro aprovisionada desde `restaurant-editorial` 0.4.2. El contenido se lee de Sanity y el código compartido se actualiza mediante releases verificadas.

`npm ci && npm run verify && npm run check && npm test && npm run build && npm run check:build`

## Piloto de Carta

La instancia aplica el selector móvil al itinerario de Carta estándar. El HTML
contiene todas las categorías y los platos de la misma instantánea de Sanity.
El selector de Astro mejora los enlaces de fragmento con JavaScript. Al abrir
Carta sin fragmento muestra las categorías. Las vistas de categoría y Carta
completa se pueden enlazar, compartir y recorrer con el historial. Los
fragmentos de las categorías actuales se asignan por su ID publicado, igual en
ES y EN, y se conservan los enlaces anteriores `#categoria-ID`. Las categorías
nuevas incluyen el ID en su fragmento para resolver colisiones y renombrados.

La miniatura de una categoría reutiliza la foto de uno de sus platos visibles.
La Carta con una composición editorial personalizada usa el renderizador
de la instancia que ya admite esos bloques.

El rollback consiste en revertir la PR del piloto en `main`. El workflow
habitual reconstruye Pages con la misma configuración y contenido de Sanity.
