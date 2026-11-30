# Acceso compartido multiusuario

## Presentación comercial y arqueo
- [ ] Integrar logos, portada oscura y accesos de ambos perfiles.
- [ ] Añadir QR y enlace externo; precios al final y futuras ventas/domicilios sin activarlos.
- [ ] Guardar pregunta y respuesta exactas y contexto consultado; mostrar historial, auditoría y tendencias centrales.
- [ ] Limpiar presentación educativa y verificar pruebas y recorrido con sesión.

- [x] Aprobar y aplicar la base segura con roles, RLS, importación atómica y auditoría append-only.
- [x] Cargar y verificar los 100 registros ficticios; crear el administrador permanente sin enviar invitaciones.
- [x] Verificar importación administrativa, rechazo de CSV inválido y denegaciones de escritura en la fase aprobada.
- [x] Sustituir la interfaz local por acceso con contraseña, espacio compartido protegido y cierre de sesión.
- [x] Mostrar auditoría compartida y limitar la importación visible al administrador; conservar validación y reglas de inventario.
- [x] Ejecutar build, 22 pruebas unitarias/de rutas y recorrido de interfaz con sesión administrativa.
- [x] Verificar P1–P8 y lecturas anónimas/RLS sin escrituras; inventario y auditoría quedaron iguales.
- [x] Confirmar por lectura 100 filas compartidas y el administrador permanente; consumo adicional registrado: 1,10 créditos.
- [x] No publicar, invitar, conectar servicios externos, ejecutar TRUNCATE ni borrar o limpiar audit_log.

## Verificaciones omitidas en esta fase de solo lectura

- Registro público, autopromoción, escrituras de vendedor, importaciones y rollback, inmutabilidad de auditoría y cualquier TRUNCATE: requieren escritura o borrado.
- Sesión de vendedor y persistencia entre usuarios distintos: no existe una identidad vendedor; no se creó una para evitar escrituras.
- Inicio de sesión mediante contraseña: se verificó el formulario y el acceso con una sesión administrativa verificada, no una contraseña real.

## Paquete consolidado solicitado
- [ ] Crear y cargar ventas simuladas octubre/noviembre 2026 en COP, separadas del inventario real.
- [ ] Añadir análisis administrativo: KPIs, porcentajes, comparación, tendencia, filtros y exportaciones.
- [ ] Sustituir encuesta por PQR con formulario y QR oficial; acceso en terminal.
- [ ] Desplegar fuentes retail antes de planes, diferenciando referencias no verificadas.
- [ ] Ordenar tarjetas por fecha descendente y stock descendente en empate.
- [ ] Incorporar voz en consulta y demo con revisión antes de enviar y estados de error.
- [ ] Verificar reglas con pruebas y recorridos administrativos/vendedor y revisar créditos.
