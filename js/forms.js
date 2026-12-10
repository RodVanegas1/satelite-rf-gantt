/* Formulario SIGET GT-InAdERTH-F03 — el nodo Redactor propone valores SOLO a partir de lo que dicen los archivos del equipo
   (líneas «campo: valor») o de lo confirmado por una persona. Nunca inventa. Un valor queda «confirmado» solo cuando alguien con nombre lo confirma. */
const F03=[
 // [id, sección, etiqueta, requerido, palabras clave para leer archivos, nota, opciones, solo-local]
 ["1.1","S1","Nombre completo del solicitante",1,["nombre del solicitante","solicitante","institución","entidad"],""],
 ["1.2","S1","DUI (solo persona natural)",0,["dui"],"Dato personal: se guarda solo en este navegador.",null,1],
 ["1.3","S1","Teléfono",1,["teléfono","telefono"],""],
 ["1.4","S1","Representante legal o apoderado (persona jurídica)",1,["representante legal","apoderado"],""],
 ["1.5","S1","Dirección para recibir notificaciones",1,["dirección para notificaciones","direccion para notificaciones","notificaciones"],""],
 ["1.6","S1","NIT (persona jurídica)",1,["nit"],"Dato de identificación: se guarda solo en este navegador.",null,1],
 ["1.7","S1","Correo electrónico",1,["correo","email","e-mail"],""],
 ["2.1","S2","Tipo de uso",1,["tipo de uso"],"Lo define SIGET/dirección del proyecto: no asumir.",["Regulado Comercial","Regulado Comunitario","Regulado Privado","Oficial"]],
 ["2.2","S2","Área de cobertura",1,["área de cobertura","area de cobertura","cobertura"],""],
 ["2.3","S2","Horario de operación",1,["horario de operación","horario de operacion"],""],
 ["2.4","S2","Tipo de modulación",1,["modulación","modulacion"],"Pendiente del transceptor (Mauricio)."],
 ["2.5","S2","Velocidad de Tx (Mbps)",1,["velocidad de tx","tasa de datos","velocidad de transmisión","data rate"],"Pendiente del transceptor."],
 ["2.6","S2","Aplicación que se pretende",1,["aplicación que se pretende","aplicacion que se pretende","aplicación"],""],
 ["2.7","A","A · Marca del transmisor/receptor",1,["marca del transmisor","marca del transceptor","fabricante del transceptor"],""],
 ["2.8","A","A · Modelo del transmisor/receptor",1,["modelo del transmisor","modelo del transceptor","modelo del radio"],""],
 ["2.9","A","A · Ubicación del transmisor / dirección",1,["ubicación del transmisor","ubicación de la estación","dirección de la estación"],""],
 ["2.10","A","A · Nombre del sitio",1,["nombre del sitio"],""],
 ["2.11","A","A · Departamento",1,["departamento"],""],
 ["2.12","A","A · Municipio",1,["municipio"],""],
 ["2.13","A","A · Técnica de acceso",1,["técnica de acceso","tecnica de acceso"],""],
 ["2.14","A","A · Latitud",1,["latitud"],"Grados° minutos´ segundos\" N"],
 ["2.15","A","A · Longitud",1,["longitud"],"Grados° minutos´ segundos\" O"],
 ["2.16","A","A · Potencia nominal",1,["potencia nominal","potencia del transmisor","potencia de transmisión"],"Indicar unidad (W, dBW)."],
 ["2.17","A","A · Frecuencia central de Tx",1,["frecuencia central de tx","frecuencia de uplink","frecuencia de subida"],"No fijar sin CNAF / Art. 5 del RR."],
 ["2.18","A","A · Ancho de banda de Tx",1,["ancho de banda de tx","ancho de banda"],""],
 ["2.19","A","A · Cantidad de canales",1,["cantidad de canales","número de canales","numero de canales"],""],
 ["2.20","A","A · Frecuencias de canales",1,["frecuencias de canales"],""],
 ["2.21","A","A · Ancho de banda de canales",1,["ancho de banda de canales"],""],
 ["2.22","A","A · Polarización de la antena",1,["polarización de la antena","polarizacion de la antena","polarización","polarizacion"],"",["Horizontal","Vertical","Circular","Elíptica","Crosspolar","Otro"]],
 ["2.23","A","A · Ganancia de la antena (Tx)",1,["ganancia de la antena","ganancia"],"Indicar dBi o dBd."],
 ["2.24","A","A · Marca de la(s) antena(s)",1,["marca de la antena","marca de las antenas","marca de antena"],""],
 ["2.25","A","A · Modelo de la(s) antena(s)",1,["modelo de la antena","modelo de las antenas","modelo de antena"],""],
 ["2.26","A","A · Diámetro de antena (m)",1,["diámetro de antena","diametro de antena"],""],
 ["2.27","A","A · Azimut de la antena (°RNG)",1,["azimut"],"Una estación que sigue al satélite no tiene azimut fijo: confirmar cómo se declara con SIGET."],
 ["2.28","A","A · Elevación de la antena (°)",1,["elevación de la antena","elevacion de la antena"],"Ídem: confirmar con SIGET."],
 ["2.29","A","A · Tipo de estructura (soporte)",1,["tipo de estructura","estructura de soporte"],""],
 ["2.30","A","A · Altura de la estructura sobre el terreno (m)",1,["altura de la estructura"],""],
 ["2.31","A","A · Altura del centro de radiación sobre el terreno (m)",1,["altura del centro de radiación","altura del centro de radiacion"],""],
 ["2.32","A","A · Altura del emplazamiento sobre el nivel del mar (m)",1,["altura del emplazamiento","altitud del sitio","msnm"],""],
 ["2.33","B","B · Nombre del satélite",1,["nombre del satélite","nombre del satelite","nombre de la misión"],""],
 ["2.34","B","B · Operador del satélite",1,["operador del satélite","operador del satelite","operador"],""],
 ["2.35","B","B · Posición orbital",1,["posición orbital","posicion orbital"],"Para órbita baja no geoestacionaria, confirmar con SIGET cómo se llena (no asumir «N/A»)."],
 ["2.36","B","B · Altitud del satélite",1,["altitud del satélite","altitud del satelite","altitud orbital","altitud"],""],
 ["2.37","B","B · Tipo de satélite",1,["tipo de satélite","tipo de satelite"],"Pendiente de los datos orbitales.",["Geoestacionario","No Geoestacionario"]],
 ["2.38","B","B · Frecuencia central de Tx (satélite)",1,["frecuencia central de tx del satélite","frecuencia de downlink","frecuencia de bajada"],"No fijar sin CNAF / Art. 5 del RR."],
 ["2.39","B","B · Ancho de banda de Tx (satélite)",1,["ancho de banda de tx del satélite","ancho de banda del satélite"],""],
 ["N","S3","Notas",0,["notas"],""],
 ["FS","S3","Fecha, firma y sello",0,[],"A cargo de la Universidad: firma y fecha las define la universidad (fuera del alcance de RF).",null,0,1]
].map(a=>({id:a[0],sec:a[1],label:a[2],req:!!a[3],kw:a[4]||[],note:a[5]||"",opts:a[6]||null,local:!!a[7],human:!!a[8]}));
const F03SEC={S1:"1 · Datos generales",S2:"2 · Datos técnicos generales",A:"Estación A (terrena)",B:"Estación B (satélite)",S3:"Cierre"};
const F03TASK={S1:"F-001",S2:"F-002",A:"F-003",B:"F-004",S3:"F-005"};
let forms=lsGet("forms",{}), _formNotice=lsGet("formnotice",""), _fmFilter="all";
const fmSave=()=>lsSet("forms",forms);
function fmPut(f){ const e=forms[f.id]; if(f.local)return; sync.put("forms",f.id.replace(/\./g,"_"),e) }
/* confirmado de origen: lo que el equipo ya dijo sin ambigüedad (memoria del proyecto) */
const F03BASE={"2.6":"Telemetría, telecomando y recepción de datos científicos (radiación y campo electromagnético) de un satélite científico, recibidos por la estación terrena del propio equipo."};
function fmSeed(){ let ch=false; for(const id in F03BASE){ if(!forms[id]){ forms[id]={v:F03BASE[id],st:"conf",src:"Memoria del proyecto (dicho por el equipo)",by:"proyecto",t:Date.now()}; ch=true; const f=F03.find(x=>x.id===id); if(f)fmPut(f) } } if(ch)fmSave() }
function fmSet(id,v,st,src,by){ const f=F03.find(x=>x.id===id); if(!f)return; v=String(v||"").trim().slice(0,400); if(!v||/PENDIENTE|^[*,\s]+$/i.test(v)||/^N$/.test(id))return;
  if(!v){ delete forms[id]; fmSave(); if(!f.local)sync.del("forms",id.replace(/\./g,"_")); return }
  forms[id]={v,st,src:src||"",by:by||who()||"sistema",t:Date.now()}; fmSave(); fmPut(f) }
function fmStats(){ const R=F03.filter(f=>f.req&&!f.human), c=R.filter(f=>forms[f.id]&&forms[f.id].st==="conf").length, p=R.filter(f=>forms[f.id]).length;
  const bySec={}; F03.filter(f=>f.req).forEach(f=>{ const s=bySec[f.sec]||(bySec[f.sec]={n:0,c:0,p:0}); s.n++; const e=forms[f.id]; if(e){ s.p++; if(e.st==="conf")s.c++ } });
  return {total:R.length,conf:c,filled:p,missing:R.length-p,bySec} }
/* el Redactor lee líneas «Campo: valor» de los archivos subidos */
function fmScan(){ let found=0;
  for(const fl of Object.values(files)){ if(fl.gen||/^F-(gen|v)-/.test(fl.id)||/GT-InAdERTH|F03|versi[oó]n mejorada/i.test(fl.name))continue; const text=ftext[fl.id]; if(!text)continue;
    for(const raw of text.split(/\r?\n/)){ const line=raw.replace(/^[\s\-•*·\d.)]+/,"").trim(); const m=line.match(/^([^:=|]{3,70})[:=]\s*(.{1,200})$/); if(!m)continue;
      const k=m[1].toLowerCase().trim(), val=m[2].trim(); if(!val||/\[PENDIENTE|^(pendiente|por definir|n\/d|tbd|\?+|—|-)$/i.test(val))continue;
      // la clave más específica (más larga) gana
      let best=null; for(const f of F03){ for(const w of f.kw){ if(k===w||k.startsWith(w+" ")||k.endsWith(" "+w)){ if(!best||w.length>best.w.length)best={f,w} } } }
      if(!best)continue; const cur=forms[best.f.id]; if(cur&&cur.st==="conf")continue; if(cur&&cur.v===val)continue;
      if(best.f.opts&&!best.f.opts.some(o=>o.toLowerCase()===val.toLowerCase()))continue;
      fmSet(best.f.id,val,"prop","«"+fl.name+"»","nodo Redactor"); found++ } }
  return found }
function fmProgressTasks(){ const st=fmStats(); let ch=0;
  for(const sec in F03TASK){ const t=tasks[F03TASK[sec]]; const s=st.bySec[sec]; if(!t||!s||!s.n)continue; const pct=Math.round(100*s.p/s.n); if(pct>(+t.progress||0)){ t.progress=pct; t.upd=Date.now(); t.by="nodo Redactor"; t.v=2; sync.put("tasks",t.id,t); ch++ } }
  if(ch){ saveAll(); refresh() } return ch }
async function stepRed(){
  work("red","Leyendo archivos para llenar el formulario F03…"); fmSeed(); const f=fmScan(); const ch=fmProgressTasks(); const st=fmStats();
  if(f){ learnAdd("red",`propuso ${f} valor(es) del F03 leídos de los archivos`); sync.log(`nodo Redactor propuso ${f} campo(s) del F03`) }
  const state=st.missing===0?(st.conf===st.total?"completo":"revision"):"";
  if(state&&_formNotice!==state){ _formNotice=state; lsSet("formnotice",state);
    const msg=state==="completo"?"✅ Formulario F03 COMPLETO y confirmado: listo para revisión final, fecha, firma y sello.":"📝 Formulario F03 con todos los campos llenos: falta que el equipo confirme los valores propuestos.";
    toast(msg); sync.log(msg); learnAdd("red",msg); kbUpsert({type:"progress",topic:"Formulario F03",title:"Formulario F03: "+(state==="completo"?"completo":"listo para revisión"),text:msg,group:"Ground station y presupuestos",conf:"motor",tasks:["F-003","F-004","F-005"],by:"nodo Redactor",sig:state}) }
  if(!state&&_formNotice){ _formNotice=""; lsSet("formnotice","") }
  rest("red",`F03: ${st.conf} confirmados · ${st.filled-st.conf} propuestos · faltan ${st.missing} de ${st.total}`,f+ch);
  renderForm();
}
function fmCSV(){ const q=s=>'"'+String(s==null?"":s).replace(/"/g,'""')+'"'; const rows=[["Campo","Etiqueta","Valor","Estado","Fuente","Pendiente/nota"]];
  F03.forEach(f=>{ const e=forms[f.id]; rows.push([f.id,f.label,e?e.v:"",e?(e.st==="conf"?"confirmado":"propuesto"):(f.human?"lo hace el firmante":"PENDIENTE"),e?e.src+" · "+e.by:"",f.note]) });
  const blob=new Blob(["﻿"+rows.map(r=>r.map(q).join(",")).join("\r\n")],{type:"text/csv;charset=utf-8"}); const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download="F03_hoja_de_llenado.csv"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),3000) }
function renderForm(){
  const el=$("#p-fm"); if(!el)return; const st=fmStats(), open=document.activeElement&&el.contains(document.activeElement)&&document.activeElement.tagName==="INPUT"; if(open)return;
  const pct=Math.round(100*st.conf/Math.max(1,st.total)), pf=Math.round(100*st.filled/Math.max(1,st.total));
  const rows=F03.filter(f=>_fmFilter==="all"||(_fmFilter==="miss"&&!forms[f.id]&&!f.human)||(_fmFilter==="prop"&&forms[f.id]&&forms[f.id].st==="prop")).map(f=>{ const e=forms[f.id];
    const tag=f.human?'<span class="tag in">firmante</span>':!e?'<span class="tag" style="background:rgba(244,63,94,.18);color:#fb7185">pendiente</span>':e.st==="conf"?'<span class="tag ok">confirmado</span>':'<span class="tag in">propuesto</span>';
    const inp=f.human?"":f.opts?`<select data-f="${f.id}"><option value="">—</option>${f.opts.map(o=>`<option ${e&&e.v===o?"selected":""}>${esc(o)}</option>`).join("")}</select>`:`<input data-f="${f.id}" value="${esc(e?e.v:"")}" placeholder="${f.req?"por llenar":"opcional"}" maxlength="400">`;
    return `<div class="fm" data-id="${f.id}"><div class="top"><b>${esc(f.id)}</b> ${esc(f.label)} ${f.local?"🔒":""} ${tag}</div>${inp}${e?`<small>${esc(e.src||"")} · ${esc(e.by)}</small>`:""}${e&&e.st==="prop"&&!f.human?`<button class="mini primary" data-ok="${f.id}">✔ Confirmar</button>`:""}${f.note?`<small class="note">${esc(f.note)}</small>`:""}</div>` }).join("");
  const secs=Object.entries(F03SEC).filter(([k])=>st.bySec[k]).map(([k,n])=>`<span class="chip ${st.bySec[k].c===st.bySec[k].n?"f":""}">${n}: ${st.bySec[k].c}/${st.bySec[k].n}</span>`).join("");
  const feed=localLog.filter(e=>/F03|campo/i.test(e.msg)).slice(-6).reverse().map(e=>`<div class="note">${/^nodo|sistema/i.test(e.by)?"🤖":"👤"} <b>${esc(e.by)}</b> ${esc(e.msg)} · ${ago(e.t)}</div>`).join("");
  el.innerHTML=`<h4>Formulario SIGET GT-InAdERTH-F03</h4><div class="syn">Confirmados ${st.conf}/${st.total} (${pct}%) · llenos ${st.filled}/${st.total} (${pf}%) · faltan ${st.missing}\nEl nodo Redactor lee tus archivos (líneas «Campo: valor») y propone; una persona con nombre confirma. Nada se inventa.</div>
  <h4>🔴 Llenándose en vivo</h4>${feed||'<div class="note">Aún sin movimientos.</div>'}<div class="bar2" style="margin:6px 0"><i style="width:${pct}%"></i></div><div class="chips">${secs}</div>
  <div class="nstat" style="margin:8px 0"><select id="fm_f"><option value="all">Todos</option><option value="miss">Solo pendientes</option><option value="prop">Solo propuestos</option></select><button class="mini" id="fm_run">🔄 Leer archivos ahora</button><button class="mini" id="fm_csv">⬇ Hoja de llenado (.csv)</button></div>
  <p class="note">El F03 oficial de SIGET usa controles ActiveX de Excel (no se pueden rellenar por programa de forma segura). Esta hoja se transcribe al formulario oficial. 🔒 = dato personal, se guarda solo en este navegador. Confirmar con SIGET si el F03 es el formulario vigente (ver T-042).</p>${rows}`;
  $("#fm_f").value=_fmFilter; $("#fm_f").onchange=e=>{ _fmFilter=e.target.value; renderForm() };
  $("#fm_run").onclick=()=>stepRed(); $("#fm_csv").onclick=fmCSV;
  el.querySelectorAll("[data-f]").forEach(i=>i.onchange=()=>{ if(!guard(()=>i.onchange()))return; const id=i.dataset.f; fmSet(id,i.value,i.value?"conf":"",  "escrito por "+who(),who()); sync.log(`${i.value?"llenó":"borró"} el campo F03 ${id}`); fmProgressTasks(); renderForm() });
  el.querySelectorAll("[data-ok]").forEach(b=>b.onclick=()=>{ if(!guard(()=>b.onclick()))return; const id=b.dataset.ok, e=forms[id]; if(!e)return; e.st="conf"; e.by=who(); e.t=Date.now(); fmSave(); const f=F03.find(x=>x.id===id); if(f)fmPut(f); sync.log(`confirmó el campo F03 ${id}`); stepRed() });
}
/* nube: los campos no locales viajan con el resto; se mezclan sin pisar los locales */
function fmMerge(remote){ if(!remote||typeof remote!=="object")return; for(const [k,e] of Object.entries(remote)){ if(!e||typeof e.v!=="string"||/PENDIENTE/i.test(e.v))continue; const id=k.replace(/_/g,"."); const f=F03.find(x=>x.id===id); if(!f||f.local)continue; if(!forms[id]||(+e.t||0)>(+forms[id].t||0))forms[id]=e } fmSave() }
window.addEventListener("DOMContentLoaded",()=>{ fmSeed(); renderForm() });
