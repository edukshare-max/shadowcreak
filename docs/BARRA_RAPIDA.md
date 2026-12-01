# Barra rápida, herramientas e inventario

Se amplía el juego existente. Los sistemas de mundo abierto y jefes del texto de contexto quedan fuera de este cambio: esta entrega implementa la petición de herramientas, armas, objetos, inventario y guardado.

## Uso

- **1–0** o **rueda del ratón**: seleccionar uno de diez accesos sin pausar ni soltar el movimiento.
- **J / clic**: usar el objeto seleccionado. La acción iniciada termina con su herramienta original aunque se seleccione otra durante el golpe.
- **I**: mochila, reserva personal, equipo, barra y forja original.
- Arrastrar, o pulsar origen y destino, mueve pilas. **Mayús** divide una pila. Pilas iguales se combinan hasta 999; objetos distintos intercambian posiciones.
- Doble clic equipa armaduras, accesorios o espíritus; herramientas y materiales se asignan al acceso seleccionado. También se puede pulsar el objeto y luego su destino en la barra.
- **Organizar / combinar** ordena y compacta el contenedor abierto. Mochila y reserva personal tienen 40 espacios cada una; los materiales de ambos están disponibles al fabricar.
- Pulsar una ranura de equipo vacía el casco, torso, piernas, accesorio o especial. Los objetos permanecen disponibles en la mochila.
- **B**: taller avanzado, lingotes y mejoras por material. La forja original sigue disponible dentro de I.
- **R**, **E**, **Q**, **F**, mapa y dash se conservan.

Orden inicial: espada, pico, hacha, antorcha, martillo, arco, báculo, elixir, azada, semillas. El arco se fabrica antes de usarlo; consume las flechas del inventario. El báculo consume una esencia por disparo. Un espacio sin existencias se muestra atenuado.

## Herramientas

Picos extraen bloques de las cavernas y nodos minerales de superficie. Hachas talan árboles y recogen madera; también pueden golpear enemigos. Espadas, lanzas y arcos conservan sus combates y mejoras. Báculos disparan proyectiles mágicos con daño y velocidad propios.

Las antorchas iniciales se pueden sostener para ampliar la luz en las cavernas o colocar con J. El taller fabrica tres por receta. El martillo gira construcciones; una empalizada girada pasa a ser una plataforma horizontal con colisión correspondiente. X desmonta y devuelve parte de los materiales; una antorcha colocada se recupera completa.

Pico, hacha, azada, espada, arco, martillo y báculo se mejoran con lingotes. Las fichas de inventario muestran velocidad, daño, alcance y potencia base; las especialidades del personaje, armaduras y combos modifican el resultado en combate. Las animaciones de herramienta tienen rotaciones diferentes, partículas, sonidos y luz propios.

## Datos y compatibilidad

`loadout-rules.js` contiene migración, cantidades, pilas, selección, propiedades y validación de movimientos. `equipment-ui.js` conecta la interfaz con las acciones reales. `item-icons.js` dibuja iconos pixel art con geometría de píxeles. Los recursos conservan sus cantidades originales en el jugador y `progress.inventory`; las celdas solo organizan esas cantidades, y la barra guarda referencias a objetos. Esto impide crear objetos al asignar accesos.

La clave de guardado sigue siendo `umbra.expedition.v3`. `progress.loadout` añade la disposición de mochila/reserva, diez accesos, selección y ranuras equipadas. Las partidas antiguas reciben valores iniciales sin perder sus recursos. Las acciones locales guardan automáticamente; cerrar la página conserva la última selección. En salas nuevas el servidor valida y guarda los cambios de equipo, consumos y usos de herramientas.

El servidor anuncia `features.loadout: 1`. Ante un servidor anterior el cliente conserva la barra de la sesión y mantiene las acciones heredadas compatibles; las herramientas que requieren el protocolo nuevo indican que necesitan actualizar el servidor, sin simular una acción que no se haya realizado. El cambio de cliente se publica en GitHub Pages. El código de servidor está en el mismo repositorio para el despliegue del servidor de salas.

## Comprobación

19 pruebas automatizadas cubren las reglas originales, migración, movimientos y conservación de cantidades, equipo, mejoras, antorchas y validación autoritativa por WebSocket.

Las pruebas reales de navegador comprueban los diez números y la rueda mientras el jugador se mueve, pico, hacha, luz de antorchas, martillo, magia, espada, división/almacenamiento, asignación de herramientas, retirada de armadura, recuperación tras recarga, selección durante un golpe, móvil y HTML autónomo. Se mantienen las comprobaciones existentes de cultivo, minas, progresión y dos jugadores con chat.
