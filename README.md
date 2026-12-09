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

## v3 · Cronograma completo, nodos compartidos, cifrado

- **Cronograma completo (dic 2026 → ene 2028)**: base documental, recopilación técnica, expediente SIGET, UIT (peor caso), JAXA y gestión. Presentación a SIGET y JAXA el **4 de enero de 2027**; aprobaciones tomadas con ≈3 meses por revisión y rondas de observaciones en el peor caso. Todo lo posterior al 4 de enero es **estimación de planificación** (estado «plan»), no plazo oficial: confirmar con cada entidad.
- **Avances**: documentos ya hechos al 100 %; T-042 60 %, T-040 15 %, T-010 10 %, etc. Edítalos desde la tarea.
- **Nombre obligatorio** para cualquier cambio; **exportación cifrada** (ZIP AES-256, contraseña aleatoria distinta por ZIP, se muestra una sola vez); **Agenda** (.ics / texto / HTML / PDF) sin detalles internos.
- **Nodos compartidos**: el workflow `.github/workflows/pages.yml` corre `scripts/research.mjs` cada 6 h (y en cada push), guarda `data/knowledge.json` y lo publica; la página lo carga al abrir y lo fusiona con la base de conocimiento local. Usa solo fuentes públicas (Wikipedia).
- **Edición en vivo entre personas** requiere Firebase (`config.js` → `firebaseDbUrl`); sin él, cada navegador guarda sus tareas localmente y el conocimiento de los nodos sí se comparte vía el workflow.
- Pruebas: pestaña **Salud** → «Ejecutar pruebas» (14 pruebas, con autorreparación de datos).

## v4 · Nube para todos (Firebase) y ground station

Para que **cada sesión vea lo mismo** (tareas, archivos, textos, conocimiento de los nodos) hace falta una base en la nube:

1. console.firebase.google.com → Crear proyecto → **Realtime Database** → Crear base (modo de prueba).
2. Copia la URL (`https://TU-PROYECTO-default-rtdb.firebaseio.com`) y pégala en `config.js` → `firebaseDbUrl`; haz commit.
3. Reglas mínimas recomendadas (el equipo escribe, solo bajo la sala del proyecto):
   `{ "rules": { "satelite-rf-2026": { ".read": true, ".write": true }, "satelite-rf-2026-files": { ".read": true, ".write": true } } }`
   Quien tenga el enlace de la página puede leer/escribir: no publiques la URL fuera del equipo.
4. Con eso se sincronizan tareas, archivos (original ≤ 3 MB + texto + resumen), síntesis y base de conocimiento. Cada archivo tiene 👁 (ver texto) y ⬇ (descargar original).

Cambios de alcance: se quitó la estructura/CAD (otra sección) y se agregó el grupo **8 · Ground station y presupuestos** (documentación, cotizaciones, comparación, presupuesto y aprobación).

## Cambios v6
- Sin clave al entrar: la nube guarda datos legibles. El cifrado queda solo en la exportación (ZIP AES-256, contraseña nueva por exportación).
- Botón "Exportar cronograma" (texto WhatsApp, .ics, HTML, PDF; sin detalles de nodos).
- Nodo Frecuencias: evalúa `data/bands.json` (hipótesis Art. 5, a verificar con CNAF/SIGET) y genera "Bandas candidatas".
- Centro de nodos (🧠): pantalla grande con documentos (ver/editar), indicaciones por nodo e interior privado cifrado (AES-256-GCM, clave de acceso solo del dueño; `data/interior.enc.json`).
- Visor de documentos tipo Word (páginas A4, descarga .doc/PDF), nodos continuos (sin pausa por nombre, temas infinitos, revisión rotativa) y pestaña 📈 Avance (evidencia en la nube).
- Cerebro por nodo (neuronas = datos reales generados), mente unificada y panel de estado dentro del Centro de nodos (interior privado).
- Explorador en vivo (🔍): entra a nodos, tareas, documentos, conocimiento, campos F03, pedidos, personas y actividad; las neuronas del cerebro son clicables.
