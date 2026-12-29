# Política de Seguridad

## Alcance

Esta aplicación es un cliente estático (React + Vite) desplegado en AWS Amplify Gen 3 sin base de datos propia ni almacenamiento de credenciales de usuario. Todas las consultas en vivo se realizan contra endpoints públicos de solo lectura (`sistemas.orfis.gob.mx`, `api.open-meteo.com`, `api.rainviewer.com`) bajo la política `Content-Security-Policy` declarada en `customHttp.yml`.

## Reporte de vulnerabilidades

Si detectas un problema de seguridad (por ejemplo, XSS en el parser HTML de `frontend/dev-proxy/orfisPlugin.ts`, fuga en cabeceras CSP o exposición accidental de secretos):

1. **No** publiques el detalle en un Issue público.
2. Abre un reporte privado desde la pestaña **Security → Advisories** del repositorio en GitHub o contacta directamente a las personas mantenedoras.
3. Incluye pasos reproducibles y versión/commit afectado para atenderlo a la brevedad.
