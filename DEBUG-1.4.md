# Debug 1.4 — Vincular dispositivos (local, sin desplegar)

Copia de trabajo: `~/workspace/cuestionario-sync-debug14/`
Producción intacta: no se desplegó a Render ni se publicó en GitHub.

## Diseño
- Vinculación con intercambio X25519 efímero: cada teléfono genera su
  par de claves; el servidor solo releva claves públicas con un código
  temporal de 8 caracteres, caducidad 10 minutos, un solo uso y límite
  de 3 fallos por IP. El secreto compartido se deriva en cada teléfono
  (Diffie-Hellman + BLAKE2b) y nunca viaja ni queda en el servidor.
- Compromisos honestos: quien conozca el código dentro de su ventana
  podría canjearlo antes que la pareja; un servidor malicioso podría
  sustituir claves públicas (MITM sin verificación fuera de banda).
- Secreto en reposo cifrado con secretbox y una clave local del
  dispositivo en localStorage. Limitación: esa clave vive en el mismo
  almacenamiento, así que protege ante copia suelta, no ante acceso
  completo a los datos de la app. Protección fuerte = Keystore nativo.
  El secreto solo se descifra en memoria al usarlo.
- Sala automática: código, sal y playerId derivados del secreto +
  fecha (Cuba UTC-4) con BLAKE2b con clave. Primer entrante crea,
  segundo se une, reentrar devuelve el mismo lugar. Código manual
  sigue como respaldo. Día completado: Jugar visible e inhabilitado,
  racha visible, sala cerrada no se recrea (410).
- Desvincular: borra secreto, clave local e id de dispositivo en ese
  teléfono. El otro teléfono conserva su copia hasta desvincularse;
  para revocar de verdad hay que volver a vincular (secreto nuevo).

## App debug
- Paquete `com.cry973r.enpareja.debug`, etiqueta «En pareja Debug»,
  convive con la real sin pisar datos.
- Apunta a `https://cuestionario-en-pareja-debug.onrender.com`
  (servicio aún no creado) y a `update-debug.json` en la pre-release
  `debug` (sin publicar; manifiesto local en la raíz de la copia).
- APK debug compilado localmente:
  `android/build/en-pareja-debug-1.4.0-debug.1.apk` (156.634 bytes,
  versionCode 1, misma firma).

## Pruebas
`npm test`: 111 OK, 0 fallos (97 anteriores + 14 nuevos de
vinculación, caducidad, un solo uso, derivación idéntica en ambos,
sala automática crear/unirse/reentrar y día completado 410).

## Falta para teléfonos reales
1. Crear rama `debug` y servicio Render de pruebas (o túnel local).
2. Publicar pre-release debug con APK + update-debug.json + deltas.
3. Instalar la debug en ambos teléfonos y probar: vincular, Jugar,
   comparativa, Terminar, día completado, desvincular y re-vincular,
   reinicio del servidor a mitad de partida.
4. Verificar en WebView real que libsodium expone scalarmult/
   generichash/secretbox (confirmado en el wrappers vendored).
