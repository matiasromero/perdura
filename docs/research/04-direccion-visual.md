# Dirección visual: tres propuestas

Fecha: 2026-12-16. Documento de planificación para el PRD. No hay código.

**Recomendación: Dirección C, "La línea".** El azul oscuro deja de ser un color de marca y pasa a significar una sola cosa: lo que queda guardado.

| | A. Texto paralelo | B. Horario gráfico | C. La línea |
|---|---|---|---|
| Verdad que enseña | Replay: el código se vuelve a leer contra el historial | Tiempo: esperas, caídas y reintentos tienen duración | Recuperación: qué muere con el proceso y qué no |
| Elemento distintivo | Código e historial enfrentados, renglón con renglón | Diagrama de tiempo a escala, de borde a borde | Corte horizontal: claro arriba, azul oscuro abajo |
| Fondo / azul | `#F9FBFE` / `#082C67` | `#E3F5FA` / `#093564` | `#F5FAFD` / `#04295C` |
| Tipografías | Literata, Intel One Mono | Sofia Sans, Sofia Sans Condensed, Red Hat Mono | Schibsted Grotesk, Atkinson Hyperlegible Next y Mono |
| Cómo dibuja el camino | Programa y registro enfrentados | Línea de servicio con tramos | Lo hecho se vuelve azul: quedó guardado |
| Costo de construir | Bajo | Alto | Medio |
| Riesgo principal | Parecer documentación de API | Difícil en móvil | Que la franja azul parezca un footer |

### Decisiones del dueño incorporadas

Son fijas para las tres direcciones:

1. **Español e inglés desde el lanzamiento.** Ver sección 2.1.
2. **Ejemplos solo en TypeScript.** Los bloques de código no llevan pestañas de lenguaje ni selector de SDK.
3. **Público: desarrolladores backend que no conocen Temporal.** La explicación en palabras comunes va primero y el nombre oficial del evento, después.
4. **Camino completo visible, con 8 a 12 lecciones terminadas y el resto por venir.** Cada dirección muestra cómo lo dibuja.

---

## 1. De qué nos alejamos

### Lo observado (16 de diciembre de 2026)

- **temporal.io:** fondo casi negro (`#141414`), grilla en perspectiva con estrellas, degradados violeta, verde y marrón, titular fino y centrado en Aeonik, botón con degradado violeta a índigo, fila de logos de clientes.
- **Marca Temporal:** índigo "UV" `#444CE7`, Space Black `#141414`, Off White `#F8FAFC`. Su [guía de marca](https://temporal.io/brand) pide Space Black y no fondos claros para el logo.
- **learn.temporal.io y docs.temporal.io:** plantilla tipo Docusaurus, con fondo oscuro, barra lateral con árbol, migas de pan, banner con degradado, Poppins en los títulos de Learn y enlaces anterior/siguiente.

No se revisó en detalle la interfaz web del producto (Temporal UI). Hay que mirarla antes de diseñar el historial, para no imitarla.

### Reglas de distancia

1. Sin logo, logomarca de cuatro puntas ni derivados. "Temporal" aparece solo como texto.
2. Sin índigo ni violeta como color de interfaz. Los azules propuestos están en matiz OKLCH 250 a 262; el UV de Temporal está cerca de 274 y es mucho más claro.
3. Sin Aeonik ni Poppins.
4. Aviso visible en el pie: "Proyecto independiente. No está afiliado a Temporal Technologies ni cuenta con su respaldo."
5. El nombre del sitio no debería hacerlo pasar por oficial. "Learn Temporal" ya es el nombre de su sitio educativo: **conviene elegir otro nombre público**, aunque el repositorio se llame `learn-temporal`.

### La plantilla típica que también evitamos

Titular centrado, dos botones, grilla de tres tarjetas con icono, terminal oscura con tres puntos de colores, barra lateral de 280 px, índice a la derecha y anterior/siguiente al final.

---

## 2. Verdades técnicas que el diseño debe respetar

Valen para las tres direcciones. Un diagrama bonito que las contradiga enseña mal.

1. **Un reintento no es un evento del historial.** `ActivityTaskStarted` se escribe recién cuando la Activity cierra, y refleja el último intento. Mientras tanto, los intentos se ven como Activity pendiente (Describe API). Por eso "reintentando" se dibuja siempre como **pendiente**, nunca como una fila escrita. Fuentes: [eventos](https://docs.temporal.io/references/events), [políticas de reintento](https://docs.temporal.io/encyclopedia/retry-policies).
2. **El replay vuelve a ejecutar el código del Workflow desde el principio** y toma del historial los resultados ya registrados. No "salta" a la línea donde estaba.
3. **Solo está a salvo lo que llegó a registrarse.** Si el worker muere después de cobrar y antes de informar el resultado, la Activity puede ejecutarse otra vez. La interfaz nunca debe prometer "el cobro no se repite" sin hablar de idempotencia.
4. **Los nombres de eventos van en inglés y exactos**; la explicación va en español al lado.

Secuencia canónica para todos los ejemplos (una Activity y un timer):

```
 1 WorkflowExecutionStarted     7 ActivityTaskCompleted
 2 WorkflowTaskScheduled        8 WorkflowTaskScheduled
 3 WorkflowTaskStarted          9 WorkflowTaskStarted
 4 WorkflowTaskCompleted       10 WorkflowTaskCompleted
 5 ActivityTaskScheduled       11 TimerStarted
 6 ActivityTaskStarted         12 TimerFired
```

### Vocabulario de estados, común a las tres

Cada estado lleva **forma, texto y trazo**; el color es la cuarta señal. Los iconos son SVG propios, de 16 px con trazo de 1,75 px. No van emoji ni caracteres Unicode.

| Estado | Icono | Trazo de la fila | Texto visible |
|---|---|---|---|
| Programado | Círculo vacío | Continuo fino | "Programado" |
| Iniciado | Círculo con mitad izquierda llena | Continuo fino | "Iniciado" |
| Completado | Círculo lleno con tilde calada | Continuo fino | "Completado" |
| Fallido | Octógono lleno con cruz calada | Continuo grueso | "Falló" y el motivo |
| Vencido | Círculo con agujas y corte abajo | Continuo grueso | "Venció" y qué timeout |
| Reintentando | Flecha circular abierta | **Discontinuo** (pendiente) | "Intento 3, próximo en 4 s" |

Los estados se muestran como icono más texto sobre la superficie, sin píldoras de color.

### Estados del camino, comunes a las tres

El camino usa un vocabulario propio, distinto del de los eventos. Cada estado cambia en **texto, contorno y comportamiento**, además del color.

| Estado | Texto visible | Forma | Comportamiento |
|---|---|---|---|
| Hecha | "Hecha" y la fecha | Círculo lleno con tilde | Enlace, se puede repasar |
| Actual | "Seguir acá" / "Continue here" | Marcador propio de cada dirección | Enlace principal, `aria-current="step"` |
| Disponible | Duración estimada | Círculo vacío, borde continuo | Enlace subrayado |
| Próximamente | "Próximamente" / "Coming soon" | Contorno **discontinuo**, sin círculo | **Texto, no enlace**; no recibe foco |

- Las lecciones por venir usan el color de texto secundario, no transparencia. Así conservan al menos 6,6:1 en las tres paletas.
- Cada una muestra título y la pregunta que va a responder, para que el camino completo tenga valor desde el primer día. Sin candados: no están bloqueadas, todavía no existen.
- Cada módulo dice cuántas lecciones tiene listas ("2 de 4 disponibles"). No se promete fecha si no existe.
- "Disponible" no depende de haber terminado la anterior. El orden es una sugerencia.
- En la primera visita no hay lección "actual": la primera disponible lleva "Empezar acá" / "Start here".

### Cómo se midió el contraste

Ratios WCAG 2.x calculados desde los hex redondeados a 8 bits, truncados a dos decimales. Mínimos: 4,5:1 para texto y 3:1 para texto grande, iconos y bordes de controles. Todos los OKLCH listados caben en sRGB. Los hex son los valores de referencia.

Se simularon deuteranopía y protanopía. En las paletas claras, **fallido y reintentando quedan casi iguales con protanopía** (distancia OKLab entre 0,021 y 0,024). Es el motivo concreto por el que icono, texto y trazo son obligatorios.

### 2.1 Dos idiomas

**Selector.** En la cabecera, a la derecha: `ES / EN`, dos enlaces de texto con nombre accesible completo ("Español", "English") y el idioma activo en peso 600, subrayado y con `aria-current="true"`. Sin banderas ni menú desplegable. Lleva a la misma lección en el otro idioma, en el mismo punto, y conserva el progreso, que se guarda por lección y no por idioma.

**En móvil** el selector queda visible en la cabecera; "Camino", "Ejemplos" y "Versiones" pasan al menú.

**Reglas de composición**

- Se diseña con el texto en español y se comprueba en inglés. Botones, pestañas y celdas crecen con el contenido; ningún ancho fijo depende de una palabra.
- Títulos con `text-wrap: balance`. Se admiten hasta 2 líneas en escritorio y 4 en móvil.
- Atributo `lang` correcto en cada página, con `hyphens: auto` solo en el cuerpo y en títulos por debajo de 360 px.
- Los nombres de eventos largos se cortan entre palabras con `<wbr>`. `SignalExternalWorkflowExecutionInitiated` mide 379 px a 15 px y no entra en los 342 px útiles de un móvil de 390 px.
- El código es idéntico en ambos idiomas, identificadores incluidos. Solo se traducen los comentarios. En estos esquemas los identificadores están en español para que se lean rápido; **hay que decidir uno para el sitio, y se recomienda inglés**.

**Titulares medidos** con la fuente real, en líneas. Cada celda es español / inglés.

| Dirección | Titular en inglés | Columna de 760 px | 342 px (móvil de 390) | 272 px (móvil de 320) |
|---|---|---|---|---|
| A, 56 y 38 px | "The code is read twice. The work is done once." | 2 / 2 | 3 / 3 | 4 / 4 |
| B, 64 y 42 px | "A program that waits thirty days and never loses its place." | 3 / 3 | 3 / 4 | 5 / 4 |
| C, 64 y 40 px | "The process dies. The work goes on." | 2 / 2 | 3 / 3 | 3 / 3 |

El largo no siempre favorece al inglés, así que hay que medir los dos. En C conviene que cada oración ocupe una línea: por eso su titular baja a 38 px en móvil y a 30 px por debajo de 360 px.

---

## 3. Dirección A: Texto paralelo

### Idea

Un Workflow se recupera porque su código se vuelve a leer contra un historial que no cambia. El sitio se compone como una edición bilingüe: código a la izquierda, historial a la derecha, y cada renglón enfrentado con el evento que le corresponde.

### Paleta

| Rol | OKLCH | Hex | sobre fondo | sobre columna | sobre código |
|---|---|---|---|---|---|
| Fondo | `0.988 0.004 250` | `#F9FBFE` | | | |
| Columna del historial | `0.962 0.014 245` | `#EBF4FC` | | | |
| Superficie de código | `0.975 0.008 250` | `#F3F7FC` | | | |
| Texto | `0.25 0.055 262` | `#13213C` | 15.45 | 14.40 | 14.89 |
| Azul oscuro | `0.31 0.11 260` | `#082C67` | 12.93 | 12.05 | 12.46 |
| Texto secundario | `0.45 0.045 258` | `#46566E` | 7.19 | 6.70 | 6.93 |
| Enlace | `0.42 0.15 258` | `#06489C` | 8.38 | 7.81 | 8.08 |
| Rojo de corrección (acento) | `0.5 0.185 28` | `#B51F1C` | 6.37 | 5.94 | 6.14 |
| Borde de control | `0.6 0.05 255` | `#6C829E` | 3.80 | 3.54 | 3.66 |
| Filete decorativo | `0.87 0.02 250` | `#CBD6E1` | 1.42 | 1.32 | 1.37 |
| Programado | `0.46 0.045 250` | `#455A71` | 6.85 | 6.39 | 6.60 |
| Iniciado | `0.44 0.14 256` | `#0E509D` | 7.63 | 7.11 | 7.35 |
| Completado | `0.43 0.085 165` | `#0E5E44` | 7.49 | 6.98 | 7.22 |
| Fallido | `0.53 0.195 28` | `#C32420` | 5.63 | 5.25 | 5.43 |
| Vencido | `0.38 0.13 345` | `#6F1C52` | 10.31 | 9.61 | 9.94 |
| Reintentando | `0.43 0.085 72` | `#6C470E` | 7.95 | 7.41 | 7.66 |

Botón: blanco sobre azul 13.40; en hover, blanco sobre enlace 8.69. El filete no llega a 3:1, así que solo separa visualmente y nunca delimita un control.

### Tipografía

- **Lectura y títulos: Literata** (OFL 1.1, variable con eje óptico de 7 a 72 y pesos de 200 a 900). Nació para libros electrónicos. No es la elección por defecto porque casi todo sitio técnico usa una sans geométrica; aquí la serif sostiene la idea de edición enfrentada. Va sobre blanco frío, nunca crema.
- **Código: Intel One Mono** (OFL 1.1, de 300 a 700). Diseñada para legibilidad en desarrolladores con baja visión, con llaves y paréntesis muy distintos.
- **Escala:** 14 / 16 / 18 / 22 / 28 / 38 / 56 px. Cuerpo 18/30 px, medida 66ch. Código 15/25 px. H1 56/58 px, peso 600, tracking -0.02em.

### Diseño y elemento distintivo

- **Cotejo:** dos columnas con filas compartidas. Al enfocar una línea de código se resalta su evento, y al revés. Las líneas que no producen evento dejan el renglón derecho vacío; ese vacío también enseña.
- **Diagramas:** tipográficos, con filetes de 1 px y etiquetas en Literata. Sin cajas con sombra.
- **Código:** texto, azul en peso 600 para palabras clave, enlace para cadenas, secundario para comentarios.
- **Historial:** tabla con ID alineado a la derecha y numerales tabulares.
- **No determinismo:** la línea que no coincide se tacha en rojo y al lado aparece el evento esperado.
- **Móvil:** las columnas se intercalan; cada evento aparece debajo de su línea, con sangría.

### Movimiento

En el replay, una marca baja por ambas columnas a la vez, 120 ms por renglón y con control paso a paso. Con movimiento reducido, la marca cambia de renglón sin transición y solo avanza con los botones.

### Inicio, primera pantalla

```
+----------------------------------------------------------------------------+
| Nombre del sitio      Camino   Ejemplos   Versiones    [ Buscar ]  ES / EN |
+----------------------------------------------------------------------------+
|                                                                            |
|  El código se lee dos veces.                                               |
|  El trabajo se hace una.                                                   |
|                                                                            |
|  Temporal desde cero hasta producción, con el         [ Empezar ]          |
|  código y su historial siempre enfrentados.                                |
|                                                                            |
|  CÓDIGO DEL WORKFLOW                 | HISTORIAL                           |
|  ----------------------------------- | ----------------------------------- |
|  export async function pedido(p) {   |  1  WorkflowExecutionStarted        |
|  > const r = await cobrar(p.id)      |  5  ActivityTaskScheduled           |
|                                      |  7  ActivityTaskCompleted      (ok) |
|    await sleep('30 days')            | 11  TimerStarted                    |
|                                      | 12  TimerFired                 (ok) |
|    await enviarEncuesta(p.email)     |                                     |
|  ----------------------------------- | ----------------------------------- |
|  [ Releer desde el principio ]   [ Paso a paso ]                           |
+----------------------------------------------------------------------------+
```

La frase "se hace una" exige una nota de idempotencia al lado del ejemplo (verdad técnica 3).

### Lección

```
+----------------------------------------------------------------------------+
| Nombre     Módulo 2: Replay      Lección 3 de 6        [ Buscar ]  ES / EN |
+----------------------------------------------------------------------------+
|      Por qué el código del Workflow debe ser determinista                  |
|                                                                            |
|      Prosa a 66ch, centrada en la página, 18/30 px ...                     |
|                                                                            |
|  código                              | historial                           |
|  ----------------------------------- | ----------------------------------- |
|    if (Math.random() > 0.5)          |                                     |
|  x   await avisar()                  |  5  ActivityTaskScheduled  (cobrar) |
|      ^ el código pide "avisar"       |     ^ el historial dice "cobrar"    |
|  ----------------------------------- | ----------------------------------- |
|      La prosa sigue ...                                                    |
+----------------------------------------------------------------------------+
```

### El camino

Es un índice enfrentado: a la izquierda el programa, a la derecha el registro de quien lee. Lo no hecho deja el renglón derecho vacío, igual que una línea de código sin evento.

```
+----------------------------------------------------------------------------+
|  PROGRAMA                                 | TU REGISTRO                    |
|  ---------------------------------------- | ------------------------------ |
|  Por qué existe la ejecución durable      | (ok) Hecha, 12 de diciembre    |
|  Primer Workflow en TypeScript            | (ok) Hecha, 14 de diciembre    |
|  > Activities y efectos externos          | Seguir acá                     |
|  Leer un historial                        | ( )  Disponible, 15 min        |
|  - - - - - - - - - - - - - - - - - - - -  |                                |
|  Versionar Workflows en producción        | Próximamente                   |
+----------------------------------------------------------------------------+
```

La actual lleva la marca de lectura al margen y el título en azul, peso 600 (12.93). Las por venir van en texto secundario (7.19) tras un filete discontinuo. En móvil el registro pasa debajo de cada título.

### Riesgos

- Se parece a la documentación de API a dos columnas si las columnas no están realmente alineadas por renglón.
- Una serif con aire editorial puede leerse como blog. Si el fondo se vuelve crema, la dirección se pierde.
- Explica muy bien el replay y peor la arquitectura y la telemetría.

---

## 4. Dirección B: Horario gráfico

### Idea

En ejecución durable, esperar treinta días y caerse cinco segundos son hechos de la misma línea de tiempo. El sitio adopta el horario gráfico ferroviario: el tiempo corre hacia la derecha a escala, cada participante es una línea horizontal y la ejecución es un trazo continuo que las cruza.

### Paleta

| Rol | OKLCH | Hex | sobre fondo | sobre lámina | sobre franja |
|---|---|---|---|---|---|
| Fondo | `0.958 0.02 215` | `#E3F5FA` | | | |
| Lámina (prosa y código) | `0.99 0.005 215` | `#F8FDFE` | | | |
| Franja alterna | `0.925 0.032 218` | `#D0ECF5` | | | |
| Texto | `0.24 0.06 250` | `#04203A` | 14.69 | 16.08 | 13.35 |
| Azul oscuro | `0.33 0.095 254` | `#093564` | 10.97 | 12.00 | 9.97 |
| Texto secundario | `0.42 0.05 245` | `#355067` | 7.49 | 8.20 | 6.81 |
| Enlace | `0.41 0.12 252` | `#044B89` | 7.88 | 8.62 | 7.16 |
| Amarillo "ahora" (acento) | `0.86 0.17 92` | `#F9CC21` | 1.36 | 1.49 | 1.24 |
| Borde de control | `0.56 0.06 240` | `#537994` | 4.12 | 4.51 | 3.75 |
| Grilla de minutos | `0.86 0.035 220` | `#B9D7E1` | 1.34 | 1.47 | 1.22 |
| Programado | `0.44 0.04 240` | `#3E5667` | 6.84 | 7.49 | 6.22 |
| Iniciado | `0.43 0.12 252` | `#0E518F` | 7.21 | 7.89 | 6.55 |
| Completado | `0.41 0.085 155` | `#1A5835` | 7.50 | 8.21 | 6.82 |
| Fallido | `0.52 0.19 29` | `#BE241B` | 5.41 | 5.92 | 4.91 |
| Vencido | `0.37 0.12 340` | `#661F53` | 9.91 | 10.85 | 9.01 |
| Reintentando | `0.42 0.08 76` | `#664610` | 7.64 | 8.36 | 6.94 |

Botón: blanco sobre azul 12.31; en hover, blanco sobre enlace 8.85. **El amarillo no contrasta con los fondos claros.** Solo se usa como relleno, con texto encima (10.75) y borde azul (8.02).

### Tipografía

- **Lectura y títulos: Sofia Sans** (OFL 1.1, variable de 1 a 1000). **Horas y rótulos: Sofia Sans Condensed**, de la misma familia. Es una sans de aire señalético, poco vista en sitios técnicos, y su versión condensada permite rotular un diagrama denso sin achicar el cuerpo.
- **Código: Red Hat Mono** (OFL 1.1, de 300 a 700).
- **Escala:** 15 / 17 / 19 / 23 / 30 / 42 / 64 px. Sofia Sans rinde pequeña, por eso el cuerpo es 19/30 px, a 68ch. Código 15/25 px. H1 64/64 px, peso 800, tracking -0.02em.

### Diseño y elemento distintivo

- **El gráfico** ocupa todo el ancho. Filas fijas: Cliente, Servicio, Worker A, Worker B, Activity. El trazo de ejecución mide 3 px, en azul oscuro.
- **Escala honesta:** una espera larga se muestra con un corte de eje rotulado ("30 días"), nunca comprimida en silencio.
- **Caída:** el trazo del worker termina en un tope; el del servicio sigue. El hueco mide lo que duró la caída.
- **Reintentos:** marcas pendientes sobre la fila de Activity, con separación real de 1, 2, 4 y 8 s, los valores por defecto (coeficiente 2.0).
- **Código:** en láminas claras, sin barra de ventana. **Historial:** tabla de horario, con hora, evento y participante.
- **Móvil:** el eje gira y el tiempo corre hacia abajo. Es otro componente, no una versión escalada.

### Movimiento

El cursor "ahora" avanza y deja el trazo detrás; se puede arrastrar para volver en el tiempo. Con movimiento reducido, el diagrama aparece completo y el cursor salta de evento en evento con botones.

### Inicio, primera pantalla

```
+----------------------------------------------------------------------------+
| Nombre del sitio      Camino   Ejemplos   Versiones    [ Buscar ]  ES / EN |
|                                                                            |
|  Un programa que espera treinta días                  [ Empezar ]          |
|  y no pierde el hilo.                                                      |
|                                                                            |
|            14:03       14:04       14:05    //   +30 días                  |
|  Cliente   o--.          |           |      //      |                      |
|  Servicio  |   \__________________________//________________________       |
|  Worker A  |      \___/ X cae         |    //      |                       |
|  Worker B  |             |      .__    |    //      | .____                |
|  Activity  |       .--.  |     /   \__ |    //      |/     \__ ok          |
|            |             |           |    //      |                        |
|                                 ^ ahora                                    |
|  [ Reproducir ]   [ Evento anterior ]   [ Evento siguiente ]               |
+----------------------------------------------------------------------------+
```

### Lección

```
+----------------------------------------------------------------------------+
| Nombre     Módulo 3: Timeouts y reintentos     Lección 2 de 5      ES / EN |
+----------------------------------------------------------------------------+
|  Cuánto espera un reintento                                                |
|  Prosa a 68ch sobre lámina clara, alineada a la izquierda ...              |
|                                                                            |
|  0 s      1         3                 7                              15    |
|  |--------|---------|-----------------|------------------------------|     |
|  int. 1   int. 2    int. 3            int. 4                    int. 5     |
|  falló    falló     falló             falló                         ok     |
|                                                                            |
|  initialInterval  [ 1 s ]     backoffCoefficient  [ 2.0 ]                  |
+----------------------------------------------------------------------------+
```

El esquema supone que cada intento falla al instante; el componente real suma la duración de cada uno.

### El camino

Es una línea de servicio horizontal, con un tramo por módulo. El largo de cada tramo es la duración estimada; los módulos por venir usan un tramo discontinuo de largo fijo, porque todavía no hay duración que mostrar.

```
+----------------------------------------------------------------------------+
|              Fundamentos           Replay              Producción          |
|                                                                            |
|  (ok)======(ok)======[>]----------( )----------( ) - - - - + - - - - - +   |
|  Por qué   Primer    Activities   Leer un      Determi-    Versionado      |
|  existe    Workflow  y efectos    historial    nismo                       |
|  Hecha     Hecha     Seguir acá   15 min       20 min      Próximamente    |
+----------------------------------------------------------------------------+
```

Trazo lleno de 3 px para lo hecho, de 1 px para lo disponible y discontinuo para lo que viene. La actual es una bandera amarilla con borde azul (8.02) y texto oscuro (10.75). Con 20 o más lecciones no entra en pantalla: cada módulo necesita su fila. En móvil la línea es vertical.

### Riesgos

- Es la más cara: cada diagrama necesita datos, escala y versión móvil propia.
- Un principiante debe aprender a leer el gráfico antes de aprender Temporal.
- Si la escala deja de ser real, queda un diagrama de Gantt decorativo. Con trazos curvos y nodos de colores, queda un mapa de metro genérico.

---

## 5. Dirección C: La línea (recomendada)

### Idea

Cuando un worker muere se pierde su memoria, pero no lo que el servicio ya guardó. Una línea horizontal divide cada pantalla: arriba, en claro, lo que puede morir; abajo, en azul oscuro, lo que queda.

**Regla de color del sitio:** el azul oscuro como superficie significa "persistido", y nada más. No se usa para banners, encabezados, pie de página ni secciones de relleno.

### Paleta, sobre la línea (claro)

| Rol | OKLCH | Hex | sobre fondo | sobre blanco | sobre tinte |
|---|---|---|---|---|---|
| Fondo de página | `0.982 0.006 235` | `#F5FAFD` | | | |
| Blanco (worker y código) | `1 0 0` | `#FFFFFF` | | | |
| Tinte (selección, hover) | `0.945 0.022 240` | `#E0EFFA` | | | |
| Texto | `0.23 0.06 258` | `#091C38` | 16.17 | 17.00 | 14.49 |
| Azul oscuro | `0.29 0.1 258` | `#04295C` | 13.52 | 14.21 | 12.11 |
| Texto secundario | `0.44 0.05 252` | `#3E546E` | 7.40 | 7.78 | 6.63 |
| Enlace | `0.43 0.145 257` | `#094D9D` | 7.80 | 8.20 | 6.99 |
| Ámbar, cursor de ejecución | `0.86 0.145 86` | `#FBC952` | 1.47 | 1.54 | 1.31 |
| Borde de control | `0.58 0.06 250` | `#5F7D9D` | 4.07 | 4.27 | 3.64 |
| Filete decorativo | `0.88 0.022 245` | `#CCD9E5` | 1.36 | 1.43 | 1.22 |
| Programado | `0.45 0.04 248` | `#44586B` | 6.99 | 7.35 | 6.27 |
| Iniciado | `0.43 0.14 255` | `#024E9A` | 7.80 | 8.20 | 6.99 |
| Completado | `0.43 0.09 160` | `#115E3E` | 7.41 | 7.79 | 6.64 |
| Fallido | `0.53 0.2 27` | `#C51E21` | 5.57 | 5.86 | 4.99 |
| Vencido | `0.38 0.13 345` | `#6F1C52` | 10.17 | 10.69 | 9.11 |
| Reintentando | `0.43 0.085 72` | `#6C470E` | 7.84 | 8.25 | 7.03 |

### Paleta, bajo la línea (azul oscuro)

| Rol | OKLCH | Hex | sobre azul | sobre fila activa |
|---|---|---|---|---|
| Superficie persistida | `0.29 0.1 258` | `#04295C` | | |
| Fila activa o hover | `0.35 0.095 257` | `#163A6B` | | |
| Texto | `0.975 0.01 240` | `#F1F8FD` | 13.26 | 10.57 |
| Texto secundario | `0.84 0.045 245` | `#B3CEE7` | 8.73 | 6.96 |
| Enlace | `0.86 0.085 230` | `#96DCFE` | 9.45 | 7.54 |
| Ámbar, cursor y foco | `0.86 0.145 86` | `#FBC952` | 9.19 | 7.33 |
| Borde de control | `0.66 0.075 250` | `#6F96BF` | 4.59 | 3.66 |
| División de filas (decorativa) | `0.43 0.085 256` | `#2F517E` | 1.75 | 1.40 |
| Programado | `0.9 0.02 245` | `#D4E0EB` | 10.60 | 8.45 |
| Iniciado | `0.8 0.11 235` | `#71C9FA` | 7.74 | 6.17 |
| Completado | `0.88 0.12 160` | `#8CF0BC` | 10.36 | 8.26 |
| Fallido | `0.75 0.14 27` | `#FA887D` | 6.01 | 4.79 |
| Vencido | `0.8 0.11 345` | `#F1A1CE` | 7.26 | 5.79 |
| Reintentando | `0.9 0.1 92` | `#F6DD90` | 10.60 | 8.45 |

Otros pares:

- Botón: blanco sobre azul 14.21; en hover, blanco sobre enlace 8.20.
- Selección de texto: texto sobre ámbar 10.99.
- Foco: anillo azul sobre claro (13.52) y ámbar sobre azul (9.19).
- **El ámbar no contrasta con los fondos claros (1.47).** Arriba de la línea es solo relleno del renglón activo, siempre con texto oscuro y un marcador en azul al margen. Nunca es texto, icono ni único indicador.

### Tipografía

- **Títulos: Schibsted Grotesk**, peso 800 (OFL 1.1, variable de 400 a 900). Creada para un grupo de prensa: compacta y firme, sin la neutralidad de Inter ni la geometría de moda.
- **Lectura e interfaz: Atkinson Hyperlegible Next** (OFL 1.1, variable de 200 a 800). Diseñada con el Braille Institute para que no se confundan letras parecidas. Responde literalmente al pedido de tipografía clara y legible.
- **Código y eventos: Atkinson Hyperlegible Mono** (OFL 1.1, variable de 200 a 800). Distingue `I l 1` y `O 0`, algo útil en IDs y hashes. Comparte diseño con el cuerpo, así que el código dentro de un párrafo no salta.

| Rol | Tamaño / interlínea | Peso | Medida |
|---|---|---|---|
| H1 de inicio | 64/64 px (38/40 en móvil, 30/33 bajo 360 px), tracking -0.02em | 800 | 18ch |
| H1 de lección | 44/48 px (32/36 en móvil, 28/32 bajo 360 px), tracking -0.015em | 800 | 24ch |
| H2 | 30/36 px | 800 | 32ch |
| H3 | 22/28 px | 700 | |
| Cuerpo | 18/29 px | 400 | 68ch |
| Interfaz y notas | 16/24 px | 400 y 600 | |
| Etiqueta mínima | 14/20 px | 600 | |
| Código e historial | 15/25 px | 400 y 600 | 80 columnas |

Sobre azul oscuro: peso 450, tracking +0.005em e interlínea de 30 px, porque el texto claro sobre oscuro se ve más fino y apretado.

### Diseño y elemento distintivo

**La línea** es una frontera de 2 px que cruza todo el ancho del bloque. Sus reglas:

1. **Arriba, proceso.** Worker, código, variables en memoria. Superficies blancas con borde.
2. **Abajo, servicio.** Historial, timers, tareas en cola y Activities pendientes. Superficie azul.
3. **Solo se cruza con un acto nombrado:** un comando baja, una tarea sube. Se dibuja como un trazo vertical rotulado.
4. **Escrito frente a pendiente:** un evento es una fila sólida; un reintento es una fila de contorno discontinuo, también abajo porque el servicio lo recuerda, pero sin ID porque todavía no es un evento.
5. **Matar el worker** vacía la mitad superior. La inferior no se mueve ni un píxel.

**Alcance de la línea.** Sirve para todo el temario: separación de responsabilidades (qué va de cada lado), despliegues y versionado (dos workers arriba, un historial abajo), telemetría (de qué lado nace cada métrica).

- **Diagramas:** cortes horizontales, esquinas de 4 px, sin sombras. Trazos rectos de 2 px con etiqueta de texto.
- **Código:** bloque blanco con borde suave, nombre de archivo real y botón de copiar. Palabras clave en azul peso 600, cadenas en color enlace, comentarios en secundario. No se usan colores de estado para la sintaxis.
- **Historial:** tabla semántica (`<table>`) sobre azul: ID, evento, hora, estado. Filas de 40 px, numerales tabulares, detalle desplegable en la misma fila.
- **Tu progreso.** Una franja azul de 48 px al pie guarda las lecciones hechas y sobrevive a la recarga. El sitio practica lo que enseña. El texto debe ser honesto: "Guardado en este navegador".
- **Móvil:** la línea sigue siendo horizontal, así que el concepto no se adapta, se conserva. Arriba, el código con alto máximo; abajo, el historial. El botón queda sobre la línea, al alcance del pulgar.

### Movimiento

Un solo momento coreografiado, siempre iniciado por la persona:

1. **Caída, 180 ms.** El contenido de arriba se desvanece con un leve desenfoque y queda el contorno vacío.
2. **Pausa, 600 ms.** No pasa nada arriba. Abajo todo sigue igual; esa quietud es la lección.
3. **Replay, 110 ms por línea.** Vuelve el código, el cursor ámbar baja desde la primera línea y cada resultado registrado se ilumina abajo al ser leído.
4. **Vivo.** El cursor llega a la primera línea sin resultado registrado y se detiene. El texto cambia de "Releyendo" a "Ejecutando".

Curva `cubic-bezier(0.16, 1, 0.3, 1)`. Los controles normales usan 150 ms. No hay entradas al hacer scroll.

**Movimiento reducido:** los mismos cuatro estados como pasos, sin transiciones ni avance automático, con botones "Anterior" y "Siguiente". En ambos modos, una región `aria-live="polite"` anuncia el resumen de cada fase, no cada línea.

### Inicio, primera pantalla (1440 × 900)

Cabecera de 64 px. La línea cae cerca del 58 % del alto. El titular y el worker ocupan seis columnas cada uno, con el worker apoyado sobre la línea. A 64 px las cuatro oraciones medidas (dos por idioma) van de 486 a 557 px, así que cada una entra en una línea de esa columna (unos 590 px en un contenedor de 1200). La parte azul llega a ambos bordes y sigue por debajo del pliegue.

```
+----------------------------------------------------------------------------+
| Nombre del sitio      Camino   Ejemplos   Versiones    [ Buscar ]  ES / EN |
|                                                                            |
|  El proceso muere.              +--------------------------------------+   |
|  El trabajo sigue.              | worker-1          pedido.workflow.ts |   |
|                                 |                                      |   |
|  Temporal desde cero hasta      |   const r = await cobrar(p.id)       |   |
|  producción, con ejemplos       | > await sleep('30 days')             |   |
|  que se pueden romper.          |   await enviarEncuesta(p.email)      |   |
|                                 |                                      |   |
|  [ Empezar el camino ]          +--------------------------------------+   |
|                                        [ Matar el worker ]                 |
|============================== LA LÍNEA ====================================|
|############################################################################|
|##  Historial, guardado por el servicio                                   ##|
|##                                                                        ##|
|##   1   Empezó el pedido             WorkflowExecutionStarted   14:03:07 ##|
|##   5   Se pidió cobrar              ActivityTaskScheduled      14:03:07 ##|
|##   7   Se cobró                     ActivityTaskCompleted      14:03:08 ##|
|##  11   Empezó la espera de 30 días  TimerStarted               14:03:08 ##|
|##                                                                        ##|
|##  Se omiten 7 eventos de Workflow Task y de inicio.  Ver los 11         ##|
|############################################################################|
```

El texto "LA LÍNEA" es una nota del esquema; no aparece en la interfaz. El historial muestra primero la explicación, en Atkinson Next, y después el nombre oficial, en Mono y color secundario: quien llega no conoce Temporal. Cada fila lleva además el icono de su estado, omitido aquí por espacio.

Después de "Matar el worker":

```
|  El proceso muere.              + - - - - - - - - - - - - - - - - - - -+   |
|  El trabajo sigue.              |                                      |   |
|                                 |   Sin worker. El código no corre.    |   |
|                                 |                                      |   |
|                                 + - - - - - - - - - - - - - - - - - - -+   |
|                                        [ Levantar otro worker ]            |
|============================================================================|
|##  (las mismas filas, en el mismo lugar)                                 ##|
```

**Continuación de la página:** el camino completo, como se dibuja en "El camino", no como tarjetas.

### Lección

```
+----------------------------------------------------------------------------+
| Nombre     Reintentos y timeouts (v)    Lección 3 de 6 [ Buscar ]  ES / EN |
+----------------------------------------------------------------------------+
|                                                                            |
|   Un reintento todavía no es historia                                      |
|                                                                            |
|   Prosa a 68ch, 18/29 px, alineada a la            Nota al margen:         |
|   columna 2. El párrafo plantea la pregunta        valores por defecto     |
|   antes de mostrar el diagrama.                    y versión del SDK.      |
|                                                                            |
|   +--------------------------------------------------------------------+   |
|   | worker-1                                       cobrar.activity.ts  |   |
|   | > await pasarela.cobrar(id)                    Falló: sin conexión |   |
|   |=========================== [ Matar el worker ] ====================|   |
|   |##   5   ActivityTaskScheduled     14:03:07     Programado        ##|   |
|   |##  - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - ##|   |
|   |## |  pendiente   cobrar    Intento 3, próximo en 4 s            |##|   |
|   |##  - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - ##|   |
|   +--------------------------------------------------------------------+   |
|                                                                            |
|   La prosa sigue. Al final: una comprobación y la lección siguiente.       |
|                                                                            |
+############################################################################+
|## 2 lecciones hechas. Guardado en este navegador.          Ver historial ##|
+############################################################################+
```

La navegación del módulo se abre desde su nombre en la cabecera, sin barra lateral permanente. Si la investigación de UX exige un índice siempre visible, entra en la columna izquierda como lista de texto sobre el fondo claro.

### El camino

La misma regla de color se aplica al progreso: una lección hecha **queda guardada**, así que su fila pasa a ser azul oscura. Las filas no cambian de lugar, para no perder el orden de cero a experto. En la primera visita todo el camino es claro, y el azul crece a medida que se avanza.

```
+----------------------------------------------------------------------------+
|  El camino, de cero a producción                                           |
|                                                                            |
|  Fundamentos                                             4 de 4 listas     |
|############################################################################|
|## (ok)  ¿Por qué existe la ejecución durable?        Hecha, 12 de dic.   ##|
|## (ok)  ¿Cómo es un Workflow en TypeScript?          Hecha, 14 de dic.   ##|
|############################################################################|
|  +----------------------------------------------------------------------+  |
|  | >  ¿Dónde van los efectos externos?               [ Seguir acá ]     |  |
|  +----------------------------------------------------------------------+  |
|    ( )  ¿Cómo se lee un historial?                     15 min              |
|  ------------------------------------------------------------------------  |
|                                                                            |
|  Producción                                              1 de 4 listas     |
|    ( )  ¿Cómo se reparten las responsabilidades?       20 min              |
|  - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -   |
|         ¿Cómo se cambia un Workflow en marcha?         Próximamente        |
|         ¿Qué métricas anticipan un problema?           Próximamente        |
+----------------------------------------------------------------------------+
```

| Estado | Superficie | Título | Señal sin color |
|---|---|---|---|
| Hecha | Azul `#04295C` | `#F1F8FD`, 13.26 | Tilde, "Hecha" y fecha. Tilde en `#8CF0BC`, 10.36 |
| Actual | Blanco, borde azul de 2 px (14.21) | `#091C38`, 17.00, peso 700 | Cursor sobre ámbar (10.99) y botón "Seguir acá" |
| Disponible | Fondo de página | Enlace `#094D9D`, 7.80, subrayado | Círculo vacío y duración |
| Próximamente | Fondo de página | `#3E546E`, 7.40, peso 400 | Filete discontinuo, "Próximamente", sin enlace |

- Las filas miden al menos 56 px y crecen a dos líneas. En móvil, estado y duración pasan debajo del título.
- Repasar una lección no la "deshace". Borrar el progreso es una acción explícita y pide confirmación.
- El progreso se guarda en el navegador, y por eso el azul sigue siendo literal: es lo que sobrevive a la recarga.

### Riesgos

- **Que la franja parezca un footer o un hero partido.** Se evita con contenido real desde la primera pantalla y con el worker apoyado sobre la línea.
- **Perder la regla de color.** El primer banner azul "porque queda bien" rompe el significado. Debe revisarse en cada cambio.
- **Que se lea como horizonte marino.** Prohibidos olas, agua, icebergs y degradados.
- **Simplificar de más.** Arriba y abajo no son "código" y "base de datos": la persistencia es del servicio. Una lección temprana debe decirlo.
- **Doble juego de estados.** Dos paletas semánticas requieren tokens por superficie, no por componente.

---

## 6. Por qué C

1. **Es la lectura más directa del pedido.** Los colores claros y el azul oscuro pasan de ser una paleta a explicar el concepto central.
2. **Se entiende antes de leer.** Un botón, media pantalla se vacía y la otra mitad queda. A exige leer código; B exige aprender un gráfico.
3. **Cubre todo el temario**, no solo el replay (A) o el tiempo (B).
4. **Funciona igual en móvil**, porque la división ya es horizontal.
5. **Le sirve a quien no conoce Temporal.** Todo desarrollador backend ya vio morir un proceso. Arranca de ese recuerdo y no de vocabulario nuevo.
6. **El camino usa el mismo lenguaje.** El progreso guardado se ve como el historial guardado, sin inventar otro sistema.
7. **Es alcanzable para un sitio sencillo.** Un componente central reutilizable, con HTML y CSS, en lugar de un motor de gráficos.

**Cuándo elegir otra.** A, si se quiere el menor costo y un público que ya lee código con soltura. B, si el sitio se centrara en timeouts, reintentos y observabilidad.

C toma una disciplina de cada una, sin copiar su aspecto: de A, la correspondencia exacta entre línea de código y evento; de B, la honestidad con el tiempo (los saltos largos se rotulan).

---

## 7. Anti-patrones prohibidos

**Identidad**
- Logo, logomarca, índigo UV, tipografías o grilla espacial de Temporal.
- Cualquier texto o dominio que sugiera sitio oficial.

**Color y superficie**
- Azul oscuro como superficie para algo que no esté persistido.
- Degradados en fondos, textos o botones. Violeta e índigo de interfaz.
- Fondo crema, papel o marfil.
- Vidrio esmerilado, halos de color, sombras duras desplazadas.
- Barra de color en un solo lado de una caja, incluidos avisos y notas.
- Estados comunicados solo con color, o en píldoras de colores.

**Composición**
- Grillas de tarjetas iguales con icono, título y texto. Tarjetas dentro de tarjetas.
- Hero centrado con dos botones y fila de logos.
- Métricas grandes de adorno ("+50 lecciones").
- Rótulo pequeño encima de un título.
- Numeración 01 / 02 / 03 decorativa. Los números se reservan para IDs de evento y el orden real de las lecciones.
- Barra lateral, índice derecho y migas de pan por inercia de plantilla.
- Pestañas de lenguaje o selector de SDK en el código: solo hay TypeScript.
- Banderas para elegir idioma.
- Candados, opacidad baja o enlaces muertos para las lecciones por venir.
- Porcentajes, rachas, medallas o anillos de progreso.

**Tipografía**
- Inter, Geist, Space Grotesk, Poppins o la fuente del sistema como voz del sitio.
- Monoespaciada como disfraz técnico en títulos, botones o menús.
- Texto de lectura por debajo de 16 px o justificado.

**Ilustración y diagramas**
- Relojes de arena, engranajes, cohetes, rayos, robots, nubes o escudos.
- Terminal falsa con tres puntos de colores.
- Nodos flotantes unidos por curvas. Diagramas sin relación con un caso ejecutable.
- Emoji o Unicode como iconos.
- Un reintento dibujado como evento del historial.

**Movimiento**
- Aparición al hacer scroll, partículas, texto que se escribe solo, parallax.
- Animación en bucle o que arranca sin acción de la persona.

**Texto**
- "Potenciá", "desbloqueá", "sin esfuerzo", "a prueba de balas".
- Prometer ejecución exactamente una vez sin explicar idempotencia.

---

## 8. Licencias y disponibilidad

Verificado el 16 de diciembre de 2026 en el catálogo de Fontsource y en los archivos de licencia y metadatos del repositorio de Google Fonts. Las ocho familias son **SIL OFL 1.1**, que permite uso web y comercial y autoalojamiento. Todas declaran los subconjuntos `latin` y `latin-ext`. Se renderizaron en el navegador con texto en español (`áéíóúüñ¿¡«»`) sin faltantes visibles.

- **Intel One Mono** tiene "Intel" como nombre reservado. Una versión modificada no puede conservar ese nombre, y recortar glifos puede contar como modificación. Usar el archivo distribuido sin alterar, o elegir otra mono. Solo afecta a A.
- Conviene autoalojar las fuentes e incluir cada `OFL.txt` en el repositorio.
- En C alcanza con tres archivos variables en redonda, más la cursiva de Atkinson Next si el contenido la usa.

---

## 9. Pendientes

1. Elegir dirección: A, B o C.
2. Elegir el nombre público del sitio (ver sección 1).
3. Confirmar que la primera versión es solo clara. Propuesta: sin modo oscuro, porque en C invertiría el significado del azul y habría que diseñarlo aparte.
4. Definir el registro del español (voseo, tuteo o neutro) y el idioma de los identificadores del código.
5. Después de elegir, prototipar primero el inicio y el camino a 320, 390, 768 y 1440 px, **en español e inglés**, antes que cualquier otra página.

Los títulos, duraciones y cantidades de los esquemas del camino son ilustrativos. Los definitivos salen de la investigación de currícula.

Esta propuesta es de planificación: no se ejecutó el sorteo de direcciones de Impeccable (`concept-seed`) ni se crearon `PRODUCT.md` o `DESIGN.md`. Corresponde hacerlo al construir. Como el dueño habrá elegido una dirección con mundo visual y primera pantalla definidos, puede registrarse como dirección fijada.
