"use strict";
/* =====================================================================
   NODOS: trabajo continuo mientras la página está abierta
   Síntesis · Investigador · Regulatorio · RF/Enlace · Coherencia · Memoria
   - Investigan fuentes públicas (Wikipedia) y, si hay clave, profundizan con IA (opcional, con tope).
   - Todo lo aprendido se guarda en la BASE DE CONOCIMIENTO (kb): local + Firebase (si está activo)
     y viaja en el respaldo cifrado (conocimiento.json) para usarla en un proyecto mayor.
   Límite honesto: son reglas + fuentes públicas; la IA real solo con clave propia. No son oráculos:
   lo regulatorio siempre debe verificarse en UIT/SIGET.
   ===================================================================== */
let learnLog=lsGet("learn",[]); if(!Array.isArray(learnLog))learnLog=[];
let nstate=lsGet("nstate",null); if(!nstate||typeof nstate!=="object"||typeof nstate.done!=="object"||!Array.isArray(nstate.custom))nstate={done:{},custom:[]};
const NODES=[
 {id:"sint",name:"Síntesis",icon:"🧩",desc:"Resume los archivos de cada sección"},
 {id:"inv",name:"Investigador",icon:"🔎",desc:"Busca y lee fuentes públicas sobre temas clave"},
 {id:"reg",name:"Regulatorio",icon:"⚖️",desc:"SIGET · UIT · IARU: qué verificar y qué falta"},
 {id:"rf",name:"RF / Enlace",icon:"📡",desc:"Frecuencias, potencias, órbita y equipos"},
 {id:"coh",name:"Coherencia",icon:"🛡",desc:"Verifica dependencias, fechas y avances"},
 {id:"red",name:"Redactor",icon:"📝",desc:"Llena el formulario F03 con lo que dicen los archivos y avisa cuando está completo"},
 {id:"doc",name:"Documentalista",icon:"📄",desc:"Crea los documentos que faltan, los clasifica y los junta"},
 {id:"plan",name:"Planificador",icon:"📈",desc:"Sube el avance del cronograma solo con evidencia"},
 {id:"ped",name:"Pedidos",icon:"🗂",desc:"Ejecuta los pedidos y comentarios en cola cuando queda libre"},
 {id:"frec",name:"Frecuencias",icon:"📻",desc:"Evalúa bandas candidatas dentro del rango de la antena frente al Art. 5 y su viabilidad"},
 {id:"mem",name:"Memoria",icon:"💾",desc:"Consolida y guarda el aprendizaje"}
];
const SUBSTEPS=[];
const ns={}; NODES.forEach(n=>ns[n.id]={status:"idle",doing:"En espera",count:0,last:0});
let nRunning=localStorage.getItem("gantt.nodes")!=="0", nCycle=0, aiBudget=15, aiDeep=localStorage.getItem("gantt.aideep")==="1", _nbusy=false, _offlineUntil=0, _lastCoh="", _built=false;

/* ---------- utilidades ---------- */
const clip=(s,n)=>String(s==null?"":s).replace(/\s+/g," ").trim().slice(0,n);
const kid=(type,key)=>"K-"+hash32(type+"|"+key);
let _kbT=0; const kbSave=()=>{ clearTimeout(_kbT); _kbT=setTimeout(()=>lsSet("kb",kb),700) };
const nsSave=()=>lsSet("nstate",nstate);
function learnAdd(node,msg){ const e={t:Date.now(),node,msg:clip(msg,240)}; learnLog.push(e); learnLog=learnLog.slice(-200); lsSet("learn",learnLog);
  try{ if(sync.base&&!window._noEvid)fetch(`${sync.base}/evid.json`,{method:"POST",body:JSON.stringify({...e,by:(typeof who==="function"&&who())||"nodos"})}).catch(()=>{}) }catch{} }
async function evidPull(){ if(!sync.base)return window._evid||[]; try{ const r=await fetch(`${sync.base}/evid.json?orderBy="$key"&limitToLast=150`); const d=await r.json(); window._evid=Object.values(d||{}).filter(x=>x&&x.t).sort((a,b)=>b.t-a.t) }catch{} return window._evid||[] }
async function evidPrune(){ if(!sync.base)return; try{ const ks=Object.keys(await (await fetch(`${sync.base}/evid.json?shallow=true`)).json()||{}).sort(); for(const k of ks.slice(0,Math.max(0,ks.length-600)))await fetch(`${sync.base}/evid/${k}.json`,{method:"DELETE"}) }catch{} }
function evidHtml(list,max){ list=(list&&list.length?list:learnLog.slice().reverse()).slice(0,max||40); const IC=Object.fromEntries(NODES.map(n=>[n.id,n.icon])), cnt={}; list.forEach(e=>cnt[e.node]=(cnt[e.node]||0)+1);
  const day=Date.now()-86400000, d24=list.filter(e=>e.t>day).length;
  return `<div class="syn">${d24} acciones en las últimas 24 h · ${Object.entries(cnt).map(([k,v])=>(IC[k]||"")+" "+v).join("  ")}</div>`+list.map(e=>`<div class="note" style="margin:3px 0;border-left:2px solid #22d3ee;padding-left:6px"><b>${IC[e.node]||""} ${esc(e.node)}</b> · ${esc(ago(e.t))}${e.by?" · "+esc(e.by):""}<br>${esc(e.msg)}</div>`).join("")||'<p class="note">Aún sin eventos.</p>' }
function kbUpsert(e,o={}){
  const id=e.id||kid(e.type,(e.url||"")+"|"+(e.topic||e.title)), prev=kb[id];
  const rec={id,type:e.type,topic:clip(e.topic||e.title,200),title:clip(e.title||e.topic,200),text:clip(e.text,1500),url:e.url||"",conf:e.conf||"",rel:e.rel||"",group:e.group||"",tasks:toArr(e.tasks).slice(0,6).map(String),by:e.by||"nodo",t:Date.now(),v:((prev&&prev.v)||0)+1,sig:e.sig||""};
  kb[id]=rec; if(!o.quiet){ kbSave(); sync.put("kb",id,rec) } return rec;
}
const safeUrl=u=>/^https:\/\/[\w.-]+\//.test(String(u||""))?u:"";
const ago=t=>{ const s=Math.round((Date.now()-t)/1000); return !t?"—":s<60?"hace "+s+" s":s<3600?"hace "+Math.round(s/60)+" min":s<86400?"hace "+Math.round(s/3600)+" h":"hace "+Math.round(s/86400)+" d" };
const STOP=new Set("para como esta este estos entre sobre desde hasta cada pero porque donde cuando mediante preliminar general nueva sistema".split(" "));
function relatedTasks(text,hint=[]){
  const low=" "+String(text).toLowerCase()+" ", sc=[];
  for(const t of Object.values(tasks)){ const ws=[...new Set(((t.name+" "+t.group).toLowerCase().match(/[a-záéíóúñ]{5,}/g)||[]).filter(w=>!STOP.has(w)))]; const hit=ws.filter(w=>low.includes(w)).length; if(hit>=2)sc.push([t.id,hit]) }
  sc.sort((a,b)=>b[1]-a[1]); return [...new Set([...hint.filter(id=>tasks[id]),...sc.slice(0,4).map(x=>x[0])])].slice(0,6);
}
function relScore(q,title,text){ const tk=[...new Set((q.toLowerCase().match(/[a-záéíóúñ0-9]{4,}/g)||[]))]; if(!tk.length)return"media"; const hay=(title+" "+text).toLowerCase(), r=tk.filter(w=>hay.includes(w.slice(0,Math.max(4,w.length-2)))).length/tk.length; return r>=.5?"alta":r>=.25?"media":"baja" }

/* ---------- investigación pública (Wikipedia; admite CORS) ---------- */
async function wikiLookup(q,fetchFn){
  fetchFn=fetchFn||((...a)=>fetch(...a)); let offline=false;
  for(const lang of ["es","en"]){
    try{
      const r=await fetchFn(`https://${lang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q)}&srlimit=3&format=json&origin=*`);
      if(!r.ok)continue; const j=await r.json(), hits=(j&&j.query&&j.query.search)||[];
      for(const h of hits){
        const r2=await fetchFn(`https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(String(h.title).replace(/ /g,"_"))}`); if(!r2.ok)continue;
        const s=await r2.json(); if(!s||s.type==="disambiguation"||!s.extract)continue;
        return {ok:true,lang,title:s.title||h.title,text:clip(s.extract,1200),url:(s.content_urls&&s.content_urls.desktop&&s.content_urls.desktop.page)||`https://${lang}.wikipedia.org/wiki/${encodeURIComponent(h.title)}`,desc:s.description||""};
      }
    }catch(e){ offline=true }
  }
  return {ok:false,offline,error:offline?"sin acceso a Wikipedia":"sin resultados útiles"};
}
const TOPICS=[
 {q:"Ultra alta frecuencia",dom:"rf",hint:["T-010","T-011"],why:"Banda UHF mencionada para la antena del CubeSat"},
 {q:"CubeSat",dom:"rf",hint:["T-013","T-020"],why:"Plataforma del satélite"},
 {q:"Balance de enlace",dom:"rf",hint:["T-033"],why:"Cálculo de potencia/ganancia/pérdidas del enlace"},
 {q:"Efecto Doppler",dom:"rf",hint:["T-033","T-020"],why:"Corrimiento de frecuencia en órbita baja"},
 {q:"Órbita terrestre baja",dom:"rf",hint:["T-013"],why:"Tipo de órbita y tiempos de visibilidad"},
 {q:"Estación terrena",dom:"rf",hint:["T-022"],why:"Segmento terreno del enlace"},
 {q:"Telemetría",dom:"rf",hint:["T-020","T-021"],why:"Enlace de datos de estado del satélite"},
 {q:"Reglamento de Radiocomunicaciones",dom:"reg",hint:["T-031","T-051"],why:"Marco internacional de bandas y servicios"},
 {q:"Unión Internacional de Telecomunicaciones",dom:"reg",hint:["T-050","T-052"],why:"Registro internacional de frecuencias satelitales"},
 {q:"Servicio de exploración de la Tierra por satélite",dom:"reg",hint:["T-030"],why:"Clasificación del servicio de la carga útil"},
 {q:"Servicio de aficionados por satélite",dom:"reg",hint:["T-032"],why:"Cuándo aplicaría coordinación IARU"},
 {q:"Unión Internacional de Radioaficionados",dom:"reg",hint:["T-032"],why:"La IARU coordina frecuencias, no otorga licencias"},
 {q:"Superintendencia General de Electricidad y Telecomunicaciones",dom:"reg",hint:["T-042","T-043"],why:"Autoridad nacional ante la que se tramita"},
 {q:"Radio definida por software",dom:"rf",hint:["G-002"],why:"Opción habitual de radio para estaciones terrenas pequeñas"},
 {q:"Antena de seguimiento satelital",dom:"rf",hint:["G-001","G-002"],why:"Equipo para seguir el satélite desde la estación terrena"},
 {q:"Agencia de Exploración Aeroespacial de Japón",dom:"reg",hint:["J-050","J-052"],why:"Agencia que revisa la seguridad y el lanzamiento"},
 {q:"Kibō módulo Estación Espacial Internacional",dom:"reg",hint:["J-052","M-J5"],why:"Módulo japonés desde donde se despliegan satélites pequeños"}
];
const bandTopics=v=>{ const o=[]; if(v>=430&&v<=440)o.push("Banda de 70 centímetros"); if(v>=144&&v<=148)o.push("Banda de 2 metros"); o.push(v>=3&&v<30?"Alta frecuencia":v>=30&&v<300?"Muy alta frecuencia":v>=300&&v<3000?"Ultra alta frecuencia":v>=3000&&v<30000?"Super alta frecuencia":"Espectro electromagnético"); return o };
function dynamicTopics(){
  const mf=mergeFacts(Object.values(files)), out=[];
  mf.freqMHz.slice(0,6).forEach(v=>bandTopics(v).forEach(q=>out.push({q,dom:"rf",hint:["T-011"],why:`Frecuencia ${fmtMHz(v)} detectada en los archivos`})));
  mf.models.slice(0,4).forEach(m=>out.push({q:m,dom:"rf",hint:["T-010","T-012"],why:"Modelo detectado en los archivos"}));
  if(mf.orgs.includes("CNAF"))out.push({q:"Cuadro Nacional de Atribución de Frecuencias",dom:"reg",hint:["T-031"],why:"CNAF citado en los archivos"});
  return out;
}
const EXTRA_TOPICS=["Efecto Doppler","Pérdidas en el espacio libre","Relación señal a ruido","Modulación FSK","Modulación BPSK","Codificación de canal","Código Reed-Solomon","Protocolo AX.25","Antena dipolo","Antena yagi","Polarización de antenas","Polarización circular","Ganancia de antena","Temperatura de ruido","Figura de ruido","Amplificador de bajo ruido","Amplificador de potencia RF","Órbita terrestre baja","Órbita heliosíncrona","Elementos keplerianos","Predicción de pasos de satélite","Estación terrena","Rotor de antena","Radio definida por software","Unión Internacional de Telecomunicaciones","Reglamento de Radiocomunicaciones","Servicio de investigación espacial","Servicio de aficionados por satélite","Coordinación de frecuencias","Interferencia electromagnética","Densidad espectral de potencia","Ancho de banda","Tasa de error de bits","Margen de enlace","Desvanecimiento","Atenuación atmosférica","Rotación de Faraday","Telemetría","Telecomando","Banda UHF","Banda VHF","Banda S","Satélite de aficionados","Cálculo de enlace satelital","Sistema de comunicaciones de CubeSat","Radioenlace","Espectro radioeléctrico","Asignación de frecuencias","Licencia de radiofrecuencia","Seguridad de comunicaciones satelitales","Cifrado AES","Autenticación de telecomandos","Compatibilidad electromagnética","Pruebas ambientales de satélites","Vibración y vacío térmico","Japan Aerospace Exploration Agency","Estación Espacial Internacional","Despliegue de CubeSats desde la ISS","Basura espacial","Mitigación de desechos orbitales"];
const VAR_SUF=["aplicaciones","normativa","ejemplos","historia","parámetros típicos"];
function infiniteTopics(){ const out=EXTRA_TOPICS.map(q=>({q,dom:"rf",hint:[],why:"Ampliación continua de conocimiento"}));
  const tn=Object.values(tasks).filter(t=>t.name&&t.name.length>12).map(t=>({q:t.name.replace(/[:\/].*$/,"").slice(0,60),dom:"rf",hint:[t.id],why:"Tema derivado de la tarea "+t.id}));
  out.push(...tn); let r=nstate.round||0; return {out,r} }
function topicQueue(){
  const all=[...nstate.custom.map(c=>({q:c.q,dom:c.dom||"rf",hint:[],why:"Tema agregado por "+c.by,custom:true})),...TOPICS,...dynamicTopics()], seen=new Set(), now=Date.now();
  const I=infiniteTopics(); all.push(...I.out); if(nstate.round){ for(let k=1;k<=nstate.round;k++)EXTRA_TOPICS.concat(TOPICS.map(t=>t.q)).forEach(b=>all.push({q:b+" "+VAR_SUF[(k-1)%VAR_SUF.length],dom:"rf",hint:[],why:"Revisión ampliada (ronda "+k+")"})) }
  return all.filter(t=>{ if(seen.has(t.q))return false; seen.add(t.q); const d=nstate.done[t.q]; if(kb[kid("research",t.q)])return false; if(d&&d.ok)return false; if(d&&d.fail&&now-d.t<30*60000)return false; return true });
}

/* ---------- fundamentos del proyecto ---------- */
const FUND=[
 {k:"freq",label:"Frecuencia de operación",dom:"rf",tasks:["T-010","T-011","M-002"],fact:"freqMHz",need:"frecuencias exactas por enlace (uplink, downlink, TT&C)"},
 {k:"equipo",label:"Transceptor y antena",dom:"rf",tasks:["T-010","T-012"],fact:"models",need:"modelo exacto, potencia, modulación y configuración de antena"},
 {k:"orbita",label:"Órbita y carga útil",dom:"rf",tasks:["T-013","T-014"],fact:"orbit",need:"altitud, inclinación y tipo de radiación/sensores"},
 {k:"enlaces",label:"Arquitectura de enlaces",dom:"rf",tasks:["T-020","T-021","T-022","T-033"],need:"matriz L-01…L-04, estación terrena y balance de enlace"},
 {k:"servicio",label:"Servicio y regulación",dom:"reg",tasks:["T-030","T-031","T-032"],need:"clasificación del servicio, CNAF/RR e IARU solo si aplica"},
 {k:"siget",label:"Trámite ante SIGET",dom:"reg",tasks:["T-041","T-042","T-043","M-003","M-004"],need:"datos administrativos y consulta formal"},
 {k:"uit",label:"Notificación UIT (2027-2028)",dom:"reg",tasks:["T-050","T-051","T-052","T-053","T-054","T-055"],need:"decisión API vs CR, filing electrónico y plazos de la UIT"},
 {k:"gs",label:"Ground station y presupuestos",dom:"rf",tasks:["G-001","G-002","G-003","G-005","G-006","G-007"],need:"documentación de la estación, cotizaciones reales y presupuesto aprobado"},
 {k:"jaxa",label:"Seguridad y comunicación con JAXA",dom:"reg",tasks:["J-050","M-J3","J-052","J-053","J-054","M-J4"],need:"paquete de documentos, rondas de comentarios y aprobación"}
];
function fundamentals(){
  const mf=mergeFacts(Object.values(files));
  return FUND.map(F=>{
    const T=F.tasks.map(id=>tasks[id]).filter(Boolean), pct=T.length?Math.round(T.reduce((s,t)=>s+prog(t),0)/T.length):0;
    const ev=F.fact?toArr(mf[F.fact]).slice(0,4).map(x=>F.fact==="freqMHz"?fmtMHz(x):x):[];
    const kn=Object.values(kb).filter(e=>(e.type==="research"||e.type==="analysis")&&toArr(e.tasks).some(id=>F.tasks.includes(id))).length;
    const next=T.filter(t=>prog(t)<100).sort((a,b)=>d2n(a.start)-d2n(b.start))[0], late=T.some(t=>eff(t)==="risk");
    let tag,cls; if(!T.length){tag="sin tareas";cls=""} else if(pct>=100){tag="Cerrado";cls="ok"} else if(late){tag="Atrasado";cls="er"} else if(ev.length&&pct<50){tag="Hay datos, falta cerrar";cls="wa"} else if(pct>0){tag="En curso";cls="in"} else {tag="Sin datos";cls="wa"}
    const p=[`${F.label}: ${pct}% (${T.filter(t=>prog(t)>=100).length}/${T.length} tareas listas).`]; p.push(ev.length?`Los archivos aportan: ${ev.join(", ")}.`:"Aún no hay datos en los archivos."); if(kn)p.push(`${kn} fuente(s) pública(s) reunidas por los nodos.`); if(next)p.push(`Siguiente: «${next.name}» (${next.start}).`); p.push(`Falta: ${F.need}.`);
    return {...F,pct,ev,kn,next,tag,cls,text:p.join(" "),sig:`${pct}|${ev.join(",")}|${kn}|${next?next.id:""}`};
  });
}
function upsertFund(f){ const id="K-fund-"+f.k, prev=kb[id]; if(prev&&prev.sig===f.sig)return false;
  kbUpsert({id,type:"fundamental",topic:f.label,title:"Fundamento · "+f.label,text:f.text,conf:"motor",tasks:f.tasks.filter(x=>tasks[x]),sig:f.sig,by:"nodo "+(f.dom==="reg"?"Regulatorio":"RF / Enlace")});
  learnAdd(f.dom,`${f.label}: ${f.pct}% · ${f.tag}`); return true }

/* ---------- pasos de cada nodo ---------- */
function work(id,txt){ const n=ns[id]; n.status="work"; n.doing=txt; n.last=Date.now(); renderNodes() }
function rest(id,txt,inc){ const n=ns[id]; n.status="idle"; n.doing=txt; n.count+=inc||0; n.last=Date.now() }
let _aiTick=false;
async function deepen(e){
  if(!aiDeep||aiBudget<=0||_aiTick||!localStorage.getItem("gantt.aikey"))return false; _aiTick=true; aiBudget--; work("inv","Profundizando con IA: "+e.topic);
  const text=await aiCall(`Eres analista de RF y regulación para un satélite científico (CubeSat) en El Salvador. Con esta fuente enciclopédica y el estado del proyecto, escribe en español, máx. 130 palabras en viñetas: 1) por qué importa para el cronograma de RF, 2) qué verificar en fuentes OFICIALES (UIT, SIGET), 3) dudas abiertas. Si usas búsqueda web, cita la fuente.\nTEMA: ${e.topic}\nFUENTE: ${e.text}\nTAREAS RELACIONADAS:\n${toArr(e.tasks).map(id=>tasks[id]?`- ${id} ${tasks[id].name} (${prog(tasks[id])}%)`:"").join("\n")}`,{search:true,max:700});
  kbUpsert({id:kid("analysis","ia|"+e.id),type:"analysis",topic:e.topic,title:"Análisis IA · "+e.title,text,conf:"ia",tasks:e.tasks,by:"nodo Investigador + IA"}); learnAdd("inv","profundizó con IA: "+e.topic); return true;
}

/* ---- coherencia de DATOS: cruza formulario, conocimiento, archivos y bandas y detecta contradicciones ---- */
let cohDatos=[];
function coherenciaDatos(){
  const out=[], add=(sev,msg,fix)=>out.push({sev,msg,fix:fix||""});
  const fv=id=>{ const e=forms[id]; return e?String(e.v||""):"" };
  const texts=[...Object.values(kb).filter(e=>e.type!=="progress"&&e.id!=="K-coh-datos").map(e=>e.text||""),...Object.values(ftext||{}).map(t=>String(t||""))].join("\n");
  const num=v=>{ const m=String(v).match(/(\d+(?:[.,]\d+)?)/); return m?parseFloat(m[1].replace(",",".")):NaN };
  // 1 · frecuencia
  const f17=fv("2.17"), f38=fv("2.38");
  if(f17&&f38&&num(f17)!==num(f38))add("err",`Frecuencia distinta en 2.17 (${f17}) y 2.38 (${f38}) siendo un enlace half-duplex en una sola frecuencia`,"Igualar o justificar con el equipo RF");
  const def=(typeof BANDS!=="undefined"&&BANDS&&BANDS.definida)||null;
  if(def){ [["2.17",f17],["2.38",f38]].forEach(([id,v])=>{ if(!v)return; const n=num(v); if(!(n>=def.banda[0]&&n<=def.banda[1]))add("warn",`El campo ${id} (${v}) está fuera de la banda definida ${def.banda[0]}–${def.banda[1]} MHz`,"Corregir el campo o actualizar la frecuencia definida") }); if(f17||f38)add("info",`Frecuencia definida por el proyecto: ${def.centralMHz} MHz. ${def.estado}`,"La Universidad consulta a SIGET; plan B 401–402 MHz") }
  else if(f17||f38)add("info","No hay frecuencia definida en data/bands.json; el F03 tiene un valor","Cargar la definición");
  // 2 · potencia
  const has2=/\b2(?:[.,]0)?\s*W\b|\b33(?:[.,]0)?\s*dBm/i.test(texts), has1=/\b1(?:[.,]0)?\s*W\b|\b30(?:[.,]0)?\s*dBm/i.test(texts);
  if(has2&&has1)add("warn","Aparecen 2 W (33 dBm) y 1 W (30 dBm). 2 W es el máximo de potencia RF que soporta la antena ANTS1 (ICD); la potencia real del transmisor es otro dato y 1 W es coherente con ese máximo","Confirmar con Mauricio la potencia de salida del radio");
  // 3 · órbita
  const alt=fv("2.36"); if(alt&&/400/.test(alt)===false&&/400\s*km/i.test(texts))add("warn",`La altitud del F03 (${alt}) no coincide con 400 km de los documentos`,"Revisar 2.36");
  const inc=fv("2.35"); if(inc&&/51[.,]6/.test(texts)&&!/51[.,]6/.test(inc))add("info",`Inclinación: el F03 dice ${inc} y el presupuesto de enlace usa 51.6° (tipo ISS)`,"Confirmar con el lanzador");
  // 4 · antena terrestre
  if(/molinete|turnstile/i.test(texts)&&/yagi/i.test(texts))add("warn","Antena terrestre: unos documentos usan Molinete/Turnstile (2.5 dBi) y otros Yagi cruzada (≈13–14 dBic)","Recalcular el balance de enlace con la Yagi");
  // 5 · banda vs servicio
  if(def&&def.banda[0]>=435&&def.banda[1]<=438)add("warn","La frecuencia definida está en banda de aficionados por satélite (secundaria) y la misión es científica","Consulta de la Universidad a SIGET; plan B 401–402 MHz");
  // 6 · formulario
  Object.entries(forms).forEach(([id,e])=>{ if(/PENDIENTE/i.test(e.v||""))add("err",`El campo ${id} contiene un texto «pendiente» en lugar de un dato`,"Borrar el valor"); if(e.st==="conf"&&!e.src)add("warn",`El campo ${id} está confirmado sin origen`,"Indicar la fuente") });
  // 7 · documentos esperados
  try{ DOCS.forEach(d=>{ const nm=d.name; if(!Object.values(files).some(f=>f.gen&&f.name===nm))add("info",`Documento aún no generado: ${nm}`,"El nodo Documentalista lo generará") }) }catch{}
  // 8 · fechas por dependencias y plazos de ground station
  const g3=tasks["G-003"],g4=tasks["G-004"]; if(g3&&g4&&g4.start<=g3.start)add("err","G-004 empieza antes o igual que G-003","Corregir fechas");
  return out;
}
async function stepCoh(){
  work("coh","Verificando dependencias, fechas y avances…");
  const al=analyze(), er=al.filter(a=>a.sev==="err").length, wa=al.filter(a=>a.sev==="warn").length, sg=JSON.stringify(al.map(a=>a.sev+"|"+a.msg));
  if(sg!==_lastCoh){ _lastCoh=sg; learnAdd("coh",`${er} crítica(s), ${wa} aviso(s) en el cronograma`) }
  const day=n2d(TODAY), id="K-prog-"+day, groups=[...new Set(Object.values(tasks).map(t=>t.group))].sort();
  const secs=groups.map(g=>{ const w=Object.values(tasks).filter(t=>t.group===g&&!isMs(t)); return `${g}: ${w.length?Math.round(w.reduce((s,t)=>s+prog(t),0)/w.length):0}%` }), pg=projectProgress(), sig=pg+"|"+secs.join("|")+"|"+er+"|"+wa;
  if(!kb[id]||kb[id].sig!==sig)kbUpsert({id,type:"progress",topic:"Avance "+day,title:"Avance del "+day,text:`Avance global ${pg}%. ${secs.join("; ")}. Alertas: ${er} crítica(s), ${wa} aviso(s).`,conf:"motor",sig,by:"nodo Coherencia"});
  const cd=coherenciaDatos(); cohDatos=cd; const cs=cd.map(a=>a.sev+"|"+a.msg).join("§"), cid="K-coh-datos";
  if(!kb[cid]||kb[cid].sig!==cs){ kbUpsert({id:cid,type:"analysis",topic:"Coherencia de datos",title:"Coherencia de datos entre formulario, documentos y bandas",text:cd.length?cd.map(a=>`[${a.sev}] ${a.msg}${a.fix?" → "+a.fix:""}`).join(" | "):"Sin contradicciones detectadas.",conf:"motor",sig:cs,by:"nodo Coherencia"}); learnAdd("coh",`coherencia de datos: ${cd.filter(a=>a.sev==="err").length} error(es), ${cd.filter(a=>a.sev==="warn").length} aviso(s), ${cd.filter(a=>a.sev==="info").length} nota(s)`) }
  const ed=cd.filter(a=>a.sev==="err").length+er;
  rest("coh",ed?`${ed} alerta(s) crítica(s) detectadas`:(cd.some(a=>a.sev==="warn")?`Coherente; ${cd.filter(a=>a.sev==="warn").length} aviso(s) de datos por aclarar`:"Todo coherente"),1);
}
async function stepSint(){
  const groups=[...new Set(Object.values(files).map(f=>f.group))]; let did=0;
  for(const g of groups){ const F=Object.values(files).filter(f=>f.group===g), id="K-syn-"+hash32(g), sig=hash32(F.map(f=>f.id+(f.ai||f.summary||"")).join("|")+"|"+(prog0(g)));
    if(kb[id]&&kb[id].sig===sig)continue; work("sint","Sintetizando «"+g+"»…");
    const mf=mergeFacts(F), gt=Object.values(tasks).filter(t=>t.group===g);
    const text=`${g}: ${gt.length} elementos, ${prog0(g)}% de avance, ${F.length} archivo(s). `+F.slice(0,4).map(f=>`«${f.name}»: ${clip(f.ai||f.summary,170)}`).join(" · ")+(mf.freq.length?` Frecuencias: ${mf.freq.slice(0,4).join(", ")}.`:"")+(mf.orbit.length?` Órbita: ${mf.orbit.slice(0,3).join(", ")}.`:"");
    kbUpsert({id,type:"synthesis",topic:g,title:"Síntesis · "+g,text,group:g,conf:"archivo",tasks:gt.map(t=>t.id).slice(0,6),sig,by:"nodo Síntesis"}); learnAdd("sint",`sintetizó «${g}» (${F.length} archivos)`); did++;
  }
  rest("sint",did?`Sintetizó ${did} sección(es)`:(groups.length?"Síntesis al día":"Sin archivos que sintetizar"),did);
}
const prog0=g=>{ const w=Object.values(tasks).filter(t=>t.group===g&&!isMs(t)); return w.length?Math.round(w.reduce((s,t)=>s+prog(t),0)/w.length):0 };
async function stepRF(){
  work("rf","Revisando datos de RF en los archivos…"); let did=0;
  for(const g of [...new Set(Object.values(files).map(f=>f.group))]){
    const F=Object.values(files).filter(f=>f.group===g), mf=mergeFacts(F), names=F.map(f=>f.name).slice(0,3).join(", ");
    const items=[["Frecuencia",mf.freqMHz.map(fmtMHz),["T-011"]],["Potencia",mf.power,["T-033"]],["Órbita",mf.orbit,["T-013"]],["Modelo",mf.models,["T-010","T-012"]]];
    for(const [kind,arr,hint] of items)for(const v of arr){ const id=kid("fact",kind+"|"+v+"|"+g); if(kb[id])continue;
      kbUpsert({id,type:"fact",topic:`${kind}: ${v}`,title:`${kind}: ${v}`,text:`«${v}» aparece en los archivos de «${g}» (${names}). Dato extraído automáticamente: confirmar contra la fuente antes de usarlo.`,group:g,conf:"archivo",tasks:hint,by:"nodo RF / Enlace"}); did++ }
    if(mf.freqMHz.length>1){ const id=kid("analysis","multifreq|"+g), sig=mf.freqMHz.join(","); if(!kb[id]||kb[id].sig!==sig){ kbUpsert({id,type:"analysis",topic:"Varias frecuencias en "+g,title:"Varias frecuencias en «"+g+"»",text:`Los archivos mencionan ${mf.freq.join(", ")}. Puede ser normal (enlaces distintos), pero hay que asignar cada frecuencia a su enlace y servicio antes de fijarla.`,group:g,conf:"motor",tasks:["T-011","T-021"],sig,by:"nodo RF / Enlace"}); did++ } }
  }
  fundamentals().filter(f=>f.dom==="rf").forEach(f=>{ if(upsertFund(f))did++ });
  rest("rf",did?`${did} dato(s)/análisis nuevos`:"Sin novedades",did);
}
async function stepReg(){
  work("reg","Analizando temas regulatorios…"); let did=0;
  for(const e of Object.values(kb).filter(e=>e.type==="research"&&e.group==="reg")){ const id=kid("analysis","reg|"+e.id); if(kb[id])continue; const T=toArr(e.tasks).map(i=>tasks[i]).filter(Boolean);
    kbUpsert({id,type:"analysis",topic:e.topic,title:"Análisis regulatorio · "+e.topic,text:`Relevante para ${T.length?T.map(t=>`${t.id} «${clip(t.name,60)}»`).join("; "):"el expediente regulatorio"}. La fuente reunida es enciclopédica (${e.rel?"relevancia "+e.rel:"sin evaluar"}): no sustituye al texto oficial. Verificar en UIT (itu.int) y SIGET (siget.gob.sv) y registrar la referencia exacta en el expediente.`,group:"reg",conf:"motor",tasks:e.tasks,by:"nodo Regulatorio"}); did++ }
  fundamentals().filter(f=>f.dom==="reg").forEach(f=>{ if(upsertFund(f))did++ });
  rest("reg",did?`${did} análisis nuevos`:"Sin novedades",did);
}
async function stepInv(){
  if(Date.now()<_offlineUntil){ rest("inv","Sin acceso a fuentes; reintenta en unos minutos",0); ns.inv.status="off"; return }
  let q=topicQueue()[0]; if(!q){ nstate.round=(nstate.round||0)+1; nsSave(); learnAdd("inv","agotó la lista; abre la ronda "+nstate.round+" de ampliación"); q=topicQueue()[0]; if(!q){ rest("inv","Buscando nuevos temas…",0); return } }
  work("inv","Investigando: "+q.q); const r=await wikiLookup(q.q);
  if(r.ok){
    const rel=relScore(q.q,r.title,r.text), id=kid("research",q.q);
    const e=kbUpsert({id,type:"research",topic:q.q,title:r.title,text:r.text,url:r.url,conf:"enciclopedia",rel,group:q.dom,tasks:relatedTasks(r.title+" "+r.text+" "+q.q,q.hint),by:"nodo Investigador",sig:q.why});
    nstate.done[q.q]={t:Date.now(),ok:true}; nsSave(); learnAdd("inv",`leyó «${r.title}» (${r.lang}) · relevancia ${rel}`); rest("inv",`Leyó «${r.title}»`,1);
    try{ await deepen(e) }catch(err){ learnAdd("inv","IA no disponible: "+clip(err.message||err,80)) }
  }else{
    nstate.done[q.q]={t:Date.now(),fail:true}; nsSave();
    if(r.offline){ _offlineUntil=Date.now()+5*60000; rest("inv","Sin acceso a Wikipedia (red bloqueada o sin conexión)",0); ns.inv.status="off"; learnAdd("inv","sin acceso a fuentes públicas; reintento en 5 min") }
    else{ rest("inv",`Sin resultados útiles para «${q.q}»`,0); learnAdd("inv",`sin resultados útiles: ${q.q}`) }
  }
}
async function stepRevisa(){
  const L=Object.values(tasks).filter(t=>t.type==="task"||!t.type).sort((a,b)=>String(a.id).localeCompare(String(b.id))); if(!L.length)return;
  nstate.rv=((nstate.rv||0)+1)%L.length; const t=L[nstate.rv]; work("coh","Revisando "+t.id+"…");
  const ev=DOCS.filter(d=>d.tasks.some(x=>x[0]===t.id)&&files["F-gen-"+d.key]).map(d=>d.name.replace(/\.md$/,"")), deps=toArr(t.deps||t.dep).length;
  const faltan=[]; if(!(+t.progress>0))faltan.push("sin avance"); if(!t.owner&&!t.resp)faltan.push("sin responsable"); if(!ev.length)faltan.push("sin documento de evidencia");
  learnAdd("coh",`revisó ${t.id} «${clip(t.name,50)}»: ${t.progress||0}% · ${ev.length} doc(s) de evidencia · ${faltan.length?"falta: "+faltan.join(", "):"sin hallazgos"}`); nsSave(); rest("coh","Revisó "+t.id,1) }
async function stepMem(){
  work("mem","Consolidando el conocimiento…"); if(nCycle%60===1)evidPrune(); const E=Object.values(kb);
  E.filter(e=>e.type==="research"&&!toArr(e.tasks).length).forEach(e=>{ e.tasks=relatedTasks(e.title+" "+e.text); kbSave() });
  if(E.length>700){ E.filter(e=>e.type==="research"&&e.rel==="baja").sort((a,b)=>a.t-b.t).slice(0,E.length-650).forEach(e=>{ delete kb[e.id]; sync.del("kb",e.id) }); kbSave() }
  const by={}; Object.values(kb).forEach(e=>by[e.type]=(by[e.type]||0)+1);
  rest("mem",`${Object.keys(kb).length} entradas guardadas`,0);
}
async function nodesTick(force){
  if(_nbusy||(!nRunning&&!force))return;
  
  _nbusy=true; nCycle++; _aiTick=false;
  try{ for(const [id,step] of [["coh",stepCoh],["coh",stepRevisa],["sint",stepSint],["rf",stepRF],["reg",stepReg],["inv",stepInv],["doc",stepDoc],["red",stepRed],["plan",stepPlan],["ped",stepQueue],["frec",stepFrec],["mem",stepMem],...SUBSTEPS]){
      try{ await step() }catch(e){ ns[id].status="error"; ns[id].doing="Error: "+clip(e.message||e,90); learnAdd(id,"error: "+clip(e.message||e,100)); logHealth("fallo","nodo "+id+": "+(e.message||e)) } } }
  finally{ _nbusy=false; renderNodes() }
}

/* ---------- interfaz ---------- */
function buildNodesPane(){
  $("#p-nd").innerHTML=`<div id="nd_top"></div><h4>Nodos</h4><div id="nd_nodes"></div>
  <h4>Avances y análisis por fundamento</h4><div id="nd_fund"></div>
  <h4>Aprendizaje reciente</h4><div id="nd_feed"></div>
  <h4>Investigar un tema</h4><div class="nstat"><input id="nd_in" placeholder="Ej.: Modulación GMSK" style="flex:1" maxlength="80"><button class="mini primary" id="nd_add">Agregar</button></div><div id="nd_queue" class="note"></div>
  <h4>Base de conocimiento</h4><div id="nd_kbs"></div>`;
  $("#nd_add").onclick=()=>{ const q=clip($("#nd_in").value,80); if(q.length<3)return toast("Escribe un tema de al menos 3 letras"); if(!guard(()=>$("#nd_add").click()))return;
    if(!nstate.custom.some(c=>c.q.toLowerCase()===q.toLowerCase())){ nstate.custom.push({q,by:who(),t:Date.now()}); delete nstate.done[q]; nsSave(); sync.log(`pidió investigar «${q}»`); learnAdd("inv","tema nuevo pedido por "+who()+": "+q) }
    $("#nd_in").value=""; renderNodes(); nodesTick(true) };
  $("#nd_in").onkeydown=e=>{ if(e.key==="Enter")$("#nd_add").click() };
  _built=true;
}
function nodesSvg(){
  const cx=190,cy=105,pos={}, others=NODES.filter(n=>n.id!=="mem"); others.forEach((n,i)=>{ const a=-Math.PI/2+i*2*Math.PI/others.length; pos[n.id]={x:cx+128*Math.cos(a),y:cy+76*Math.sin(a)} });
  const col=s=>s==="work"?"#22d3ee":s==="error"?"#f43f5e":s==="pause"||s==="off"?"#fbbf24":"#64748b";
  let g=`<defs><filter id="gl"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`;
  others.forEach(n=>{ const P=pos[n.id],w=ns[n.id].status==="work"; g+=`<path class="${w?"edge":""}" d="M${P.x},${P.y} L${cx},${cy}" stroke="${w?"rgba(34,211,238,.7)":"rgba(120,150,210,.2)"}" fill="none" stroke-width="${w?2:1}" ${w?'stroke-dasharray="4 6" style="animation:flow 1s linear infinite"':""}/>` });
  others.forEach(n=>{ const P=pos[n.id],s=ns[n.id].status,c=col(s); g+=`<g><circle cx="${P.x}" cy="${P.y}" r="19" fill="#0e1527" stroke="${c}" stroke-width="2.5" ${s==="work"?'filter="url(#gl)"':""}/><text x="${P.x}" y="${P.y+6}" text-anchor="middle" style="font-size:17px">${n.icon}</text><text x="${P.x}" y="${P.y+34}" text-anchor="middle" style="font-size:10px;fill:${c}">${n.name}</text></g>` });
  const mc=col(ns.mem.status); g+=`<circle cx="${cx}" cy="${cy}" r="27" fill="#0e1527" stroke="${mc}" stroke-width="3" ${ns.mem.status==="work"?'filter="url(#gl)"':""}/><text x="${cx}" y="${cy+6}" text-anchor="middle" style="font-size:20px">💾</text><text x="${cx}" y="${cy+43}" text-anchor="middle" style="font-size:10px;fill:#8d9bbd">${Object.keys(kb).length} entradas</text>`;
  return `<svg viewBox="0 0 380 215" style="width:100%;height:auto">${g}</svg>`;
}
function renderNodes(){
  const el=$("#p-nd"); if(!el||!el.classList.contains("on"))return; if(!_built||!$("#nd_top"))buildNodesPane();
  const hasKey=!!localStorage.getItem("gantt.aikey"), working=NODES.some(n=>ns[n.id].status==="work"), named=!!who();
  $("#nd_top").innerHTML=`<div class="nstat"><span class="pill ${nRunning&&named?"live":""}">${!named?"● esperando tu nombre":nRunning?(working?"● trabajando":"● activos"):"● en pausa"} · ciclo ${nCycle}</span><button class="mini" id="nd_toggle">${nRunning?"⏸ Pausar":"▶ Reanudar"}</button><button class="mini" id="nd_now">⚡ Ciclo ahora</button></div>
  ${nodesSvg()}
  <label class="tog" style="margin-top:4px" title="Usa tu clave de Anthropic (⚙) para profundizar cada fuente. Tope por sesión."><input type="checkbox" id="nd_ai" ${aiDeep?"checked":""} ${hasKey?"":"disabled"}> Profundizar con IA ${hasKey?`(quedan ${aiBudget} llamadas en esta sesión)`:"(requiere clave en ⚙)"}</label>
  <p class="note" style="margin:4px 0 0">Los nodos trabajan mientras esta página esté abierta (cada ~20 s). Todo lo aprendido se guarda en la base de conocimiento y viaja en el respaldo cifrado.</p>`;
  $("#nd_toggle").onclick=()=>{ nRunning=!nRunning; localStorage.setItem("gantt.nodes",nRunning?"1":"0"); if(nRunning)nodesTick(); renderNodes() };
  $("#nd_now").onclick=()=>nodesTick(true);
  $("#nd_ai").onchange=e=>{ aiDeep=e.target.checked; localStorage.setItem("gantt.aideep",aiDeep?"1":"0") };
  $("#nd_nodes").innerHTML=NODES.map(n=>{ const s=ns[n.id]; return `<div class="nrow ${s.status==="work"?"work":s.status==="error"?"err":""}"><span class="ic">${n.icon}</span><span class="dotw"></span><div style="flex:1;min-width:0"><b>${n.name}</b><small>${esc(s.doing)}</small><br><small>${esc(n.desc)} · ${s.count} acción(es) · ${ago(s.last)}</small></div></div>` }).join("");
  $("#nd_fund").innerHTML=fundamentals().map(f=>`<div class="fund"><div class="top"><b>${esc(f.label)}</b><span class="tag ${f.cls}">${esc(f.tag)}</span></div><div class="bar2"><i style="width:${f.pct}%"></i></div><p>${esc(f.text)}</p></div>`).join("");
  const feed=Object.values(kb).filter(e=>["research","analysis","synthesis","fundamental","progress"].includes(e.type)).sort((a,b)=>b.t-a.t).slice(0,10), TL={research:"Investigación",analysis:"Análisis",synthesis:"Síntesis",fundamental:"Fundamento",progress:"Avance"};
  $("#nd_feed").innerHTML=feed.length?feed.map(e=>`<details class="kb"><summary><span class="tag in">${TL[e.type]||e.type}</span> ${esc(clip(e.title,70))} <small style="color:var(--mute)">· ${ago(e.t)}</small></summary><p>${esc(e.text)}</p>${safeUrl(e.url)?`<p><a href="${esc(safeUrl(e.url))}" target="_blank" rel="noopener noreferrer">Fuente</a> · ${esc(e.conf||"")}${e.rel?" · relevancia "+esc(e.rel):""}</p>`:`<p><small>${esc(e.conf||"")}${e.by?" · "+esc(e.by):""}</small></p>`}${toArr(e.tasks).length?`<p><small>Relacionado con: ${toArr(e.tasks).map(esc).join(", ")}</small></p>`:""}</details>`).join(""):`<div class="empty">Los nodos aún no han reunido nada. Se llena solo en los primeros ciclos.</div>`;
  const Q=topicQueue(); $("#nd_queue").textContent=Q.length?`En cola (${Q.length}): ${Q.slice(0,4).map(t=>t.q).join(" · ")}${Q.length>4?" …":""}`:"Cola vacía.";
  const by={}; Object.values(kb).forEach(e=>by[e.type]=(by[e.type]||0)+1);
  $("#nd_kbs").innerHTML=`<div class="syn">${Object.keys(kb).length} entrada(s): ${Object.entries(by).map(([k,v])=>`${v} ${k}`).join(" · ")||"vacía"}\n${learnLog.length} evento(s) de aprendizaje registrados.</div><p class="note">Se guarda en este navegador${sync.base?" y en la base compartida del equipo":""}. Se exporta cifrada en el ZIP (conocimiento.json y bitacora.json) para usarla en un proyecto mayor. Las fuentes enciclopédicas son orientativas: lo regulatorio se confirma en UIT/SIGET.</p>`;
}
/* conocimiento COMPARTIDO: lo genera el workflow de GitHub (cada 6 h) y lo ve todo el equipo sin configurar nada */
async function loadSharedKnowledge(){
  try{ const r=await fetch("data/knowledge.json?"+Date.now(),{cache:"no-store"}); if(!r.ok)return; const arr=toArr(await r.json()); let c=0;
    for(const e of arr){ if(!e||typeof e.id!=="string"||typeof e.text!=="string")continue; if(!kb[e.id]||(+e.t||0)>(+kb[e.id].t||0)){ kb[e.id]=e; c++ } }
    if(c){ heal(); lsSet("kb",kb); learnAdd("mem",`cargó ${c} entrada(s) del conocimiento compartido (workflow)`); renderNodes() } }catch{}
}
function renderExtra(al){ if(typeof renderHealth==="function")renderHealth(); renderNodes(); if(typeof renderForm==="function")renderForm(); if(typeof renderLive==="function")renderLive(); if(typeof renderQueue==="function")renderQueue(); const pf=$("#p-fi"); if(pf&&pf.classList.contains("on")&&!(document.activeElement&&pf.contains(document.activeElement)))renderFiles() }
window.addEventListener("DOMContentLoaded",()=>{ setTimeout(()=>nodesTick(),3000); setInterval(()=>nodesTick(),4000); loadSharedKnowledge(); setInterval(loadSharedKnowledge,600000) });

/* ---------- nodo Frecuencias: candidatas Art. 5 (hipótesis, nunca una elección) ---------- */
let BANDS=null;
async function loadBands(){ if(BANDS)return BANDS; try{ const r=await fetch("data/bands.json?"+Date.now(),{cache:"no-store"}); if(r.ok)BANDS=await r.json() }catch{} return BANDS }
function bandVerdict(b){ const a=BANDS.antena; const inR=b.mhz[0]>=a.min&&b.mhz[1]<=a.max;
  const v=!inR?"fuera del rango de la antena":/Solo servicio de aficionados|No se identifica/.test(b.art5)?"no apta salvo que aplique otro servicio":/secundario/i.test(b.art5)?"viable con condiciones (secundaria)":"candidata a verificar";
  return {inR,v} }
async function stepFrec(){
  work("frec","Evaluando bandas candidatas frente al Art. 5…"); const B=await loadBands(); if(!B){ ns.frec.status="idle"; ns.frec.doing="Sin datos de bandas (sin conexión)"; return }
  const sig=hash32(JSON.stringify(B)); if(nstate.bandsSig===sig){ ns.frec.status="idle"; ns.frec.doing="Bandas evaluadas · "+B.bandas.length+" candidatas"; return }
  const txt=B.bandas.map(b=>{ const r=bandVerdict(b); return `${b.mhz[0]}–${b.mhz[1]} MHz: ${r.v}. ${b.art5}`}).join(" | ");
  kb["K-bandas"]={id:"K-bandas",type:"analysis",title:"Bandas candidatas dentro del rango de trabajo (Art. 5) — hipótesis",text:clip(txt+" · No es autorización: verificar en CNAF/SIGET y RR vigente.",1500),t:Date.now(),by:"nodo Frecuencias"};
  lsSet("kb",kb); sync.put("kb","K-bandas",kb["K-bandas"]); nstate.bandsSig=sig; nsSave(); learnAdd("frec","evaluó "+B.bandas.length+" bandas candidatas; ninguna se fija sin CNAF/SIGET"); ns.frec.status="idle"; ns.frec.doing="Bandas evaluadas · "+B.bandas.length+" candidatas" }
