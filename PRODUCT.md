# Product

<!-- impeccable:product-schema 1 -->

## Platform

web (prototipo estático en `docs/`, sin servidor; datos de demostración en el navegador)

## Users

- **Almacenista** (planta): registra cada recepción de materia prima al llegar la unidad. Trabaja
  de pie, en tablet o computadora de almacén, con prisa y guantes. Sólo captura; no revisa.
- **Jefe de Seguridad Industrial**: revisa cada recepción, completa observaciones, clasifica la
  causa del faltante y dicta qué se hace (castigo, reclamación, investigación).
- **Dirección / gerencia de planta**: consulta los reportes para entender dónde se pierde dinero.

## Purpose

Detectar y explicar las diferencias entre lo que envía el proveedor o la bodega y lo que llega a
la planta (toneladas enviadas contra recibidas). Cada tonelada faltante es dinero perdido. El
sistema calcula la diferencia y el castigo, marca anomalías y genera reportes interactivos por
chofer, placas, procedencia, producto y propiedad, con énfasis en la reincidencia.

## Capture fields

Fecha de llegada, fecha de descarga, producto, remisiones, enviado, recibido, diferencia
(calculada), procedencia, propiedad, placas de la unidad, chofer.

## Constraints

- No debe sentirse como Excel: reportes dentro de la aplicación, interactivos y explicados.
- Fácil para el almacenista; análisis estricto para el jefe.
- Usa el logotipo NUTRIKOWI (naranja, `docs/plataforma/assets/logo-nutrikowi.png`).
- Todos los datos del prototipo son ficticios.

## Terminology

Recepción, remisión, enviado / recibido (toneladas), diferencia, faltante, sobrante, tolerancia,
castigo (faltante por encima de la tolerancia, valorizado), procedencia (proveedor o bodega),
propiedad, placas, chofer, reincidencia, dictamen.
