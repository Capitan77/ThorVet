# ThorVet · Clínica veterinaria

**Cuidamos a quienes más amas.**

Edición de portafolio para GitHub Pages. Basada en ThorVet V1.0.1. Conserva las 17 interfaces, los dos portales, el logotipo, el favicon, el splash animado V3, la identidad cromática, los temas y las transiciones.

## Publicar gratis

1. Extrae el ZIP. Sube **todo su contenido**, incluida la carpeta `assets`, a la raíz del repositorio público `ThorVet`. No subas el ZIP sin extraer, ni una carpeta contenedora adicional. `index.html` debe quedar en la raíz, al mismo nivel que `assets/`.
2. Confirma los archivos en la rama `main`.
3. En GitHub, abre **Settings → Pages → Build and deployment**. Selecciona **Deploy from a branch**, rama **main**, carpeta **/ (root)** y pulsa **Save**.
4. Una vez que GitHub termine de publicar, abre el enlace que aparece en Pages. Para el repositorio Capitan77/ThorVet, la URL esperada es `https://capitan77.github.io/ThorVet/`.

No requiere Node.js, Cloudflare, API keys, servidor propio, instalación de dependencias ni tarjeta bancaria. Abre desde HTTPS; no se admite ejecutar `index.html` con doble clic (`file://`).

## Acceso de prueba

| Rol | Correo | Contraseña |
|---|---|---|
| Cliente | cliente@thorvet.test | ThorVet2026! |
| Administrador | admin@thorvet.test | ThorVet2026! |

Las dos cuentas comparten la misma base de datos **dentro de un navegador**. Crea una cita como cliente, cierra sesión y entra como administrador para confirmarla; los cambios se conservan al volver a entrar. Las cuentas son ficticias.

## Diferencias con la edición local V1.0.1

- Esta edición no contiene el servidor ni la base de datos de la instalación original. No los reemplaza.
- SQLite se ejecuta dentro del navegador a través de sql.js (versión fijada 1.13.0, licencia MIT). Los archivos de la biblioteca se descargan automáticamente desde jsDelivr o unpkg y se almacenan en caché. La primera carga necesita acceso a uno de esos CDN gratuitos; no necesitas registrarte ni configurar nada.
- IndexedDB guarda la base de datos y la bandeja de demostración. Los cambios no se comparten entre dispositivos, navegadores, perfiles ni visitantes diferentes. Si se borran los datos del sitio, se perderán los cambios y se regenerará el conjunto de ejemplo.
- La verificación, las invitaciones y la recuperación de cuenta se simulan mediante `mailbox.html`. No hay envío de correo real. Las contraseñas se derivan con PBKDF2 y los permisos se aplican a las operaciones de la aplicación, pero **no existe una frontera de seguridad de servidor**. No ingreses información clínica, personal, financiera ni contraseñas reales.
- No procesa pagos reales ni emite comprobantes fiscales. Los reportes y comprobantes descargables son de demostración.
- El respaldo SQLite se descarga desde Configuración / Seguridad. No incluye restauración mediante interfaz.

## Verificación

Se ejecutaron comprobaciones de sintaxis y las siete pruebas funcionales de la lógica adaptada (ocho resultados TAP contando la suite): autenticación, registro y recuperación, permisos, citas, consulta clínica, vacunación, inventario, pagos, caja y configuración. Para esas pruebas se usó un adaptador de SQLite nativo en lugar de WebAssembly e IndexedDB, porque el entorno de creación no tiene acceso a los CDN. Queda pendiente la comprobación real del arranque de sql.js y del almacenamiento en el sitio publicado.
