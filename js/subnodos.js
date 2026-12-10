/* Subnodos: neuronas adicionales colgadas de los nodos principales. Cada una hace un trabajo concreto y comprobable
   (cálculo, auditoría o documento). No inventan datos: calculan con parámetros del equipo y marcan los supuestos. */
(function(){
const R_E=6371, MU=398600.44, C_KMS=299792.458;
const fmt=(x,d=1)=>Number(x).toFixed(d);
const log10=Math.log10;
function orbit(h,eps){ const a=R_E+h, P=2*Math.PI*Math.sqrt(a**3/MU), v=Math.sqrt(MU/a), e=eps*Math.PI/180;
  const d=Math.sqrt(a*a-(R_E*Math.cos(e))**2)-R_E*Math.sin(e); return {a,P,v,d} }
function passSec(h,emin,emax){ const a=R_E+h, P=2*Math.PI*Math.sqrt(a**3/MU), rad=x=>x*Math.PI/180;
  const lam=e=>Math.acos(R_E*Math.cos(rad(e))/a)-rad(e), l1=lam(emin), l0=lam(emax); const half=Math.acos(Math.cos(l1)/Math.cos(l0)); return 2*half/(2*Math.PI)*P }
function doppler(fMHz,h,eps){ const a=R_E+h, v=Math.sqrt(MU/a); return fMHz*1e3*(v/C_KMS)*(R_E/a)*Math.cos(eps*Math.PI/180) } /* kHz */
const fspl=(dkm,fMHz)=>20*log10(dkm)+20*log10(fMHz)+32.45;
const defF=()=>{ const d=(typeof BANDS!=="undefined"&&BANDS&&BANDS.definida)||null; return d?d.centralMHz:436.5 };

/* ---- documentos ---- */
function docDoppler(){ const f=defF(), h=400, rows=[0,10,22,35,90].map(e=>{ const o=orbit(h,e); return `| ${e}° | ${fmt(o.d,1)} km | ${fmt(fspl(o.d,f),2)} dB | ±${fmt(doppler(f,h,e),2)} kHz |` }).join("\n"), o0=orbit(h,10);
 return `# Geometría orbital, Doppler y pases a ${h} km — CÁLCULO (subnodo Doppler y pases)
Frecuencia de cálculo: ${f} MHz. Órbita circular de ${h} km. Radio terrestre ${R_E} km y μ=${MU} km³/s² (valores estándar). Sin rotación terrestre ni TLE real: son órdenes de magnitud para planificar.

- Velocidad orbital: ${fmt(o0.v,3)} km/s. Periodo: ${fmt(o0.P/60,1)} min (${fmt(86400/o0.P,1)} órbitas por día).
- Pase máximo (cenit, elevación mínima 10°): ${fmt(passSec(h,10,90),0)} s.
- Pase promedio (elevación máxima 35°, supuesto del equipo): ${fmt(passSec(h,10,35),0)} s.
- Pase hasta 22° de elevación (conmutación a 19.2 kbps del presupuesto): ${fmt(passSec(h,22,90),0)} s en el cenit.

| Elevación | Distancia oblicua | Pérdida en espacio libre | Doppler máximo |
|---|---|---|---|
${rows}

Notas:
- El presupuesto de enlace del equipo da 1,439.4 km, 148.41 dB y ±10.51 kHz a 10° y 436.5 MHz: este cálculo lo reproduce de forma independiente.
- Pases por día de la estación terrena: el equipo supone 4 a 5 (inclinación tipo ISS). Para el dato real falta el TLE del lanzamiento y la latitud del sitio.
`}
function link(opts){ const f=opts.f, d=opts.d, pt=opts.ptDbm, Lsat=1, Gsat=0, Lpol=3, Latm=0.5, Lpath=fspl(d,f)+Lpol+Latm;
  const eirpDbw=pt-Lsat+Gsat-30, GT=opts.g-10*log10(opts.tsys), cn0=eirpDbw-Lpath+GT+228.6, ebn0=cn0-10*log10(opts.rb); return {eirpDbw,Lpath,GT,cn0,ebn0,margin:ebn0-7.8} }
function docBalance2(){ const f=defF(), d10=orbit(400,10).d, Tsys=667.3, Tsat=234, up=(P)=>{ const eirp=10*log10(P)-2.5+13, Lp=fspl(d10,f)+3+0.5, GT=0-1-10*log10(Tsat), cn0=eirp-Lp+GT+228.6, eb=cn0-10*log10(9600); return {eirp,eb,m:eb-7.8} };
 const cases=[["1 W (30 dBm)",30],["2 W (33 dBm)",33]], G=[["Molinete 2.5 dBi (PDF original)",2.5],["Yagi cruzada 12 dBic (estimada, bajo)",12],["Yagi cruzada 13 dBic (estimada)",13],["Yagi cruzada 14 dBic (estimada, alto)",14]];
 const rows=[]; G.forEach(([gn,g])=>cases.forEach(([pn,p])=>{ const r=link({f,d:d10,ptDbm:p,g,tsys:Tsys,rb:9600}); const r2=link({f,d:d10,ptDbm:p,g,tsys:Tsys,rb:19200}); rows.push(`| ${gn} | ${pn} | ${fmt(r.GT,2)} | ${fmt(r.ebn0,2)} | ${fmt(r.margin,2)} | ${fmt(r2.margin,2)} |`) }));
 const ups=[0.37,5,25].map(P=>{ const u=up(P); return `| ${P} W | ${fmt(u.eirp,2)} dBW | ${fmt(u.eb,2)} dB | ${fmt(u.m,2)} dB |` }).join("\n");
 return `# Balance de enlace recalculado con la Yagi y potencia por confirmar — CÁLCULO (subnodo Balance)
Recalcula la bajada y la subida del presupuesto del equipo cambiando solo la antena terrestre y la potencia del satélite. Se mantienen los demás supuestos del PDF: ${f} MHz, 10° de elevación (${fmt(d10,1)} km), pérdida en espacio libre ${fmt(fspl(d10,f),2)} dB, desajuste de polarización 3 dB, atmósfera 0.5 dB, pérdidas del satélite 1 dB, dipolo de 0 dBi, T_sys con LNA ${Tsys} K, 9.6 kbps y Eb/N0 requerido 7.8 dB.
La ganancia de la Yagi es una ESTIMACIÓN (13–14 dBic si se afina, según el Excel de presupuesto): hay que medirla. Se supone apuntamiento perfecto con el rotor (pérdida 0 dB).

## Bajada (satélite → tierra)
| Antena terrestre | Potencia del satélite | G/T (dB/K) | Eb/N0 (dB) | Margen a 9.6 kbps (dB) | Margen a 19.2 kbps (dB) |
|---|---|---|---|---|---|
${rows.join("\n")}

## Subida (tierra → satélite) con Yagi de 13 dBic y 2.5 dB de pérdida de línea
| Potencia en tierra | EIRP | Eb/N0 | Margen |
|---|---|---|---|
${ups}

Lectura:
- Con la Yagi el margen de bajada mejora más de 10 dB respecto de la Molinete: el enlace cierra con comodidad, incluso a 19.2 kbps.
- Sin LNA en el mástil el PDF original no cerraba con la Molinete; con la Yagi hay que recalcular T_sys sin LNA antes de afirmar que se puede prescindir de él.
- El resultado depende de supuestos (T_ant 600 K, pérdidas, ganancia estimada). Ninguno está medido.
`}
function docCotiz(){ const R=[["Antena Yagi cruzada UHF","M2 436CP30 o construida","8 / 4","Opción comercial vs DIY"],["Rotor azimut/elevación","Yaesu G-5500DC","4",""],["Interfaz PC-rotor","Controlador K3NG (DIY)","2",""],["Cable de control del rotor","2 x 30 m, 6–8 hilos","1",""],["Mástil galvanizado + trípode + anclajes","Taller local","2","Permiso de Key"],["Coaxial LMR-400","100 ft por bajada","3","Medir la ruta"],["Conectores N y herramienta de crimpado","N macho LMR-400","3",""],["Jumpers flexibles del rotor","LMR-240, 2 m","3",""],["LNA UHF","LNA4ALL o similar","4","Elegir tras medir RF local"],["Filtro pasa banda UHF","Cavidad/SAW 435 MHz","4",""],["SDR de recepción","RTL-SDR V4 / Airspy R2","3",""],["Analizador de antenas","NanoVNA-H4","3","Quizá prestado por Key"],["Pararrayos coaxial y tierra","Tipo N + varilla 2.4 m","3 / 1",""],["Caja estanca y consumibles","IP65, herrajes","1",""],["TX condicional: relé coaxial, secuenciador, fuente 13.8 V, vatímetro","CX-520D, DIY, 30 A, SX400","4 / 2 / 1 / 3","Solo si hay transmisión"],["Transceptor de estación","Referencia: Icom IC-9700 usado","4","Referencia, no compra autorizada"],["Licencia / trámite SIGET","Trámite directo","8","La consulta la hace la Universidad"]];
 return `# Plan de cotizaciones de la ground station (mínimo 3 proveedores por rubro) — subnodo Cotizaciones
Fuente: Excel «CAREY presupuesto con proveedores» (hoja Partidas UHF, revisión del 2 de diciembre de 2026). Estado al 9 dic 2026: solo búsqueda en tiendas en línea; pedido sin solicitar; posible cierre el próximo año.
Estimados del Excel (a cotizar, sin garantía): recepción DIY ≈ USD 2,484; recepción intermedia ≈ USD 3,479; transmisión condicional ≈ USD 2,094; total con TX y reserva ≈ USD 5,036 a 6,130.

| Rubro | Referencia | Plazo (semanas, estimado) | Proveedor 1 | Proveedor 2 | Proveedor 3 | Nota |
|---|---|---|---|---|---|---|
${R.map(r=>`| ${r[0]} | ${r[1]} | ${r[2]} | | | | ${r[3]} |`).join("\n")}

Calendario del equipo (9 dic): cotizar a inicios de 2027; respuesta de proveedores ≈ 3 meses; aprobación de Key ≈ 1 mes; entrega ≈ 3 meses; instalación ≈ 4 meses más, según carga académica.
Pedir en cada oferta: precio, plazo, garantía, vigencia, flete a Key e impuestos.
`}
function docSiget(){ const W=(typeof cohDatos!=="undefined"?cohDatos:[]).filter(a=>a.sev!=="info");
 return `# Preguntas para la consulta a SIGET (la hace la Universidad) — subnodo Preguntas SIGET
Preparadas por el nodo; la Universidad decide cuáles enviar. Estas preguntas son del tema regulatorio: no son resolución.

1. ¿Qué servicio ampara la banda 435–438 MHz para una misión de investigación científica de una universidad? ¿Servicio de aficionados por satélite, investigación espacial u operaciones espaciales?
2. Si fuera de aficionados: ¿puede una misión científica con datos de radiación y campo electromagnético operar ahí, y con qué licencia o autorización?
3. ¿Existe un permiso experimental o de investigación? ¿Qué requisitos, plazos y costos?
4. ¿Qué formulario es el vigente: GT-InAdERTH-F03 o GT-DAE-3?
5. Para una estación terrena que sigue al satélite, ¿cómo se llenan azimut y elevación (2.27 y 2.28)?
6. Para un satélite en órbita baja no geoestacionaria, ¿cómo se llena la posición orbital (2.35)? El F03 trae 051° y el presupuesto usa 51.6°.
7. ¿SIGET presenta la publicación anticipada o coordinación ante la UIT? ¿Con qué anticipación debe iniciarse?
8. ¿Se permite cifrar la carga científica en el enlace? En el servicio de aficionados el cifrado suele estar restringido: confirmar.
9. ¿Hay que registrar por separado la estación terrena y el satélite? ¿Con qué datos de contacto?
10. Plan B: ¿cómo se solicitaría una frecuencia alternativa (por ejemplo 401–402 MHz) y qué tan largo es el trámite?

## Hallazgos del nodo Coherencia que alimentan estas preguntas
${W.length?W.map(a=>`- ${a.msg}`).join("\n"):"- Sin avisos pendientes."}
`}
function docRiesgos(){ const t=typeof tasks!=="undefined"?tasks:{}, g8=t["G-008"], g7=t["G-007"];
 return `# Registro de riesgos del cronograma — subnodo Riesgos
| Riesgo | Probabilidad | Impacto | Mitigación |
|---|---|---|---|
| SIGET no ampara 435–438 MHz para uso científico | Media | Alto | Plan B 401–402 MHz; consulta temprana de la Universidad |
| Cierre de fin de año retrasa respuestas | Alta | Medio | Presentar el 4 de enero de 2027; pedir confirmaciones por escrito |
| Proveedores tardan ≈3 meses y la entrega otros ≈3 | Alta | Alto | Pedir ofertas en enero; priorizar piezas de mayor plazo (Yagi comercial, rotor) |
| Aprobación de presupuesto por Key demora más de 1 mes | Media | Medio | Presentación formal del borrador cuanto antes |
| Instalación depende de la carga académica (≈4 meses) | Alta | Medio | Plan de instalación por fases (primero solo recepción) |
| Potencia o modelo del transceptor no confirmados | Media | Alto | Confirmar con Mauricio; recalcular el balance |
| Datos de enlace son supuestos | Media | Medio | Medir ganancia de la Yagi con NanoVNA; medir ruido local |
| Cambios de la órbita del lanzador | Media | Medio | Confirmar inclinación y altura con el lanzador |

Fechas actuales: aprobación de Key ${g7?g7.start+" a "+g7.end:"—"}; compra, entrega e instalación hasta ${g8?g8.end:"—"}.
`}
function docGlosario(){ return `# Glosario del proyecto — subnodo Glosario
- **dBm / dBW**: potencia en decibelios respecto de 1 mW / 1 W. 1 W = 30 dBm = 0 dBW; 2 W = 33 dBm.
- **EIRP**: potencia isotrópica radiada equivalente (potencia en la antena más su ganancia, menos pérdidas).
- **G/T**: ganancia de la antena receptora dividida por la temperatura de ruido del sistema (dB/K).
- **Eb/N0**: energía por bit sobre densidad de ruido; el margen de enlace es lo que sobra respecto del mínimo requerido.
- **FSPL**: pérdida en espacio libre, crece con la distancia y la frecuencia.
- **Doppler**: desplazamiento de frecuencia por el movimiento del satélite (≈ ±10 kHz a 436.5 MHz en LEO).
- **LNA**: amplificador de bajo ruido, en el mástil antes del cable.
- **GMSK**: modulación de fase continua con filtro gaussiano; BT=0.5 es el ancho del filtro.
- **FEC**: corrección de errores (Viterbi, Reed-Solomon).
- **AX.25 / CSP**: protocolos de enlace y de red usados en CubeSats.
- **TT&C**: telemetría, seguimiento y telecomando.
- **LEO**: órbita terrestre baja (≈400 km).
- **Art. 5 del RR**: Cuadro de atribución de bandas del Reglamento de Radiocomunicaciones de la UIT.
- **CNAF**: cuadro nacional de atribución de frecuencias (SIGET).
- **IARU**: coordinación de aficionados; no es autorización legal.
- **SIGET / UIT**: regulador de El Salvador / organismo internacional de telecomunicaciones.
`}
function docPend(){ const miss=(typeof F03!=="undefined"?F03:[]).filter(f=>f.req&&!f.human&&!(forms[f.id]&&forms[f.id].v)).map(f=>`- F03 ${f.id}: ${f.label||f[2]}`);
 const W=(typeof cohDatos!=="undefined"?cohDatos:[]).filter(a=>a.sev!=="info").map(a=>`- ${a.msg} → ${a.fix||"revisar"}`);
 return `# Preguntas y datos abiertos para el equipo — subnodo Pendientes
## A confirmar (contradicciones o avisos detectados)
${W.join("\n")||"- Ninguno."}

## Campos del F03 sin dato
${miss.join("\n")||"- Ninguno."}

## Decisiones del equipo
- Potencia real de salida del transceptor y modelo (Mauricio).
- Si se mantiene 436.5 MHz o se usa el plan B tras la respuesta de SIGET.
- Tipo exacto de radiación y sensores de campo electromagnético.
`}

/* ---- pasos de cada subnodo ---- */
const done={};
function stepOnce(id,txt,sig,fn,msg){ work(id,txt); if(done[id]!==sig){ done[id]=sig; try{ const m=fn(); learnAdd(id,m||msg) }catch(e){ throw e } rest(id,(msg||"Hecho"),1) } else rest(id,msg||"Al día",0) }
const kbs=(id,title,text,by)=>kbUpsert({id,type:"analysis",topic:title,title,text,conf:"motor",by});
function stepFec(){ const T=Object.values(tasks), over=T.filter(t=>t.end>"2027-07-31"&&t.group&&!isMs(t)).map(t=>t.id), bad=T.filter(t=>t.end<t.start).map(t=>t.id), g=tasks["G-008"];
  stepOnce("sfec","Auditando fechas y horizonte…",over.join()+bad.join()+(g&&g.end),()=>{ kbs("K-sub-fechas","Auditoría de fechas",`${T.length} tareas. Fuera del horizonte jul 2027 del área RF: ${over.join(", ")||"ninguna"}. Fechas invertidas: ${bad.join(", ")||"ninguna"}. Fin de la ground station: ${g?g.end:"—"}.`,"nodo Fechas"); return `fechas: ${over.length} tarea(s) fuera de jul 2027, ${bad.length} invertida(s)` },"Fechas auditadas") }
function stepUni(){ const txt=Object.values(kb).map(e=>e.text||"").join("\n")+Object.values(ftext||{}).join("\n"), bad=[]; let m; const re=/(\d+(?:[.,]\d+)?)\s*W\b[^.|\n]{0,25}\((\d+(?:[.,]\d+)?)\s*dBm\)/g;
  while((m=re.exec(txt))){ const w=parseFloat(m[1].replace(",",".")), d=parseFloat(m[2].replace(",",".")); if(w>0&&Math.abs(10*log10(w*1000)-d)>0.6)bad.push(`${m[1]} W ≠ ${m[2]} dBm`) }
  stepOnce("suni","Verificando unidades W ↔ dBm…",bad.join("|")+txt.length%97,()=>{ kbs("K-sub-unidades","Verificación de unidades",bad.length?`Pares W/dBm incoherentes: ${[...new Set(bad)].join("; ")}`:"Todos los pares W/dBm encontrados son coherentes.","nodo Unidades"); return bad.length?`unidades: ${bad.length} par(es) W/dBm incoherente(s)`:"unidades: W/dBm coherentes" },"Unidades al día") }
function stepBal(){ stepOnce("sbal","Recalculando el balance de enlace…",defF()+"|"+(typeof BANDS!=="undefined"&&BANDS?1:0),()=>{ const d=orbit(400,10).d, r=link({f:defF(),d,ptDbm:30,g:13,tsys:667.3,rb:9600}); kbs("K-sub-balance","Balance recalculado con Yagi",`Bajada a 10° con Yagi 13 dBic (estimada) y 1 W: margen ${fmt(r.margin,1)} dB a 9.6 kbps (con Molinete 2.5 dBi el PDF da +2.3 dB). Supuestos del PDF; ganancia por medir.`,"nodo Balance"); return `balance: margen de bajada ≈ ${fmt(r.margin,1)} dB con Yagi estimada` },"Balance al día") }
function stepDop(){ stepOnce("sdop","Calculando Doppler y duración de pases…",String(defF()),()=>{ const f=defF(); kbs("K-sub-doppler","Doppler y pases a 400 km",`A ${f} MHz el Doppler máximo es ±${fmt(doppler(f,400,0),2)} kHz; pase máximo ≈ ${fmt(passSec(400,10,90),0)} s y promedio ≈ ${fmt(passSec(400,10,35),0)} s.`,"nodo Doppler"); return `Doppler ±${fmt(doppler(f,400,0),1)} kHz; pase promedio ≈ ${fmt(passSec(400,10,35),0)} s` },"Doppler al día") }
function stepSig(){ const n=(typeof cohDatos!=="undefined"?cohDatos:[]).filter(a=>a.sev!=="info").length; stepOnce("ssig","Preparando preguntas para SIGET…","q"+n,()=>{ kbs("K-sub-siget","Preguntas para SIGET","10 preguntas preparadas para la consulta de la Universidad, incluida la banda 435–438 MHz y el plan B.","nodo Preguntas SIGET"); return "preparó 10 preguntas para la consulta a SIGET" },"Preguntas listas") }
function stepRie(){ stepOnce("srie","Actualizando registro de riesgos…",(tasks["G-008"]||{}).end+(tasks["G-007"]||{}).end,()=>{ kbs("K-sub-riesgos","Registro de riesgos","8 riesgos del cronograma con mitigación: aprobación SIGET, cierre de fin de año, plazos de proveedores, aprobación de Key, carga académica, transceptor, supuestos de enlace, órbita.","nodo Riesgos"); return "registro de riesgos actualizado (8)" },"Riesgos al día") }
function stepCot(){ stepOnce("scot","Armando el plan de cotizaciones…","v1",()=>{ kbs("K-sub-cotiz","Plan de cotizaciones","17 rubros de la ground station con mínimo 3 proveedores por rubro; plazos estimados y calendario del equipo.","nodo Cotizaciones"); return "plan de cotizaciones: 17 rubros" },"Cotizaciones listas") }
function stepF3(){ const v=id=>String((forms[id]||{}).v||""), iss=[]; if(v("2.14")&&!/\d+\s*°\s*\d+\s*['´]\s*[\d.]+\s*["”]?\s*N/i.test(v("2.14")))iss.push("2.14 formato de latitud"); if(v("2.15")&&!/\d+\s*°\s*\d+\s*['´]\s*[\d.]+\s*["”]?\s*(O|W)/i.test(v("2.15")))iss.push("2.15 formato de longitud");
  if(v("2.16")&&!/\b(W|dBW|dBm)\b/i.test(v("2.16")))iss.push("2.16 sin unidad"); if(v("2.17")&&!/MHz/i.test(v("2.17")))iss.push("2.17 sin MHz"); if(v("2.38")&&!/MHz/i.test(v("2.38")))iss.push("2.38 sin MHz"); if(v("2.23")&&!/dB[id]c?/i.test(v("2.23")))iss.push("2.23 sin dBi/dBd");
  stepOnce("sf03","Verificando formato de campos del F03…",iss.join()+Object.keys(forms).length,()=>{ kbs("K-sub-f03","Verificación de formato del F03",iss.length?"Por corregir: "+iss.join("; "):"Los campos cargados tienen formato y unidades correctos.","nodo Verificador F03"); return iss.length?`F03: ${iss.length} campo(s) con formato por corregir`:"F03: formatos correctos" },"F03 verificado") }
function stepGlo(){ stepOnce("sglo","Actualizando glosario…","v1",()=>{ kbs("K-sub-glosario","Glosario del proyecto","Glosario de 16 términos (dBm, EIRP, G/T, Eb/N0, FSPL, Doppler, LNA, GMSK, FEC, AX.25, TT&C, LEO, Art. 5, CNAF, IARU, SIGET/UIT).","nodo Glosario"); return "glosario: 16 términos" },"Glosario listo") }
function stepPen(){ const n=(typeof F03!=="undefined"?F03:[]).filter(f=>f.req&&!f.human&&!(forms[f.id]&&forms[f.id].v)).length; stepOnce("spen","Reuniendo preguntas abiertas…","p"+n,()=>{ kbs("K-sub-pend","Preguntas abiertas",`${n} campo(s) del F03 sin dato y ${(typeof cohDatos!=="undefined"?cohDatos:[]).filter(a=>a.sev!=="info").length} aviso(s) de coherencia para la reunión.`,"nodo Pendientes"); return `${n} campo(s) sin dato recopilados` },"Pendientes al día") }

const SUB=[
 ["sfec","coh","Fechas","📆","Audita fechas, horizonte jul 2027 y plazos",stepFec],
 ["suni","coh","Unidades","📏","Verifica W ↔ dBm y unidades",stepUni],
 ["sbal","rf","Balance","🧮","Recalcula el balance de enlace con la Yagi",stepBal],
 ["sdop","rf","Doppler","🛰","Doppler, distancia y duración de pases",stepDop],
 ["ssig","reg","Preguntas SIGET","❓","Prepara las preguntas de la consulta",stepSig],
 ["srie","plan","Riesgos","⚠️","Registro de riesgos del cronograma",stepRie],
 ["scot","doc","Cotizaciones","🧾","Plan de cotizaciones (mín. 3 por rubro)",stepCot],
 ["sf03","red","Verificador F03","✅","Revisa formato y unidades del F03",stepF3],
 ["sglo","mem","Glosario","📖","Define los términos del proyecto",stepGlo],
 ["spen","inv","Pendientes","📋","Reúne preguntas y datos abiertos",stepPen]];
SUB.forEach(([id,parent,name,icon,desc,step])=>{ NODES.push({id,name,icon,desc,parent,sub:true}); ns[id]={status:"idle",doing:"En espera",count:0,last:0}; SUBSTEPS.push([id,step]) });
const D=[["dopp","Doppler_y_Pases_400km.md","Arquitectura",docDoppler,[["T-013",70]]],["bal2","Balance_de_Enlace_Recalculado_Yagi.md","Arquitectura",docBalance2,[["T-033",60]]],["cotiz2","Plan_de_Cotizaciones_Ground_Station.md","Ground station",docCotiz,[["G-002",90]]],["siget","Preguntas_para_SIGET_Universidad.md","Análisis regulatorio",docSiget,[]],["riesgos","Registro_de_Riesgos.md","Gestión",docRiesgos,[]],["glos","Glosario_del_Proyecto.md","Gestión",docGlosario,[]],["pend","Preguntas_abiertas_para_la_reunion.md","Recopilación",docPend,[]]];
D.forEach(([key,name,group,fn,tasksCap])=>DOCS.push({key,name,group,fn,tasks:tasksCap}));
window.SUBNODES=SUB.map(s=>s[0]);
window.RFCALC={orbit,passSec,doppler,fspl,link,fmt,defF};
})();
