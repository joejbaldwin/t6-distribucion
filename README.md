# T6 · Distribución y Arquitecturas Avanzadas: guía interactiva

Web estática (HTML + CSS + JS, sin backend ni build) para estudiar el Tema 6 de
Arquitectura de Datos (UC3M 2026/27). No guarda estado: cada visita empieza
de cero.

Web: https://joejbaldwin.github.io/t6-distribucion/

## Uso local
Abre `index.html` directamente, o sirve la carpeta:
`python -m http.server 8766` → http://localhost:8766

## Publicar
GitHub Pages despliega la rama `main` (raíz). Basta con hacer `git push`.

## Estructura
- `js/data.js`: mapa conceptual, tablas clave, conflictos entre fuentes y ejercicios oficiales con respuesta modelo
- `js/s1.js`, `js/s2.js`, `js/s3.js`: estaciones de cada sesión (contenido, simulaciones, chuleta, preguntas) y el bloque PR
- `js/practice.js`: chuleta, ejercicios, simulacro y flashcards
- `js/core.js` / `js/app.js`: utilidades, componentes y router
