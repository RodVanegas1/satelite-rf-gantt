# Gantt RF · Satélite científico

Cronograma colaborativo (HTML puro, sin build) del área de radiofrecuencia: recopilación técnica,
arquitectura de enlaces, análisis regulatorio (SIGET / UIT / IARU) y expediente para SIGET.

- Arrastra una barra para moverla; arrastra sus bordes para cambiar la duración; clic para editar.
- Tareas, hitos, hitos "por confirmar", avance, responsable y notas por tarea.
- Historial de cambios ("Actividad"), export/import JSON y exportar a PDF (imprimir).
- Funciona sin servidor en modo local (localStorage) y con **edición en vivo** al conectar Firebase.
- **Dependencias y motor de coherencia:** cada tarea puede depender de otras. Si una se atrasa o se mueve, las dependientes se reprograman en cadena (casilla «Reprogramar en cadena»), los hitos heredan el avance de sus tareas y la pestaña Alertas avisa de incoherencias (termina antes que su base, avanza sin base, ciclos, atrasos, tareas listas para iniciar).
- **Red de fases:** vista animada de las fases y sus dependencias.
- **Archivos por sección:** carga PDF, DOCX, XLSX, CSV, TXT, MD, JSON. Se extrae texto en tu navegador, se genera un resumen y se detectan frecuencias, potencias, fechas, órbitas y modelos. Con una clave de API de Anthropic propia (⚙, se guarda solo en tu navegador) se habilita «Analizar con IA» y «Sintetizar sección».

> Nota: el motor de coherencia y el análisis base son reglas y estadística local, no un modelo de IA. La IA real solo se usa si cada persona agrega su propia clave. Con sincronización, solo se comparte el resumen y los datos extraídos, nunca el archivo.

## Confidencialidad

Este repo es público si usas GitHub Pages gratis. **No pongas aquí** datos del documento del proveedor
de la antena (está marcado "COMMERCIAL IN CONFIDENCE"), datos personales, ni credenciales.
Las tareas iniciales son genéricas a propósito.

## Edición en vivo (una sola vez, ~3 min)

1. En <https://console.firebase.google.com> crea un proyecto → **Build → Realtime Database → Create database**.
2. En la pestaña **Rules** pega esto y publica (cualquiera con la URL del Gantt puede editar):

   ```json
   { "rules": { "satelite-rf-2026": { ".read": true, ".write": true } } }
   ```

   Si cambias `room` en `config.js`, cambia también el nombre aquí. Usa un nombre difícil de adivinar.
3. Copia la URL de la base (`https://TU-PROYECTO-default-rtdb.firebaseio.com`) y:
   - pégala en `config.js` (`firebaseDbUrl`) y haz commit, **o**
   - abre el Gantt una vez con `?db=URL` (se guarda en ese navegador), **o**
   - usa el botón ⚙ dentro de la página.
4. El indicador arriba dice **● en vivo**. Los cambios aparecen en todos los navegadores en ~1 s.

Notas: la sincronización es por tarea (el último que guarda una tarea gana). La primera persona que conecta
sube las tareas iniciales si la sala está vacía.

## Estructura

- `index.html` – aplicación completa
- `config.js` – título, sala y URL de Firebase
