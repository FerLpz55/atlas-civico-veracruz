# Política de Seguridad

## Alcance

Esta aplicación es un cliente estático (React + Vite) desplegado en AWS Amplify Gen 3 sin base de datos propia ni almacenamiento de credenciales de usuario. Todas las consultas en vivo se realizan contra endpoints públicos de solo lectura (`sistemas.orfis.gob.mx`, `api.open-meteo.com`, `api.rainviewer.com`) bajo la política `Content-Security-Policy` declarada en `frontend/security/cspPolicy.mjs`.

## Defensa en profundidad en AWS Amplify Gen 3

En despliegues estáticos de Amplify Gen 3 con `spa_fallback`, el edge no procesa `customHttp.yml`. Por ello la aplicación combina:

1. **CSP y Referrer en el documento:** `frontend/vite.config.ts` inyecta `<meta http-equiv="Content-Security-Policy">` solo en `build`, y `frontend/index.html` incluye `<meta name="referrer" content="strict-origin-when-cross-origin" />`.
2. **Defensa anti-clickjacking en cliente:** `frontend/src/main.tsx` evita montar la app dentro de iframes de terceros (`window.self !== window.top`) y ofrece abrirla en ventana independiente.
3. **Política HTTP canónica:** `customHttp.yml` y `vite preview` emiten las cabeceras completas (`X-Frame-Options: DENY`, `frame-ancestors 'none'`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`). Para emitir estas cabeceras HTTP en producción se recomienda asociar una *CloudFront Response Headers Policy* delante del dominio propio.
4. **Sanitización de entradas y salidas:** neutralización de *CSV Formula Injection* en exportaciones, validación `https:` por lista blanca en URLs externas y migración de claves `localStorage` al prefijo `atlas-veracruz:*`.

## Reporte de vulnerabilidades

Si detectas un problema de seguridad (por ejemplo, XSS en el parser HTML de `frontend/dev-proxy/orfisPlugin.ts`, fuga en cabeceras CSP o exposición accidental de secretos):

1. **No** publiques el detalle en un Issue público.
2. Abre un reporte privado desde la pestaña **Security → Advisories** del repositorio en GitHub o contacta directamente a las personas mantenedoras.
3. Incluye pasos reproducibles y versión/commit afectado para atenderlo a la brevedad.
