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

## Preguntas a SIGET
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
const DOCS=[
 {key:"oficio",name:"Borrador_Oficio_Consulta_SIGET.md",group:"Expediente",fn:docOficio,task:"T-042",cap:80},
 {key:"cotiz",name:"Borrador_Solicitud_Cotizacion_Ground_Station.md",group:"Ground station",fn:docCotizacion,task:"G-003",cap:40},
 {key:"jaxa",name:"Borrador_Indice_Paquete_JAXA.md",group:"JAXA",fn:docIndiceJaxa,task:"J-050",cap:25},
 {key:"proy",name:"Proyeccion_de_Fechas_Peor_Caso.md",group:"Gestión",fn:docProyeccion,task:"T-015",cap:90},
 {key:"f03",name:"Hoja_de_llenado_F03.md",group:"Expediente",fn:docF03,task:null,cap:0}
];
const gblob=id=>new Blob([ftext[id]||""],{type:"text/markdown;charset=utf-8"});
async function stepDoc(){
  work("doc","Creando y actualizando documentos…"); let n=0;
  // 1) clasificar solos los archivos que aún no tienen sección
  for(const f of Object.values(files)){ if(f.group&&f.auto!==undefined)continue; const g=classifyDoc(f.name,ftext[f.id]); if(g&&g!==f.group){ f.group=g; f.auto=true; sync.put("files",f.id,f); n++ } else if(f.auto===undefined){ f.auto=false } }
  // 2) generar/actualizar documentos (solo si cambió su contenido)
  for(const d of DOCS){ const G=[...new Set(Object.values(tasks).map(t=>t.group))]; const group=G.find(x=>x.includes(d.group))||d.group, id="F-gen-"+d.key, text=d.fn(), sig=hash32(text), cur=files[id];
    if(cur&&cur.sig===sig)continue;
    const rec={id,name:d.name,size:text.length,group,added:cur?cur.added:Date.now(),upd:Date.now(),by:"nodo Documentalista",summary:summarize(text.replace(/[#|*`-]/g," ")),facts:extractFacts(text),gen:true,sig,auto:true,cloud:true};
    files[id]=rec; ftext[id]=text.slice(0,40000); n++; sync.put("files",id,rec); sync.put("ftext",id,ftext[id]); learnAdd("doc",(cur?"actualizó ":"creó ")+d.name) }
  if(n){ lsSet("ftext",ftext); saveAll(); if(typeof renderFiles==="function")renderFiles() }
  rest("doc",`${DOCS.length} documento(s) vigentes · ${n} cambio(s)`,n);
}
const FIELDS_A_SITE=["2.9","2.10","2.11","2.12","2.14","2.15","2.29","2.30","2.31","2.32"];
async function stepPlan(){
  work("plan","Contrastando el cronograma con la evidencia…"); let ch=0;
  const bump=(id,pct,why)=>{ const t=tasks[id]; if(!t)return; pct=Math.min(100,Math.round(pct)); if(pct>(+t.progress||0)){ t.progress=pct; t.upd=Date.now(); t.by="nodo Planificador"; t.v=2; sync.put("tasks",id,t); sync.log(`nodo Planificador: ${id} → ${pct} % (${why})`); learnAdd("plan",`${id} → ${pct} % por ${why}`); ch++ } };
  for(const d of DOCS){ if(d.task&&files["F-gen-"+d.key])bump(d.task,d.cap,"borrador generado: "+d.name) }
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
