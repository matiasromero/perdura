# Guía de estilo

Cómo se escribe Perdura. Vale para `src/i18n/`, `src/content/`, los simuladores y los `README.md` de `examples/`. `tests/style.spec.ts` controla lo que se puede buscar sin error.

El español es **rioplatense, con voseo**: el sitio lo usa sobre todo gente de Argentina. Los nombres de Temporal y el código van en inglés. El inglés dice lo mismo que el español.

## 1. Voseo

Antes de tocar un verbo: **¿quién hace la acción?** Si la hace quien lee, va de vos. Si la hace Temporal, el Worker, el servicio, el código o un cliente, va en tercera persona y no cambia: "Crea el presupuesto", "Cierra como **Canceled**", "Sigue con la espera".

| Forma | Regla | Ejemplo |
|---|---|---|
| Presente | -ás, -és, -ís | podés, tenés, elegís, sos |
| Imperativo | -á, -é, -í | iniciá, poné, elegí, hacé, seguí |
| Imperativo con un pronombre | sin tilde | comprobalo, ejecutalo, fijate, ponele |
| Imperativo negativo y subjuntivo | no cambian | "No pongas", "hasta que lo corrijas", "cuando quieras" |
| Lo que va a hacer quien lee | "vas a" + infinitivo | vas a poder, vas a ver |
| Pasado | pretérito simple, nunca "has visto" | mataste, terminó |
| Pronombres | vos y con vos, solo para contrastar; te, tu y tuyo no cambian | "que operás vos o pagás en Temporal Cloud" |

Los diálogos entre programas también van de vos: "Empezá la reparación 17."

Tono profesional y directo. Sin signos de exclamación, sin festejos, sin "por favor". No entran che, re, posta ni dale como muletilla.

**Largo:** una idea por frase, hasta unas 25 palabras y nunca más de 35. Primero la instrucción y después la condición.

**Comillas:** “ ” en el texto; rectas solo en código. Las « » quedan para lo que alguien escribió en el buscador.

## 2. Títulos que se repiten

Los `id` no se tocan nunca: son los enlaces.

| `id` | Título |
|---|---|
| `check` | Comprobá lo que entendiste. Idéntico en todas las lecciones |
| `takeaway` | Lo que te llevás. Idéntico en todas las lecciones |
| `run` | Uno que diga qué vas a hacer: "Matá un Worker a mitad de la copia". Si no hay uno mejor, "Comprobalo en tu máquina" |
| `extend` | Uno que diga qué vas a hacer: "Escribí el test que faltaba". Si no hay uno mejor, "Agregá un paso" |

## 3. Una palabra para cada cosa

| Concepto | Se dice | No se dice |
|---|---|---|
| El programa que corre | proceso | |
| Lo del negocio, en varios pasos | flujo; cada vez que ocurre, caso; desde la 1.2, Workflow | proceso |
| Terminate | cerrar a la fuerza (Terminate). "Terminar" nunca lleva objeto: la ejecución termina, nadie la termina | terminar una ejecución |
| Una ejecución | abierta hasta que termina, y después cerrada | |
| La que no puede avanzar | trabada | atascada |
| El código que no responde | colgado | |
| Poner código en producción | desplegar, despliegue | publicar, deployar |
| Paquetes, versiones, contratos | publicar | |
| Un Worker | alguien lo inicia y lo detiene; arranca, está corriendo, se cae, muere | encender, apagar |
| Lo que falla | falla, fallas | fallo |
| Reconoce un reintento | clave de idempotencia; en la 2.4, una vez presentada, “la clave” | clave, sola, en las otras lecciones |
| Cifra datos | clave de cifrado | clave, sola |
| Para entrar a un sistema | credenciales | claves |
| Una Activity que puede correr dos veces | puede repetirse sin daño | soporta o tolera repetirse |
| Heartbeat | Heartbeat; en palabras, señal de vida | aviso, latido |
| Un Timer o un Schedule | se dispara | vence |
| Un timeout o un presupuesto | vence | |
| Timeout | timeout es la opción de Temporal; plazo, la duración o el límite del negocio | |
| Prueba automática | test | prueba |
| Lo que alguien ensaya a mano | prueba, probar | |
| Child Workflow, ya presentado | hijo, hijos | children |
| Query | Query. Lo que filtra una lista, filtro | consulta |
| Trabajo de una cola | job | trabajo |
| Desarrollo, testing, producción | ambiente | entorno |
| Cantidad contada | conteo | cuenta |
| Lugar para una tarea en curso | slot | lugar |
| Lo que recibe un Workflow | argumento | entrada |
| El Temporal que operás vos | self-hosted | servidor propio |
| Resetear una Activity | resetear | reiniciar |
| Reiniciar un programa | reiniciar | resetear |
| Quien cobra | sistema de pagos | sistema de cobros |
| Repetición en el código | bucle; la primera vez, bucle (loop) | ciclo |
| Lo que escribe un programa | log, warning | registro, aviso |
| Pantalla de métricas | dashboard | tablero, panel |
| Declarar Workflows y Activities en un Worker | registrar | |
| Guardar un paso | guardar, anotar | registrar |
| Exponer una métrica | exponer | publicar |

La primera vez que un término aparece va con su explicación al lado; después, solo. El que se enseña en otra lección lleva `<Term>` o un enlace con `<Lesson>`.

## 4. Vocabulario

| Se dice | No se dice |
|---|---|
| acá, ahí | aquí, allí |
| después | luego, tras |
| apretar | pulsar |
| mail | correo |
| notebook | computadora portátil |
| levantar, instalar (un servidor) | montar |
| la visita del técnico | la cita |
| locales, cadena de locales | cadena de tiendas |
| el cadete | el mensajero |
| roles | papeles |
| alrededor de | cerca de (con cantidades) |
| responsables | dueños (de un servicio) |
| igual | de todos modos |
| estas lecciones | este curso |

Se quedan: computadora, agregar, costo, repuesto, mostrador, sucursal, presupuesto, historial, reintento, intento, cola, turno del Worker.

El final del camino da un **diploma**. Nunca se dice certificado ni certificación, salvo para aclarar que no lo es.

## 5. Lo que no se toca al reescribir

- Los nombres de Temporal y los estados: Workflow, Activity, Worker, Event, Signal, Update, Task Queue, Canceled, Terminated.
- El código, las salidas de terminal y los valores entre acentos graves.
- `id`, `to`, `path`, `right`, `href`, los slugs y los nombres de archivo.
- Los historiales grabados: no se inventan ni se retocan.
- Los números y sus unidades: 51.200, 0,042 USD, 5 s.
- Si una reescritura cambia lo que se dice, y no solo cómo, cambia también en inglés.
