# PRD: Perdura

Sitio web independiente para aprender Temporal.io, de cero a producción, con ejemplos que se pueden romper.

- **Estado:** en construcción. Las 35 lecciones, la referencia, la búsqueda, las cuentas y el diploma están hechos; falta el lanzamiento (sección 12)
- **Fecha:** 2026-12-23
- **Detalle y fuentes:** [docs/research/](docs/research/). Si un informe contradice este documento, vale este documento. En particular, el informe de UX recomendaba Astro y rechazaba las cuentas; las dos cosas cambiaron después.

## 1. Resumen

Un desarrollador backend entiende Temporal cuando ve que un Worker muere, otro vuelve a ejecutar el código desde la primera línea y la tarjeta no se cobra de nuevo. Perdura dibuja eso en la portada, deja provocarlo en la segunda lección y construye el resto del camino encima.

| Decisión | Definición |
|---|---|
| Nombre | Perdura |
| Audiencia | Desarrolladores backend que no conocen Temporal, pero ya usan APIs, colas o cron. En español, sobre todo de Argentina |
| Idiomas | Español rioplatense, con voseo, e inglés desde el lanzamiento. Términos de Temporal y código en inglés. La guía de palabras está en [docs/estilo.md](docs/estilo.md) |
| Código | Solo TypeScript |
| Alcance de la v1 | Camino completo de 35 lecciones, en los dos idiomas |
| Cuentas | Opcionales, con Google. Todo se lee sin cuenta |
| Diseño | Dirección C, "La línea". Solo modo claro |
| Stack | Next.js, MDX, Better Auth, Neon Postgres, Vercel |
| Repositorio | `perdura`, público. Código MIT, lecciones CC BY 4.0 |
| Dirección web | `perdura-learn.vercel.app`, un subdominio gratuito |

## 2. Problema y oportunidad

- Coordinar procesos de varios pasos con colas, cron y columnas `status` es frágil. Temporal lo resuelve, pero exige un modelo mental nuevo.
- El material oficial es bueno, pero está repartido entre documentación, cursos, tutoriales y demos.
- No encontramos un recorrido gratuito, ordenado y en TypeScript en español. En inglés la ventaja es menor: hay que ganar por recorrido y práctica, no por cobertura.
- Muchos tutoriales enseñan prácticas ya reemplazadas (ver sección 9).

**Perdura no reemplaza la documentación oficial.** Enseña una idea por lección y enlaza a la fuente para el detalle.

## 3. Objetivos

Al terminar el camino, la persona puede:

1. Explicar dónde vive el estado cuando un proceso muere y qué se vuelve a ejecutar.
2. Escribir un Workflow con Activities que se pueden reintentar sin duplicar su efecto.
3. Elegir timeouts, reintentos y compensaciones con criterio.
4. Modelar esperas de días, mensajes de personas y procesos sin final.
5. Cambiar el código con ejecuciones abiertas y volver de un mal despliegue.
6. Operar un sistema con Temporal: Workers, alertas, búsqueda de una ejecución, cuellos de botella y datos.
7. Revisar una arquitectura con varios equipos y defender sus decisiones.

**Fuera de alcance en la v1:** ejecutar código en el navegador, tutor de IA, comentarios, certificaciones, puntos o rachas, otros SDKs, otros proveedores de login, modo oscuro, aplicación móvil y pagos.

## 4. El camino

Siete niveles, 35 lecciones y unas 27,5 horas. Las horas son una estimación sin probar con alumnos, y no se publican hasta medirlas.

| Nivel | La persona puede | Lecciones |
|---|---|---|
| 0. Orientarse | Decidir si un problema necesita Temporal | 4 |
| 1. Construir | Ejecutar un Workflow y explicar qué hizo | 4 |
| 2. Resistir | Sobrevivir a las fallas sin duplicar efectos | 6 |
| 3. Esperar | Modelar flujos de días, con personas y mensajes | 6 |
| 4. Cambiar | Modificar código con ejecuciones en curso | 5 |
| 5. Operar | Desplegar, monitorear y recuperar en producción | 6 |
| 6. Diseñar | Definir la arquitectura para varios equipos | 4 |

Cada nivel va a cerrar con un ejercicio y una prueba de salida, que se muestran como "nivel completado", nunca como certificación. Todavía no se publicó ninguno.

Al completar las 35 lecciones hay un diploma (sección 5). Dice que la persona terminó la capacitación, y también que no tiene validez legal ni académica.

### Las 35 lecciones

| # | Lección | Idea única | Qué muestra |
|---|---|---|---|
| 0.1 | El flujo que queda a la mitad | Coordinar varios pasos obliga a guardar en qué punto quedó cada caso. | Pasos |
| 0.2 | Durable Execution en una pantalla | El código continúa porque su progreso quedó guardado fuera del proceso. | Simulador A, Línea de tiempo, Diagrama |
| 0.3 | Quién hace qué | El Client pide, el Temporal Service anota y reparte, el Worker ejecuta. | Diagrama, Código |
| 0.4 | Cuándo no usar Temporal | La herramienta depende de los pasos, la espera y el costo de perder el estado. | Texto |
| 1.1 | Tu primer Workflow | Un servidor local, un Worker y un Client alcanzan para empezar. | Código |
| 1.2 | El Workflow decide, la Activity actúa | Separar la coordinación de los efectos define todo el diseño. | Comparación, Código |
| 1.3 | Leer un Event History | Cada paso deja un rastro que permite explicar la ejecución. | Historial grabado, Código |
| 1.4 | Workflow Id: el nombre de cada caso | Un Id de negocio evita dos ejecuciones abiertas del mismo caso. | Historial grabado, Comparación, Opciones |
| 2.1 | Replay y determinismo | El código debe pedir, en el mismo orden, los pasos que ya están en el historial. | Simulador C, Código |
| 2.2 | Los timeouts responden preguntas distintas | Cada timeout limita una espera distinta. | Línea de tiempo, Opciones, Código |
| 2.3 | Reintentar o rendirse | Lo transitorio se reintenta, lo permanente se corta. | Línea de tiempo, Historial grabado, Comparación |
| 2.4 | Idempotencia: el efecto que no se repite | Una Activity puede ejecutarse más de una vez aunque su efecto ya haya ocurrido. | Simulador D, Línea de tiempo, Comparación |
| 2.5 | Heartbeat: trabajo largo con señales de vida | Con su timeout, un Heartbeat detecta caídas pronto; con un argumento, guarda el progreso. | Línea de tiempo, Historial grabado, Opciones |
| 2.6 | Saga: deshacer en orden | Cada paso anota cómo deshacerse antes de ejecutarse. | Simulador E, Historial grabado, Comparación |
| 3.1 | Dormir tres días | Un Timer durable no ocupa un proceso mientras espera. | Línea de tiempo, Comparación, Código |
| 3.2 | Signal, Query y Update | Se elige según si escribís, leés o necesitás una respuesta. | Historial grabado, Opciones, Código |
| 3.3 | Cancelar no es cerrar a la fuerza | Cancelar permite limpiar; Terminate cierra sin avisarle al código. | Historial grabado, Opciones, Código |
| 3.4 | Schedules: un cron que se puede operar | La superposición y la recuperación son decisiones explícitas. | Línea de tiempo, Diagrama, Opciones |
| 3.5 | Paralelo primero, Child Workflow después | Un Child Workflow se justifica por límites, ciclo de vida u otro responsable. | Línea de tiempo, Historial grabado, Comparación |
| 3.6 | Workflows sin final | Continue-As-New sigue con el mismo Id y un historial nuevo. | Diagrama, Historial grabado, Código |
| 4.1 | Probar tres días en segundos | El ambiente de test puede saltar el tiempo. | Línea de tiempo, Código |
| 4.2 | Replay en CI | Los historiales reales detectan cambios incompatibles antes de desplegar. | Simulador F, Opciones, Código |
| 4.3 | Patching: dos caminos en un código | Un patch separa las ejecuciones que ya pasaron por un lugar de las que no, y después se retira. | Historial grabado, Opciones, Código |
| 4.4 | Worker Versioning | Cada ejecución puede quedar asociada a una versión del Worker. | Línea de tiempo, Comparación, Opciones |
| 4.5 | Volver de un mal despliegue | Primero se frena el daño; después se elige volver atrás, corregir o hacer un Reset. | Historial grabado, Comparación, Opciones |
| 5.1 | Cloud o self-hosted | La diferencia principal es qué parte opera tu equipo. | Línea de tiempo, Código |
| 5.2 | Workers listos para producción | Redundancia, cierre ordenado y separación por Task Queue. | Línea de tiempo, Opciones, Código |
| 5.3 | Las primeras cinco alertas | Se empieza por lo que detiene ejecuciones. | Código |
| 5.4 | Encontrar y seguir una ejecución | Search Attributes, logs y trazas responden preguntas distintas. | Línea de tiempo, Historial grabado, Código |
| 5.5 | Dónde está el cuello de botella | Pollers, slots, máquina o proveedor: la demora está en el eslabón más angosto. | Diagrama, Opciones, Código |
| 5.6 | Datos: tamaño y privacidad | Lo que entra en el historial se guarda, pesa y puede leerse. | Diagrama, Código |
| 6.1 | Namespaces, Task Queues y responsables | El Namespace separa quién ve y toca las ejecuciones; la Task Queue, qué Workers las ejecutan. | Diagrama, Código |
| 6.2 | Nexus: contratos entre equipos | Un equipo ofrece operaciones sin exponer sus Workflows. | Diagrama, Historial grabado, Código |
| 6.3 | Volumen sin saturar a nadie | Un límite protege al proveedor, Fairness a cada cliente y Priority a lo urgente. | Línea de tiempo, Opciones, Código |
| 6.4 | Revisar una arquitectura | Un diseño se defiende diciendo qué falla, cuánto cuesta y quién responde. | Diagrama |

Se siguen en orden: ninguna depende de una lección posterior. "Qué muestra" nombra los recursos principales de cada una. Los simuladores A, C, D, E y F son los cinco escenarios de la sección 5. La 6.4 cierra el camino con la revisión de una arquitectura y el mapa de todo lo aprendido.

### Dónde vive cada tema pedido

| Tema | Dónde |
|---|---|
| Conceptos | Niveles 0 y 1, y el nivel 3 para esperas y mensajes. El glosario está en la referencia |
| Separación de responsabilidades | 0.3 y 1.2; 5.1 y 5.2 (aplicación y plataforma); 6.1 y 6.2 (equipos) |
| Resiliencia | Nivel 2 completo y 4.5 |
| Telemetría | 5.3 (alertas), 5.4 (logs, trazas, búsqueda) y 5.5 (cuellos de botella) |
| Producción | Bloque "En producción" de cada lección donde aplique, y los niveles 4 y 5 |
| Diferencias entre versiones | 4.4 (Worker Versioning), la sección 9 y la página de versiones de la referencia |

### Caminos por rol

Los roles filtran el mismo camino; no hay recorridos separados. El filtro llega después de la v1.

- **Backend:** niveles 0 a 3.
- **Senior:** niveles 0 a 4, más 5.3 y 5.4.
- **Plataforma o SRE:** 0, 1, 2.1, 2.2, 4.4, 4.5 y 5 completo; luego 6.1 y 6.3.
- **Arquitectura:** 0 a 3, 4.3, 4.4, 5.1, 5.6 y 6 completo.

### Sistema de ejemplo: Taller

Un servicio de reparación de dispositivos que crece con el camino:

recibir → diagnosticar → copiar datos → presupuestar → esperar aprobación → comprar repuesto → reparar → cobrar → avisar → entregar

Dura días, espera a personas, depende de un proveedor y a veces hay que deshacer pasos. Ningún concepto queda forzado y no repite los ejemplos oficiales de pedidos, viajes o suscripciones.

## 5. Funcionalidades de la v1

| Funcionalidad | Problema que resuelve |
|---|---|
| **Camino visible**, en su propia página, con el estado de cada lección | "No sé por dónde empezar ni cuánto falta" |
| **35 lecciones** en dos idiomas, cada una en cuatro etapas | Aprender en orden, sin mezclar teoría y práctica |
| **Simulador** con Event History y fallas | "No entiendo qué significa que el código sobreviva" |
| **Preguntas de predicción**, sin puntaje, con una respuesta para cada opción | Creer que se entendió, y no saber por qué uno se equivocó |
| **Progreso** en el navegador, y en la cuenta si la hay, con una línea de 35 segmentos | "¿Dónde había quedado?", "¿cuánto me falta?" |
| **Diploma** al completar las 35, con el nombre de la persona y una firma generada | Cerrar el recorrido y tener algo para mostrar |
| **Cuenta con Google**, opcional | Seguir en otro dispositivo |
| **Glosario** | Vocabulario nuevo en cadena |
| **Búsqueda** por idioma | Encontrar una respuesta puntual |
| **Hoja de timeouts y retries** | Duda recurrente al programar |
| **Página de versiones** | "¿Este ejemplo vale para mi versión?" |
| **Ejemplos ejecutables** en el mismo repositorio | Pasar de leer a programar |
| **Reportar un error**, con un issue prellenado | Corregir contenido |

**Hecho hasta hoy:** el camino con el estado de cada lección, las 35 lecciones, el simulador con sus cinco escenarios, las preguntas, los ejemplos, el glosario, la búsqueda, la hoja de timeouts y retries, la página de versiones, el progreso en el navegador y en la cuenta, la cuenta con Google, el diploma y la página de privacidad. Lo demás está pendiente (sección 12).

### Simulador

Un solo componente con cuatro zonas: código, Worker, Event History y mundo exterior. La persona decide cuándo falla, predice qué va a pasar y lo comprueba.

**Cómo se maneja.** Estas reglas valen para los cinco escenarios:

1. Primero se elige la falla y después se recorre. Cambiarla empieza otra ejecución.
2. Hay un solo botón para avanzar, y su texto dice qué va a pasar. "Matar" e "Iniciar" son acciones de la persona. "Dejar que…" y "Dejar pasar…" son cosas que hacen el código, el tiempo o el servicio. Dos botones seguidos nunca dicen lo mismo.
3. Una frase sobre el botón agrega lo que el texto no alcanza a decir: qué se pierde, quién cuenta el tiempo, qué es un timeout.
4. Se puede volver a cualquier paso ya visto, de a uno o desde el recorrido. Nunca deshace la falla ni cambia el total de pasos. A un paso que todavía no ocurrió no se salta.
5. Al ocurrir la falla, la pregunta ocupa el lugar del botón. Cualquier respuesta deja seguir, queda a la vista y se contesta en el paso que la resuelve.
6. Al terminar, el resultado entra en una tabla con las demás opciones. El botón propone una que falte probar, y las otras se pueden elegir ahí mismo. Con las tres probadas aparece la conclusión, y el botón lleva a la explicación. La lección está en comparar.
7. Después de cada paso quedan a la vista qué se hizo, qué cambió y dónde, y si hace falta, por qué. Cada lugar de la pantalla (la línea de código, la memoria, el historial) marca lo suyo hasta el paso siguiente. No depende del movimiento: se ve igual al volver, al abrir un enlace o con movimiento reducido.
8. Antes de empezar, el código muestra dónde va a pasar lo elegido. Mientras se recorre, la pantalla dice qué opción se está probando y cuántas hay.

| Escenario | Qué hace la persona | Lección |
|---|---|---|
| A. Matar el Worker | Elige el momento de la caída y levanta otro | 0.2 |
| C. Cambiar el código | Despliega uno de tres cambios con una ejecución abierta. Solo cambiar el orden la deja trabada | 2.1 |
| D. Perder la respuesta | Corta la red después del cobro, con y sin clave de idempotencia | 2.4 |
| E. Hacer fallar un paso | Elige qué sale mal en una reparación de tres pasos y mira qué deshace el código. Si anota cómo deshacer recién después de cada paso, el repuesto queda reservado y nadie lo sabe | 2.6 |
| F. Probar un cambio antes de desplegarlo | Pasa tres cambios por `npm test` y por el replay de dos historiales. Cada test ve algo que el otro no | 4.2 |

- **Orden de construcción:** A, C, D, F, E. Los cinco comparten controles, movimiento e historial, y cada uno agrega su modelo y sus textos. D no se recorta: muestra que Temporal no elimina la necesidad de idempotencia.
- **Predecir el siguiente Event**, que iba a ser el escenario B, se hace en la 1.3 con historiales grabados y preguntas. No hay nada que animar y la página no suma JavaScript.
- Es una función pura en el navegador: sin red, sin azar y sin reloj real.
- **Los historiales se graban, no se inventan.** Cada escenario se ejecuta contra un servidor local de Temporal, y un test comprueba que el simulador muestre los mismos Events, en el mismo orden. Volver a grabarlos en CI queda pendiente, porque necesita el CLI de Temporal en la PC. Las demás lecciones muestran historiales grabados del mismo modo, con `examples/record-history.ts`.
- Un texto visible aclara que es una simulación guiada y que el tiempo está comprimido.
- Los reintentos se muestran como pendientes, nunca como filas del historial.

### Cuentas y progreso

1. Sin cuenta, el progreso queda en el navegador y la interfaz lo dice: "Guardado en este navegador". Si el navegador no lo puede guardar, también lo dice.
2. Al entrar con Google, las lecciones completadas del navegador se suman a las de la cuenta. La primera vez no se pierde ninguna de las dos partes.
3. Con sesión iniciada, la cuenta es la fuente de verdad y la interfaz dice "Guardado en tu cuenta".
4. El progreso se guarda por id de lección, no por idioma ni por URL.
5. Si la base de datos no responde, las lecciones se leen igual y el cambio se conserva en el navegador hasta poder guardarlo.
6. Al cerrar sesión se borra la copia local de esa cuenta, porque el dispositivo puede ser compartido. Queda solo lo que la cuenta no llegó a recibir, para no perderlo.
7. Las respuestas a las preguntas y los pasos vistos en los simuladores se recuerdan solo mientras la pestaña está abierta. No son progreso y no salen del navegador.

**Privacidad**

- A Google solo se le piden `openid`, `email` y `profile`.
- Se guarda nombre, correo, foto, identificador de Google, sesiones y progreso, nunca con fines publicitarios.
- Better Auth guarda por defecto la IP y el navegador de cada sesión, y los tokens de Google sin cifrar. El sitio no los necesita: hay que configurarlo para no guardarlos y comprobarlo con un test.
- La persona puede borrar su cuenta desde el sitio, con todos sus datos.
- Hay una página de privacidad en los dos idiomas antes de activar el login.

### Diploma

1. Aparece al completar las 35 lecciones, en cualquier orden. Antes, la misma página muestra la hoja sin firmar, con lo que falta. La portada y el final del camino lo anuncian desde el primer día.
2. Dice que la persona completó la capacitación, con su nombre, la fecha y la línea de 35 segmentos. Nunca dice certificado ni que aprobó algo.
3. Una línea siempre visible, también impresa, aclara que no tiene validez legal ni académica y que Perdura no está afiliado a Temporal Technologies.
4. La firma es un trazo generado a partir del nombre: el mismo nombre da siempre la misma. Firma "Worker B", el que sigue desde el último paso guardado. No imita a una persona ni a una institución.
5. El nombre queda en el navegador: no va en la dirección, no se manda al servidor y se borra al cerrar sesión. No hay páginas públicas de diplomas ni nada que verificar.
6. Se imprime o se guarda como PDF en una hoja A4 apaisada, desde el navegador.

### Lecciones próximas

Hoy no hay ninguna: las 35 están escritas. Una lección nueva se publica completa y en los dos idiomas, o no se publica.

## 6. Estructura y flujos

```
/                                      redirige a /es/ o /en/ según el navegador
/{lang}/                               qué es esto y por dónde empezar
/{lang}/path/                          las 35 lecciones
/{lang}/learn/{slug}/                  etapa 1, idea
/{lang}/learn/{slug}/practice/         etapa 2
/{lang}/learn/{slug}/explanation/      etapa 3
/{lang}/learn/{slug}/recap/            etapa 4
/{lang}/reference/                     índice de referencia
/{lang}/reference/glossary/
/{lang}/reference/timeouts-and-retries/
/{lang}/reference/versions/
/{lang}/search/                        búsqueda en la referencia y las lecciones
/{lang}/account/                       progreso, cerrar sesión, borrar cuenta
/{lang}/diploma/                       al completar las 35; fuera de los buscadores
/{lang}/about/                         autoría, independencia y mantenimiento
/{lang}/privacy/
```

- **Hoy existen** la portada, el camino, las lecciones, la referencia, la búsqueda, la cuenta, el diploma y la privacidad. La página de autoría llega con su fase.
- **Navegación:** Camino, Referencia, Buscar, ES / EN, Entrar. Con sesión iniciada, Entrar pasa a ser Cuenta.
- **Idiomas:** el slug es el mismo en inglés para los dos. Cambiar de idioma conserva la lección, la etapa y el paso del simulador. Solo `/` redirige. Cada página declara su par con `hreflang`.
- **Traducciones:** una lección lista existe en los dos idiomas o el build falla.

| Quién llega | Flujo |
|---|---|
| Primera visita | Portada → lección 0.1, el problema sin Temporal → lección 0.2, las piezas y el simulador |
| Quiere ver la demo ya | Portada → "Matar un proceso ahora" → práctica de la 0.2 |
| Vuelve a estudiar | Portada → "Continuar: lección X" |
| Busca un dato | Búsqueda → hoja de referencia en la sección exacta → fuente oficial |
| Viene de Google a mitad del camino | Etapa con el título de la lección y el índice de las cuatro |
| Completa una lección sin cuenta | Se guarda en el navegador → invitación discreta a entrar, que se puede descartar |
| Completa la última que le faltaba | Fin de la lección → diploma |

**Anatomía de una lección** (8 a 12 minutos, de 800 a 1.250 palabras por idioma). Todas tienen las mismas cuatro etapas, cada una en su página:

| Etapa | Para qué | Qué lleva |
|---|---|---|
| 1. Idea | Conocer el problema y las piezas | Ubicación, resultado esperado, la situación y el visual principal |
| 2. Práctica | Hacer una sola cosa | El simulador, o preguntas de predicción sobre el código o el diagrama |
| 3. Explicación | Ponerle nombre a lo que pasó | La regla, sus límites y el bloque "En producción" |
| 4. Repaso | Comprobarlo y guardarlo | Preguntas, ejercicio propio, ideas para llevar, fuentes, versión probada y fecha |

- **La práctica va antes que la explicación completa.** La idea da lo justo para entender qué se está por hacer. La explicación se apoya en algo que la persona acaba de ver.
- **Son páginas y no pestañas:** se pueden enlazar, funcionan sin JavaScript y el botón Atrás hace lo esperado. También permiten ver en qué etapa se van los lectores. Si muchos se van entre etapas, se vuelven a unir en una página sin reescribir nada, porque la lección es un solo archivo.
- **Nada se enseña dos veces.** El taller y el problema se presentan en la 0.1. Las piezas y el simulador, en la 0.2.
- Los controles para cambiar de etapa nombran su destino ("Leer la explicación"), para no confundirse con los del simulador.

## 7. Diseño

**La línea.** Una línea horizontal divide la pantalla. Arriba, en claro, está lo que muere con el Worker. Abajo, en azul oscuro, lo que el servicio guardó.

**Regla central: una superficie azul oscura significa "guardado" y nada más.** No se usa en banners, encabezados, pie de página ni secciones de relleno. La única excepción son los botones principales. El progreso sigue la misma regla: una lección completada se vuelve azul porque quedó guardada, en el camino y en la línea de 35 segmentos. La hoja del diploma también es azul oscuro, por lo mismo.

**El celeste significa "te toca".** Es el fondo de la etapa de práctica y de ninguna otra. El mapa de piezas tiene la misma forma que el simulador: lo que puede morir arriba, lo guardado abajo. El simulador empieza en el paso 0, sin nada ejecutado, y su parte guardada no se mueve mientras se recorre.

| Rol | Color |
|---|---|
| Fondo | `#F5FAFD` |
| Worker y código | `#FFFFFF` |
| Celeste, práctica | `#E0EFFA` |
| Texto | `#091C38` |
| Azul oscuro, lo guardado | `#04295C` |
| Enlace | `#094D9D` |
| Ámbar, línea en ejecución | `#FBC952`, solo como relleno |

- **Tipografías:** Schibsted Grotesk en títulos, Atkinson Hyperlegible Next en lectura y Atkinson Hyperlegible Mono en código. Las tres tienen licencia SIL OFL 1.1 y se alojan en el propio sitio.
- **Lectura:** cuerpo de 18/29 px y hasta 68 caracteres por línea.
- **Estados:** siempre con icono, texto y trazo. El color nunca es la única señal.
- **Movimiento:** un solo gesto, el dato que cruza la línea. Baja cuando se guarda y sube cuando un Worker lo lee. Siempre lo inicia la persona, dura menos de segundo y medio y no se repite solo. Con movimiento reducido, cada paso aparece completo.
- **Qué se anima:** solo el código que se ejecuta en un simulador. El código para leer o copiar queda quieto. Se hace con CSS: una biblioteca 3D como three.js suma más de 130 kB y convierte el código en una imagen.
- **Marcas junto al código:** una columna por Worker dice qué ejecutó, qué leyó del historial y dónde murió. Ejecutar se ve con relleno ámbar y releer, solo con un borde.

**Prohibido:** degradados, grillas de tarjetas iguales, terminales falsas, emoji como iconos, aparición al hacer scroll, candados, rachas o medallas, y cualquier logo, color o tipografía de la marca Temporal. La paleta completa, los contrastes y la lista entera están en [04-direccion-visual.md](docs/research/04-direccion-visual.md).

## 8. Arquitectura

| Pieza | Elección | Motivo |
|---|---|---|
| Framework | Next.js 16, App Router | Contenido estático y cuentas en un mismo proyecto |
| Contenido | MDX tipado, con un manifiesto único de lecciones | El build rechaza lecciones sin traducción, fuentes o versión |
| Login | Better Auth, solo con Google | Usuarios y progreso quedan en nuestra base, sin otro proveedor |
| Base de datos | Neon Postgres, desde Vercel Marketplace | Postgres administrado y conectado a Vercel |
| Acceso a datos | Drizzle | Esquema y migraciones en TypeScript |
| Búsqueda | Pagefind | Índice estático por idioma. Cada build lo arma con las páginas que acaba de generar |
| Hosting | Vercel | Solo `main` publica. Las demás ramas no generan builds |

- **Las lecciones se generan como páginas estáticas.** Solo el login y el progreso usan servidor. El estado de la cuenta se carga aparte y no demora la lectura.
- **Datos:** las tablas de Better Auth más `lesson_progress (user_id, lesson_id, completed_at)`, con una fila por persona y lección.
- **Seguridad:** cada lectura o escritura toma la persona de la sesión del servidor, nunca de un id enviado por el navegador. Los secretos viven en variables de entorno de Vercel.
- **Ramas y versiones:** se trabaja sobre `development`, y cada merge a `main` publica una versión nueva, visible en el pie. El flujo completo está en el [README](README.md#ramas-y-versiones).
- **Tests:** solo e2e y mutation tests. El CI corre en una PC propia, que rechaza código de forks porque el repositorio es público.
- **Login sin previews:** como no hay deploys de preview, el login con Google se prueba en local y en producción.
- **Costo de elegir Next.js:** en nuestra prueba, una página mínima cargó unos 136 kB de JavaScript, contra 0 kB con Astro. Se acepta para tener cuentas y contenido en un solo lugar.
- **Node 24** para el sitio y los ejemplos. El SDK de Temporal admite oficialmente 20, 22 y 24.

```
app/[lang]/              páginas
app/api/auth/            login
src/content/             camino, lecciones en MDX, glosario y datos de la referencia
src/content/histories/   historiales grabados que muestran las lecciones
src/simulator/           modelo puro, textos por idioma, historiales grabados
src/db/                  esquema y migraciones
examples/typescript/     Taller, el proyecto del simulador y de las lecciones 0.2 y 0.3
examples/<slug>/         el proyecto de cada una de las demás lecciones que tienen uno
docs/estilo.md           cómo se escribe el español del sitio, y qué palabra se usa para cada cosa
docs/research/           informes que respaldan este PRD
```

## 9. Versiones de Temporal

Referencia al 2026-12-19: Server 1.33.0, CLI 1.11.0, UI 2.61.0 y SDK de TypeScript 1.28.0. Los ejemplos se probaron con CLI 1.10.2, Server 1.32.3 y el SDK 1.28.0; el detalle está en la página de versiones.

| Muchos tutoriales dicen | Hoy |
|---|---|
| Versionar con conjuntos de Build ID | Worker Deployments. Lo anterior sigue en Server 1.33 detrás de una opción; su eliminación está prevista para 1.34 |
| Patching es la única forma de cambiar un Workflow | Worker Versioning es la opción recomendada por defecto |
| Toda Activity necesita un Workflow | Existen las Standalone Activities |
| Signal más Query para pedir y responder | Update y Update-With-Start |
| `cronSchedule` | Schedules |
| Docker `auto-setup` y `tctl` | `temporal server start-dev` y `temporal` |
| Elasticsearch para buscar ejecuciones | Alcanza con MySQL, PostgreSQL o SQLite |

- Cada lección muestra la versión probada y la fecha de revisión.
- Todo lo que no es estable lleva una etiqueta: Public Preview, Pre-release o Experimental.
- **Cuidado con la telemetría:** los dos paquetes de OpenTelemetry para TypeScript producen historiales incompatibles, y el más nuevo es experimental.
- **Cuidado con un error común:** en TypeScript, `Date.now()` no rompe el replay, porque el SDK lo vuelve determinista. El determinismo se enseña cambiando el orden de los pasos.

## 10. Requisitos de calidad

| Área | Requisito |
|---|---|
| Exactitud | Todos los ejemplos compilan en CI, y cada lección dice si su ejemplo se ejecutó al escribirla. Las lecciones importan el código de ahí |
| Accesibilidad | WCAG 2.2 AA, cero errores de axe, simulador usable con teclado y lector de pantalla |
| Rendimiento | LCP hasta 2,5 s, INP hasta 200 ms y CLS hasta 0,1, en el percentil 75 |
| JavaScript | Hasta 170 kB comprimidos en una lección y 210 kB con simulador. Se ajusta al medir el primer prototipo |
| Sin JavaScript | La lección se lee completa, y el simulador tiene su versión en texto |
| Pantallas | Sin pérdida de contenido desde 320 px, revisado en los dos idiomas |
| Buscadores | Título, descripción y `hreflang` en cada página |
| Cuentas | Tests de inicio de sesión, unión del progreso, acceso a datos ajenos, datos guardados y borrado de cuenta |

## 11. Cómo sabremos si funciona

**Antes de lanzar:** cinco desarrolladores de la audiencia, al menos dos por idioma, usan el simulador sin ayuda. Cuatro de cinco deben explicar dónde vive el estado, qué se vuelve a ejecutar y por qué hace falta idempotencia.

**Primeros 90 días** (hipótesis, sin datos previos):

| Métrica | Meta |
|---|---|
| Visitas a la lección 1 sobre visitas a la portada | 30 % |
| Visitas al repaso sobre visitas a la idea, en la misma lección | Sin meta, se observa |
| Visitas a la lección 3 sobre visitas a la lección 1 | 35 % |
| Errores técnicos reportados y corregidos en 7 días | 100 % |
| Cuentas con tres o más lecciones completadas | Sin meta, se observa |

Se usa Vercel Web Analytics, sin cookies de terceros. El plan gratuito no mide eventos propios, así que el uso del simulador se evalúa con personas.

## 12. Plan

| Fase | Entrega | Se cierra cuando |
|---|---|---|
| 1. Base | Proyecto, dos idiomas, tokens de diseño, CI, repositorio y primer deploy | Una página de prueba está publicada en los dos idiomas |
| 2. Prueba de la idea | Portada, camino, simulador A y lecciones 0.1 y 0.2 | Se entiende sin ayuda en celular y escritorio |
| 3. Cuentas | Login con Google, progreso, borrado de cuenta y privacidad | Pasan los tests de cuentas |
| 4. Contenido | Las otras 33 lecciones, los demás simuladores, ejemplos y referencia | Los ejemplos compilan en CI y todo está en dos idiomas |
| 5. Lanzamiento | Revisión con cinco personas, accesibilidad y rendimiento | Se cumplen las secciones 10 y 11 |

La fase 2 va antes que las cuentas y el contenido porque valida lo más incierto: si el simulador enseña.

**Al 2026-12-23:** están hechas las fases 1 a 4: las 35 lecciones con sus ejemplos, los cinco simuladores, la referencia, la búsqueda y las cuentas. Después se revisó todo lo publicado con un equipo de agentes en los roles de alumnos, profesores, diseño, redacción y desarrollo: simuladores que dicen qué cambió en cada paso, una respuesta para cada opción de las preguntas, español rioplatense, progreso a la vista y diploma. Esa revisión no reemplaza a la de cinco personas. Falta la fase 5.

**Siguientes entregas:** revisión con cinco personas y lanzamiento.

## 13. Riesgos

| Riesgo | Respuesta |
|---|---|
| El simulador enseña algo falso | Historiales grabados de un servidor real y comparados en CI |
| Dos idiomas duplican el trabajo: 35 lecciones son 70 textos | Lecciones cortas, código único y manifiesto compartido |
| El contenido envejece | Versión y fecha por lección, y revisión mensual |
| Parece un sitio oficial | Nombre propio y aviso visible: "Proyecto independiente. No está afiliado a Temporal Technologies" |
| Se filtran datos personales | Datos mínimos, acceso por sesión y borrado de cuenta |
| La banda azul pierde su significado | Se revisa la regla de la sección 7 en cada cambio visual |

## 14. Pendientes

**Necesitan una acción de Matías**

1. Crear las credenciales de Google (OAuth) y cargarlas en Vercel, antes de la fase 3.
2. Aceptar los términos de Neon en Vercel, si los pide, antes de la fase 3.
3. Conseguir a alguien con Temporal en producción que revise los niveles 4, 5 y 6. Se escribieron contra la documentación oficial y un servidor local, sin esa revisión.
4. Definir quién hace la revisión mensual de versiones y traducciones.
5. Autorizar la descarga del servidor de pruebas que salta el tiempo (`temporal-test-server`), para ejecutar tal cual las pruebas de la lección 4.1. Hoy esa lección figura como no probada.

**A confirmar**

- Si "Perdura" ya es una marca registrada. Los dominios .com, .dev, .io, .app y .org están tomados, y en GitHub existe una organización `perdura`.
- El plan gratuito de Vercel es solo para uso personal o no comercial. Si el sitio genera ingresos, hay que cambiar de plan.
