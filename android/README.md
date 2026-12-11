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

## Compilar

Sin Gradle: se compila con las herramientas del Android SDK
(`aapt2`, `javac`, `d8`, `zipalign`, `apksigner`) y un JDK 17.
El script de compilación vive fuera del repositorio, junto con la
clave de firma, para que las actualizaciones se instalen encima sin
borrar los datos de la app.

- Paquete: `com.cry973r.enpareja`
- minSdk 24, targetSdk 34
