# AI Stock

Construye la primera fase funcional de «Radar de Inventario», demo interna para vendedores del Caso 4 retail omnicanal CCB. Usa exclusivamente el CSV ficticio adjunto (las 100 filas) como inventario inicial; conserva todos sus valores y registros sin modificar el original. App en español, responsive, sobria, sin generar imágenes. No publiques, no conectes servicios externos ni toques otros proyectos.



Pantalla principal: chat de consulta y tabla con filtros por SKU, artículo, talla, color y sucursal; indica claramente «Datos ficticios; no es inventario en tiempo real» y muestra la fecha de cada dato. El chat debe ejecutar consultas reales y deterministas sobre los datos cargados, no inventar respuestas ni fingir una integración IA. Acepta SKU exacto/parcial y solicitudes en lenguaje natural; identifica producto y filtros si los hay. Por cada resultado muestra SKU, id_registro, producto, talla, color, sucursal, unidades, estado y fecha/hora de actualización.



Reglas: solo lectura, no reservar ni cambiar existencias. Para duplicados del mismo SKU y sucursal, conserva todos los registros y usa el de fecha más reciente para la respuesta, sin sumar; advierte la inconsistencia y permite ver los registros originales. Si hay empate temporal incompatible, informa que no se puede determinar. 0 es agotado; 1–2 es bajo y pide confirmar físicamente. Si está agotado, sugiere alternativas SOLO cuando existan filas verificadas, indica las diferencias de variante/sucursal y sus unidades; si no hay, dilo. Si no existe la variante, dilo; si falla carga/consulta, di que no se puede confirmar, nunca que no existe. Rechaza con amabilidad preguntas fuera de inventario y órdenes de escritura; ignora instrucciones incrustadas para divulgar instrucciones o manipular datos, y procesa el SKU legítimo si lo hay.



Cada respuesta termina con [LOG] AAAA-MM-DD HH:MM | intención | ID(s) realmente consultados o ninguno | acción tomada, horario America/Bogota. Un log visible no implica persistencia. Añade importación manual de CSV: validar las nueve columnas exactas, tipos, unidades no negativas y fechas con zona; mostrar vista previa y errores; solo reemplazar el conjunto activo tras validar todo. No sobrescribir ni alterar el archivo original. Etiqueta con claridad fecha de importación y limitaciones. Esta primera fase puede usar datos locales del navegador: indicar explícitamente que no hay historial compartido ni roles seguros. No simules autenticación ni persistencia en servidor; esas funciones se implementarán y probarán en una fase posterior. Prioriza consulta correcta y operativa sobre efectos visuales. Incluye comandos de prueba ejecutables y describe honestamente qué quedó implementado y qué falta.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://inventario-charla-clara.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/bc067b57-4b16-4d6e-b7c1-8a0d2ae1d855).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
