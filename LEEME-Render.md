# Cuestionario en pareja — versión sincronizada para Render

Esta versión ya no usa códigos de respuestas a mano: uno crea una **sala**,
el otro se une con el código o el enlace, cada quien responde en su teléfono
y la comparación aparece **sola** cuando los dos terminan.

## Archivos

- `server.js` — servidor Node.js + Express. Sirve la página y la API JSON
  (salas en memoria, caducan a las 24 h).
- `themes-AAAA-MM.js` — lotes mensuales de temas de pareja: un archivo
  por mes, con tantos temas como días tenga ese mes y sin repetir tema
  en ningún mes ni año. Diciembre de 2026 está escrito a mano (21 temas,
  días 11-31); los lotes de 2027 se generan con
  `tools/generar_lote_mensual.py`.
- `public/index.html` — la página: crear/unirse a sala, cuestionario,
  espera con actualización cada 5 segundos y comparativa automática.
- `package.json` — única dependencia: `express`.
- `render.yaml` — configuración del servicio web en Render.

## Pasos para desplegarlo en Render

1. **Crea una cuenta en Render** en https://render.com (puedes entrar con
   GitHub o con correo).
2. **Crea un repositorio en GitHub** (https://github.com/new), por ejemplo
   `cuestionario-en-pareja-sync`. No hace falta que sea público.
3. **Sube todos los archivos de este ZIP al repositorio** (manteniendo las
   carpetas: `server.js`, los `themes-AAAA-MM.js`, `package.json`,
   `render.yaml`, la carpeta `public/` con `index.html` y la carpeta
   `tools/`). En la web de GitHub: botón «Add file» → «Upload files» →
   arrastra los archivos → «Commit changes». También puedes descomprimir
   el ZIP y subir su contenido, o usar Git.
4. **En Render, crea el servicio web:**
   - Dashboard → «New +» → «Web Service».
   - Conecta tu cuenta de GitHub si te lo pide y elige el repositorio
     `cuestionario-en-pareja-sync`.
   - Render detecta `render.yaml` y rellena todo solo:
     - **Environment:** Node
     - **Build Command:** `npm install`
     - **Start Command:** `node server.js`
     - **Plan:** Free
   - Pulsa «Create Web Service».
5. **Espera a que termine el despliegue** (2 o 3 minutos la primera vez).
   Render te dará una dirección como
   `https://cuestionario-en-pareja-sync.onrender.com`.
6. **Abre esa dirección en tu teléfono y crea la sala.** Comparte el código
   de 8 caracteres (o el enlace que trae `?room=XXXXXXXX`) con tu pareja por
   WhatsApp. Cada quien responde en su teléfono y la comparación aparece
   sola cuando los dos terminen.

## Notas

- Cifrado de extremo a extremo: las respuestas se cifran en cada teléfono
  con ChaCha20-Poly1305 antes de enviarse; el servidor solo guarda un texto
  cifrado que no puede leer. La clave se deriva del código de sala (8
  caracteres, alfabeto imprimible de ASCII extendido) con PBKDF2-SHA256 y
  la sal de la sala. La comparativa la calcula cada teléfono en local.
- El plan gratuito de Render apaga el servicio si pasa un rato sin visitas;
  la primera vez que alguien abre la página después de ese rato puede tardar
  unos 30–60 segundos en despertar. Es normal en el plan gratis.
- Las salas viven solo en la memoria del servidor y caducan a las 24 horas.
  Si el servicio se reinicia, las salas abiertas se pierden y hay que crear
  una nueva.
- No se guarda nada de las respuestas después de caducar la sala: no hay
  cuentas, ni base de datos, ni registro.
- Si cambias el código en GitHub, Render vuelve a desplegar solo.
