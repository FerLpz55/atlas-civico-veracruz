## Resumen

Describe brevemente qué resuelve o agrega este Pull Request.

## Tipo de cambio

- [ ] Corrección de error (bug fix)
- [ ] Nueva funcionalidad / mejora de UX
- [ ] Actualización o validación de datos oficiales (2026)
- [ ] Documentación / infraestructura / CI

## Fuentes oficiales consultadas (obligatorio si toca datos)

- Enlace oficial (ORFIS / INEGI / CONEVAL / SEFIPLAN):

## Checklist de verificación

- [ ] `npm run check` pasa con 0 errores (`typecheck`, `check:arch`, `test`, `validate:data`)
- [ ] `npm run build` termina con código 0
- [ ] Probado en escritorio (`1440×900`) y móvil (`390×844`) con 0 errores en consola (si aplica)
- [ ] Sin imports de `lucide-react` ni llamadas directas de UI a `src/api/*`
- [ ] Actualicé `customHttp.yml` si agregué dominios externos nuevos
