# 🎬 Cande-Prompt - Teleprompter Premium para Creadores de Contenido

**Cande-Prompt** es un teleprompter web de calidad cinematográfica, ultra-premium y de alto rendimiento, diseñado específicamente para streamers, podcasters y presentadores en vivo. 

A diferencia de los servicios de suscripción tradicionales de pago, Cande-Prompt es **completamente gratuito, funciona 100% en el lado del cliente (sin bases de datos externas) y cuenta con capacidades avanzadas de control remoto y seguimiento por voz**.

---

## ✨ Características Destacadas

*   **🎙️ Seguimiento por Voz Inteligente (Modo Flow)**: Utiliza la API nativa de reconocimiento de voz del navegador. Cande-Prompt escucha tu voz e irá avanzando palabra por palabra a tu ritmo de lectura exacto. Si te detienes a interactuar con tu chat o a responder preguntas, el texto se congela y te espera pacientemente.
*   **📱 Doble Pantalla / Panel de Control Remoto Local**: Abre una segunda pestaña con el hash `#remote` en tu segundo monitor (o el monitor de tu técnico/co-anfitrión) y toma el control de la transmisión en tiempo real. Puedes:
    *   Ver exactamente qué palabra está leyendo el locutor resaltada en tiempo real.
    *   Iniciar, pausar o reiniciar la velocidad de lectura.
    *   **¡Editar el guion en caliente!** Si corriges un error o añades texto desde el panel de control, el guion del presentador se actualizará instantáneamente en su pantalla sin interrupciones.
*   **📂 Soporte Multi-formato de Archivos Avanzado**: Importa tus archivos arrastrándolos al dashboard. Cande-Prompt soporta de forma nativa archivos de Texto Plano (`.txt`), Markdown (`.md`), Documentos de Microsoft Word (`.docx`) y Archivos PDF (`.pdf`), procesándolos íntegramente de forma segura y privada dentro de tu navegador.
*   **🪞 Modo Espejo (Hardware Mount)**: Soporte completo de volteo horizontal (eje X) y vertical (eje Y) para usar con cristales reflectores divisores de teleprompters físicos profesionales.
*   **👁️ Foco de Mirada Ajustable (Eye-Line Focus)**: Línea horizontal de guía y flechas brillantes laterales regulables para asegurar que tu mirada esté siempre fija en el objetivo de tu cámara.
*   **🎨 Estética de Alta Gama (Streamer Dark Mode)**: Diseñado en tonos súper oscuros con efectos de cristal esmerilado (*glassmorphism*) y gradientes suaves de alto impacto visual. Los colores están optimizados para evitar destellos reflejados en tu rostro o en tus gafas durante la transmisión.

---

## 🚀 Cómo Ejecutar en Local

1. Entra en la carpeta del proyecto `teleprompter cande`.
2. Haz doble clic en el archivo **`index.html`** para abrirlo en tu navegador.
3. *Recomendación:* Utiliza **Google Chrome** o cualquier navegador basado en Chromium para asegurar una compatibilidad del 100% con la API de reconocimiento de voz del sistema de seguimiento por voz.

---

## 🌐 Cómo Desplegar en Vercel (¡Y compartirlo con el mundo!)

Subir Cande-Prompt a Vercel es la mejor idea para convertirlo en un proyecto serio. Al estar subido en internet bajo protocolo seguro **HTTPS**, el navegador recordará los permisos del micrófono permanentemente, ofreciendo una experiencia idéntica a una aplicación nativa.

Puedes desplegarlo de forma **100% gratuita** en 2 minutos siguiendo estos sencillos pasos:

### Método A: Despliegue con un clic desde el Panel de Vercel (Recomendado)

1. Sube tu carpeta del proyecto a un repositorio tuyo en **GitHub** (por ejemplo, llámalo `cande-prompt`).
2. Entra en [Vercel](https://vercel.com/) y regístrate o inicia sesión con tu cuenta de GitHub (es gratis).
3. Haz clic en **"Add New"** -> **"Project"**.
4. Importa tu repositorio `cande-prompt`.
5. En la configuración de construcción (*Build & Development Settings*), déjalo todo por defecto (Vercel detectará automáticamente que es un sitio HTML/JS estático puro).
6. Haz clic en **"Deploy"**.
7. ¡Listo! Vercel te dará una URL segura como `https://cande-prompt.vercel.app` que podrás pasar a tus amigos, co-anfitriones o técnicos para que la usen en cualquier parte del mundo.

### Método B: Usando Vercel CLI (Línea de Comandos)

Si prefieres desplegarlo directamente desde tu terminal de Windows:

1. Abre PowerShell o tu terminal y asegúrate de estar en el directorio del proyecto.
2. Instala la herramienta de Vercel globalmente si no la tienes:
   ```bash
   npm install -g vercel
   ```
3. Ejecuta el comando de despliegue:
   ```bash
   vercel
   ```
4. Sigue las breves instrucciones en pantalla (iniciar sesión, dar nombre al proyecto). ¡Y listo, tu sitio estará online!

---

## ⌨️ Atajos de Teclado (En Pantalla de Lectura)

*   `Espacio`: Iniciar o pausar desplazamiento.
*   `Flecha Arriba (↑)` / `Flecha Abajo (↓)`: Aumentar o disminuir velocidad de scroll.
*   `Shift` + `↑ / ↓`: Aumentar o disminuir tamaño de la letra.
*   `R`: Reiniciar guion al principio.
*   `Esc`: Salir de la pantalla de lectura y volver al Dashboard.
*   *Tip:* Puedes hacer **clic en cualquier palabra** de la pantalla de lectura para saltar o rebobinar el teleprompter instantáneamente hasta esa posición.
