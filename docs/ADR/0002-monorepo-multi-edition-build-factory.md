# ADR-0002: Monorepo multi-edition y Build Factory

- Estado: Aceptado para diseño; implementación pendiente de revisión por PR.
- Fecha: 2026-12-27
- Repositorio canónico: `jacxas/NAVEGADOR-X`
- Fuente secundaria de migración: `cryptojacxas-ship-it/NAVEGADOR-X`

## Contexto

La familia Navegador X requiere doce ediciones mantenibles sin duplicar el núcleo ni dispersar la autoridad del proyecto entre repositorios independientes. Actualmente existen dos repositorios con historiales separados, código divergente y distinto nivel de permisos administrativos.

## Decisión

1. `jacxas/NAVEGADOR-X` será el único repositorio canónico y la fuente de verdad a futuro.
2. `cryptojacxas-ship-it/NAVEGADOR-X` se tratará como fuente de migración y archivo de referencia hasta completar la consolidación.
3. No se crearán repositorios por edición.
4. Las doce ediciones serán perfiles declarativos sobre un núcleo compartido: `base`, `red`, `violet`, `green`, `black`, `blue`, `gold`, `gamer`, `stream`, `tube`, `social`, `play`.
5. Una Build Factory producirá los artefactos de cada edición desde la misma base de código.
6. Las diferencias de la fuente secundaria se migrarán selectivamente, con revisión de código, tests y procedencia; no se copiará el árbol completo a ciegas.
7. Los contratos públicos del kernel permanecen congelados. Cualquier cambio requiere ACR con hipótesis, justificación, impacto y evidencia.
8. Las modificaciones se realizarán en ramas y PRs. No se harán cambios directos a `main` durante la consolidación.

## Arquitectura lógica objetivo

- `apps/desktop`: shell y aplicación de escritorio.
- `core`: kernel, runtime, event bus, scheduler, capability registry y policy engine.
- `ai-core`: orquestador, agentes, proveedores, herramientas, verificación y gobernanza.
- `editions`: doce perfiles, branding, feature flags y políticas específicas.
- `services`: networking, traducción, búsqueda y actualizaciones.
- `build-factory`: validación de perfiles, matriz de builds y packaging.
- `tests`: unit, integración, seguridad, E2E y validación por edición.
- `docs`: ADRs, arquitectura, migración y releases.

Esta estructura es un destino lógico; no autoriza mover o renombrar módulos existentes sin inventario y plan de migración.

## Separación de actualizaciones

- Core updater: aplicación empaquetada, Electron/Chromium, preload, módulos nativos y UI local.
- Feature updater: únicamente datos declarativos verificados y compatibles.
- Los paquetes ejecutables remotos no se habilitan por defecto.
- Integridad, firma, compatibilidad, activación atómica, health-check y rollback son requisitos antes de habilitar actualizaciones autónomas.

## Gobierno y seguridad

- Los agentes de desarrollo no comparten permisos con el AI Core disponible al usuario final.
- Ningún agente aprueba sus propios cambios.
- El contenido web se considera input no confiable.
- Publicaciones estables, cambios de credenciales, borrado de datos y acciones de producción requieren controles explícitos.
- Cada operación privilegiada debe quedar auditada.

## Criterios de aceptación

- Un único repositorio canónico con permisos administrativos del propietario del proyecto.
- Los dos historiales originales preservados y trazables.
- Inventario de diferencias y decisiones de migración revisadas.
- Doce perfiles validados por esquema.
- Build Factory produce doce artefactos identificables sin colisión de identidad.
- Tests comunes y específicos aprobados.
- Actualizaciones por edición con verificación de integridad y rollback probado.
- CI, análisis de seguridad y builds reproducibles aprobados.

## Consecuencias

Se reduce la fragmentación operativa y se centraliza la gobernanza. La consolidación requiere trabajo de migración porque ambos repositorios no comparten una relación Git de fork confirmada y no se debe asumir que sus historiales se pueden fusionar automáticamente.
