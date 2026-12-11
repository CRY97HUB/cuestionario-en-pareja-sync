# App Android «En pareja»

Envoltorio Android del cuestionario en pareja: abre el servicio
sincronizado (https://cuestionario-en-pareja-sync.onrender.com) en un
WebView a pantalla completa, con icono propio y sin referencia al
navegador. La sala guardada, la racha y el historial viven en el
almacenamiento local de la app, igual que en la web. Los enlaces de
WhatsApp se abren en la app de WhatsApp.

## Descargar

El APK listo para instalar está en las *Releases* de este repositorio.
Android avisará de que viene de fuera de Play Store; es normal en una
app instalada a mano.

## Actualizaciones diferenciales

Desde la 1.1 la app se actualiza sola: al abrirse consulta
`update.json` en la última Release y, si hay versión nueva, descarga
solo el parche diferencial (`.delta`, formato ENP1: trozos copiados
del APK instalado más los bytes que cambiaron), reconstruye el APK
nuevo byte a byte, lo verifica por SHA-256 y pide instalarlo. Si el
parche no aplica, cae a la descarga completa.

## Compilar

Sin Gradle: se compila con las herramientas del Android SDK
(`aapt2`, `javac`, `d8`, `zipalign`, `apksigner`) y un JDK 17.
El script de compilación vive fuera del repositorio, junto con la
clave de firma, para que las actualizaciones se instalen encima sin
borrar los datos de la app.

- Paquete: `com.cry973r.enpareja`
- minSdk 24, targetSdk 34
