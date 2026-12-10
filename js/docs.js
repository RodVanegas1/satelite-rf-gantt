/* Automatización de documentos: (1) clasifica solo cada archivo subido en su sección, (2) el nodo Documentalista crea los documentos
   que faltan (borradores con lo confirmado y lo pendiente señalado), (3) el nodo Planificador sube el avance SOLO cuando hay evidencia. */
const SECKW=[ // [fragmento del nombre de la sección, palabras clave ponderadas]
 ["Base documental",["guía","guia","resumen de requisitos","plantilla","memoria","manifest","estudio regulatorio"]],
 ["Recopilación técnica",["transceptor","transmisor","receptor","uhf","vhf","icd","ants","isis","interface control","datasheet","hoja de datos","especificaciones","frecuencias soportadas"]],
 ["Arquitectura de enlaces",["enlace","telemetría","telemetria","telecomando","uplink","downlink","tt&c","arquitectura","diagrama de bloques","balance de enlace","eirp"]],
 ["Análisis regulatorio",["cnaf","atribución","atribucion","reglamento de radiocomunicaciones","art. 5","eess","srs","clasificación del servicio","iaru"]],
 ["Expediente y SIGET",["siget","f03","gt-inaderth","gt-dae","expediente","oficio","solicitud de frecuencias","formulario"]],
 ["UIT",["uit","itu","api","coordination request","spacecap","gims","mifr","inscripción","inscripcion","notificación"]],
 ["JAXA",["jaxa","kibo","kibō","iss","seguridad de lanzamiento","safety","lanzamiento","launch","deployer"]],
 ["Gestión",["cronograma","gantt","calendario","vacaciones","agenda","proyección","proyeccion"]],
 ["Ground station",["ground station","estación terrena","estacion terrena","cotización","cotizacion","presupuesto","proveedor","rotor","antena de seguimiento","cotizar"]]
];
function classifyDoc(name,text){
  const G=[...new Set(Object.values(tasks).map(t=>t.group))]; const hay=(String(name)+" "+String(text||"").slice(0,20000)).toLowerCase(); let best=null,bs=0;
  for(const [frag,kws] of SECKW){ const g=G.find(x=>x.includes(frag)); if(!g)continue; let sc=0;
    for(const k of kws){ const nm=String(name).toLowerCase().includes(k)?6:0; const c=Math.min(8,(hay.split(k).length-1)); sc+=nm+c*(k.length>4?1:.5) }
    if(sc>bs){ bs=sc; best=g } }
  return bs>=2?best:null }
/* ---------- plantillas (nunca inventan: lo que falta queda como [PENDIENTE]) ---------- */
const fv=(id,label)=>{ const e=forms[id]; return e&&e.v?e.v+(e.st==="conf"?"":" (por confirmar)"):`[PENDIENTE: ${label}]` };
const TK=id=>tasks[id];
function docOficio(){ return `# Oficio de consulta a SIGET — BORRADOR
Fecha de presentación prevista: ${TK("M-003")?TK("M-003").start:"4 de enero de 2027"}

**Asunto:** Consulta sobre el procedimiento y el formulario aplicables a la solicitud de frecuencias de enlace de un satélite científico (CubeSat) y su estación terrena.

**Solicitante:** ${fv("1.1","nombre del solicitante")}
**Representante legal / apoderado:** ${fv("1.4","representante legal")}
**Dirección para notificaciones:** ${fv("1.5","dirección para notificaciones")}
**Correo / teléfono:** ${fv("1.7","correo")} / ${fv("1.3","teléfono")}

## Descripción de la misión
Satélite científico tipo CubeSat que recopilará datos de radiación y de campo electromagnético para estudio científico. Los datos serán recibidos por la estación terrena del propio equipo; no se pretende ofrecer recepción pública. Aplicación declarada: ${fv("2.6","aplicación")}

## Datos técnicos disponibles (solo lo confirmado)
| Dato | Valor |
|---|---|
| Banda mencionada por el equipo | UHF (banda amplia; frecuencias exactas pendientes de confirmar) |
| Frecuencia central de Tx (satélite) | ${fv("2.38","frecuencia de Tx del satélite")} |
| Modelo del transceptor | ${fv("2.8","modelo del transceptor")} |
| Antena del satélite | ISISPACE ANTS1 — rango de operación declarado por el fabricante 145–868 MHz (no equivale a frecuencia autorizada) |
| Altitud / tipo de órbita | ${fv("2.36","altitud")} / ${fv("2.37","tipo de satélite")} |
| Nombre del satélite | ${fv("2.33","nombre del satélite")} |

## Preguntas a SIGET (la consulta formal la presenta la Universidad)
1. ¿Qué trámite aplica a un satélite propio de una institución académica/científica y a su estación terrena?
2. ¿Cuál formulario está vigente para este caso: GT-InAdERTH-F03 o GT-DAE-3?
3. ¿Qué documentación administrativa y técnica se debe adjuntar?
4. ¿Qué tasas y plazos de revisión aplican? (el equipo estima unos 3 meses de revisión)
5. ¿Cómo participa SIGET, como Administración de El Salvador, en la presentación ante la UIT (API / solicitud de coordinación) y qué datos necesita del equipo?
6. ¿Qué bandas del CNAF vigente están disponibles para el servicio que corresponda (investigación espacial, exploración de la Tierra por satélite u operaciones espaciales)?
7. Si se llegara a operar en el servicio de aficionados por satélite, ¿qué requisitos nacionales aplican? (la coordinación IARU es condicional)

Atentamente,
${fv("1.4","representante legal")}
[Firma y sello — lo realiza la persona autorizada]
`}
function docCotizacion(){ return `# Solicitud de cotización — Estación terrena (ground station) — BORRADOR
Respuesta solicitada antes del: ${TK("G-004")?TK("G-004").end:"8 de enero de 2027"}
Solicitante: ${fv("1.1","nombre del solicitante")} · Contacto: ${fv("1.7","correo")} / ${fv("1.3","teléfono")}

Se solicita cotización de equipos y servicios para una estación terrena de comunicaciones satelitales de órbita baja. (Este documento es para proveedores: no incluye detalles confidenciales del proyecto.)

## Rubros a cotizar (a ajustar con el diseño de la estación, tarea G-002)
1. Radio / transceptor compatible con la banda y modulación definidas.
2. Antena(s) y, si aplica, sistema de seguimiento (rotor y controlador).
3. Preamplificador / amplificador, filtros y protecciones (si el diseño lo requiere).
4. Cableado, conectores y accesorios de RF.
5. Computadora de control y software de seguimiento/decodificación.
6. Estructura, soporte y montaje.
7. Instalación, puesta en marcha y capacitación.

## Parámetros de referencia (los definitivos se completan con el diseño)
| Parámetro | Valor |
|---|---|
| Frecuencia / banda | ${fv("2.17","frecuencia central de Tx de la estación")} |
| Ancho de banda | ${fv("2.18","ancho de banda")} |
| Polarización | ${fv("2.22","polarización")} |
| Ganancia de antena | ${fv("2.23","ganancia")} |
| Ubicación del sitio | ${fv("2.9","ubicación")} |

## Información que debe incluir la oferta
Precio unitario y total por rubro · impuestos · plazo de entrega a El Salvador · garantía · vigencia de la oferta · condiciones de pago · soporte técnico.
`}
function docIndiceJaxa(){ const F=Object.values(files).filter(f=>!f.gen||true).sort((a,b)=>a.name.localeCompare(b.name));
  return `# Índice del paquete de documentos para JAXA — BORRADOR
Presentación prevista: ${TK("M-J3")?TK("M-J3").start:"2027-01-04"} · Confirmar con JAXA el formato exacto antes de enviar.

## Documentos disponibles en el repositorio del equipo (${F.length})
${F.map(f=>`- [${f.gen?"generado":"subido"}] ${f.name} — sección: ${f.group||"sin clasificar"}`).join("\n")||"- (ninguno todavía)"}

## Verificación (lo marca una persona)
- [ ] Parámetros de RF confirmados (frecuencias, potencia, modulación)
- [ ] Formulario F03 completo y confirmado (${fmStats().conf}/${fmStats().total} campos)
- [ ] Respuesta/criterio de SIGET sobre procedimiento y banda
- [ ] Documentación de seguridad solicitada por JAXA
`}
function docProyeccion(){ const all=Object.values(tasks), ms=all.filter(t=>isMs(t)).sort((a,b)=>a.start<b.start?-1:1), G=[...new Set(all.map(t=>t.group))].sort();
  const pr=g=>{ const L=all.filter(t=>t.group===g&&!isMs(t)); return L.length?Math.round(L.reduce((x,t)=>x+prog(t),0)/L.length):0 };
  return `# Proyección de fechas — peor caso — generado ${new Date().toLocaleDateString("es-SV")}
Presentación a SIGET y JAXA: 4 de enero de 2027 (vacaciones del equipo 24 dic – 3 ene). Aprobación de documentos estimada en ≈3 meses por revisión.
Todo lo marcado «plan» es estimación de planificación, no plazo oficial.

## Avance por sección
${G.map(g=>`- ${g}: ${pr(g)} %`).join("\n")}

## Hitos
${ms.map(t=>`- ${t.start} — ${t.name} (${prog(t)} %${t.status==="plan"||t.type==="mt"?" · estimado":""})`).join("\n")}
`}
function docF03(){ return `# Hoja de llenado F03 (GT-InAdERTH-F03) — estado\n${fmStats().conf} confirmados · ${fmStats().filled} llenos · faltan ${fmStats().missing} de ${fmStats().total}\n\n| Campo | Etiqueta | Valor | Estado |\n|---|---|---|---|\n${F03.map(f=>{ const e=forms[f.id]; return `| ${f.id} | ${f.label} | ${e?String(e.v).replace(/\|/g,"/"):""} | ${e?(e.st==="conf"?"confirmado":"propuesto"):(f.human?"lo hace el firmante":"PENDIENTE")} |` }).join("\n")}\n`}
const numIn=(id,re)=>{ const e=forms[id]; if(!e)return null; const m=String(e.v).match(re||/[\d.]+/); return m?parseFloat(m[0]):null };
function docArq(){ return `# Arquitectura de comunicaciones y matriz de enlaces — BORRADOR
Estado: la arquitectura aún NO está definida por el equipo (¿TC, TM y datos científicos comparten radio y banda o usan enlaces separados?). No se asume nada: lo pendiente se marca.

## Diagrama lógico (a confirmar)
Estación terrena ⇄ Satélite · segmentos: telecomando (subida), telemetría (bajada), datos científicos (bajada).

## Matriz maestra de enlaces
| Enlace | Dirección | Función | Frecuencia | Modulación | Potencia | Estado |
|---|---|---|---|---|---|---|
| L-01 Telecomando (TC) | Tierra → satélite | Comandos de operación | ${fv("2.17","frecuencia de subida")} | ${fv("2.4","modulación")} | ${fv("2.16","potencia")} | No definido |
| L-02 Telemetría (TM) | Satélite → Tierra | Estado y salud | ${fv("2.38","frecuencia de bajada")} | ${fv("2.4","modulación")} | [PENDIENTE] | No definido |
| L-03 Datos científicos | Satélite → Tierra | Radiación y campo electromagnético | [PENDIENTE] | [PENDIENTE] | [PENDIENTE] | No definido |
| L-04 Otros | Según arquitectura | Por definir | [PENDIENTE] | [PENDIENTE] | [PENDIENTE] | No definido |

## Datos conocidos
- Banda UHF mencionada por el equipo (no es una frecuencia concreta).
- Antena del satélite: ISISPACE ANTS1; rango declarado por el fabricante 145–868 MHz, 50 Ω, potencia RF máxima en puertos 2 W (no son bandas autorizadas).
- Los datos serán recibidos por la estación terrena del propio equipo.

## Pendiente (responsable)
Modelo y frecuencias del transceptor (Mauricio) · integración antena–transceptor · estación terrena (equipo de estación) · volumen de datos y modo de descarga (carga útil).
`}
function docReg(){ return `# Análisis regulatorio preliminar — BORRADOR
Nada aquí es una autorización. Lo no confirmado queda como hipótesis.

## Clasificación del servicio por enlace (hipótesis)
| Servicio | ¿Posible? | Condición |
|---|---|---|
| Investigación espacial (SRS) | Posible | Si la misión estudia científicamente el entorno espacial |
| Exploración de la Tierra por satélite (EESS) | Posible | Si se observan características de la Tierra o fenómenos terrestres |
| Operaciones espaciales (TT&C) | Por analizar | Según servicio y disposiciones aplicables |
| Aficionados por satélite | Condicional | Solo con operación genuina de aficionados; lo educativo/científico no la autoriza |
El sensor no determina el servicio del transmisor: se analiza enlace por enlace.

## Autoridades y roles
- **SIGET**: autoridad nacional; autorizaciones de satélite y estación terrena; Administración de El Salvador ante la UIT.
- **UIT**: marco internacional; API (publicación anticipada) y CR (solicitud de coordinación) según banda, servicio y notas del Cuadro de atribución; presentación electrónica (SpaceCap/GIMS) por la Administración.
- **IARU**: coordinación técnica solo para el servicio de aficionados; no otorga permisos legales; estado: condicional / por determinar.

## Verificaciones antes de fijar frecuencia
1. CNAF vigente de El Salvador. 2. Art. 5 y notas del Reglamento de Radiocomunicaciones. 3. Compatibilidad con el hardware. 4. Potencia, ancho de banda y emisión. 5. Coordinación requerida.
No fijar 433/435 MHz u otra frecuencia por costumbre.

## Fuentes (verificar de nuevo antes de presentar)
SIGET https://www.siget.gob.sv/ · UIT https://www.itu.int/en/ITU-R/space/ · IARU https://www.iaru.org/reference/satellites/
`}
function docBalance(){ const f=numIn("2.38",/[\d.]+/), alt=numIn("2.36",/[\d.]+/); const fspl=(f&&alt)?(32.44+20*Math.log10(alt)+20*Math.log10(f)).toFixed(1):null;
  return `# Balance de enlace — plantilla de cálculo — BORRADOR
Entradas (de la hoja F03; las «por confirmar» no son definitivas):
| Parámetro | Valor |
|---|---|
| Frecuencia del enlace de bajada | ${fv("2.38","frecuencia")} |
| Altitud de la órbita | ${fv("2.36","altitud")} |
| Potencia del transmisor | ${fv("2.16","potencia")} |
| Ganancia de antena (estación) | ${fv("2.23","ganancia")} |
| Ganancia de antena (satélite) | [PENDIENTE: ficha de la antena y su configuración] |
| Pérdidas de cable/conectores | [PENDIENTE] |
| Sensibilidad / figura de ruido del receptor | [PENDIENTE] |

## Fórmulas
- Pérdida en espacio libre: FSPL(dB) = 32.44 + 20·log10(d_km) + 20·log10(f_MHz)
- EIRP(dBW) = Ptx(dBW) + Gtx(dBi) − pérdidas
- Margen = Prx − sensibilidad del receptor

## Resultado preliminar
${fspl?`FSPL a ${alt} km y ${f} MHz (distancia mínima, cenit): ${fspl} dB — preliminar: usa datos por confirmar; la distancia real varía con la elevación.`:"Sin frecuencia y altitud numéricas todavía: no se calcula nada."}
`}
function docExped(){ const st=fmStats(), S=F03SEC; const sec=(k)=>{ const s=st.bySec[k]; return s?`${s.p}/${s.n} llenos, ${s.c} confirmados`:"—" };
  return `# Expediente técnico preliminar — índice y estado — BORRADOR
Campos del F03: ${st.conf} confirmados · ${st.filled} llenos de ${st.total}.

| # | Sección del expediente | Estado |
|---|---|---|
| 1 | Solicitud formal (institución, representante, petición) | F03 §1: ${sec("S1")} |
| 2 | Memoria descriptiva (objetivo científico y funcionamiento) | Borrador del oficio con la descripción de la misión |
| 3 | Matriz de frecuencias | Ver Arquitectura_de_Comunicaciones_y_Matriz_de_Enlaces (frecuencias pendientes) |
| 4 | Fichas de radio (transmisor, receptor, modulación, potencia) | F03 §2: ${sec("S2")} |
| 5 | Fichas de antenas | Datos del fabricante (ANTS1) disponibles; configuración pendiente |
| 6 | Arquitectura de enlaces | Borrador; pendiente de definición |
| 7 | Balance de enlace | Plantilla lista; faltan entradas |
| 8 | Información orbital | F03 estación B: ${sec("B")} |
| 9 | Estación terrestre | F03 estación A: ${sec("A")} |
| 10 | Anexos regulatorios | Análisis regulatorio preliminar |
`}
function docAdmin(){ return `# Checklist de datos administrativos — BORRADOR\nSin esto SIGET no puede identificar al solicitante.\n\n${F03.filter(f=>f.sec==="S1").map(f=>{ const e=forms[f.id]; return `- [${e&&e.st==="conf"?"x":" "}] ${f.id} ${f.label}: ${e?e.v+(e.st==="conf"?"":" (por confirmar)"):"[PENDIENTE]"}`}).join("\n")}\n- [ ] Firma y sello de la persona autorizada\n- [ ] Constancia de representación (si aplica)\n`}
function docDatos(){ const P=(id,l)=>forms[id]?`${forms[id].v}`:"[PENDIENTE]"; return `# Solicitud de datos al equipo — generada ${new Date().toLocaleDateString("es-SV")}
Necesitamos estos datos CONFIRMADOS para completar el formulario SIGET F03 y el expediente. Responder en líneas «Campo: valor» (los nodos las leen solos).

## Mauricio (transceptor)
Marca del transceptor:
Modelo del transceptor:
Frecuencia de uplink:
Frecuencia de downlink:
Modulación:
Velocidad de Tx (Mbps):
Potencia nominal:
Ancho de banda:
¿UHF ya seleccionado?:
## Integración / órbita
Nombre del satélite:
Operador del satélite:
Altitud del satélite:
Inclinación y periodo:
Tipo de satélite (Geoestacionario / No Geoestacionario):
Posición orbital:
## Carga útil científica
Tipo de radiación (ionizante / partículas / otra):
Campo electromagnético a medir:
Volumen de datos y modo de descarga:
## Estación terrena
Nombre del sitio:
Ubicación de la estación:
Departamento:
Municipio:
Latitud:
Longitud:
Marca de la antena:
Modelo de la antena:
Ganancia de la antena:
Polarización de la antena:
Altura de la estructura:
Altura del emplazamiento:
## Dirección del proyecto
Nombre completo del solicitante:
Representante legal:
NIT:
Teléfono:
Correo:
Dirección para notificaciones:
Tipo de uso (Regulado Comercial / Comunitario / Privado / Oficial):

Estado actual: ${fmStats().filled}/${fmStats().total} campos del F03 con valor.
`}
function docGS(){ const A=F03.filter(f=>f.sec==="A"); return `# Documentación de la ground station — BORRADOR
${A.map(f=>{ const e=forms[f.id]; return `- ${f.id} ${f.label.replace("A · ","")}: ${e?e.v+(e.st==="conf"?"":" (por confirmar)"):"[PENDIENTE]"}`}).join("\n")}

Notas: la estación recibe los datos del propio equipo (no recepción pública). Los datos de equipos se completan con las cotizaciones elegidas (tareas G-003 a G-006).
`}
function docFinal(){ return `# Checklist de revisión final del paquete (antes de vacaciones) — BORRADOR
Objetivo: paquete congelado el ${TK("M-004")?TK("M-004").start:"2026-12-23"}; presentación el 4 de enero de 2027.
- [ ] F03 completo y confirmado (${fmStats().conf}/${fmStats().total})
- [ ] Oficio a SIGET revisado y firmado
- [ ] Parámetros de RF confirmados por Mauricio
- [ ] Ningún dato supuesto presentado como definitivo
- [ ] Formulario vigente (F03 / GT-DAE-3): lo confirma la Universidad ante SIGET (no es tarea del área RF)
- [ ] Paquete JAXA revisado
- [ ] Copia de respaldo cifrada exportada
`}
function docBandas(){ const B=(typeof BANDS!=="undefined"&&BANDS)||null; if(!B)return "# Bandas candidatas (Art. 5)\nPendiente: el nodo Frecuencias aún no cargó data/bands.json.";
 const rows=B.bandas.map(b=>{ const r=bandVerdict(b); return `| ${b.mhz[0]}–${b.mhz[1]} | ${b.servicios} | ${b.art5} | ${r.inR?"Sí":"No"} | ${r.v} | ${b.riesgo} | ${b.verificar.join("; ")} |`}).join("\n");
 return `# Bandas candidatas dentro del rango de trabajo (Art. 5) — BORRADOR
${B.aviso}

Rango de la antena (${B.antena.nombre}): ${B.antena.min}–${B.antena.max} MHz. ${B.antena.nota}.

| MHz | Servicios (hipótesis) | Art. 5 / uso | ¿En rango? | Viabilidad preliminar | Riesgo | Por verificar |
|---|---|---|---|---|---|---|
${rows}

## Reglas
- No se fija ninguna frecuencia (campos 2.17/2.38 del F03) hasta decidirlo el equipo y verificar CNAF y Art. 5 vigente.
- IARU es condicional y no es autorización legal.
- La Universidad se encarga de confirmar con SIGET el formulario válido (F03 o GT-DAE-3), de la consulta formal, de los datos personales y de la firma y fecha. El área RF solo entrega los datos técnicos y la frecuencia.
- Pendiente de RF: ajustar y verificar la frecuencia (Art. 5 y CNAF). La ground station estará en Key Institute (campos 2.9 y 2.10 confirmados).
`}
function docSug(){ return `# Opciones y sugerencias para la reunión — BORRADOR (hipótesis por verificar)
Elaborado por los nodos (Frecuencias, Investigador, RF/Enlace) con fichas públicas de fabricantes y guías de la UIT/NASA. NO son decisión ni autorización. Todo se verifica contra el Art. 5 vigente y el CNAF de SIGET. Misión: investigación científica (radiación y campos electromagnéticos).

## 1. Frecuencias sugeridas (de más a menos defendible para uso científico)
| Prioridad | Banda (MHz) | Uso | Por qué | Cuidado |
|---|---|---|---|---|
| 1 | 401–402 | Telemetría descendente (operación espacial, s-E) | Atribución primaria a operación espacial; en el rango de ANTS1 | Pedir al fabricante del radio una frecuencia personalizada; notas al pie |
| 2 | 400.15–401 | Telemetría/datos descendentes (investigación espacial s-E) | Atribuida a investigación espacial; en rango de ANTS1 | Límites de densidad de flujo; coordinación UIT |
| 3 | 449.75–450.25 | Telemando ascendente (investigación espacial E-s) | Atribuida a operación/investigación espacial | Coordinación obligatoria (nota 5.286); trámite más largo |
| 4 | 137–138 | Telemetría descendente | Operación espacial primaria | Fuera del rango declarado de ANTS1 (145–868 MHz); congestión |
| 5 | 435–438 | Descendente | Es el valor por defecto de varios radios comerciales | Servicio de aficionados, estatus secundario; solo si la misión califica como aficionados |
| 6 | 144–146 | Ascendente | Valor por defecto de radios comerciales | Servicio de aficionados; no apto para misión científica no amateur |
| Futuro | 2200–2290 (banda S) | Datos científicos de alta velocidad | Mayor ancho de banda | Otra antena/radio; mayor costo |

UHF y el rango de la antena no son frecuencias autorizadas. IARU es condicional y no es autorización legal.

## 2. Transceptor (pregunta para Mauricio)
| Opción | Banda | Potencia | Modulación / protocolo | Nota |
|---|---|---|---|---|
| EnduroSat UHF Transceiver II | 400–403 o 435–438 MHz | 30 dBm (comercial) / 33 dBm (aficionado) | GMSK, 1.2–19.6 kbps; AX.25 y CSP; AES-256 | Cubre 400–403: encaja con las bandas 1–2 |
| ISIS TRXVU (opción UHF/VHF) | Subida 145.8–146 / bajada 435–438 (por defecto); otras frecuencias requieren aprobación de ISISpace | Ver hoja de datos | BPSK (por defecto) o GMSK | Defectos en bandas de aficionados; pedir frecuencia personalizada |
| ISIS UHF dúplex (267–273 / 312–322 MHz) | Fuera del rango de ANTS1 | 27 dBm | BPSK/FSK, AX.25 | No encaja con la antena ANTS1 |
Sugerencia: confirmar el modelo que aportará Mauricio y pedirle que admita 400–402 MHz.

## 3. Respuestas sugeridas a las 7 preguntas pendientes
1. Transceptor: modelo, potencia (≥1 W suficiente para LEO), banda configurable. Sugerencia: EnduroSat UHF II o TRXVU con frecuencia personalizada.
2. Banda/frecuencia: partir de 401–402 MHz (descendente); definir ascendente aparte; decidir el equipo y verificar CNAF/Art. 5.
3. Órbita: altura aproximada 400 km (campo 2.36) e inclinación 51° (2.35) ya cargados; confirmar con el lanzador y los pasos sobre El Salvador (unos 4 a 6 por día, de 5 a 10 min cada uno, por calcular).
4. Antena/radio de la estación terrena: Yagi circular o cruzada UHF con rotor y radio SDR o TNC; cotizar (tarea G-002/G-003).
5. Protocolo: AX.25 con GMSK o BPSK a 9.6 kbps como base; cifrado de la carga científica con AES-256 si el radio lo permite (nota: el cifrado puede restringir la atribución a aficionados).
6. Sensores: tipo de radiación aún indefinido (confirmar dosímetro/contador Geiger o detector de partículas) y magnetómetro/sensor de campo eléctrico; estimar volumen de datos por órbita.
7. Antena del satélite ANTS1: rango declarado 145–868 MHz, 50 Ω, 2 W; en 401–402 MHz está dentro del rango; confirmar el patrón y la integración con el fabricante.

## 4. Qué decidir en la reunión
- Banda preferida (1.ª y 2.ª opción) y si hay ascendente aparte.
- Modelo del transceptor y si acepta frecuencia personalizada.
- Tipo exacto de radiación a medir.

## 5. Datos nuevos de la reunión (9 dic 2026) y puntos por aclarar
Recibido del equipo: órbita LEO a unos 400 km (el PDF del link budget usa 51.6°, tipo ISS); antena terrestre Yagi cruzada (polarización circular); potencia de las antenas del satélite 2 W; Mauricio pasó la lista de materiales de la antena; presupuesto de la ground station entregado la semana pasada y en revisión, falta presentarlo formalmente; solo se hizo la búsqueda, aún no se piden cotizaciones (mínimo 3 por rubro, posible fin el próximo año); respuesta de proveedores unos 3 meses; aprobación de Key unos 1 mes; entrega unos 3 meses e instalación unos 4 meses después.
Por aclarar (detectado por los nodos):
- Potencia: 2 W equivalen a 33 dBm; 30 dBm son 1 W. El link budget usa 30 dBm (1 W). Confirmar cuál es la potencia real de salida y cuál va en el F03.
- Banda: el link budget usa 435–438 MHz (GomSpace NanoCom AX100U, rango de fábrica 430–440 MHz), que es banda de aficionados (secundaria). Para una misión de investigación científica las bandas 401–402 / 400.15–401 MHz son más defendibles, pero el AX100U no llega a ellas. Decidir si la misión califica como aficionados o si se cambia de radio. No fijar frecuencia sin CNAF y Art. 5.
- Antena terrestre: el link budget supone una antena Molinete de 2.5 dBi sin rotor; el presupuesto del Excel usa Yagi cruzada con rotor (13–14 dBic si se afina). Actualizar el link budget con la ganancia real de la Yagi y el apuntamiento.
- Antena del satélite: el link budget usa dipolo de 0 dBi; la lista de Mauricio y la ANTS1 (145–868 MHz) deben confirmarse como la antena definitiva.
- El link budget marca como [DATO ASUMIDO] varias pérdidas, temperaturas y la eficiencia del protocolo; son supuestos, no medidas.
- Con la Yagi hay ganancia de sobra: el margen de bajada (+2.3 dB con LNA) mejoraría; recalcular.

## 6. Fuentes
NASA spectrum guidance for smallsats (2015); ISIS TRXVU Option Sheet 03_00; UIT, Regulatory Procedures for Small Satellites; fichas públicas de EnduroSat e ISIS.
`}
function docFrec(){ return `# Evaluación de la frecuencia de trabajo definida: 436.5 MHz — BORRADOR
Frecuencia definida por el proyecto (presupuesto de enlace del equipo, 9 dic 2026; autorizada por Rodrigo): portadora central 436.5 MHz dentro de 435–438 MHz, enlace UHF único half-duplex (Tx y Rx en la misma frecuencia), GMSK BT=0.5, 4.8 / 9.6 / 19.2 kbps, canal de 25 kHz.

## 1. Evaluación técnica (valores del presupuesto de enlace del equipo)
| Parámetro | Valor | Observación |
|---|---|---|
| Órbita | LEO circular 400 km, 51.6° | Inclinación por confirmar con el lanzador |
| Distancia oblicua a 10° / 90° | 1,439.4 km / 400 km | |
| Pérdida en espacio libre a 10° | 148.41 dB | 137.29 dB en el cenit |
| Doppler máximo | ±10.51 kHz | El radio y el software de la estación deben compensarlo |
| Bajada con LNA (9.6 kbps, 10°) | Margen +2.3 dB (cierra) | Sin LNA: −1.1 a −2.1 dB (no cierra) |
| Subida con 5 W en tierra | Margen +11.4 dB (cierra) | El mínimo teórico es 0.37 W |
| Pase promedio | 345 s | Unos 4 a 5 pases por día (supuesto) |
| Datos netos por pase | 0.19 a 0.35 MB | Unos 0.8 a 1.7 MB por día |
Estimación aritmética: si la potencia real del satélite es 2 W (33 dBm) y no 1 W (30 dBm), el margen de bajada mejora unos 3 dB, manteniendo las demás pérdidas. Falta confirmar cuál es la potencia real.
El enlace cierra con LNA en el mástil; sin LNA no cierra. Varios parámetros son supuestos del propio presupuesto.

## 2. Evaluación regulatoria (hipótesis, no verificada en el RR vigente ni en el CNAF)
- 435–438 MHz es el segmento típico del servicio de aficionados por satélite, con estatus secundario: no debe causar interferencia ni reclama protección.
- La misión es de investigación científica, no de aficionados. Usar esta banda requiere que SIGET confirme el servicio y el tipo de permiso aplicable. IARU es condicional y no es autorización legal.
- Sin confirmación, riesgo: que la banda no ampare la misión. Veredicto: técnicamente viable; regulatoriamente CONDICIONADA.

## 3. Plan B (si SIGET no la ampara)
- 401–402 MHz (operación espacial) o 400.15–401 MHz (investigación espacial), con un radio que llegue a esas frecuencias (el GomSpace AX100U de fábrica cubre 430–440 MHz; EnduroSat UHF II cubre 400–403 MHz). Habría que rehacer el balance de enlace.

## 4. Decisión y siguiente paso
- Frecuencia de trabajo: 436.5 MHz, definida. Se carga al F03 (2.17, 2.38) como propuesta del proyecto, con la advertencia regulatoria.
- La consulta formal a SIGET la hace la Universidad: llevarle esta evaluación.
- Pendiente: confirmar potencia real (2 W o 1 W), ganancia de la Yagi y recalcular el balance con ella.
`}
function docCoh(){ const L=(typeof coherenciaDatos==="function"?coherenciaDatos():[]); const T={err:"Crítico",warn:"Aviso",info:"Nota"};
 return `# Informe de coherencia de datos — generado por el nodo Coherencia
Cruza el formulario F03, la base de conocimiento, los archivos y las bandas. Solo señala contradicciones; no cambia datos.

| Gravedad | Hallazgo | Qué hacer |
|---|---|---|
${L.length?L.map(a=>`| ${T[a.sev]} | ${a.msg} | ${a.fix||"—"} |`).join("\n"):"| — | Sin contradicciones detectadas | — |"}

Resumen: ${L.filter(a=>a.sev==="err").length} crítico(s), ${L.filter(a=>a.sev==="warn").length} aviso(s), ${L.filter(a=>a.sev==="info").length} nota(s).
`}
const DOCS=[
 {key:"oficio",name:"Borrador_Oficio_Consulta_SIGET.md",group:"Expediente",fn:docOficio,tasks:[["T-042",80]]},
 {key:"cotiz",name:"Borrador_Solicitud_Cotizacion_Ground_Station.md",group:"Ground station",fn:docCotizacion,tasks:[["G-003",40],["G-002",50]]},
 {key:"jaxa",name:"Borrador_Indice_Paquete_JAXA.md",group:"JAXA",fn:docIndiceJaxa,tasks:[["J-050",25]]},
 {key:"proy",name:"Proyeccion_de_Fechas_Peor_Caso.md",group:"Gestión",fn:docProyeccion,tasks:[["T-015",90]]},
 {key:"f03",name:"Hoja_de_llenado_F03.md",group:"Expediente",fn:docF03,tasks:[]},
 {key:"arq",name:"Arquitectura_de_Comunicaciones_y_Matriz_de_Enlaces.md",group:"Arquitectura",fn:docArq,tasks:[["T-020",40],["T-021",40]]},
 {key:"reg",name:"Analisis_Regulatorio_Preliminar.md",group:"Análisis regulatorio",fn:docReg,tasks:[["T-030",40],["T-031",20],["T-032",50]]},
 {key:"bal",name:"Balance_de_Enlace_Plantilla.md",group:"Arquitectura",fn:docBalance,tasks:[["T-033",20]]},
 {key:"exp",name:"Expediente_Tecnico_Preliminar_Indice_y_Estado.md",group:"Expediente",fn:docExped,tasks:[["T-040",30]]},
 {key:"adm",name:"Checklist_Datos_Administrativos.md",group:"Expediente",fn:docAdmin,tasks:[["T-041",10]]},
 {key:"dat",name:"Solicitud_de_Datos_al_Equipo.md",group:"Recopilación",fn:docDatos,tasks:[["T-010",20],["T-011",15],["T-012",20],["T-013",15],["T-014",15],["T-022",15]]},
 {key:"coh",name:"Informe_de_Coherencia.md",group:"Gestión",fn:docCoh,tasks:[]},
 {key:"frecd",name:"Evaluacion_Frecuencia_436_5MHz.md",group:"Análisis regulatorio",fn:docFrec,tasks:[["T-011",60],["T-031",55],["T-033",50],["T-030",55],["T-012",35]]},
 {key:"sug",name:"Opciones_y_Sugerencias_Reunion.md",group:"Recopilación",fn:docSug,tasks:[["T-010",30],["T-011",30],["T-012",25],["T-022",35],["T-030",50],["T-031",40],["T-013",60],["T-033",40]]},
 {key:"bandas",name:"Bandas_Candidatas_Art5.md",group:"Análisis regulatorio",fn:docBandas,tasks:[["T-030",45],["T-031",30]]},
 {key:"gs",name:"Documentacion_Ground_Station.md",group:"Ground station",fn:docGS,tasks:[["G-001",30]]},
 {key:"fin",name:"Checklist_Revision_Final_Paquete.md",group:"Expediente",fn:docFinal,tasks:[["T-044",15]]}
];
const gblob=id=>new Blob([ftext[id]||""],{type:"text/markdown;charset=utf-8"});
async function stepDoc(){
  work("doc","Creando y actualizando documentos…"); let n=0; try{ await loadBands() }catch{}
  // 1) clasificar solos los archivos que aún no tienen sección
  for(const f of Object.values(files)){ if(f.group&&f.auto!==undefined)continue; const g=classifyDoc(f.name,ftext[f.id]); if(g&&g!==f.group){ f.group=g; f.auto=true; sync.put("files",f.id,f); n++ } else if(!f.group){ const G=[...new Set(Object.values(tasks).map(t=>t.group))]; f.group=G.find(x=>x.includes("Recopilación"))||G[0]||""; f.auto=true; sync.put("files",f.id,f); n++ } else if(f.auto===undefined){ f.auto=false } }
  // 2) generar/actualizar documentos (solo si cambió su contenido)
  for(const d of DOCS){ const G=[...new Set(Object.values(tasks).map(t=>t.group))]; const group=G.find(x=>x.includes(d.group))||d.group, id="F-gen-"+d.key, text=d.fn(), sig=hash32(text), cur=files[id];
    if(cur&&(cur.sig===sig||cur.manual))continue;
    const rec={id,name:d.name,size:text.length,group,added:cur?cur.added:Date.now(),upd:Date.now(),by:"nodo Documentalista",summary:summarize(text.replace(/[#|*`-]/g," ")),facts:extractFacts(text),gen:true,sig,auto:true,cloud:true,cat:d.principal?"principal":d.sci?"cientifico":"apoyo"};
    files[id]=rec; ftext[id]=text.slice(0,40000); n++; sync.put("files",id,rec); sync.put("ftext",id,ftext[id]); learnAdd("doc",(cur?"actualizó ":"creó ")+d.name) }
  // 3) versión mejorada de cada documento SUBIDO (ficha estructurada; se rehace cuando cambia el contenido o el estado del F03)
  for(const f of Object.values(files).filter(x=>!x.gen&&ftext[x.id])){ const id="F-v-"+f.id, text=docMejorado(f), sig=hash32(text.replace(/\(v\d+\)/,"")), cur=files[id]; if(cur&&(cur.sig===sig||cur.manual))continue;
    const rec={id,name:f.name.replace(/\.[^.]+$/,"")+" — versión mejorada.md",size:text.length,group:f.group,added:cur?cur.added:Date.now(),upd:Date.now(),by:"nodo Documentalista",summary:summarize(text.replace(/[#|*`-]/g," ")),facts:f.facts||{},gen:true,sig,auto:true,cloud:true,ver:(cur?((cur.ver||2)>20?2:(cur.ver||2)+1):2),src:f.id};
    files[id]=rec; ftext[id]=text.slice(0,40000); n++; sync.put("files",id,rec); sync.put("ftext",id,ftext[id]); learnAdd("doc",`${cur?"mejoró":"creó"} la versión v${rec.ver} de «${f.name}»`) }
  if(n){ lsSet("ftext",ftext); saveAll(); if(typeof renderFiles==="function")renderFiles() }
  rest("doc",`${DOCS.length} documento(s) vigentes · ${n} cambio(s)`,n);
}
function docMejorado(f){ const t=ftext[f.id]||"", fa=f.facts||extractFacts(t), rel=Object.values(tasks).filter(x=>x.group===f.group&&!isMs(x)&&prog(x)<100).slice(0,6);
  const det=[]; for(const raw of t.split(/\r?\n/)){ const m=raw.replace(/^[\s\-•*·\d.)]+/,"").trim().match(/^([^:=|]{3,70})[:=]\s*(.{1,160})$/); if(!m)continue; const k=m[1].toLowerCase().trim(); for(const q of F03){ if(q.kw.some(w=>k===w||k.startsWith(w+" ")||k.endsWith(" "+w))){ det.push(`${q.id} ${q.label}: ${m[2].trim()}`); break } } }
  const L=(a)=>a&&a.length?a.join(", "):"—";
  return `# ${f.name} — versión mejorada (v${(files["F-v-"+f.id]&&files["F-v-"+f.id].ver)||2})
Sección: ${f.group||"sin clasificar"} · origen: archivo subido por ${f.by||"?"} · generado por el nodo Documentalista (reorganización automática; no sustituye al original)

## Resumen
${f.summary||clip(t,500)||"(sin texto extraíble)"}

## Datos extraídos
- Frecuencias: ${L(fa.freq)}
- Potencias: ${L(fa.power)}
- Órbita: ${L(fa.orbit)}
- Fechas: ${L(fa.dates)}
- Modelos / referencias: ${L(fa.models)}
- Organismos citados: ${L(fa.orgs)}

## Campos del formulario F03 detectados en este documento
${det.length?det.map(x=>"- "+x).join("\n"):"- (ninguno: si el documento trae datos, escríbelos como «Campo: valor»)"}

## Tareas de la sección que este documento puede alimentar
${rel.length?rel.map(x=>`- ${x.id} ${x.name} (${prog(x)} %)`).join("\n"):"- (todas completas)"}

## Brechas
${fmStats().missing?`- Faltan ${fmStats().missing} campos del F03; revisar la «Solicitud de datos al equipo».`:"- F03 sin campos vacíos."}
`}
const FIELDS_A_SITE=["2.9","2.10","2.11","2.12","2.14","2.15","2.29","2.30","2.31","2.32"];
async function stepPlan(){
  work("plan","Contrastando el cronograma con la evidencia…"); let ch=0;
  const bump=(id,pct,why)=>{ const t=tasks[id]; if(!t)return; pct=Math.min(100,Math.round(pct)); if(pct>(+t.progress||0)){ t.progress=pct; t.upd=Date.now(); t.by="nodo Planificador"; t.v=2; sync.put("tasks",id,t); sync.log(`nodo Planificador: ${id} → ${pct} % (${why})`); learnAdd("plan",`${id} → ${pct} % por ${why}`); ch++ } };
  for(const d of DOCS){ if(files["F-gen-"+d.key])d.tasks.forEach(([id,cap])=>bump(id,cap,"borrador generado: "+d.name)) }
  const st=fmStats(); bump("T-040",st.filled/Math.max(1,st.total)*100,"campos del F03 llenos");
  bump("G-001",FIELDS_A_SITE.filter(i=>forms[i]).length/FIELDS_A_SITE.length*100,"datos del sitio de la estación en el F03");
  // las tareas hijas de un grupo ya terminado no se tocan; si todos los requisitos de una tarea están al 100 % y ella quedó atrás, se avisa
  for(const t of Object.values(tasks)){ if(isMs(t)||t.type==="ms")continue; const D=(t.deps||[]).map(i=>tasks[i]).filter(Boolean); if(D.length&&prog(t)>0&&D.some(x=>!isMs(x)&&prog(x)===0)){ /* lo avisa Coherencia */ } }
  if(ch){ saveAll(); refresh() }
  rest("plan",`${ch} avance(s) respaldados por evidencia`,ch);
}
function bundleDocs(){ const L=Object.values(files).filter(f=>ftext[f.id]).sort((a,b)=>(a.group||"").localeCompare(b.group||"")||a.name.localeCompare(b.name));
  const txt=`# Paquete de documentos — ${new Date().toLocaleString("es-SV")}\n\n## Índice\n${L.map((f,i)=>`${i+1}. ${f.name} (${f.group||"sin clasificar"})`).join("\n")}\n\n`+L.map(f=>`\n\n---\n\n<!-- ${f.name} · ${f.group||""} -->\n\n${ftext[f.id]}`).join("");
  const a=document.createElement("a"); a.href=URL.createObjectURL(new Blob([txt],{type:"text/markdown;charset=utf-8"})); a.download="Paquete_de_documentos.md"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),3000) }
/* arrastrar archivos a cualquier parte de la página: se clasifican solos */
window.addEventListener("dragover",e=>{ if(e.dataTransfer&&[...e.dataTransfer.types||[]].includes("Files"))e.preventDefault() });
window.addEventListener("drop",e=>{ if(e.dataTransfer&&e.dataTransfer.files&&e.dataTransfer.files.length&&!e.defaultPrevented){ e.preventDefault(); addFiles([...e.dataTransfer.files]) } });
