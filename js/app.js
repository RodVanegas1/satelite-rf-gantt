"use strict";
const CFG = Object.assign({firebaseDbUrl:"",room:"satelite-rf",projectTitle:"Gantt"}, window.GANTT_CONFIG||{});
const DAY=864e5, ROW=40, LEFT=370;
const d2n=s=>Math.round(Date.parse(s+"T00:00:00Z")/DAY), n2d=n=>new Date(n*DAY).toISOString().slice(0,10);
const todayN=()=>{const n=new Date();return d2n(`${n.getFullYear()}-${String(n.getMonth()+1).padStart(2,"0")}-${String(n.getDate()).padStart(2,"0")}`)}; let TODAY=todayN();
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const slug=g=>String(g).replace(/[^A-Za-z0-9]+/g,"_").slice(0,60)||"x";
function toast(m){const t=$("#toast");t.textContent=m;t.classList.add("on");clearTimeout(toast._t);toast._t=setTimeout(()=>t.classList.remove("on"),2600)}

/* ============ DATOS INICIALES (genéricos; sin datos confidenciales) ============ */
const G0="0 · Base documental",G1="1 · Recopilación técnica",G2="2 · Arquitectura de enlaces",G3="3 · Análisis regulatorio",G4="4 · Expediente y SIGET",G5="5 · UIT (peor caso 2027-2028)",G6="6 · JAXA · Seguridad y comunicación",G7="7 · Gestión y calendario",G8="8 · Ground station y presupuestos";
const T=(id,name,group,start,end,progress,owner,notes,deps=[],type="task",status="auto")=>({id,name,group,start,end,progress,status,owner,notes,type,deps});
const EST="Estimación de planificación (peor caso). No es un plazo oficial: confirmar con la entidad.";
const SEED=[
 /* 0 · Base documental (hecho) */
 T("T-001","Guía RF y estudio regulatorio (SIGET / UIT / IARU)",G0,"2026-10-12","2026-10-21",100,"Área RF","Roles de SIGET, UIT e IARU. Fechas aproximadas según los archivos generados."),
 T("T-002","Resumen de requisitos + plantilla maestra de expediente",G0,"2026-10-22","2026-10-28",100,"Área RF","Matriz de enlaces, fichas por enlace, lista de brechas y borrador de consulta a SIGET.",["T-001"]),
 T("T-003","Borrador de análisis de inscripción UIT (API vs CR)",G0,"2026-10-05","2026-10-20",100,"Área RF","Los plazos internos son estimaciones; los plazos UIT están marcados aparte."),
 T("T-004","Formulario SIGET GT-InAdERTH-F03 identificado y revisado",G0,"2026-10-22","2026-10-28",100,"Área RF","Pendiente confirmar con SIGET si es el vigente o si aplica GT-DAE-3."),
 T("T-005","Revisión del documento técnico de la antena (ICD del fabricante)",G0,"2026-10-12","2026-10-16",100,"Área RF","El rango declarado de la antena no equivale a frecuencia autorizada. Documento del fabricante: confidencial."),
 /* 1 · Recopilación técnica */
 T("T-010","Pedir a Mauricio modelo exacto del transceptor y si UHF ya fue seleccionado",G1,"2026-12-08","2026-12-09",10,"Área RF → Mauricio","Hoy solo se sabe que se mencionó UHF (banda amplia, no una frecuencia). Pendiente: modelo, frecuencias exactas, modulación, potencia.",["T-002"]),
 T("T-011","Frecuencias exactas soportadas y parámetros Tx/Rx (uplink, downlink, TT&C)",G1,"2026-12-08","2026-12-10",10,"Área RF","No fijar una frecuencia por costumbre: primero servicio, CNAF y Art. 5 del RR.",["T-010"]),
 T("T-012","Confirmar integración antena–transceptor y configuración de antena",G1,"2026-12-08","2026-12-10",20,"Área RF","ICD de la antena ya revisado (T-005). Falta la configuración real con el transceptor.",["T-010"]),
 T("T-013","Datos orbitales preliminares (altitud, inclinación, periodo)",G1,"2026-12-08","2026-12-12",0,"Integración / órbita",""),
 T("T-014","Definir carga útil: radiación, campo EM, sensores (activo/pasivo)",G1,"2026-12-08","2026-12-14",0,"Carga útil científica","Hoy: radiación 'ambas o por definir', campo EM por definir. Afecta la clasificación del servicio (SRS vs EESS)."),
 T("M-001","Entregar planificación del área de frecuencias al equipo (pedido de Torruella)",G1,"2026-12-10","2026-12-10",0,"Área RF","Pedida para miércoles/jueves de esta semana.",["T-010","T-011"],"ms"),
 T("M-002","Hito de agenda: selección de frecuencia UHF (si aún no está seleccionada)",G1,"2026-12-14","2026-12-14",0,"Área RF + Mauricio","Indicación de Celeste: marcarlo como hito si no se ha seleccionado. Fecha tentativa.",["T-011"],"mt"),
 /* 2 · Arquitectura de enlaces */
 T("T-020","Diagrama de bloques de comunicaciones: telecomando, telemetría, datos científicos",G2,"2026-12-11","2026-12-14",0,"Área RF + software","Definir si TC/TM/datos comparten radio y banda o usan enlaces separados.",["T-011","T-012"]),
 T("T-021","Matriz maestra de enlaces L-01 … L-04",G2,"2026-12-11","2026-12-14",20,"Área RF","Plantilla lista; falta llenarla con datos confirmados.",["T-020"]),
 T("T-022","Estación terrena: ubicación, coordenadas, radio, antena, ganancia",G2,"2026-12-11","2026-12-14",0,"Estación terrena","",["T-012"]),
 /* 3 · Análisis regulatorio */
 T("T-030","Clasificar servicio radioeléctrico por enlace (SRS / EESS / operaciones espaciales)",G3,"2026-12-15","2026-12-17",25,"Área RF","Hipótesis ya listadas; el sensor mide, el transmisor envía: se analiza por enlace.",["T-021","T-014"]),
 T("T-031","Contrastar bandas candidatas con CNAF y Art. 5 del RR de la UIT",G3,"2026-12-15","2026-12-17",10,"Área RF","",["T-030"]),
 T("T-032","Determinar si aplica coordinación IARU (solo servicio de aficionados)",G3,"2026-12-15","2026-12-17",30,"Área RF","Ya documentada como condicional / por determinar. La IARU no es una licencia nacional.",["T-030"]),
 T("T-033","Balance de enlace, EIRP y espectro (preliminar)",G3,"2026-12-15","2026-12-18",0,"Área RF","",["T-021","T-011"]),
 /* 4 · Expediente y SIGET */
 T("T-040","Expediente técnico preliminar (plantilla maestra)",G4,"2026-12-14","2026-12-18",15,"Área RF","Estructura lista; faltan datos técnicos.",["T-021"]),
 T("T-041","Datos administrativos: entidad, representante, notificaciones, firma",G4,"2026-12-09","2026-12-18",0,"Universidad","Sin esto SIGET no puede identificar al solicitante."),
 T("T-042","Oficio de consulta a SIGET: procedimiento aplicable (F03 vs GT-DAE-3)",G4,"2026-12-15","2026-12-18",60,"Universidad","Borrador redactado. Preguntas clave: trámite para satélite propio y estación terrena, formulario vigente, documentos, API vs coordinación, CNAF vigente.",[]),
 T("T-044","Correcciones, anexos y revisión final del paquete (antes de vacaciones)",G4,"2026-12-19","2026-12-23",0,"Área RF","No presentar datos supuestos como definitivos.",["T-040","T-042","F-005"]),
 T("M-004","Paquete completo congelado antes de vacaciones",G4,"2026-12-23","2026-12-23",0,"Coordinación","Si faltan datos confirmados, se presenta lo disponible como consulta, sin inventar parámetros.",["T-044"],"ms"),
 T("T-043","Envío de consulta y documentación a SIGET (4 de enero)",G4,"2027-01-04","2027-01-04",0,"Universidad","Se presenta el 4 de enero por las vacaciones del equipo.",["T-044","T-042","T-040"]),
 T("M-003","Presentación formal a SIGET — 4 de enero de 2027",G4,"2027-01-04","2027-01-04",0,"Universidad","",["T-043"],"ms"),
 T("T-045","Espera de revisión de SIGET (aprobación de documentos ≈ 3 meses)",G4,"2027-01-05","2027-04-05",0,"SIGET","Duración tomada de la experiencia del equipo (≈ 3 meses). "+EST,["T-043"],"task","plan"),
 T("T-046","Responder observaciones de SIGET (peor caso: una ronda)",G4,"2027-04-06","2027-04-20",0,"Área RF + Coordinación",EST,["T-045"],"task","plan"),
 T("T-047","Re-revisión de SIGET y aprobación (peor caso)",G4,"2027-04-21","2027-06-04",0,"SIGET",EST,["T-046"],"task","plan"),
 T("M-006","Aprobación de SIGET (peor caso)",G4,"2027-06-04","2027-06-04",0,"SIGET","Si SIGET responde antes, el resto se adelanta.",["T-047"],"mt"),
 /* 5 · UIT (peor caso) */
 T("T-050","SIGET confirma procedimiento, servicio y banda",G5,"2027-01-05","2027-03-05",0,"SIGET","Llega dentro de la revisión de SIGET. "+EST,["M-003"],"task","plan"),
 T("T-051","Decidir API vs CR (Art. 5, Art. 9, Apéndice 4)",G5,"2027-03-08","2027-04-09",0,"SIGET + Área RF","Depende de banda, servicio y notas del RR.",["T-050"],"task","plan"),
 T("T-052","Preparar filing electrónico UIT (SpaceCap / GIMS)",G5,"2027-04-12","2027-06-11",0,"SIGET + Área RF","La presentación ante la UIT la hace la Administración (SIGET). "+EST,["T-051","T-047"],"task","plan"),
 T("T-053","Presentación de SIGET a la UIT",G5,"2027-06-14","2027-06-18",0,"SIGET",EST,["T-052"],"task","plan"),
 T("T-054","Procesamiento y publicación por la UIT (peor caso ≈ 3 meses)",G5,"2027-06-21","2027-09-20",0,"UIT",EST,["T-053"],"task","plan"),
 T("T-055","Comentarios y coordinación con otras administraciones (peor caso ≈ 4 meses)",G5,"2027-09-21","2028-01-21",0,"UIT / SIGET","Si el lanzamiento ocurre antes, confirmar con SIGET/UIT qué debe estar completado: no asumirlo. "+EST,["T-054"],"task","plan"),
 T("M-007","Resultado del proceso UIT (peor caso)",G5,"2028-01-21","2028-01-21",0,"UIT","",["T-055"],"mt"),
 /* 6 · JAXA */
 T("J-050","Preparar paquete de documentos para JAXA (RF + seguridad)",G6,"2026-12-14","2026-12-23",0,"Coordinación + Área RF","Entregar a JAXA solo parámetros de RF confirmados. Confirmar con JAXA el formato exacto.",["T-033","T-040"]),
 T("M-J3","Presentación de documentos a JAXA — 4 de enero de 2027",G6,"2027-01-04","2027-01-04",0,"Coordinación","Se presenta el 4 de enero por las vacaciones del equipo.",["J-050"],"ms"),
 T("J-052","Revisión de seguridad de JAXA, ronda 1 (peor caso ≈ 3 meses)",G6,"2027-01-05","2027-04-05",0,"JAXA","Duración tomada de la experiencia del equipo (≈ 3 meses por documentos). "+EST,["M-J3"],"task","plan"),
 T("J-053","Responder comentarios de JAXA (ronda 1)",G6,"2027-04-06","2027-04-27",0,"Área RF",EST,["J-052"],"task","plan"),
 T("J-054","Revisión de JAXA, ronda 2 y aprobación de la fase (peor caso ≈ 2 meses)",G6,"2027-04-28","2027-06-27",0,"JAXA",EST,["J-053"],"task","plan"),
 T("M-J4","Aprobación de seguridad de JAXA (peor caso)",G6,"2027-06-28","2027-06-28",0,"JAXA","Si JAXA responde antes, el resto se adelanta.",["J-054"],"mt"),
 T("J-056","Seguimiento y comunicación con JAXA (correos / reuniones)",G6,"2027-01-05","2027-06-28",0,"Coordinación","Registrar cada comunicación en la pestaña Actividad.",[],"task","plan"),
 T("M-J5","Confirmar ventana de lanzamiento y requisitos de interfaz con JAXA",G6,"2027-01-29","2027-01-29",0,"Coordinación","Fecha tentativa: define qué plazos de SIGET/UIT son críticos.",[],"mt"),

 /* 8 · Ground station y presupuestos (los precios y especificaciones NO se inventan: se llenan con las cotizaciones reales) */
 T("F-001","F03 · §1 Datos generales (solicitante, representante, notificaciones, NIT, correo)",G4,"2026-12-09","2026-12-12",0,"Dirección del proyecto","Campos 1.1–1.7 del formulario GT-InAdERTH-F03. Los llena el nodo Redactor cuando aparecen en los archivos; una persona confirma.",["T-041"]),
 T("F-002","F03 · §2.1–2.6 Uso, cobertura, horario, modulación, velocidad, aplicación",G4,"2026-12-14","2026-12-16",10,"Área RF","2.6 ya redactado; el resto depende del transceptor (T-010).",["T-010","T-021"]),
 T("F-003","F03 · Estación A (terrena) 2.7–2.32: equipo, sitio, coordenadas, frecuencias, antena",G4,"2026-12-15","2026-12-18",0,"Estación terrena + Área RF","Depende de la documentación de la ground station (G-001).",["T-022","G-001","T-011"]),
 T("F-004","F03 · Estación B (satélite) 2.33–2.39: nombre, operador, órbita, frecuencia",G4,"2026-12-15","2026-12-18",0,"Área RF + Integración","Depende de datos orbitales (T-013) y frecuencias (T-011).",["T-013","T-011"]),
 T("F-005","F03 · Revisión final, fecha, firma y sello",G4,"2026-12-19","2026-12-22",0,"Dirección del proyecto","Solo la persona autorizada firma el formulario oficial.",["F-001","F-002","F-003","F-004"]),
 T("G-001","Documentación de la ground station: ubicación, coordenadas, equipo, antena, ganancia y radio",G8,"2026-12-10","2026-12-18",0,"Estación terrena","Alimenta el expediente SIGET y el filing UIT. Solo datos confirmados; lo pendiente se marca como pendiente.",["T-022"]),
 T("G-002","Lista de equipos y servicios a cotizar (según diseño de la estación)",G8,"2026-12-10","2026-12-12",80,"Estación terrena + Área RF","Lista de partidas hecha en el Excel CAREY-presupuesto-con-proveedores (hoja Partidas UHF). Se define con los parámetros de T-011/T-012; no cotizar frecuencias aún no confirmadas.",["T-011"]),
 T("G-003","Solicitar cotizaciones a proveedores (mínimo 3 por rubro)",G8,"2027-01-04","2027-01-29",30,"Estación terrena","Búsqueda en tiendas en línea empezada, pedido aún no solicitado; posible finalización el próximo año. Pedir precio, plazo de entrega, garantía y vigencia de la oferta.",["G-002"]),
 T("G-004","Respuesta de proveedores (incluye cierre por vacaciones)",G8,"2027-02-01","2027-04-30",0,"Proveedores","Respuestas y piezas: unas 3 meses contando desde que se soliciten el próximo año (dato del equipo, 9 dic).",["G-003"],"task","plan"),
 T("G-005","Comparar cotizaciones y elegir proveedor por rubro",G8,"2027-05-03","2027-05-07",0,"Estación terrena + Área RF","",["G-004","G-001"]),
 T("G-006","Presupuesto consolidado de la ground station",G8,"2027-05-10","2027-05-14",0,"Estación terrena + Dirección","Con valores reales de las cotizaciones.",["G-005"]),
 T("G-007","Aprobación del presupuesto por Key (≈ 1 mes, el próximo año)",G8,"2027-05-17","2027-06-18",0,"Dirección del proyecto","Estimación de planificación: confirmar con quien aprueba.",["G-006"],"task","plan"),
 T("M-G1","Presupuesto de ground station aprobado (peor caso)",G8,"2027-06-18","2027-06-18",0,"Dirección del proyecto","",["G-007"],"mt"),
 T("G-008","Compra, entrega (≈ 3 meses) e instalación (≈ 4 meses, según carga académica)",G8,"2027-06-21","2028-01-14",0,"Estación terrena","Plazos del equipo (9 dic): entrega unos 3 meses; instalación unos 4 meses después de la entrega, según carga académica. Reemplazar por plazos reales.",["M-G1"],"task","plan"),
 T("G-009","Presentar formalmente el presupuesto de la ground station (borrador entregado y en revisión)",G8,"2026-12-10","2026-12-18",50,"Estación terrena + Dirección","El borrador se entregó la semana pasada y está en revisión; falta la presentación formal.",["G-002"]),
 /* 7 · Gestión */
 T("T-015","Gantt completo del área RF (proyección total con tiempos de aprobación)",G7,"2026-12-09","2026-12-14",70,"Área RF","Pedido: tenerlo completo el fin de semana o a inicios de la otra semana."),
 T("M-005","Gantt completo compartido con el equipo",G7,"2026-12-14","2026-12-14",0,"Área RF","",["T-015"],"ms"),
 T("T-016","Vacaciones del equipo (sin avance ni respuestas)",G7,"2026-12-24","2027-01-03",0,"Equipo","Ajustar a las fechas reales de vacaciones.",[],"task","plan"),
].map((t,i)=>({...t,order:i}));
const SEED_VER=5, SEED_REMOVED=["J-036","J-037","J-038","J-039","J-040","J-041","J-042","M-J1","M-J2"];
const SEED_DEPS=Object.fromEntries(SEED.map(t=>[t.id,t.deps]));

/* ============ ESTADO ============ */
let fblob={}, tasks={}, files={}, syn={}, ftext={}, kb={}, localLog=[], collapsed={}, pxd=17, dragging=false, pendingRemote=false, lastAuto=null;
const LS=k=>"gantt2."+CFG.room+"."+k;
const lsGet=(k,d)=>{try{return JSON.parse(localStorage.getItem(LS(k))||"null")??d}catch{return d}};
const lsSet=(k,v)=>{try{localStorage.setItem(LS(k),JSON.stringify(v))}catch(e){console.warn("localStorage",e)}};
const BADNAMES=/^(an[oó]nimo|anonymous|motor|nodo|sistema|admin|test|prueba|usuario|yo|nadie)$/i;
const validName=n=>{n=String(n||"").trim();return n.length>=2&&n.length<=40&&!BADNAMES.test(n)&&/[A-Za-zÁÉÍÓÚÜáéíóúüñÑ]/.test(n)};
const who=()=>{const n=($("#who")?.value||"").trim();return validName(n)?n:""};
let _pendingAct=null;
/* Obligatorio para hacer cambios: sin nombre válido se abre el diálogo y la acción se retoma al guardarlo */
function guard(act){ if(who())return true; _pendingAct=act||null; const d=$("#ndlg"); $("#n_in").value=""; $("#n_err").textContent=""; if(!d.open)d.showModal(); setTimeout(()=>$("#n_in").focus(),50); return false }
const deps=t=>Array.isArray(t.deps)?t.deps:(t.deps?Object.values(t.deps):[]);
const isMs=t=>t.type==="ms"||t.type==="mt";
const saveAll=()=>{lsSet("tasks",tasks);lsSet("files",files);lsSet("syn",syn)};

function migrate(){ let ch=[]; Object.values(tasks).forEach(t=>{ if(t.deps===undefined && SEED_DEPS[t.id] && !t.v){ t.deps=SEED_DEPS[t.id]; ch.push(t) } }); return ch }
function seedMigrate(){ /* sube versiones del cronograma inicial sin pisar lo que el equipo ya editó (v=2) */
  const ch=[];
  SEED_REMOVED.forEach(id=>{ if(tasks[id]){ delete tasks[id]; if(sync&&sync.base)sync.del("tasks",id) } });
  Object.values(tasks).forEach(t=>{ if(Array.isArray(t.deps)&&t.deps.some(d=>SEED_REMOVED.includes(d)))t.deps=t.deps.filter(d=>!SEED_REMOVED.includes(d)) });
  if((+lsGet("seedver",0)||0)>=SEED_VER)return ch;
  SEED.forEach(t=>{ const c=tasks[t.id]; if(!c||!c.v){ tasks[t.id]=JSON.parse(JSON.stringify(t)); ch.push(tasks[t.id]) } });
  lsSet("seedver",SEED_VER); return ch }
function load(){
  if(typeof preLoadCheck==="function")preLoadCheck();
  tasks=lsGet("tasks",null); if(tasks&&typeof tasks!=="object")tasks=null;
  if(!tasks){ // intenta recuperar datos de la versión anterior (v1)
    try{ const old=JSON.parse(localStorage.getItem("gantt."+CFG.room+".tasks")||"null"); if(old) tasks=old }catch{}
  }
  if(!tasks){ const sn=lsGet("snap",[]), last=Array.isArray(sn)&&sn.length?sn[sn.length-1]:null;
    if(last&&last.tasks&&typeof last.tasks==="object"){ tasks=last.tasks; setTimeout(()=>toast("🛠 Se recuperó la última copia sana de los datos"),600) } else { tasks={}; SEED.forEach(t=>tasks[t.id]=t) } }
  migrate(); seedMigrate(); files=lsGet("files",{}); syn=lsGet("syn",{}); ftext=lsGet("ftext",{}); localLog=lsGet("log",[]); collapsed=lsGet("collapsed",{});
  kb=lsGet("kb",{}); pxd=+localStorage.getItem("gantt.px")||17;
  $("#who").value=localStorage.getItem("gantt.who")||""; $("#auto").checked=localStorage.getItem("gantt.auto")!=="0";
  if(typeof heal==="function"){ const r=heal(); if(r.length)setTimeout(()=>sync.log(`autorreparación de datos: ${r.length} ajuste(s)`,"sistema"),800) }
  saveAll();
}

/* ============ SINCRONIZACIÓN (Firebase RTDB: REST + SSE) ============ */
const sync={base:null,es:null,
 url(){return(localStorage.getItem("gantt.db")||CFG.firebaseDbUrl||"").replace(/\/+$/,"")},
 st(txt,c){const e=$("#sync");e.textContent=txt;e.className="pill "+(c||"")},
 async start(){
  const u=this.url(); if(!u){this.st("● modo local");return}
  this.base=`${u}/${encodeURIComponent(CFG.room)}`;
  if(!(await sec.ready(u))){ this.base=null; this.st("● nube sin clave (modo local)","err"); return }
  try{ await this.pull(true); if(sec.migrate||sec.plainSeen)await secMigrate();
   if(this.es)this.es.close(); this.es=new EventSource(`${this.base}.json`);
   const h=ev=>{ let p=""; try{p=JSON.parse(ev.data).path||""}catch{}
     if(p.startsWith("/presence")){ clearTimeout(this._tp); this._tp=setTimeout(()=>pullPresence(),600) } else if(p.startsWith("/kb")||p.startsWith("/log")){ clearTimeout(this._tk); this._tk=setTimeout(()=>this.pullLight().catch(()=>{}),800) }   /* el conocimiento y el historial no repintan todo el Gantt */
     else{ clearTimeout(this._t); this._t=setTimeout(()=>this.pull().catch(()=>{}),200) } };
   this.es.addEventListener("put",h);this.es.addEventListener("patch",h);
   this.es.onerror=()=>this.st("● reconectando…","err");this.es.onopen=()=>this.st("● en vivo","live"); this.st("● en vivo","live");
  }catch(e){this.st("● sin conexión (local)","err");console.warn(e)}},
 async pull(first){
  if(!this.base)return; if(dragging){pendingRemote=true;return}
  const r=await fetch(`${this.base}.json`); if(!r.ok)throw new Error("HTTP "+r.status); let d=await sec.room(await r.json()); if(d&&d._fails){ this.st("● "+d._fails+" dato(s) no se pudieron descifrar","err") }
  if(!d||!d.tasks){ if(first){ await Promise.all(Object.values(tasks).map(t=>this.put("tasks",t.id,t))); await Promise.all(Object.values(files).map(f=>this.put("files",f.id,f))); await Promise.all(Object.values(kb).map(k=>this.put("kb",k.id,k))); await Promise.all(Object.keys(ftext).map(i=>this.put("ftext",i,ftext[i]))); } return }
  tasks=d.tasks; files=d.files||{}; syn=d.syn||{}; if(typeof fmMerge==="function")fmMerge(d.forms); if(typeof qMerge==="function")qMerge(d.queue); if(typeof presence!=="undefined"&&d.presence)presence=d.presence; ftext=Object.assign({},d.ftext||{}); lsSet("ftext",ftext);
  {const loc=kb; kb=d.kb||{}; for(const id in loc){ if(!kb[id]){kb[id]=loc[id]; this.put("kb",id,loc[id])} } lsSet("kb",kb)}
  if(d.log) localLog=Object.values(d.log).sort((a,b)=>a.t-b.t).slice(-60);
  const m=migrate(); m.forEach(t=>this.put("tasks",t.id,t)); seedMigrate().forEach(t=>this.put("tasks",t.id,t));
  if(typeof forms!=="undefined")Object.keys(forms).forEach(k=>{ const f=F03.find(x=>x.id===k); if(f&&!f.local&&!(d.forms&&d.forms[k.replace(/\./g,"_")]))this.put("forms",k.replace(/\./g,"_"),forms[k]) });
  if(typeof heal==="function") heal().forEach(x=>{ if(x.kind==="task"&&tasks[x.id])this.put("tasks",x.id,tasks[x.id]) });
  saveAll(); lsSet("log",localLog); refresh(true);
 },
 async pullLight(){
  if(!this.base||dragging)return;
  const [rk,rl]=await Promise.all([fetch(`${this.base}/kb.json`),fetch(`${this.base}/log.json?orderBy=%22%24key%22&limitToLast=60`)]);
  if(rk.ok){ const d=(await sec.room({kb:await rk.json()})).kb; if(d&&typeof d==="object"){ let ch=false; for(const [id,e] of Object.entries(d)){ if(!e||typeof e.text!=="string")continue; if(!kb[id]||(+e.t||0)>(+kb[id].t||0)){ kb[id]=e; ch=true } } if(ch)lsSet("kb",kb) } }
  if(rl.ok){ const d=(await sec.room({log:await rl.json()})).log; if(d&&typeof d==="object"){ localLog=Object.values(d).filter(x=>x&&x.t).sort((a,b)=>a.t-b.t).slice(-60); lsSet("log",localLog) } }
  renderLog(); if(typeof renderExtra==="function")renderExtra();
 },
 async put(kind,id,obj){ if(!this.base)return; await fetch(`${this.base}/${kind}/${encodeURIComponent(id)}.json`,{method:"PUT",body:JSON.stringify(await sec.enc(obj))}).catch(()=>this.st("● error al guardar","err")) },
 async del(kind,id){ if(!this.base)return; await fetch(`${this.base}/${kind}/${encodeURIComponent(id)}.json`,{method:"DELETE"}).catch(()=>{}) },
 log(msg,by){ const e={t:Date.now(),by:by||who()||"sistema",msg}; localLog.push(e); localLog=localLog.slice(-60); lsSet("log",localLog); renderLog(); if(this.base)sec.enc(e).then(x=>fetch(`${this.base}/log.json`,{method:"POST",body:JSON.stringify(x)})).catch(()=>{}) }
};

/* ============ MOTOR DE COHERENCIA ============ */
function prog(t,seen=new Set()){
  if(isMs(t)){ const D=deps(t).map(i=>tasks[i]).filter(Boolean); if(D.length && !seen.has(t.id)){ seen.add(t.id); return Math.round(D.reduce((s,x)=>s+prog(x,seen),0)/D.length) } }
  return Math.max(0,Math.min(100,+t.progress||0));
}
function endEff(t){ const e=d2n(t.end),s=d2n(t.start),p=prog(t); if(!isMs(t)&&p<100&&e<TODAY) return TODAY+Math.max(1,Math.round((e-s+1)*(1-p/100))); if(isMs(t)&&p<100&&e<TODAY) return TODAY+1; return e }
function eff(t){ if(t.status&&t.status!=="auto")return t.status; const p=prog(t); if(p>=100)return"done"; if(d2n(t.end)<TODAY)return"risk"; if(p>0||(d2n(t.start)<=TODAY&&TODAY<=d2n(t.end)))return"active"; return"todo" }
function findCycle(){ const st={}; let cyc=null; const path=[];
  const dfs=id=>{ if(cyc)return; st[id]=1; path.push(id); for(const d of deps(tasks[id]||{})){ if(!tasks[d])continue; if(st[d]===1){cyc=path.slice(path.indexOf(d)).concat(d);return} if(!st[d])dfs(d) } path.pop(); st[id]=2 };
  Object.keys(tasks).forEach(id=>{ if(!st[id])dfs(id) }); return cyc }

function autoSchedule(force){ // reprograma en cadena (solo hacia adelante)
  if(!(force||$("#auto").checked)||findCycle())return[];
  const changed={};
  for(let pass=0;pass<30;pass++){ let moved=false;
    for(const t of Object.values(tasks)){
      const D=deps(t).map(i=>tasks[i]).filter(Boolean); if(!D.length)continue;
      const need=Math.max(...D.map(endEff)); const e=d2n(t.end);
      if(e<need){ const dl=need-e; t.start=n2d(d2n(t.start)+dl); t.end=n2d(e+dl); t.upd=Date.now(); t.by="motor"; changed[t.id]=t; moved=true }
    } if(!moved)break }
  return Object.values(changed);
}
function analyze(){
  const al=[], A=(sev,id,msg)=>al.push({sev,id,msg,g:tasks[id]?.group});
  const cyc=findCycle(); if(cyc)A("err",cyc[0],"Ciclo de dependencias: "+cyc.join(" → "));
  const T_=Object.values(tasks);
  T_.forEach(t=>{ const p=prog(t),e=d2n(t.end),s=d2n(t.start),D=deps(t);
    if(p<100&&e<TODAY) A("err",t.id,`${t.id} ${isMs(t)?"(hito) venció":"está atrasada"} el ${t.end} (${p}%)`);
    if(!isMs(t)&&!t.owner&&p<100&&s<=TODAY+7) A("warn",t.id,`${t.id} empieza pronto y no tiene responsable`);
    let ready=D.length>0&&p===0&&s<=TODAY+3;
    D.forEach(d=>{ const pr=tasks[d]; if(!pr){A("warn",t.id,`${t.id} depende de ${d}, que ya no existe`);return}
      const pe=endEff(pr), lateP=pe!==d2n(pr.end);
      if(e<pe) A(lateP?"err":"warn",t.id,`${t.id} termina antes que su predecesora ${d}${lateP?" (que va con retraso)":""}`);
      if(prog(pr)<100) ready=false;
      if(p>prog(pr)+25&&prog(pr)<100) A("warn",t.id,`${t.id} avanza (${p}%) más que su base ${d} (${prog(pr)}%)`);
    });
    if(ready&&!isMs(t)) A("go",t.id,`${t.id} ya puede iniciar: sus predecesoras están completas`);
  });
  // sugerencias a partir de archivos
  const byG={}; Object.values(files).forEach(f=>(byG[f.group]||=[]).push(f));
  const rules=[["freq",/frecuenc|banda|uplink|downlink|tt&c/i,"frecuencias"],["power",/potencia|eirp|balance/i,"potencias"],["orbit",/orbit|órbit/i,"datos orbitales"],["models",/transceptor|modelo|antena/i,"modelos / equipos"]];
  Object.entries(byG).forEach(([g,F])=>{ const facts=mergeFacts(F);
    T_.filter(t=>t.group===g&&prog(t)===0&&!isMs(t)).forEach(t=>rules.forEach(([k,re,lab])=>{ if(facts[k]?.length&&re.test(t.name)) A("info",t.id,`Los archivos de «${g}» mencionan ${lab} (${facts[k].slice(0,3).join(", ")}); ${t.id} sigue en 0%`) }));
  });
  const fr=new Map(); Object.values(files).forEach(f=>(f.facts?.freqMHz||[]).forEach(v=>{ if(!fr.has(v))fr.set(v,new Set()); fr.get(v).add(f.name) }));
  if(fr.size>1) al.push({sev:"info",id:null,msg:`Se mencionan ${fr.size} frecuencias distintas en los archivos (${[...fr.keys()].slice(0,5).map(fmtMHz).join(", ")}). Normal si son enlaces distintos; confirma cuál es cuál.`});
  const ord={err:0,warn:1,info:2,go:3}; al.sort((a,b)=>ord[a.sev]-ord[b.sev]);
  return al;
}
const fmtMHz=v=>v>=1000?(v/1000)+" GHz":v+" MHz";

/* ============ ARCHIVOS: extracción + análisis local ============ */
const loadScript=src=>new Promise((res,rej)=>{const s=document.createElement("script");s.src=src;s.onload=res;s.onerror=()=>rej(new Error("No se pudo cargar "+src));document.head.appendChild(s)});
async function extractText(file){
  const n=file.name.toLowerCase(), ext=n.split(".").pop();
  if(["txt","md","csv","json","html","xml","tsv","log"].includes(ext)) return await file.text();
  if(ext==="docx"){ if(!window.mammoth) await loadScript("https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js"); return (await mammoth.extractRawText({arrayBuffer:await file.arrayBuffer()})).value }
  if(ext==="xlsx"||ext==="xls"){ if(!window.XLSX) await loadScript("https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js"); const wb=XLSX.read(await file.arrayBuffer()); return wb.SheetNames.map(s=>"## "+s+"\n"+XLSX.utils.sheet_to_csv(wb.Sheets[s])).join("\n\n") }
  if(ext==="pdf"){ if(!window.pdfjsLib){ await loadScript("https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"); pdfjsLib.GlobalWorkerOptions.workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js" }
    const pdf=await pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise; let out=""; for(let i=1;i<=Math.min(pdf.numPages,40);i++){ const pg=await pdf.getPage(i); out+=(await pg.getTextContent()).items.map(x=>x.str).join(" ")+"\n\n" } return out }
  return "";
}
const MONTHS="enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre";
function extractFacts(text){
  const uniq=(a,n)=>[...new Set(a)].slice(0,n), num=s=>parseFloat(String(s).replace(",","."));
  const freq=[...text.matchAll(/(\d{1,4}(?:[.,]\d{1,3})?)\s?(kHz|MHz|GHz)\b/gi)].map(m=>({v:num(m[1]),u:m[2].toLowerCase()}));
  const toMHz=f=>f.u==="khz"?f.v/1000:f.u==="ghz"?f.v*1000:f.v;
  const freqMHz=uniq(freq.map(toMHz).filter(v=>v>=1&&v<=100000),10);
  const power=uniq([...text.matchAll(/(\d{1,4}(?:[.,]\d+)?)\s?(mW|dBm|dBW|W)\b/g)].map(m=>`${m[1]} ${m[2]}`),8);
  const orbit=uniq([...text.matchAll(/(\d{2,5})\s?km\b/g)].map(m=>m[1]+" km").concat([...text.matchAll(/(\d{1,3}(?:[.,]\d+)?)\s?°/g)].map(m=>m[1]+"°")),8);
  const dates=uniq([...text.matchAll(/\b(20\d{2}-\d{2}-\d{2})\b/g)].map(m=>m[1]).concat([...text.matchAll(/\b(\d{1,2}\/\d{1,2}\/20\d{2})\b/g)].map(m=>m[1]),[...text.matchAll(new RegExp(`\\b(\\d{1,2} de (?:${MONTHS})(?: de 20\\d{2})?)`,"gi"))].map(m=>m[1])),8);
  const models=uniq([...text.matchAll(/\b[A-Z][A-Z0-9]{1,}(?:-[A-Z0-9]+){1,4}\b/g)].map(m=>m[0]).filter(x=>!/^(T|M)-\d+$/.test(x)&&x.length>4),8);
  const orgs=uniq([...text.matchAll(/\b(SIGET|UIT|IARU|CNAF|API|CR|MIFR|SpaceCap|GIMS)\b/g)].map(m=>m[1]),8);
  return {freq:uniq(freqMHz.map(fmtMHz),10),freqMHz,power,orbit,dates,models,orgs};
}
const KW={frecuencia:3,mhz:3,ghz:3,potencia:2,antena:2,enlace:2,uplink:2,downlink:2,siget:2,uit:2,iarU:2,iaru:2,api:1,banda:2,modulación:2,órbita:2,altitud:2,inclinación:2,transceptor:3,estación:1,eirp:2,pendiente:2,confirmado:2,decisión:2,requisito:2,debe:1,deberá:1,plazo:2,fecha:1,riesgo:2,conclusión:2,resumen:2,objetivo:2,misión:1,radiación:2,sensor:2,datos:1};
function summarize(text){
  const clean=text.replace(/\s+/g," ").trim(); if(clean.length<=420) return clean;
  const parts=text.split(/(?<=[.!?])\s+|\n{2,}|\n(?=[#\-*•\d])/).map(s=>s.replace(/\s+/g," ").trim()).filter(s=>s.length>=40&&s.length<=380);
  if(!parts.length) return clean.slice(0,420)+"…";
  const tf={}; parts.forEach(s=>s.toLowerCase().match(/[a-záéíóúñ]{4,}/g)?.forEach(w=>tf[w]=(tf[w]||0)+1));
  const sc=parts.map((s,i)=>{ const w=s.toLowerCase().match(/[a-záéíóúñ]{4,}/g)||[]; let v=w.reduce((a,x)=>a+(KW[x]||0)+Math.min(tf[x]||0,4)*.2,0)/Math.sqrt(w.length+1); if(/\d+\s?(MHz|GHz|W|km)/i.test(s))v+=1.5; if(i<3)v+=.8; return{s,i,v} });
  return sc.sort((a,b)=>b.v-a.v).slice(0,4).sort((a,b)=>a.i-b.i).map(x=>x.s).join(" ");
}
function mergeFacts(F){ const m={freq:[],freqMHz:[],power:[],orbit:[],dates:[],models:[],orgs:[]}; F.forEach(f=>Object.keys(m).forEach(k=>m[k]=[...new Set(m[k].concat(f.facts?.[k]||[]))])); return m }

async function aiCall(prompt,opts={}){
  const key=localStorage.getItem("gantt.aikey"); if(!key)throw new Error("Falta la clave de API (⚙ Ajustes)");
  const call=async tools=>{ const body={model:"claude-sonnet-5-5",max_tokens:opts.max||900,messages:[{role:"user",content:prompt}]}; if(tools)body.tools=tools;
    const r=await fetch("https://api.anthropic.com/v1/messages",{method:"POST",headers:{"content-type":"application/json","x-api-key":key,"anthropic-version":"2023-06-01","anthropic-dangerous-direct-browser-access":"true"},body:JSON.stringify(body)});
    const j=await r.json(); if(!r.ok)throw new Error(j.error?.message||("HTTP "+r.status)); return j.content.filter(c=>c.type==="text").map(c=>c.text||"").join("") };
  if(opts.search){ try{ return await call([{type:"web_search_20250305",name:"web_search",max_uses:3}]) }catch(e){ console.warn("web_search no disponible; se usa sin búsqueda:",e.message) } }
  return await call(null);
}
const taskDigest=g=>Object.values(tasks).filter(t=>t.group===g).map(t=>`- ${t.id} ${t.name} [${t.start}→${t.end}, ${prog(t)}%${t.owner?", "+t.owner:""}]`).join("\n");

/* ============ ESCALA / RENDER GANTT ============ */
const PRESETS={day:40,week:17,month:4.4,quarter:1.5}, PXMIN=0.8, PXMAX=80;
const unitFor=px=>px>=26?"day":px>=9?"week":px>=2.6?"month":"quarter";
const sliderToPx=v=>PXMIN*Math.pow(PXMAX/PXMIN,v/100);
function syncZoomUi(){ const u=unitFor(pxd); $$("[data-z]").forEach(b=>b.classList.toggle("on",b.dataset.z===u)); const r=$("#zoomR"); if(r)r.value=Math.round(Math.log(pxd/PXMIN)/Math.log(PXMAX/PXMIN)*100) }
function setPx(v,keepCenter){ const w=$("#wrap"); v=Math.max(PXMIN,Math.min(PXMAX,+v||17)); if(Math.abs(v-pxd)<.01){syncZoomUi();return}
  const center=keepCenter===false?null:(w.scrollLeft+(w.clientWidth-LEFT)/2)/pxd; pxd=v; try{localStorage.setItem("gantt.px",String(v))}catch{}
  render(); if(center!=null)w.scrollLeft=Math.max(0,center*pxd-(w.clientWidth-LEFT)/2); syncZoomUi() }
function range(){const L=Object.values(tasks);if(!L.length)return[TODAY-10,TODAY+60];return[Math.min(...L.map(t=>d2n(t.start)),TODAY)-10,Math.max(...L.map(t=>d2n(t.end)),TODAY)+25]}
function fitAll(){ const [a,b]=range(),w=$("#wrap"); setPx((w.clientWidth-LEFT-30)/(b-a+1),false); w.scrollLeft=0 }
function ticks(a,b){let u=unitFor(pxd); {const per={day:1,week:7,month:30.4,quarter:91},order=["day","week","month","quarter"]; while((b-a+1)/per[u]>700&&u!=="quarter")u=order[order.indexOf(u)+1]} const out=[],loc=(n,o)=>new Date(n*DAY).toLocaleDateString("es",{...o,timeZone:"UTC"});
  if(u==="day"){for(let n=a;n<=b;n++){const d=new Date(n*DAY);out.push([n,d.getUTCDate()===1||n===a?loc(n,{day:"numeric",month:"short"}):String(d.getUTCDate())])}}
  else if(u==="week"){let n=a-((new Date(a*DAY).getUTCDay()+6)%7);for(;n<=b;n+=7)out.push([n,loc(n,{day:"numeric",month:"short"})])}
  else{const D=new Date(a*DAY);let y=D.getUTCFullYear(),m=D.getUTCMonth();const st=u==="quarter"?3:1;if(u==="quarter")m=Math.floor(m/3)*3;
    for(;;){const n=Math.round(Date.UTC(y,m,1)/DAY);if(n>b)break;out.push([n,u==="quarter"?`T${Math.floor(m/3)+1} '${String(y).slice(2)}`:loc(n,{month:"short",year:"2-digit"})]);m+=st;if(m>11){m-=12;y++}}}
  return out}
let viewState={rows:[],a:0,px:1};
function matchFilter(t){
  const q=$("#q").value.trim().toLowerCase(), f=$("#flt").value;
  if(q&&!(`${t.id} ${t.name} ${t.group} ${t.owner||""}`.toLowerCase().includes(q)))return false;
  const s=eff(t); if(f==="late")return s==="risk"; if(f==="active")return s==="active"; if(f==="todo")return s==="todo"; if(f==="done")return s==="done";
  if(f==="area")return t.start<="2027-07-31"; if(f==="mine"){const w=who().toLowerCase(); return !!w&&(t.owner||"").toLowerCase().includes(w)} return true}
function ordered(){const by=$("#sort").value,G={};Object.values(tasks).forEach(t=>(G[t.group||"Sin fase"]||=[]).push(t));
  const cmp={start:(a,b)=>d2n(a.start)-d2n(b.start)||a.order-b.order,id:(a,b)=>a.id.localeCompare(b.id),name:(a,b)=>a.name.localeCompare(b.name)}[by];
  return Object.keys(G).sort().map(g=>({g,all:G[g],list:G[g].filter(matchFilter).sort(cmp)}))}
function render(al){
  const [a,b]=range(),px=pxd,W=Math.ceil((b-a+1)*px),X=n=>(n-a)*px,tk=ticks(a,b),alerts=Array.isArray(al)?al:analyze();
  let h=`<div class="row hd"><div class="l">Tarea</div><div class="t" style="width:${W}px">${tk.map(([n,l])=>`<div class="tick" style="left:${X(n)}px">${esc(l)}</div>`).join("")}</div></div>`;
  const rows=[]; let idx=0;
  ordered().forEach(({g,all,list})=>{ if(!list.length)return;
    const s=Math.min(...all.map(t=>d2n(t.start))),e=Math.max(...all.map(t=>d2n(t.end))),work=all.filter(t=>!isMs(t));
    const dur=work.reduce((x,t)=>x+(d2n(t.end)-d2n(t.start)+1),0)||1, pr=Math.round(work.reduce((x,t)=>x+prog(t)*(d2n(t.end)-d2n(t.start)+1),0)/dur), open=!collapsed[g];
    h+=`<div class="row g" data-row="g:${esc(g)}"><div class="l" data-g="${esc(g)}"><span>${open?"▾":"▸"}</span><span class="nm">${esc(g)}</span><span class="ow">${all.length} · ${pr}%</span></div><div class="t" style="width:${W}px"><div class="gb" style="left:${X(s)}px;width:${(e-s+1)*px}px"></div></div></div>`;
    idx++;
    if(open)list.forEach(t=>{rows.push({id:t.id,idx:idx++});h+=taskRow(t,a,px,W,alerts)});
  });
  if(!rows.length&&!idx)h+=`<div class="empty" style="margin:20px">No hay tareas que coincidan con el filtro.</div>`;
  const H=44+idx*ROW, wd0=(new Date(a*DAY).getUTCDay()+6)%7;
  /* Cuadrícula: UNA sola capa (líneas por marca + fines de semana con un degradado) en vez de repetirla en cada fila */
  const wkend=px>=5?`background-image:linear-gradient(90deg,transparent ${(500/7).toFixed(3)}%,rgba(255,255,255,.03) ${(500/7).toFixed(3)}%);background-size:${7*px}px 100%;background-position:${-wd0*px}px 0;`:"";
  const lines=tk.map(([n])=>`<i style="left:${X(n)}px"></i>`).join("");
  const sc=$("#wrap"),sl=sc.scrollLeft,st=sc.scrollTop;
  sc.innerHTML=`<div class="canvas">${h}<div class="gridlayer" style="left:${LEFT}px;width:${W}px;height:${Math.max(0,H-44)}px;${wkend}">${lines}</div><div class="today" style="left:${LEFT+X(TODAY)+px/2}px;top:0;height:${H}px"></div><svg class="arrows" id="arrows" width="${W}" height="${H}"></svg></div>`;
  sc.dataset.a=a; sc.scrollLeft=sl; sc.scrollTop=st; viewState={rows,a,px};
  drawArrows();
  $("#groups").innerHTML=[...new Set(Object.values(tasks).map(t=>t.group))].map(g=>`<option value="${esc(g)}">`).join("");
}
function taskRow(t,a,px,W,alerts){
  const s=d2n(t.start),e=d2n(t.end),x=(s-a)*px,st=eff(t),p=prog(t),dp=deps(t);
  const blocked=alerts.some(al=>al.id===t.id&&al.sev==="err"), ready=alerts.some(al=>al.id===t.id&&al.sev==="go");
  let bar;
  if(isMs(t))bar=`<div class="ms ${t.type==="mt"?"mt":""} c-${st}" data-id="${esc(t.id)}" style="left:${x+px/2-9}px" title="${esc(t.name)} · ${t.start} · ${p}%"></div><div class="pct" style="left:${x+px/2+16}px">${p}%</div>`;
  else{const w=Math.max((e-s+1)*px,8);bar=`<div class="bk" data-id="${esc(t.id)}" style="left:${x}px;width:${w}px" title="${esc(t.name)}\n${t.start} → ${t.end} · ${p}%"><div class="rest c-${st}"></div><div class="fill c-${st}" style="width:${p}%"></div>${w>90?`<div class="tx">${esc(t.name)}</div>`:""}<div class="h a"></div><div class="h b"></div></div><div class="pct" style="left:${x+w+6}px">${p}%</div>`}
  return `<div class="row" data-row="${esc(t.id)}"><div class="l" data-id="${esc(t.id)}"><span class="dot c-${st}"></span><span class="id">${esc(t.id)}</span><span class="nm">${isMs(t)?"◆ ":""}${esc(t.name)}</span>${ready?'<span class="badge go">lista</span>':""}${blocked?'<span class="badge bl">alerta</span>':""}<span class="ow">${esc(t.owner||"")}</span></div><div class="t" style="width:${W}px">${bar}</div></div>`;
}
function drawArrows(){
  const svg=$("#arrows"); if(!svg)return; const {rows,a,px}=viewState, pos={}; rows.forEach(r=>pos[r.id]=r.idx);
  const mid=id=>44+pos[id]*ROW+ROW/2, L=t=>(d2n(t.start)-a)*px+(isMs(t)?px/2-9:0), R=t=>isMs(t)?(d2n(t.start)-a)*px+px/2+9:(d2n(t.end)-a+1)*px;
  let out=`<defs><marker id="ar" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0,0 L7,3.5 L0,7z" fill="rgba(148,163,184,.9)"/></marker><marker id="arb" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0,0 L7,3.5 L0,7z" fill="#f43f5e"/></marker></defs>`;
  Object.values(tasks).forEach(t=>{ if(pos[t.id]===undefined)return; deps(t).forEach(d=>{ const p=tasks[d]; if(!p||pos[d]===undefined)return;
    const x1=R(p),y1=mid(d),x2=L(t),y2=mid(t.id),bad=d2n(t.end)<endEff(p), c=Math.max(14,Math.abs(x2-x1)/2), done=prog(p)>=100; if(done&&d2n(t.start)-d2n(p.end)>14)return;
    const dx=x2>=x1+14?`M${x1},${y1} C${x1+c},${y1} ${x2-c},${y2} ${x2},${y2}`:`M${x1},${y1} h10 V${(y1+y2)/2} H${x2-10} V${y2} H${x2}`;
    out+=`<path class="${bad?"bad":done?"ok":""}" d="${dx}" marker-end="url(#${bad?"arb":"ar"})"/>` }) });
  svg.innerHTML=out;
}

/* ============ PANELES ============ */
function projectProgress(){const area=$("#flt")&&$("#flt").value==="area",w=Object.values(tasks).filter(t=>!isMs(t)&&(!area||t.start<="2027-07-31")),d=w.reduce((x,t)=>x+(d2n(t.end)-d2n(t.start)+1),0)||1;return Math.round(w.reduce((x,t)=>x+prog(t)*(d2n(t.end)-d2n(t.start)+1),0)/d)}
function renderKpis(al){
  const pg=projectProgress(), nx=Object.values(tasks).filter(t=>isMs(t)&&prog(t)<100&&d2n(t.start)>=TODAY).sort((a,b)=>d2n(a.start)-d2n(b.start))[0];
  const er=al.filter(a=>a.sev==="err").length,wa=al.filter(a=>a.sev==="warn").length,nf=Object.keys(files).length;
  const C=2*Math.PI*20;
  $("#kpis").innerHTML=`
  <div class="kpi ring"><svg width="52" height="52" viewBox="0 0 52 52"><circle cx="26" cy="26" r="20" fill="none" stroke="rgba(255,255,255,.1)" stroke-width="6"/><circle cx="26" cy="26" r="20" fill="none" stroke="url(#kg)" stroke-width="6" stroke-linecap="round" stroke-dasharray="${C*pg/100} ${C}" transform="rotate(-90 26 26)"/><defs><linearGradient id="kg"><stop offset="0" stop-color="#8b5cf6"/><stop offset="1" stop-color="#22d3ee"/></linearGradient></defs></svg><div><b>${pg}%</b><span>Avance global</span></div></div>
  <div class="kpi"><span>Próximo hito</span><b>${nx?Math.max(0,d2n(nx.start)-TODAY)+" d":"—"}</b><small>${nx?esc(nx.name):"sin hitos pendientes"}</small></div>
  <div class="kpi"><span>Núcleo de coherencia</span><b style="color:${er?"var(--rd)":wa?"var(--am)":"var(--gr)"}">${er?er+" crítica"+(er>1?"s":""):wa?wa+" aviso"+(wa>1?"s":""):"Todo en orden"}</b><small>${lastAuto?`último ajuste: ${lastAuto}`:"verificando dependencias en tiempo real"}</small></div>
  <div class="kpi"><span>Archivos analizados</span><b>${nf}</b><small>${nf?"síntesis por sección en 📎":"sube archivos en 📎"}</small></div>`;
  $("#sub").textContent=`${Object.keys(tasks).length} elementos · hoy ${n2d(TODAY)} · ${sync.url()?"edición en vivo activada":"modo local (configura ⚙ para edición en vivo)"}`;
  $("#alN").textContent=(er+wa)?`(${er+wa})`:"";
}
const ICON={err:"⛔",warn:"⚠️",go:"🟢",info:"💡"};
function renderAlerts(al){
  $("#p-al").innerHTML=al.length?al.map((a,i)=>`<div class="al ${a.sev}" data-i="${i}"><i>${ICON[a.sev]}</i><div>${esc(a.msg)}</div></div>`).join(""):`<div class="empty">Sin hallazgos. Las dependencias, fechas y avances son coherentes.</div>`;
  $$("#p-al .al").forEach(el=>el.onclick=()=>{const a=al[+el.dataset.i];if(a.id)focusTask(a.id)});
}
function renderNet(al){
  const G=[...new Set(Object.values(tasks).map(t=>t.group))].sort(); if(!G.length){$("#p-net").innerHTML='<div class="empty">Sin fases.</div>';return}
  const cx=190,cy=150,R=92,pos={}; G.forEach((g,i)=>{const an=-Math.PI/2+i*2*Math.PI/G.length;pos[g]={x:cx+R*Math.cos(an),y:cy+R*Math.sin(an),an}});
  const E={}; Object.values(tasks).forEach(t=>deps(t).forEach(d=>{const p=tasks[d];if(!p||p.group===t.group)return;const k=p.group+"|"+t.group;(E[k]||={n:0,bad:false}).n++;if(d2n(t.end)<endEff(p))E[k].bad=true}));
  let svg=`<defs><marker id="na" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6z" fill="#22d3ee"/></marker></defs>`;
  Object.entries(E).forEach(([k,e])=>{const [a,b]=k.split("|"),A=pos[a],B=pos[b],dx=B.x-A.x,dy=B.y-A.y,l=Math.hypot(dx,dy)||1,ux=dx/l,uy=dy/l,mx=(A.x+B.x)/2+(-uy)*18,my=(A.y+B.y)/2+ux*18;
    svg+=`<path class="edge ${e.bad?"bad":""}" style="stroke-width:${1+e.n*.5}" d="M${A.x+ux*24},${A.y+uy*24} Q${mx},${my} ${B.x-ux*28},${B.y-uy*28}" marker-end="url(#na)"/>`});
  G.forEach(g=>{const all=Object.values(tasks).filter(t=>t.group===g),work=all.filter(t=>!isMs(t)),d=work.reduce((x,t)=>x+(d2n(t.end)-d2n(t.start)+1),0)||1,p=Math.round(work.reduce((x,t)=>x+prog(t)*(d2n(t.end)-d2n(t.start)+1),0)/d);
    const gal=al.filter(a=>a.g===g),col=gal.some(a=>a.sev==="err")?"#f43f5e":gal.some(a=>a.sev==="warn")?"#fbbf24":p>=100?"#34d399":"#22d3ee",P=pos[g],C=2*Math.PI*18,pulse=all.some(t=>t.upd&&Date.now()-t.upd<30000);
    const lx=P.x,ly=P.y+34,anc="middle",nm=g.split("·")[1]?.trim()||g;
    svg+=`<g class="node ${pulse?"pulse":""}" data-g="${esc(g)}"><circle class="halo" cx="${P.x}" cy="${P.y}" r="20" fill="none" stroke="${col}"/><circle cx="${P.x}" cy="${P.y}" r="18" fill="#0e1527" stroke="rgba(255,255,255,.12)" stroke-width="5"/><circle class="core" cx="${P.x}" cy="${P.y}" r="18" fill="none" stroke="${col}" stroke-width="5" stroke-linecap="round" stroke-dasharray="${C*p/100} ${C}" transform="rotate(-90 ${P.x} ${P.y})" style="filter:drop-shadow(0 0 5px ${col})"/><text x="${P.x}" y="${P.y+4}" text-anchor="middle" style="font-weight:700;font-size:11px">${esc(g.split("·")[0].trim())}</text><text x="${lx}" y="${ly}" text-anchor="${anc}">${esc(nm.length>16?nm.slice(0,15)+"…":nm)}</text><text x="${lx}" y="${ly+11}" text-anchor="${anc}" style="fill:${col};font-size:10px">${p}%</text></g>`});
  const er=al.filter(a=>a.sev==="err").length;
  $("#p-net").innerHTML=`<h4>Red de fases en tiempo real</h4><svg id="net" viewBox="0 0 380 300">${svg}</svg>
  <p class="note">Cada nodo es una fase (el anillo es su avance). Las flechas animadas son dependencias entre fases; se ponen rojas cuando una fase termina antes que de la que depende. Si una avanza o se atrasa, las demás se recalculan: hitos heredan el avance de sus tareas, y con «Reprogramar en cadena» las fechas se mueven solas. Toca un nodo para ver sus archivos.</p>
  <h4>Estado</h4><div class="al ${er?"err":"go"}" style="cursor:default"><i>${er?"⛔":"🟢"}</i><div>${er?`${er} hallazgo(s) crítico(s). Revisa la pestaña Alertas.`:"Las fases están coordinadas entre sí."}</div></div>`;
  $$("#net .node").forEach(n=>n.onclick=()=>{curSection=n.dataset.g;showTab("fi");renderFiles()});
}
let curSection=null;
function renderFiles(){
  const G=[...new Set(Object.values(tasks).map(t=>t.group))].sort(); if(!curSection||(curSection!=="*"&&!G.includes(curSection)))curSection="*"; const ALL=curSection==="*";
  const F=Object.values(files).filter(f=>ALL||f.group===curSection).sort((a,b)=>({principal:0,cientifico:2}[a.cat]??1)-({principal:0,cientifico:2}[b.cat]??1)||(b.upd||b.added)-(a.upd||a.added)), facts=mergeFacts(F), key=slug(curSection), sy=ALL?null:syn[key], hasKey=!!localStorage.getItem("gantt.aikey");
  const gt=Object.values(tasks).filter(t=>ALL||t.group===curSection), pr=gt.length?Math.round(gt.filter(t=>!isMs(t)).reduce((x,t)=>x+prog(t),0)/Math.max(1,gt.filter(t=>!isMs(t)).length)):0, late=gt.filter(t=>eff(t)==="risk").length;
  const chips=(arr,c)=>arr.length?`<div class="chips">${arr.map(x=>`<span class="chip ${c}">${esc(x)}</span>`).join("")}</div>`:"";
  $("#p-fi").innerHTML=`<div id="live_box">${typeof liveHtml==="function"?liveHtml():""}</div><h4>Vista</h4><select id="sec" style="width:100%"><option value="*" ${ALL?"selected":""}>📚 Todos los documentos (vista general)</option>${G.map(g=>`<option ${g===curSection?"selected":""}>${esc(g)}</option>`).join("")}</select>
  <h4>Cargar archivos (se clasifican solos)</h4><div class="drop" id="drop">📎 Arrastra archivos (aquí o a cualquier parte de la página)<br><small>Se clasifican solos por sección · PDF · DOCX · XLSX · CSV · TXT · MD · JSON (máx. 15 MB)</small></div><div style="margin-top:6px"><button class="mini primary" id="bundleBtn">📦 Descargar paquete de documentos</button></div>
  <p class="note">Con sincronización en la nube, el archivo (≤ 3 MB), su texto y su resumen quedan disponibles para todo el equipo en su propia sesión.</p>
  <h4>${ALL?"Síntesis general":"Síntesis de la sección"}</h4><div class="syn">${esc(`${gt.length} elementos · avance ${pr}% · ${late} atrasada(s) · ${F.length} archivo(s).`)}${F.length?"\n\n"+esc(F.map(f=>"• "+f.name+": "+(f.ai?f.ai.split("\n")[0]:f.summary.slice(0,160)+"…")).join("\n")):"\n\nSin archivos todavía."}</div>
  ${chips(facts.freq,"f")}${chips(facts.power,"p")}${chips(facts.orbit,"p")}${chips(facts.dates,"d")}${chips(facts.models,"")}
  ${sy?`<h4>Síntesis IA · ${esc(sy.by)} · ${new Date(sy.t).toLocaleString("es-SV")}</h4><div class="syn">${esc(sy.text)}</div>`:""}
  <div style="margin-top:8px"><button class="mini primary" id="synBtn" ${F.length&&hasKey&&!ALL?"":"disabled title='Necesita archivos y clave de IA (⚙)'"}>✨ Sintetizar sección con IA</button></div>
  <h4>Archivos (${F.length})</h4>${F.length?F.map(f=>`<div class="fc" data-f="${esc(f.id)}"><div class="hd2"><span>📄</span><b title="${esc(f.name)}">${esc(f.name)}</b>${f.ver?`<span class="chip f">v${f.ver}</span>`:""}${f.cat==="principal"?`<span class="chip d" style="background:#1F2A5C;color:#fff" title="Documento principal (síntesis)">★ principal</span>`:f.cat==="cientifico"?`<span class="chip f" title="Información adicional científica / experimental">🔬 científico</span>`:f.cat==="apoyo"?`<span class="chip" title="Documento de apoyo; su síntesis está en los principales">apoyo</span>`:""}${f.gen&&!f.manual?`<span class="chip p">auto</span>`:""}${f.manual?`<span class="chip f" title="Editado por una persona">✏ ${esc(f.editedBy||"manual")}</span>`:""}<span class="chip d" title="Sección">${esc((f.group||"sin clasificar").replace(/^\d+ · /,""))}</span><button class="mini" data-act="ai" ${hasKey&&ftext[f.id]?"":"disabled title='Necesita clave de IA y el texto del archivo'"}>IA</button><button class="mini" data-act="edit" title="Editar en común">✏</button><button class="mini" data-act="cmt" title="Pedir/comentar a los nodos">💬</button><button class="mini" data-act="view" title="Ver texto extraído">👁</button><button class="mini" data-act="dl" title="Descargar original">⬇</button><button class="mini danger" data-act="del">✕</button></div><div class="note">${(f.size/1024).toFixed(0)} KB · ${esc(f.by)} · ${new Date(f.added).toLocaleDateString("es-SV")}</div><p>${esc(f.ai||f.summary||"Sin texto extraíble (imagen u otro formato).")}</p>${chips(f.facts?.freq||[],"f")}${chips(f.facts?.power||[],"p")}${chips(f.facts?.dates||[],"d")}${chips(f.facts?.models||[],"")}</div>`).join(""):`<div class="empty">Aún no hay archivos.</div>`}`;
  $("#sec").onchange=e=>{curSection=e.target.value;renderFiles()};
  const dr=$("#drop");dr.onclick=()=>$("#ffile").click();
  dr.ondragover=e=>{e.preventDefault();dr.classList.add("over")};dr.ondragleave=()=>dr.classList.remove("over");dr.ondrop=e=>{e.preventDefault();dr.classList.remove("over");addFiles([...e.dataTransfer.files])};
  $$("#p-fi .fc").forEach(c=>c.querySelectorAll("button").forEach(b=>b.onclick=()=>{const id=c.dataset.f;if(b.dataset.act==="del")removeFile(id);else if(b.dataset.act==="view")viewText(id);else if(b.dataset.act==="edit")openEditor(id);else if(b.dataset.act==="cmt"){window._qPre="doc:"+id;showTab("q");renderQueue()}else if(b.dataset.act==="dl")openFile(id);else aiFile(id)}));
  $("#synBtn").onclick=aiSection; $("#bundleBtn").onclick=bundleDocs;
}
function renderLog(){ $("#p-lg").innerHTML=`<div class="lg">${localLog.length?localLog.slice().reverse().map(e=>`<div><b>${esc(e.by)}</b> ${esc(e.msg)}<br><small>${new Date(e.t).toLocaleString("es-SV")}</small></div>`).join(""):'<div class="empty">Sin cambios todavía.</div>'}</div>` }
function showTab(p){$$(".tabs button").forEach(b=>b.classList.toggle("on",b.dataset.p===p));$$(".pane").forEach(x=>x.classList.toggle("on",x.id==="p-"+p))}
$$(".tabs button").forEach(b=>b.onclick=()=>{showTab(b.dataset.p);if(b.dataset.p==="fi")renderFiles();if(typeof renderExtra==="function")renderExtra();if(typeof renderEvid==="function")renderEvid()});

/* el archivo original también va a la nube (≤3 MB) para que cualquiera lo abra/descargue desde su sesión */
const BLOBMAX=3*1024*1024;
function b64(buf){ let s="",a=new Uint8Array(buf); for(let i=0;i<a.length;i+=0x8000)s+=String.fromCharCode.apply(null,a.subarray(i,i+0x8000)); return btoa(s) }
const blobUrl=id=>{ const u=sync.url(); return u?`${u}/${encodeURIComponent(CFG.room+"-files")}/${encodeURIComponent(id)}.json`:"" };
async function storeBlob(id,f,rec){
  fblob[id]=f; if(f.size>BLOBMAX){ rec.cloud=false; sync.put("files",id,rec); return }
  try{ const data=b64(await f.arrayBuffer()); rec.cloud=!!sync.base; if(blobUrl(id))await fetch(blobUrl(id),{method:"PUT",body:JSON.stringify(await sec.enc({name:f.name,type:f.type||"application/octet-stream",b64:data}))}).catch(()=>{}); sync.put("files",id,rec) }catch(e){ console.warn(e) } }
async function openFile(id){
  const f=files[id]; if(!f)return; let blob=fblob[id]; if(!blob&&f.gen&&ftext[id])blob=gblob(id);
  if(!blob&&sync.base){ try{ const r=await fetch(blobUrl(id)); const d=(await sec.dec(await r.json())).v; if(d&&d.b64){ const bin=atob(d.b64), u=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i); blob=new Blob([u],{type:d.type}) } }catch{} }
  if(!blob){ toast(f.cloud===false?"Archivo >3 MB: solo está su texto y resumen en la nube":"El archivo original no está disponible"); return }
  const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download=f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),4000) }
function viewText(id){ if(typeof docView==="function")return docView(id); const t=ftext[id]; if(!t){toast("Sin texto extraído");return} toast("Sin visor") }
async function addFiles(list){if(!guard(()=>addFiles(list)))return;
  for(const f of list){
    if(f.size>15*1024*1024){toast(`«${f.name}» supera 15 MB`);continue}
    toast(`Analizando ${f.name}…`);
    let text="";try{text=await extractText(f)}catch(e){toast("No se pudo leer: "+e.message);console.warn(e)}
    const id="F-"+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
    const auto=classifyDoc(f.name,text), rec={id,name:f.name,size:f.size,group:auto||(curSection!=="*"?curSection:[...new Set(Object.values(tasks).map(t=>t.group))].sort()[0]),auto:!!auto,added:Date.now(),by:who(),summary:text?summarize(text):"",facts:text?extractFacts(text):{}};
    files[id]=rec; ftext[id]=text.slice(0,40000); lsSet("ftext",ftext); saveAll(); sync.put("files",id,rec); sync.put("ftext",id,ftext[id]); await storeBlob(id,f,rec); sync.log(`subió «${f.name}» a «${curSection}»`);
  }
  refresh(); renderFiles(); toast("Archivo(s) analizado(s) y clasificado(s) solos");
}
function removeFile(id){if(!guard(()=>removeFile(id)))return;const f=files[id];if(!f||!confirm(`¿Quitar «${f.name}»?`))return;delete files[id];delete ftext[id];delete fblob[id];lsSet("ftext",ftext);saveAll();sync.del("files",id);sync.del("ftext",id);if(blobUrl(id))fetch(blobUrl(id),{method:"DELETE"}).catch(()=>{});sync.log(`quitó «${f.name}»`);refresh();renderFiles()}
async function aiFile(id){if(!guard(()=>aiFile(id)))return;
  const f=files[id]; if(!ftext[id])return; toast("Analizando con IA…");
  try{ f.ai=await aiCall(`Eres un asistente de ingeniería de RF para un proyecto de satélite científico en El Salvador. Del siguiente documento (sección «${f.group}»), responde en español, máximo 120 palabras: 1) síntesis relevante, 2) datos clave (frecuencias, potencias, fechas, modelos), 3) si algo contradice o complementa estas tareas del proyecto:\n${taskDigest(f.group)}\n\nDOCUMENTO «${f.name}»:\n${ftext[id].slice(0,12000)}`);
    saveAll(); sync.put("files",id,f); sync.log(`analizó «${f.name}» con IA`); renderFiles(); }catch(e){toast("IA: "+e.message)}
}
async function aiSection(){if(!guard(()=>aiSection()))return;
  const F=Object.values(files).filter(f=>f.group===curSection); toast("Sintetizando con IA…");
  try{ const text=await aiCall(`Eres un asistente de ingeniería de RF para un proyecto de satélite científico. Sintetiza en español (máx. 170 palabras, viñetas cortas) el estado de la sección «${curSection}»: qué sabemos, qué falta, riesgos y siguiente paso. Tareas:\n${taskDigest(curSection)}\n\nResúmenes de archivos:\n${F.map(f=>"- "+f.name+": "+(f.ai||f.summary)).join("\n")}`);
    syn[slug(curSection)]={text,by:who(),t:Date.now()}; saveAll(); sync.put("syn",slug(curSection),syn[slug(curSection)]); renderFiles() }catch(e){toast("IA: "+e.message)}
}

/* ============ REFRESCO CENTRAL + MOTOR ============ */
let _rq=0,_rfr=true;
function refresh(fromRemote){ _rfr=_rfr&&!!fromRemote; if(_rq)return; _rq=setTimeout(()=>{_rq=0;const fr=_rfr;_rfr=true;refreshNow(fr)},0) } /* agrupa varias llamadas en un solo repintado */
function refreshNow(fromRemote){
  try{
    const ch=autoSchedule();
    if(ch.length){ saveAll(); ch.forEach(t=>sync.put("tasks",t.id,t)); lastAuto=`${ch.length} tarea(s) reprogramada(s) a las ${new Date().toLocaleTimeString("es-SV",{hour:"2-digit",minute:"2-digit"})}`; sync.log(`motor reprogramó en cadena: ${ch.map(t=>t.id).join(", ")}`,"motor"); toast("Motor: se reprogramaron "+ch.length+" tarea(s) dependientes") }
    const al=analyze(); render(al); renderKpis(al); renderAlerts(al); renderNet(al); renderLog();
    if($("#p-fi").classList.contains("on")&&!fromRemote)renderFiles();
    if(typeof renderExtra==="function")renderExtra(al);
    if(typeof markGood==="function")markGood();
    if(typeof recoverOk==="function")recoverOk();
  }catch(err){ if(typeof recover==="function")recover(err); else throw err }
}
function commit(t,msg){t.upd=Date.now();t.by=who()||"sistema";t.v=2;tasks[t.id]=t;saveAll();sync.put("tasks",t.id,t);if(msg)sync.log(msg);refresh()}
function focusTask(id){const t=tasks[id];if(!t)return;if(collapsed[t.group]){collapsed[t.group]=false;lsSet("collapsed",collapsed);render()}
  const el=document.querySelector(`.row[data-row="${CSS.escape(id)}"]`);if(el){el.scrollIntoView({block:"center",behavior:"smooth"});el.classList.add("flash");setTimeout(()=>el.classList.remove("flash"),1800)}}

/* ============ INTERACCIÓN ============ */
let drag=null;
$("#wrap").addEventListener("pointerdown",ev=>{const bar=ev.target.closest(".bk");if(!bar)return;if(!guard())return;const t=tasks[bar.dataset.id],mode=ev.target.classList.contains("a")?"l":ev.target.classList.contains("b")?"r":"m";
  drag={t,bar,mode,x0:ev.clientX,s:d2n(t.start),e:d2n(t.end),moved:false};dragging=true;bar.setPointerCapture(ev.pointerId)});
$("#wrap").addEventListener("pointermove",ev=>{if(!drag)return;const dd=Math.round((ev.clientX-drag.x0)/pxd);if(dd!==0)drag.moved=true;if(!drag.moved)return;
  let s=drag.s,e=drag.e;if(drag.mode==="m"){s+=dd;e+=dd}else if(drag.mode==="l")s=Math.min(s+dd,e);else e=Math.max(e+dd,s);drag.ns=s;drag.ne=e;
  drag.bar.style.left=(s-viewState.a)*pxd+"px";drag.bar.style.width=Math.max((e-s+1)*pxd,8)+"px"});
$("#wrap").addEventListener("pointerup",()=>{if(!drag)return;const d=drag;drag=null;dragging=false;
  if(d.moved&&d.ns!=null){d.t.start=n2d(d.ns);d.t.end=n2d(d.ne);commit(d.t,`movió «${d.t.name}» a ${d.t.start} → ${d.t.end}`)}else if(!d.moved)openDlg(d.t.id);
  if(pendingRemote){pendingRemote=false;sync.pull().catch(()=>{})}});
$("#wrap").addEventListener("click",ev=>{const g=ev.target.closest("[data-g]");if(g){collapsed[g.dataset.g]=!collapsed[g.dataset.g];lsSet("collapsed",collapsed);render();return}
  const ms=ev.target.closest(".ms");if(ms){openDlg(ms.dataset.id);return}const l=ev.target.closest(".l[data-id]");if(l)openDlg(l.dataset.id)});

let editing=null;
function openDlg(id,preset){if(!guard(()=>openDlg(id,preset)))return;const t=id?tasks[id]:preset;editing=id?t:null;
  $("#dtitle").textContent=id?`${t.id}`:(isMs(t)?"Nuevo hito":"Nueva tarea");
  $("#f_name").value=t.name||"";$("#f_group").value=t.group||"";$("#f_type").value=t.type||"task";$("#f_start").value=t.start;$("#f_end").value=t.end;$("#f_prog").value=t.progress||0;$("#f_status").value=t.status||"auto";$("#f_owner").value=t.owner||"";$("#f_notes").value=t.notes||"";
  const cur=new Set(deps(t));$("#f_deps").innerHTML=Object.values(tasks).filter(x=>x.id!==t.id).sort((a,b)=>a.id.localeCompare(b.id)).map(x=>`<option value="${esc(x.id)}" ${cur.has(x.id)?"selected":""}>${esc(x.id)} · ${esc(x.name.slice(0,60))}</option>`).join("");
  $("#f_del").style.display=id?"":"none";$("#dlg").dataset.pre=id?"":JSON.stringify(preset);$("#dlg").showModal()}
$$("[data-pq]").forEach(b=>b.onclick=()=>$("#f_prog").value=b.dataset.pq);
$("#f_cancel").onclick=()=>$("#dlg").close();
$("#frm").addEventListener("submit",()=>{const type=$("#f_type").value;let s=$("#f_start").value,e=$("#f_end").value;if(type!=="task")e=s;if(e<s)e=s;
  const base=editing||JSON.parse($("#dlg").dataset.pre);
  const t=Object.assign({},base,{name:$("#f_name").value.trim(),group:$("#f_group").value.trim()||"Sin fase",type,start:s,end:e,progress:Math.max(0,Math.min(100,+$("#f_prog").value||0)),status:$("#f_status").value,owner:$("#f_owner").value.trim(),notes:$("#f_notes").value,deps:[...$("#f_deps").selectedOptions].map(o=>o.value)});
  commit(t,editing?`editó «${t.name}»`:`creó «${t.name}»`)});
$("#f_del").onclick=()=>{if(editing&&confirm(`¿Eliminar «${editing.name}»?`)){const id=editing.id;delete tasks[id];Object.values(tasks).forEach(x=>{if(deps(x).includes(id)){x.deps=deps(x).filter(d=>d!==id);sync.put("tasks",x.id,x)}});saveAll();sync.del("tasks",id);sync.log(`eliminó «${editing.name}»`);$("#dlg").close();refresh()}};
const newId=p=>{let n=1;while(tasks[`${p}-${String(n).padStart(3,"0")}`])n++;return`${p}-${String(n).padStart(3,"0")}`};
const firstG=()=>curSection||Object.values(tasks)[0]?.group||"";
$("#addTask").onclick=()=>openDlg(null,{id:newId("T"),name:"",group:firstG(),type:"task",start:n2d(TODAY),end:n2d(TODAY+3),progress:0,status:"auto",owner:"",notes:"",deps:[],order:Date.now()});
$("#addMs").onclick=()=>openDlg(null,{id:newId("M"),name:"",group:firstG(),type:"ms",start:n2d(TODAY+7),end:n2d(TODAY+7),progress:0,status:"auto",owner:"",notes:"",deps:[],order:Date.now()});

$$("[data-z]").forEach(b=>b.onclick=()=>{setPx(PRESETS[b.dataset.z],true);goToday()});
$("#zoomR").oninput=e=>setPx(sliderToPx(+e.target.value),true);
$("#fit").onclick=fitAll;
$("#wrap").addEventListener("wheel",ev=>{ if(!(ev.ctrlKey||ev.metaKey))return; ev.preventDefault(); const w=$("#wrap"),r=w.getBoundingClientRect(),mx=Math.max(0,ev.clientX-r.left-LEFT),dayAt=(w.scrollLeft+mx)/pxd;
  const before=pxd; setPx(pxd*Math.exp(-ev.deltaY*.0015),false); if(pxd!==before)w.scrollLeft=Math.max(0,dayAt*pxd-mx) },{passive:false});
function goToday(){const w=$("#wrap");w.scrollLeft=Math.max(0,(TODAY-viewState.a)*pxd-w.clientWidth/2+LEFT/2)}
$("#today").onclick=goToday;$("#sort").onchange=()=>render();$("#flt").onchange=()=>render();$("#q").oninput=()=>render();
$("#who").onchange=()=>{const v=$("#who").value.trim(); if(v&&!validName(v)){toast("Nombre no válido: escribe tu nombre real (2–40 letras).");$("#who").value=localStorage.getItem("gantt.who")||"";return} localStorage.setItem("gantt.who",v);$("#who").classList.toggle("need",!v);refresh()};
$("#auto").onchange=()=>{localStorage.setItem("gantt.auto",$("#auto").checked?"1":"0");refresh()};
$("#ffile").onchange=e=>{addFiles([...e.target.files]);e.target.value=""};
$("#cfg").onclick=()=>{$("#c_url").value=localStorage.getItem("gantt.db")||CFG.firebaseDbUrl||"";$("#c_key").value=localStorage.getItem("gantt.aikey")||"";$("#cdlg").showModal()};
$("#c_cancel").onclick=()=>$("#cdlg").close();
$("#c_clear").onclick=()=>{localStorage.removeItem("gantt.db");localStorage.removeItem("gantt.aikey");$("#cdlg").close();location.reload()};
$("#cdlg form").addEventListener("submit",()=>{const u=$("#c_url").value.trim(),k=$("#c_key").value.trim();if(/^https:\/\/.+/.test(u))localStorage.setItem("gantt.db",u);else localStorage.removeItem("gantt.db");if(k)localStorage.setItem("gantt.aikey",k);else localStorage.removeItem("gantt.aikey");setTimeout(()=>location.reload(),50)});

/* ============ NOMBRE OBLIGATORIO ============ */
$("#n_cancel").onclick=()=>{_pendingAct=null;$("#ndlg").close()};
$("#ndlg form").addEventListener("submit",ev=>{
  const n=$("#n_in").value.trim();
  if(!validName(n)){ev.preventDefault();$("#n_err").textContent="Escribe tu nombre real (2–40 letras). No se aceptan «anónimo», «motor», «nodo»…";return}
  $("#who").value=n;try{localStorage.setItem("gantt.who",n)}catch{} $("#who").classList.remove("need");
  const a=_pendingAct;_pendingAct=null; setTimeout(()=>{ if(a)a(); refresh() },60);
});

/* ============ ARRANQUE ============ */
window.addEventListener("DOMContentLoaded",()=>{
  /* enlace privado de equipo: ?db=https://xxx.firebaseio.com guarda la base en este navegador (la URL no queda publicada en el repo) */
  try{ const u=new URLSearchParams(location.search).get("db"); if(u&&/^https:\/\/[a-z0-9-]+(-default-rtdb)?\.(firebaseio\.com|[a-z0-9-]+\.firebasedatabase\.app)\/?$/i.test(u)){ localStorage.setItem("gantt.db",u.replace(/\/+$/,"")); history.replaceState(null,"",location.pathname) } }catch{}
  try{
    const q=new URLSearchParams(location.search).get("db");if(q&&/^https:\/\/[\w.-]+/.test(q)){localStorage.setItem("gantt.db",q);history.replaceState(null,"",location.pathname)}
    $("#title").textContent=CFG.projectTitle;document.title=CFG.projectTitle+" · Gantt";
    load();syncZoomUi();refreshNow();if(localStorage.getItem("gantt.px"))setTimeout(goToday,0);else setTimeout(fitAll,30);sync.start();
    if(!who())$("#who").classList.add("need");
    setInterval(()=>{const n=todayN();if(n!==TODAY){TODAY=n;refresh()}else if(!dragging&&!$("#dlg").open)renderNet(analyze())},30000);
    window.dispatchEvent(new Event("gantt:ready"));
  }catch(err){ if(typeof recover==="function")recover(err); else console.error(err) }
});
