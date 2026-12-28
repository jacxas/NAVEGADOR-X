# Plan de consolidación de repositorios Navegador X

## Autoridad de repositorios

| Repositorio | Rol | Tratamiento |
|---|---|---|
| `jacxas/NAVEGADOR-X` | Canónico | Recibirá la evolución consolidada |
| `cryptojacxas-ship-it/NAVEGADOR-X` | Fuente secundaria | Preservar; extraer cambios útiles con trazabilidad |

## Evidencia inicial revisada

- Los repositorios no están registrados por GitHub como forks entre sí.
- `jacxas/NAVEGADOR-X` tiene 207 rutas en el árbol inspeccionado.
- `cryptojacxas-ship-it/NAVEGADOR-X` tiene 219 rutas.
- En la comparación de árboles, las 207 rutas del primero aparecen en el segundo; se observaron 12 rutas adicionales y 44 rutas compartidas con contenido diferente.
- La fuente secundaria contiene cambios posteriores relacionados con Game Center, pruebas y persistencia IndexedDB.
- El último CI, CodeQL y despliegue Pages inspeccionado en la fuente secundaria terminó correctamente.
- El CI y el despliegue Pages inspeccionados en el repositorio canónico fallaron en typecheck. Los errores visibles incluyen incompatibilidad de tipo de pestaña en `src/App.tsx` y una propiedad no reconocida en `electron/main.ts`.
- El workflow canónico instaló dependencias con Node 22.24.0, mientras que paquetes Firebase declaraban Node >=24.12.0.
- La versión de escritorio y la versión web no deben considerarse equivalentes. El updater de escritorio aún requiere configuración y pruebas.

Esta evidencia es una fotografía inicial y debe refrescarse antes de cada migración.

## Secuencia obligatoria

1. Capturar SHAs, tags, ramas, releases y workflows de ambos repositorios.
2. Comparar rutas y contenido de los módulos divergentes.
3. Clasificar cada cambio: migrar, adaptar, reemplazar, descartar o investigar.
4. Identificar dependencias, contratos, configuración y pruebas asociadas.
5. Aplicar cambios selectivos en ramas del repositorio canónico.
6. Ejecutar typecheck, lint, unit, integration, build renderer y build Electron.
7. Abrir PRs pequeños con referencias al archivo o commit de origen.
8. Mantener el repositorio secundario sin cambios destructivos hasta validar releases e instaladores del canónico.
9. Solo después de estabilizar, decidir si el repositorio secundario queda archivado.

## Restricciones

- No borrar ni renombrar repositorios.
- No hacer push directo a `main`.
- No fusionar historiales no relacionados a ciegas.
- No copiar secretos, tokens, certificados ni archivos de entorno.
- No reemplazar archivos divergentes sin revisar el diff.
- No actualizar dependencias de forma masiva como efecto colateral.
- No declarar una migración terminada sin CI verde y artefactos verificables.

## Próximos módulos a comparar

1. `electron/main.ts` y configuración de Electron.
2. `src/App.tsx` y componentes asociados.
3. Game Center y sus pruebas.
4. persistencia IndexedDB / saveBroker.
5. kernel y contratos públicos.
6. workflows CI, Pages y release.
7. configuración del actualizador y metadatos de publicación.
