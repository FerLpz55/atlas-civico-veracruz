# Política de Seguridad

## Alcance técnico

Esta aplicación es un cliente estático (React + Vite) desplegado en AWS Amplify Gen 3, sin base de datos propia ni almacenamiento de credenciales de usuario. Todas las consultas en vivo se hacen contra endpoints públicos de solo lectura (`sistemas.orfis.gob.mx`, `api.open-meteo.com`, `api.rainviewer.com`) bajo la política `Content-Security-Policy` declarada en `frontend/security/cspPolicy.mjs`.

## Defensa en profundidad en AWS Amplify Gen 3

En despliegues estáticos de Amplify Gen 3 con `spa_fallback`, el edge no procesa `customHttp.yml`. Por eso la aplicación combina:

1. **CSP y Referrer en el documento:** `frontend/vite.config.ts` inyecta `<meta http-equiv="Content-Security-Policy">` solo en `build`, y `frontend/index.html` incluye `<meta name="referrer" content="strict-origin-when-cross-origin" />`.
2. **Defensa anti-clickjacking en cliente:** `frontend/src/main.tsx` evita montar la app dentro de iframes de terceros (`window.self !== window.top`) y ofrece abrirla en ventana independiente.
3. **Política HTTP canónica:** `customHttp.yml` y `vite preview` emiten las cabeceras completas (`X-Frame-Options: DENY`, `frame-ancestors 'none'`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`). Para emitir estas cabeceras HTTP en producción se recomienda asociar una *CloudFront Response Headers Policy* delante del dominio propio.
4. **Sanitización de entradas y salidas:** neutralización de *CSV Formula Injection* en exportaciones, validación `https:` por lista blanca en URLs externas y migración de claves `localStorage` al prefijo `atlas-veracruz:*`.

## Cómo reportar una vulnerabilidad

El reporte privado de vulnerabilidades de GitHub está activado en este repositorio. **No abras un issue público** con el detalle.

1. Entra a <https://github.com/FerLpz55/atlas-civico-veracruz/security/advisories/new> (también puedes llegar desde la pestaña **Security** → **Report a vulnerability**).
2. Si GitHub te pide iniciar sesión, hazlo con tu cuenta; el borrador del aviso queda visible solo para ti y para la persona mantenedora.
3. Describe el problema y guarda el borrador con **Submit report**. Si no puedes usar el formulario, escribe en privado a [@FerLpz55](https://github.com/FerLpz55) por mensaje directo en GitHub.

### Qué incluir

- Tipo de vulnerabilidad y qué permite hacer (por ejemplo: XSS en el visor de fotos, salto de CSP, fuga de datos en el proxy de desarrollo).
- Pasos para reproducirlo, con la URL, el navegador y el commit o fecha aproximada.
- Evidencia mínima: captura, fragmento de consola o petición HTTP. No hace falta explotarlo a fondo.
- Si lo deseas, una idea de corrección.

### Qué pasa después

- Confirmaremos la recepción del reporte en un plazo de **3 días hábiles**.
- Te avisaremos si el reporte aplica y compartiremos un plan de corrección estimado.
- Cuando el arreglo esté publicado, coordinaremos contigo la divulgación en el aviso de seguridad (y te daremos crédito si lo quieres).
- Si el reporte no aplica o queda fuera de alcance, te explicaremos por qué.

## Alcance de la revisión

**Dentro de alcance:**

- El sitio en producción (`rewind-2026.amplify.app`) y el código de este repositorio.
- La configuración de seguridad del cliente: CSP, sanitización, validación de URLs, deep-links, exportaciones CSV y el proxy local de desarrollo (`frontend/dev-proxy/orfisPlugin.ts`).
- Los workflows de GitHub Actions del repositorio.

**Fuera de alcance:**

- Vulnerabilidades en sistemas de terceros (ORFIS, INEGI, CONEVAL, Esri, RainViewer, Open-Meteo, GitHub, AWS). Repórtalas a su responsable.
- Pruebas de denegación de servicio, spam o ingeniería social.
- Ataques que requieran acceso físico o compromiso previo del dispositivo de la víctima.
- Cabeceras HTTP que dependen de la configuración de infraestructura ya documentada arriba (como `X-Frame-Options` en el borde de Amplify).

## Investigación de buena fe

Si investigas de buena fe, sin acceder a datos de otras personas, sin degradar el servicio y sin publicar el problema antes de que exista una corrección, no tomaremos acciones legales ni pediremos el bloqueo de tu cuenta por ello. Trata de usar datos de prueba y limita las pruebas al mínimo necesario.
