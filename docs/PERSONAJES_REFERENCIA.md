# Personajes de referencia · 30 de noviembre de 2026

Se integraron los diseños adjuntos al juego UMBRA: Tomás (Granjero), Ren (Samurái), Iria (Leñadora) y Alba (Clériga). El Errante mantiene su renderizador original. El escenario previo sigue siendo el bosque de UMBRA.

## Recursos

- `assets/characters/reference-portraits.jpeg`: primera referencia original, sin modificar. Se muestra mediante recortes CSS en el selector.
- `assets/characters/reference-animations.jpeg`: segunda referencia original, sin modificar, conservada como guía.
- `assets/characters/character-atlas-v2.png`: atlas generado con la herramienta integrada image_gen, usando ambas referencias y fondo transparente real. 1774 × 887 píxeles, cuatro personajes, cuatro fotogramas por acción y ocho filas.
- `assets/characters/character-atlas-prompt.txt`: prompt exacto utilizado.

El objetivo del 95 % se interpretó como fidelidad visual a siluetas, caras, peinados, vestuario, armas y paletas; no es una medición objetiva ni una garantía de coincidencia píxel por píxel. Los retratos conservan el dibujo original y los fotogramas animados son una interpretación generada.

## Integración

`src/character-art.js` selecciona reposo, caminar, correr, saltar, caer/aterrizar, ataque, daño y habilidad especial. Los fotogramas de locomoción siguen la distancia recorrida; los de combate siguen el tiempo del ataque. Los límites y pivotes de cada fila están medidos sobre el atlas entregado. Las celdas que representan solamente un efecto especial se sustituyen por fotogramas del personaje para mantenerlo visible durante la habilidad. El mundo conserva sus efectos de combate.

El mismo renderizador sirve al jugador, la vista previa, los compañeros de sala y las estelas. Conserva orientación, sombras de esquiva, herramientas de minería, armas alternativas, placas de armadura y vestuario. Un fallo al cargar el atlas mantiene disponible el renderizador anterior.

El selector presenta los retratos originales y la vista animada. El color personalizado se aplica a zonas de tela con una caché limitada; COLOR ORIGINAL restaura la paleta de referencia. La interfaz se adapta a escritorio y móvil.

## Archivos ejecutables

`npm run build` prepara el sitio modular en `dist/`.

`npm run build:standalone` empaqueta módulos, datos, audio y gráficos en `dist/UMBRA_personajes.html`. Esa copia se puede abrir directamente con doble clic en un navegador moderno. La copia de entrega está también en la carpeta principal del proyecto.

La publicación web se realiza exclusivamente en GitHub Pages: https://edukshare-max.github.io/shadowcreak/. El flujo de GitHub Actions valida y publica los cambios enviados a `main`.

## Validación

- Validación de datos, sintaxis y compilación.
- 12 pruebas automatizadas de reglas, progresión y servidor.
- 14 comprobaciones de navegador: selección, movimiento, cultivo, habilidades, cavernas, minería, inventario, tala, compatibilidad de guardado, móvil y dos clientes multijugador con chat.
- Revisión de 32 combinaciones de personaje/acción sin recorte en los bordes del lienzo; atlas RGBA y esquina transparente.
- Apertura real del HTML autónomo mediante `file://`, selección de Samurái e inicio de partida sin errores de JavaScript.

Capturas e informes de revisión locales en `.umbra-qa/personajes-*` de la carpeta principal.
