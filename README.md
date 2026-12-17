# NUTRIKOWI · Centro de control logístico (versión 2)

Herramienta web para registrar y analizar el ciclo completo de un tráiler: llegada a la planta de
Pueblo Mayo, lavado, mantenimiento y diésel opcionales, autorización, pesajes, carga, factura,
trayecto, operación en granja, descarga y regreso a planta.

Funciona en computadora, tablet y celular. **No usa servidores, bases de datos externas ni
servicios de pago**: los datos se guardan en el navegador (localStorage) y se respaldan en JSON.

---

## 1. Instalación y ejecución

Requisitos: **Node.js 18.18 o superior** (recomendado 20 o 22) y un navegador actualizado.

```bash
npm install        # sólo la primera vez
npm run dev        # abre http://localhost:5180
```

> El puerto es fijo (5180). Los datos del navegador están ligados a la dirección exacta; si la
> aplicación se abriera en otro puerto verías un espacio vacío (tus datos no se pierden, siguen
> en la otra dirección). **Si ya usabas la versión 1, ábrela en la misma dirección de siempre:
> tus registros se migran automáticamente.**

Otros comandos:

```bash
npm run build      # genera dist/ para publicarlo en un servidor estático interno
npm run preview    # sirve dist/ en http://localhost:5181
npm test           # pruebas de cálculos, migración, calculadoras y velocidad
npm run typecheck  # verificación de TypeScript
```

Junto al proyecto se entrega `NUTRIKOWI-centro-control.html`: la misma aplicación compilada en un
único archivo que se abre con doble clic. Guarda sus datos de forma independiente de `localhost:5180`.

---

## 2. Qué hay de nuevo en la versión 2

| Área | Cambios |
|---|---|
| Identidad visual | Centro de control en verde profundo, marfil y grafito; tipografía Inter incluida localmente (sin internet); ilustraciones SVG originales: full con dos tolvas, tolva rectangular, tolva cilíndrica, planta con silos y torre, granja porcina con silo de alimento, carretera. |
| Mapa del proceso | Recorrido ilustrado y cerrado: **Planta → carretera de ida → Granja → carretera de regreso → Planta**. Estaciones con estado (pendiente, en proceso, completada, no aplica), duración, espera, incidencias y paradas; decisiones en rombo con ramales opcionales; camión animado del tipo de la unidad en la actividad en curso; señales con los límites de velocidad y tramo de terracería proporcional. En celular, recorrido vertical. |
| Calculadoras | 8 herramientas: rendimiento, litros por viaje, litros por tonelada, costo de combustible, comparador, mantenimiento, ralentí y descarga. Fórmula visible, validación, copiar y **enviar el resultado a un viaje**. |
| Incidencias y paradas | Registro por viaje con tipo, horario, odómetro, lugar, motivo, motor, consumo (medido, estimado, sin consumo), desperfecto y efecto en la entrega. Las paradas **necesarias u operativas** se separan de las incidencias. |
| Velocidad | Velocidad promedio por trayecto y por tramo (carretera / terracería), velocidad máxima de telemetría (sólo si existe) y límites configurables con avisos para revisar el dato. |
| Análisis | Pestañas *Indicadores*, *Análisis del proceso* (mapa de calor, distribución, operativo vs. espera, variabilidad, rutas, incidencias, rendimiento, costos, faltantes; cada gráfico muestra los viajes que lo originan), *Comparador de viajes* y *Investigar y mejorar*. |
| Calidad de datos | Cada viaje es *incompleto*, *listo para revisión* o *validado*. Datos medidos y estimados se distinguen en todo el sistema. Vista de revisión en *Viajes*. |

---

## 3. Navegación

1. **Mapa del proceso** — centro de control del viaje y recorrido ilustrado. Desde aquí se abren
   los paneles de actividad, configuración, combustible, incidencias y revisión.
2. **Viajes** — historial, búsqueda, plantillas, eliminación, selección para comparar y la
   pestaña **Revisión de datos**.
3. **Calculadoras** — cálculos rápidos sin registrar un viaje.
4. **Incidencias** — registro por viaje, análisis de velocidad y resumen general.
5. **Análisis** — indicadores, análisis del proceso, comparador e hipótesis de mejora.
6. **Catálogos** — granjas, rutas, unidades, choferes, configuraciones, listas, tipos de
   incidencias y paradas (con su clase), tiempos de referencia y límites de velocidad.
7. **Respaldo** — CSV (viajes, incidencias y paradas, tramos), respaldo y restauración JSON.

---

## 4. Migración de datos de la versión 1

Al abrir la versión 2 con datos de la versión 1:

1. Se guarda una **copia exacta** de los datos originales en el navegador
   (`nutrikowi.cicloLogistico.respaldo-v1`). Se puede descargar desde *Respaldo*.
2. Las incidencias que estaban dentro de cada actividad pasan al registro **Incidencias y
   paradas**, vinculadas a la misma actividad, con la misma duración y descripción.
3. Los tipos de incidencia de la v1 se conservan en el nuevo catálogo (con una clase sugerida
   editable) y se agregan las nuevas categorías.
4. Tiempos, cantidades, catálogos, clasificaciones e hipótesis no cambian.
5. Los respaldos JSON de la v1 se pueden seguir importando; se convierten igual.

La clave de almacenamiento no cambia. Antes de actualizar se recomienda, de todas formas,
descargar un respaldo JSON desde la versión 1.

---

## 5. Reglas de cálculo

| Concepto | Regla |
|---|---|
| Campos vacíos | Se muestran como **pendientes**; nunca se convierten en cero. |
| Datos estimados | Los campos de kilómetros, litros, toneladas y pesos, y las duraciones capturadas, pueden marcarse *Medido / Estimado*. Un resultado que usa un dato estimado se presenta como estimación y no se mezcla con los medidos. |
| Duración | Fin − inicio (cruza la medianoche usando el día de cada hora); si no hay horarios, la duración capturada. |
| Actividades simultáneas | Duración del nodo y reparto del ciclo con la **unión** de intervalos; se reporta el solape. |
| Reparto del tiempo real | Cada minuto una sola vez: incidencia > espera > parada > operación > traslado; el resto es "sin registrar". |
| Paradas e incidencias | Clase del tipo de evento: *necesaria* y *operativa* = parada (no improductiva); *demora*, *falla* y *otra* = incidencia. Demoras y fallas vinculadas a una actividad la marcan como posible retraso. |
| Toneladas netas | (peso bruto cargado − tara) ÷ 1000; sin tara se usa el peso vacío del primer pesaje (se indica). |
| Consumo del ciclo | 1) total medido; 2) ida + regreso (+ toma de fuerza); 3) nivel inicial + cargados − nivel final. Los litros cargados nunca se usan como consumo. |
| Rendimiento · L/100 km · L/t | km ÷ litros de traslado · litros ÷ km × 100 · litros ÷ toneladas entregadas (sólo con datos medidos; si no, como estimación). |
| Costos | Costo consumido = litros × precio (de la carga o de referencia); por km y por tonelada entregada. |
| Velocidad | Promedio = km ÷ horas. Máxima = telemetría capturada. Si superan el límite configurado (80 km/h carretera, 35 km/h terracería por omisión) se muestra un aviso para revisar el dato. |
| Integridad | *Incompleto*: faltan horarios, km, litros, toneladas, datos de carga/descarga, costos o decisiones, o hay datos por corregir. *Listo*: todo lo requerido existe. *Validado*: acción explícita; cualquier edición posterior retira la validación. |
| Comparaciones | Se advierte cuando cambian ruta, granja, unidad, configuración, alimento o carga (>10 %). Nunca se declara automáticamente qué viaje o unidad es mejor. |

---

## 6. Datos reales y de demostración

El selector **Datos reales / Demostración** cambia de espacio. La demostración contiene datos
**ficticios** (folios `DEMO-…`) que nunca se mezclan con los reales ni aparecen en sus
indicadores o exportaciones. Los catálogos reales inician vacíos, salvo las tres configuraciones
de tráiler indicadas y los límites de velocidad, todos editables.

## 7. Respaldos — importante

El almacenamiento del navegador **no equivale a una base de datos centralizada**: se pierde si se
borran los datos de navegación, si se usa otro navegador o equipo, o en ventanas privadas.
Descarga un respaldo JSON al terminar cada jornada.

---

## 8. Estructura del código

```
src/
  types.ts                    Modelo de datos (versión 2)
  lib/proceso.ts              Los 17 pasos: campos, segmentos de tiempo y nodos
  lib/escena.ts               Coordenadas del recorrido ilustrado (planta, carreteras, granja)
  lib/calculos.ts             Cálculos por viaje (tiempos, solapes, combustible, costos, eventos, velocidad)
  lib/calidad.ts              Integridad de los datos y campos estimables
  lib/eventos.ts              Clases de incidencias y paradas, consumo asociado
  lib/velocidad.ts            Velocidad promedio por tramo y límites
  lib/calculadoras.ts         Funciones puras de las 8 calculadoras
  lib/analisis.ts             Filtros, agregados, composición por etapa y métricas del comparador
  lib/almacen.ts              Guardado local, migración v1 → v2 y respaldos JSON
  lib/exportar.ts             CSV de viajes, incidencias y paradas, y tramos
  lib/demo.ts, datosBase.ts   Datos de demostración (ficticios) y catálogos iniciales
  lib/*.test.ts               Pruebas
  state/Contexto.tsx          Estado global y persistencia
  components/Ilustraciones.tsx  Camiones, planta, granja y recorrido (SVG originales)
  components/MapaRecorrido.tsx  Mapa ilustrado (escritorio) y recorrido vertical (celular)
  components/Panel*.tsx       Paneles de actividad, configuración, combustible, incidencias y revisión
  components/EditorEventos.tsx  Registro de incidencias y paradas
  views/                      Pantallas; views/analisis/ contiene las pestañas de análisis
  assets/fuentes/             Inter (licencia OFL incluida)
  styles.css                  Identidad visual
```

Para modificar el proceso (agregar un campo o un paso) edita `src/lib/proceso.ts`; para mover una
estación en el mapa, `src/lib/escena.ts`.

---

## Versión publicada

La aplicación compilada está en `docs/` y se publica con GitHub Pages en
**https://sebas04l.github.io/Nutrikowi/**. Los datos de los viajes no se suben a GitHub: cada
navegador guarda los suyos (descarga respaldos JSON desde *Respaldo*).

---

## Prototipo: Plataforma de Logística y Taller

Demostración de interfaz (sin servidor ni base de datos) en `docs/plataforma/`. Se abre con doble
clic en `docs/plataforma/index.html` y funciona sin internet: Chart.js, Lucide y las fuentes Fira
están incluidas en `docs/plataforma/vendor/`. Al publicarse con GitHub Pages queda en
**https://sebas04l.github.io/Nutrikowi/plataforma/**.

Módulos: Inicio, Flotilla, Taller, Llantas, Inventario, Solicitudes de material, Reportes y
Administración (con análisis asistido simulado). Todos los datos son ficticios; los cambios se
guardan en el navegador y se pueden borrar con *Restablecer demostración*.

| Archivo | Contenido |
|---|---|
| `css/styles.css` | Sistema de diseño (colores, tipografía, componentes, responsive) |
| `js/data.js` | Datos de demostración generados de forma determinista |
| `js/store.js` | Estado de la demostración (localStorage) |
| `js/ui.js` | Formato, etiquetas de estado, modales, avisos y gráficos |
| `js/views/*.js` | Una pantalla por módulo |
| `js/app.js` | Navegación, búsqueda general y notificaciones |

---

## Prototipo: ERP Nutrikowi (materias primas, flejes y diésel, supervisión de patio, capacitación)

Vista previa en `docs/erp/`. **`docs/erp/NUTRIKOWI-ERP.html`** es un solo archivo con todo
incluido: se abre con doble clic y funciona sin internet. (`index.html` usa Chart.js, Lucide,
fuentes y logotipo de `docs/plataforma/`.) Con GitHub Pages queda en
**https://sebas04l.github.io/Nutrikowi/erp/**. Todos los datos son ficticios.

El ERP tiene módulos; arriba se cambia entre ellos. El almacenista solo ve Materias primas.

### Módulo Capacitación (solo Jefe de Seguridad Industrial)

- **Personal**: padrón de trabajadores (número, nombre, grupo o área, puesto, ingreso, CURP
  opcional). Alta una por una o pegando columnas desde Excel; baja sin perder el historial. Por su
  puesto y grupo el sistema sabe qué cursos le corresponden a cada uno. Incluye la **matriz**
  trabajadores × cursos y el catálogo editable de grupos y puestos.
- **Kardex** de cada trabajador: porcentaje al día, lo que sigue (vencido → nunca tomado → por
  vencer), cursos requeridos con última fecha, vencimiento y folio DC-3, e historial completo.
  Se descarga en PDF con firmas.
- **Cursos**: nombre, norma o clave, interno o externo, si lleva constancia DC-3, vigencia (o "no
  vence"), duración, proveedor y a quién aplica (todo el personal, grupos o puestos). Días de aviso
  para "por vencer" configurables.
- **Registrar**: una capacitación ya impartida (fecha de aplicación y de vencimiento automática,
  editable o "no aplica") o una sesión a futuro. Selector de participantes con el filtro "a quiénes
  les falta". Al guardar, cada asistente queda registrado y recibe folio DC-3 si aplica.
- **Programa**: cada sesión es como una orden de trabajo (CAP-0001…): se programa con sus
  convocados, se pasa lista y se cierra; quien falta sigue pendiente. "Necesidades sin programar"
  agrupa por curso a quien lo debe y arma la sesión en un clic. Lista de asistencia en PDF.
- **Tablero**: personal al día, vencidos, nunca tomados, por vencer, sesiones próximas, horas-hombre
  y DC-3 del año; quién atender primero; estado por área y por curso; tendencia mensual; vencimientos
  de 60 días. Reporte de cumplimiento en PDF.
- **Calendario** mensual (y agenda) con sesiones programadas, realizadas, canceladas y los días en
  que vence cada curso.

No genera el formato oficial DC-3; lleva el control de qué cursos la requieren y su folio.

### Módulo Supervisión de patio (Supervisor de patio y Jefe de Seguridad Industrial)

- **Supervisor de patio** (botón «Supervisor de patio» en «Ver como»): solo ve *Registrar
  hallazgo* y *Mis reportes*. Lo que registra llega al jefe como solicitud pendiente (HZ-####);
  todavía no es orden de trabajo. En *Mis reportes* sigue cada solicitud: esperando, aprobada
  (con su número de orden y estado) o no aprobada (con el motivo del jefe). Puede retirar una
  solicitud mientras siga pendiente.
- **Por aprobar** (solo jefe, con contador): tarjetas de lo pendiente ordenadas por urgencia, con
  fotos, historial del equipo y carga del responsable propuesto. «Revisar y aprobar» deja ajustar
  urgencia, responsable, fecha compromiso y acción correctiva; al aprobar se crea la orden de
  trabajo y, si se elige, se descarga su PDF. «No aprobar» pide un motivo que ve el supervisor.

- **Registrar hallazgo**: fotos (cámara del celular, archivo o arrastrar; hasta 6), descripción
  breve, seguridad industrial o mantenimiento, tipo de hallazgo, área y equipo (con alta en línea),
  fecha, grado de urgencia (crítica, alta, media, baja), acción correctiva recomendada,
  responsable (con alta en línea) y fecha compromiso calculada con el plazo de la urgencia. La
  vista previa avisa si el equipo ya tuvo hallazgos y cuántas órdenes tiene el responsable.
- **Órdenes de trabajo**: cada hallazgo es una orden. Lista por prioridad (urgencia, vencidas y
  fecha compromiso) o tablero por estado; filtros por estado, área, responsable y urgencia. La
  ficha muestra fotos, historial, avances, cierre con foto de evidencia, reapertura, corrección y
  la orden en PDF con espacio para firmas.
- **Reportes semanal y mensual**: nuevos, cerrados, cerradas a tiempo, activas y vencidas;
  lectura automática; tendencia de 12 periodos; hallazgos por área y por tipo; antigüedad de
  las órdenes activas; equipos que se repiten; desempeño por responsable y evidencia fotográfica.
- **PDF con un clic**: portada, resumen, gráficas, órdenes activas por prioridad, evidencia
  fotográfica, desempeño y fotos de antes y después. Cada semana, a la hora que se programe, el
  reporte de la semana anterior queda listo para descargar.
- **Catálogos**: áreas, equipos, tipos de hallazgo, responsables, plazos por urgencia y programa
  del reporte semanal.

Las fotos subidas se reducen a 1280 px y se guardan en el navegador (IndexedDB). Las fotos de la
demostración son ilustraciones. El PDF se arma en el navegador con jsPDF y html2canvas-pro
(incluidas en `docs/plataforma/vendor/`, licencia MIT).

### Módulo Flejes y diésel (solo Jefe de Seguridad Industrial)

- **Registrar carga**: fecha, flejes anteriores, flejes nuevos (los que hagan falta por carga),
  unidad (con alta de unidad nueva), actividad (con alta de actividad nueva), litros, chofer,
  kilometraje u horómetro, observaciones y responsable. En vivo revisa que los flejes encontrados
  sean los que se dejaron en la carga anterior (falta o sobra alguno), que los nuevos no se hayan
  usado, el recorrido desde la última carga y el rendimiento contra lo normal de la unidad.
- **Bitácora de cargas** con la cadena de flejes de cada carga y sus alertas. Cualquier carga se
  puede corregir o borrar desde su ficha.
- **Unidades**: registro individual de cada unidad (litros del mes, rendimiento de 30 días,
  último fleje y lectura) con ficha completa, alta, edición y baja.
- **Reportes semanal y mensual**: litros y costo por unidad, rendimiento contra su normal,
  diésel de más, flejes que no cuadran, tendencia de 12 periodos, litros por actividad y por
  chofer, comparando contra el periodo anterior.
- **Catálogos**: actividades, choferes y operadores, responsables y tipos de unidad (con su forma
  de medir, km u horas); alta, corrección y baja de cada opción. Corregir el nombre de un chofer
  corrige su historial. También el precio del litro y los porcentajes de las alertas.

Cálculo: recorrido = lectura actual − lectura de la carga anterior. Rendimiento = recorrido ÷
litros (km/L; montacargas y cargadores en L/h). Lo normal de cada unidad es la mediana de sus
cargas anteriores; abajo de 15 % es alerta y abajo de 30 % es grave.

### Módulo Materias primas

- **Almacenista**: registra la recepción (llegada, descarga, producto, remisiones, enviado,
  recibido, procedencia, propiedad, placas y chofer). Un visor de báscula calcula en vivo la
  diferencia en kg y %, la compara con la tolerancia del producto y muestra el castigo.
- **Jefe de Seguridad Industrial**: bandeja de revisión ordenada por gravedad, hallazgos
  automáticos (faltante fuera de tolerancia, sobrante, remisión duplicada, chofer reincidente,
  unidad con varios choferes, faltante sistemático del origen, espera larga), historial del chofer
  y de la procedencia, y dictamen con causa, decisión y observaciones.
- **Reportes**: valor del faltante y castigo cobrable, hallazgos explicados en texto, reincidencia
  por chofer, placas, procedencia, producto y propiedad (con ficha de cada uno), tendencia semanal,
  matriz chofer × procedencia, distribución de diferencias, espera contra merma y causas
  dictaminadas.
- **Catálogos** (jefe): bodegas y proveedores, choferes, unidades, guardias, e insumos con sus
  tolerancias, precios y reglas de revisión. Alta, edición, baja y reactivación; nada se borra.
  Corregir un nombre corrige su historial. Lo que el almacén captura y no existe se da de alta
  como "Nuevo por revisar"; el jefe lo aprueba o lo une con el registro correcto. Usar a alguien
  dado de baja se marca en la revisión. La pestaña "Causas y dictámenes" deja agregar, corregir o
  dar de baja las causas de una diferencia, los dictámenes (con su color) y las opciones de
  propiedad de la mercancía.

Cálculo: diferencia = recibido − enviado. Castigo = faltante por encima de la tolerancia del
producto × precio por tonelada.

### Versión en la nube (usuarios reales)

El mismo ERP puede funcionar con cuentas reales y datos en la nube, gratis (Supabase Free +
Cloudflare Pages). Cada persona entra con usuario y contraseña y solo ve lo de su puesto; los
permisos los aplica la base de datos. El jefe da de alta usuarios, descarga respaldos en Excel y
ve el espacio usado. Sin internet, lo capturado se guarda en el equipo y se sube al volver la
conexión. Instalación paso a paso en [`nube/README.md`](nube/README.md).
