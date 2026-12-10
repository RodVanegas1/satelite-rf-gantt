/* Documentos PRINCIPALES (síntesis), documentos CIENTÍFICOS (análisis a profundidad) y subnodos de auditoría.
   Todo se calcula con los datos del equipo (forms, bandas, parámetros del PDF de presupuesto de enlace).
   Lo que no está confirmado se marca como supuesto o hipótesis; nada se inventa. */
(function(){
const C=window.RFCALC, fmt=C.fmt, log10=Math.log10, R_E=6371, MU=398600.44, CK=299792.458;
const f0=()=>C.defF();
const FV=(id,alt)=>{ const e=forms[id]; return e&&e.v?String(e.v)+(e.st==="conf"?"":" (por confirmar)"):(alt||"[PENDIENTE]") };
const pct=t=>Math.round(+t.progress||0);
const tl=(id)=>{ const t=tasks[id]; return t?`${id} ${t.name.slice(0,70)} — ${pct(t)} % (${t.start} → ${t.end})`:id };
const APOYO=()=>Object.values(files).filter(f=>f.gen&&f.cat==="apoyo"&&!/versión mejorada/.test(f.name)).map(f=>f.name);

/* ===================== PRINCIPALES ===================== */
function P1(){ const st=fmStats(), miss=F03.filter(f=>f.req&&!f.human&&!forms[f.id]);
 return `# PRINCIPAL 1 — Expediente SIGET (F03) y consulta regulatoria
Síntesis generada por el nodo Sintetizador. Estado: ${st.conf} campos confirmados · ${st.filled} llenos · ${st.missing} vacíos de ${st.total}. Presentación formal a SIGET: 4 de enero de 2027.

## 1. Solicitante
- Nombre: ${FV("1.1")} · Teléfono: ${FV("1.3")} · Representante: ${FV("1.4")}
- Dirección de notificación: ${FV("1.5")} · Correo: ${FV("1.7")}
- DUI/NIT, firma, sello y fecha: los hace la Universidad (no se cargan en la plataforma).

## 2. Uso y servicio
- Tipo de uso (2.1): ${FV("2.1")}. La Universidad confirma con SIGET si corresponde F03 o GT-DAE-3 y qué casilla.
- Aplicación (2.6): ${FV("2.6")}
- Modulación (2.4): ${FV("2.4")} · Velocidad (2.5): ${FV("2.5")} Mbps

## 3. Estación A (terrena) — Key Institute
- Sitio (2.9–2.12): ${FV("2.9")} · ${FV("2.10")} · ${FV("2.11")} · ${FV("2.12")}
- Coordenadas: ${FV("2.14")} / ${FV("2.15")}
- Potencia (2.16): ${FV("2.16")} · Frecuencia (2.17): ${FV("2.17")} · Ancho de banda (2.18): ${FV("2.18")}
- Polarización (2.22): ${FV("2.22")} · Ganancia (2.23): ${FV("2.23")} · Soporte (2.29): ${FV("2.29")}

## 4. Estación B (satélite)
- ${FV("2.33")} · operador ${FV("2.34")} · inclinación ${FV("2.35")} · altitud ${FV("2.36")} · tipo ${FV("2.37")}
- Frecuencia (2.38): ${FV("2.38")} · Ancho de banda (2.39): ${FV("2.39")}

## 5. Postura regulatoria
- 436.5 MHz está en 435–438 MHz: servicio de aficionados por satélite, SECUNDARIO. La misión es científica: SIGET/CNAF deben confirmar. Plan B: 401–402 MHz. IARU es coordinación condicional, no autorización.
- Detalle y fuentes: ver SCI_06.

## 6. Campos que faltan
${miss.map(f=>`- ${f.id} ${f.label}`).join("\n")||"- Ninguno."}

## Documentos de apoyo que resume
${APOYO().map(n=>"- "+n).join("\n")||"- (aún ninguno)"}
`}
function P2(){ const f=f0(), d10=C.orbit(400,10).d, o0=C.orbit(400,0), T=667.3;
 const dn=(P,g,rb)=>C.link({f,d:d10,ptDbm:P,g,tsys:T,rb});
 const up=P=>{ const eirp=10*log10(P)-2.5+2.5, Lp=C.fspl(d10,f)+3+0.5, GT=0-1-10*log10(234), cn0=eirp-Lp+GT+228.6, eb=cn0-10*log10(9600); return {eirp,eb,m:eb-7.8} };
 return `# PRINCIPAL 2 — Diseño RF y balance de enlace
Síntesis del diseño de radiofrecuencia. Los números salen del PDF de presupuesto de enlace del equipo y del cálculo independiente de los nodos.

## Parámetros definidos por el proyecto
- Frecuencia: ${f} MHz (banda 435–438 MHz), half-duplex, un canal. Modulación GMSK BT=0.5; FEC convolucional R=1/2 K=7 + Reed-Solomon (255,223).
- Tasas: 4,800 / 9,600 / 19,200 bps en canal de 25 kHz. Transceptor del satélite: GomSpace NanoCom AX100U (430–440 MHz). Antena del satélite: dipolo UHF (0 dBi supuesto).
- Potencia: el equipo indica 2 W en ambas antenas (${FV("2.16")}); el PDF calcula con 1 W (30 dBm). POR UNIFICAR.
- Órbita: LEO circular ${400} km, inclinación de referencia 51.6° (ISS). Velocidad ${fmt(o0.v,3)} km/s, periodo ${fmt(o0.P/60,1)} min.
- Antena terrestre: el PDF usa molinete 2.5 dBi; la reunión mencionó Yagi cruzada (≈13–14 dBic, estimada). POR DECIDIR.

## Balance a 10° de elevación (${fmt(d10,1)} km, pérdida en espacio libre ${fmt(C.fspl(d10,f),2)} dB)
| Caso | Margen bajada 9.6 kbps | Margen bajada 19.2 kbps |
|---|---|---|
| Molinete 2.5 dBi, 1 W (PDF) | ${fmt(dn(30,2.5,9600).margin,2)} dB | ${fmt(dn(30,2.5,19200).margin,2)} dB |
| Molinete 2.5 dBi, 2 W | ${fmt(dn(33,2.5,9600).margin,2)} dB | ${fmt(dn(33,2.5,19200).margin,2)} dB |
| Yagi 13 dBic (estim.), 1 W | ${fmt(dn(30,13,9600).margin,2)} dB | ${fmt(dn(30,13,19200).margin,2)} dB |
| Yagi 13 dBic (estim.), 2 W | ${fmt(dn(33,13,9600).margin,2)} dB | ${fmt(dn(33,13,19200).margin,2)} dB |

Subida (tierra → satélite, molinete + 2.5 dB de línea, 9.6 kbps): 0.37 W ${fmt(up(0.37).m,2)} dB · 2 W ${fmt(up(2).m,2)} dB · 5 W ${fmt(up(5).m,2)} dB · 25 W ${fmt(up(25).m,2)} dB.
Eb/N0 requerido: 7.8 dB (BER 10⁻⁵). Pase cenital útil ≈ ${fmt(C.passSec(400,10,90),0)} s; promedio (ε máx 35°) ≈ ${fmt(C.passSec(400,10,35),0)} s. Doppler máximo ±${fmt(C.doppler(f,400,0),2)} kHz.

## Lectura
- Con la antena del PDF (molinete) y sin LNA el enlace de bajada NO cierra; con LNA en mástil cierra con poco margen. Con 2 W o Yagi el margen mejora de forma notable (ver SCI_01).
- La Yagi exige seguimiento (azimut/elevación): afecta F03 2.26–2.28 (ver SCI_03).

## Documentos de apoyo que resume
- Doppler_y_Pases_400km.md · Balance_de_Enlace_Recalculado_Yagi.md · Evaluacion_Frecuencia_436_5MHz.md · Arquitectura_de_Comunicaciones_y_Matriz_de_Enlaces.md · Balance_de_Enlace_Plantilla.md
`}
function P3(){ const g=id=>tasks[id]?tl(id):id;
 return `# PRINCIPAL 3 — Ground station y presupuesto
- Ubicación: ${FV("2.9")}; coordenadas ${FV("2.14")} / ${FV("2.15")}; soporte ${FV("2.29")}.
- Equipo: antena ${FV("2.23")}; marca/modelo ${FV("2.24","[PENDIENTE]")} / ${FV("2.25","[PENDIENTE]")}; azimut ${FV("2.27")}; elevación ${FV("2.28")}; alturas ${FV("2.30")} / ${FV("2.31")} / ${FV("2.32")}.
- Estado del presupuesto: borrador entregado la semana pasada, en revisión; falta presentarlo formalmente. Mauricio pasó la lista de materiales de la antena. Solo se hizo la búsqueda en tiendas en línea; NO se han pedido cotizaciones a proveedores.

## Línea de tiempo (peor caso)
- ${g("G-002")}
- ${g("G-003")}
- ${g("G-004")}
- ${g("G-005")}
- ${g("G-006")}
- ${g("G-007")} (aprobación de Key ≈ 1 mes)
- ${g("G-008")} (entrega ≈ 3 meses + instalación ≈ 4 meses, según carga académica)
- ${g("G-009")}

## Pendientes
- Pedir cotizaciones (mínimo 3 por rubro; 17 rubros planificados) desde enero de 2027.
- Decidir antena terrestre (Yagi cruzada vs molinete) y definir si hay rotores.
- Datos físicos del sitio: alturas y orientación (medir en el lugar).

## Documentos de apoyo que resume
- Documentacion_Ground_Station.md · Plan_de_Cotizaciones_Ground_Station.md
`}
function P4(){ const T=Object.values(tasks).filter(t=>t.type!=="ms"&&!/^M-/.test(t.id)), by={}; T.forEach(t=>{ (by[t.group]=by[t.group]||[]).push(t) });
 const rows=Object.entries(by).sort().map(([g,a])=>`| ${g} | ${a.length} | ${Math.round(a.reduce((x,t)=>x+pct(t),0)/a.length)} % | ${a.filter(t=>pct(t)>=100).length} |`).join("\n");
 const avg=Math.round(T.reduce((x,t)=>x+pct(t),0)/T.length);
 const ms=Object.values(tasks).filter(t=>/^M-/.test(t.id)||t.type==="ms").sort((a,b)=>a.start<b.start?-1:1).map(t=>`- ${t.start} · ${t.name.slice(0,90)} — ${pct(t)} %`).join("\n");
 return `# PRINCIPAL 4 — Cronograma, hitos y riesgos
Avance promedio de las tareas (sin hitos): ${avg} %. El avance solo sube con evidencia (documentos generados y campos del F03).

| Sección | Tareas | Avance medio | Completas |
|---|---|---|---|
${rows}

## Hitos
${ms}

## Riesgos principales
1. SIGET puede tardar más de 3 meses o pedir otra ronda. 2. Cierre de fin de año (vacaciones 24-dic a 3-ene). 3. Plazos de proveedores (≈ 3 meses) y aprobación de Key (≈ 1 mes). 4. Banda de aficionados secundaria para una misión científica. 5. Potencia real y antena sin confirmar. 6. Carga académica en la instalación.

## Documentos de apoyo que resume
- Registro_de_Riesgos.md · Checklist_Revision_Final_Paquete.md · Informe_de_Coherencia.md
`}
function P5(){ const A=(typeof cohDatos!=="undefined"?cohDatos:[]).filter(a=>a.sev!=="info"), miss=F03.filter(f=>f.req&&!f.human&&!forms[f.id]);
 return `# PRINCIPAL 5 — Pendientes, conflictos y decisiones
## Decisiones que necesita el equipo
1. Antena terrestre: Yagi cruzada (≈13–14 dBic, con rotor) o molinete (2.5 dBi, sin rotor).
2. Potencia: 2 W (dicho por el equipo) vs 1 W (PDF). Confirmar la potencia real de salida del AX100U.
3. Ancho de banda del satélite 2.39: 050.000 kHz (F03 original) vs 25 kHz (presupuesto). La lectura de los nodos es 25 kHz.
4. Inclinación: 051° en la casilla vs 51.6° del PDF.
5. Tipo de radiación y sensores de campo electromagnético (carga útil).

## Datos que faltan (${miss.length})
${miss.map(f=>`- ${f.id} ${f.label}`).join("\n")||"- Ninguno."}

## Avisos del núcleo de coherencia
${A.map(a=>"- "+(a.msg||a.text||JSON.stringify(a))).join("\n")||"- Ninguno."}

## A cargo de la Universidad
- Formulario válido (F03 o GT-DAE-3), consulta formal a SIGET, DUI/NIT, firma y fecha.
`}

/* ===================== CIENTÍFICOS ===================== */
function S1(){ const f=f0(), els=[10,22,35,60,90], G=[["Molinete 2.5 dBi",2.5],["Yagi 13 dBic",13]];
 const rows=[]; els.forEach(e=>{ const d=C.orbit(400,e).d; G.forEach(([n,g])=>[30,33].forEach(P=>{ const a=C.link({f,d,ptDbm:P,g,tsys:667.3,rb:9600}), b=C.link({f,d,ptDbm:P,g,tsys:667.3,rb:19200}); rows.push(`| ${e}° | ${fmt(d,0)} | ${n} | ${P===30?"1 W":"2 W"} | ${fmt(C.fspl(d,f),1)} | ${fmt(a.margin,1)} | ${fmt(b.margin,1)} |`) })) });
 const dmin=C.orbit(400,10).d, dz=400;
 return `# SCI_01 — Física del enlace UHF LEO (análisis a profundidad)
## Ecuaciones
- Pérdida en espacio libre: FSPL = 20·log10(d_km) + 20·log10(f_MHz) + 32.45 dB.
- C/N0 = EIRP − L_trayecto + G/T + 228.6 (dB·Hz); Eb/N0 = C/N0 − 10·log10(Rb). Margen = Eb/N0 − 7.8 dB (umbral del AX100U con FEC, BER 10⁻⁵).
- Duplicar la potencia suma 3.01 dB; duplicar la tasa resta 3.01 dB: con 2 W, 19.2 kbps rinde el mismo margen que 1 W a 9.6 kbps.
- La variación de distancia entre el cenit (${dz} km) y 10° (${fmt(dmin,0)} km) cuesta ${fmt(C.fspl(dmin,f)-C.fspl(dz,f),1)} dB: es el factor dominante del enlace.

## Margen de bajada por elevación (${f} MHz, T_sys 667.3 K con LNA, pérdidas del PDF)
| Elevación | Distancia (km) | Antena | Potencia | FSPL (dB) | Margen 9.6 kbps (dB) | Margen 19.2 kbps (dB) |
|---|---|---|---|---|---|---|
${rows.join("\n")}

## Hallazgos
- Con molinete y 1 W el margen a 10° es de unos +2 dB (reproduce el PDF): cierra con poco colchón. Cualquier pérdida adicional (cable, apuntamiento, polarización peor que 3 dB) lo agota.
- Con 2 W el margen sube 3 dB; con Yagi de 13 dBic sube ≈10.5 dB. La estimación de la Yagi es preliminar: hay que medir la ganancia.
- Supuestos del PDF: pérdida de polarización 3 dB (dipolo lineal contra antena circular), atmósfera 0.5 dB, dipolo 0 dBi por posible rotación del satélite. Son conservadores, no medidos.
`}
function dopSeries(h,f){ const a=R_E+h, w=Math.sqrt(MU/a)/a, out=[], P=2*Math.PI/w; const lamMax=Math.acos(R_E*Math.cos(10*Math.PI/180)/a)-10*Math.PI/180;
 for(let k=0;k<=10;k++){ const lam=-lamMax+2*lamMax*k/10, d=Math.sqrt(a*a+R_E*R_E-2*a*R_E*Math.cos(lam)), vr=a*R_E*Math.sin(lam)*w/d; out.push({t:(lam+lamMax)/w,d,df:-f*1e3*vr/CK}) } return {out,P} }
function S2(){ const f=f0(), s=dopSeries(400,f), o=s.out, T=o[o.length-1].t;
 const rate=(i)=>i===0||i===o.length-1?null:(o[i+1].df-o[i-1].df)/(o[i+1].t-o[i-1].t);
 const mid=o[5], rmax=Math.abs((o[6].df-o[4].df)/(o[6].t-o[4].t));
 return `# SCI_02 — Efecto Doppler y seguimiento de frecuencia (análisis a profundidad)
Modelo: órbita circular de 400 km, pase cenital, Tierra sin rotación (aproximación de planificación), f = ${f} MHz. Duración útil (ε ≥ 10°): ${fmt(T,0)} s.

| t (s) | Distancia (km) | Corrimiento Doppler (kHz) |
|---|---|---|
${o.map(r=>`| ${fmt(r.t,0)} | ${fmt(r.d,0)} | ${fmt(r.df,2)} |`).join("\n")}

- Máximo ±${fmt(Math.abs(o[0].df),2)} kHz al entrar/salir y 0 en el punto de mayor acercamiento.
- Tasa máxima de cambio ≈ ${fmt(rmax*1000,0)} Hz/s alrededor del cenit (cálculo numérico).
- Relación con el canal de 25 kHz: el corrimiento total (≈ ${fmt(2*Math.abs(o[0].df),1)} kHz de extremo a extremo) ocupa ≈ ${fmt(2*Math.abs(o[0].df)/25*100,0)} % del canal. La estación terrena necesita corregir Doppler en recepción y en transmisión, o el enlace se sale del filtro del receptor.
- HIPÓTESIS por verificar con el fabricante: si el AX100U/estación corrigen Doppler solos o requieren software de seguimiento (p. ej. con TLE).
- Con la rotación terrestre real el valor cambia unos pocos por ciento: no es limitante para planificar.
`}
function S3(){ const G=[["Molinete (turnstile)",2.5],["Yagi cruzada 13 dBic",13]], rows=G.map(([n,g])=>{ const lin=Math.pow(10,g/10), bw=Math.sqrt(41253/lin); return `| ${n} | ${g} | ${fmt(bw,0)}° |` }).join("\n");
 const a=R_E+400, v=Math.sqrt(MU/a), wz=(v*R_E/a)/400*180/Math.PI;
 const loss=(bw,e)=>12*Math.pow(e/bw,2);
 const bw13=Math.sqrt(41253/Math.pow(10,1.3));
 return `# SCI_03 — Antenas terrestres: molinete vs Yagi cruzada (análisis a profundidad)
Aproximación: ancho de haz a −3 dB ≈ √(41253 / G_lineal) grados (antena sin pérdidas, haz simétrico). Es un orden de magnitud, NO un dato del fabricante.

| Antena | Ganancia (dBi/dBic) | Ancho de haz aprox. |
|---|---|---|
${rows}

## Consecuencias para el diseño
1. El molinete cubre todo el hemisferio sin mover nada: F03 2.27 (azimut) y 2.28 (elevación) no aplican o van fijos; ganancia baja → enlace justo.
2. La Yagi (13 dBic, haz ≈ ${fmt(bw13,0)}°) debe seguir al satélite. Velocidad angular máxima en el cenit a 400 km ≈ ${fmt(wz,2)} °/s; hacen falta rotores azimut/elevación y software de seguimiento (TLE).
3. Pérdida por apuntamiento aproximada = 12·(error/ancho de haz)²: error de ${fmt(bw13/4,0)}° → ${fmt(loss(bw13,bw13/4),1)} dB; error de ${fmt(bw13/2,0)}° → ${fmt(loss(bw13,bw13/2),1)} dB. El margen extra de la Yagi (≈10 dB) se consume rápido si el apuntamiento es malo.
4. Polarización: el satélite usa dipolo lineal y la tierra antena circular → 3 dB de pérdida (supuesto del PDF) por rotación del satélite; la polarización circular de tierra evita desvanecimiento por rotación (Faraday/tumbling).
5. Camino mixto posible (HIPÓTESIS): molinete + LNA para pasos altos y Yagi con rotor para mejorar la tasa; decisión del equipo.
- La ganancia 2.23 del F03 debe ser la de la antena de transmisión; la Yagi cruzada de 13–14 dBic es estimada y debe medirse o tomarse del datasheet del modelo comprado.
`}
function S4(){ const rate=[4800,9600,19200], ch=25000;
 return `# SCI_04 — Modulación GMSK, FEC y capacidad (análisis a profundidad)
- GMSK BT=0.5: envolvente constante (permite amplificadores no lineales eficientes en el satélite) y espectro compacto; es la modulación nativa del AX100U.
- FEC del equipo: convolucional R=1/2 (K=7) + Reed-Solomon (255,223). Tasa de código combinada ≈ 0.5 × 223/255 = ${fmt(0.5*223/255,3)}: por cada bit útil se transmiten ≈ ${fmt(1/(0.5*223/255),2)} bits de canal.
- Eficiencia espectral en canal de 25 kHz: ${rate.map(r=>`${r/1000} kbps → ${fmt(r/ch,2)} bit/s/Hz`).join(" · ")}.
- Eficiencia neta del PDF: 37.2 % con doble FEC (más cabeceras CSP/HDLC/CRC y tiempos de guarda half-duplex) y 74.3 % solo Reed-Solomon en elevación alta [DATO ASUMIDO por el equipo].
- Capacidad por pase (PDF): promedio 345 s → 0.116 MB netos (conservador) a 0.349 MB (máxima); pase cenital 372 s → 0.133 a 0.431 MB. Acumulado: 0.77–1.74 MB/día netos con 4–5 pases (supuesto).
- Con 2 W: ver SCI_01; el margen sobrante permitiría subir a 19.2 kbps desde elevaciones más bajas que 22° (el PDF cambia a 22°). Eso aumentaría los bytes por pase; hay que cuantificarlo con la potencia real confirmada.
- Para el F03: modulación GMSK BT=0.5 y velocidad 0.0096 Mbps (9.6 kbps nominal; hasta 19.2 kbps).
`}
function S5(){ const net=[0.77,1.74], rec=[16,32,64]; const rows=rec.map(b=>`| ${b} B | ${Math.floor(net[0]*1e6/b/1000)}–${Math.floor(net[1]*1e6/b/1000)} mil | ${fmt(86400/(net[0]*1e6/b),0)}–${fmt(86400/(net[1]*1e6/b),0)} s |`).join("\n");
 return `# SCI_05 — Carga útil: radiación y campo electromagnético (diseño experimental, HIPÓTESIS)
Decisión de la reunión: se mide radiación (tipo sin definir) y campos electromagnéticos. Este documento NO define la carga útil: ordena opciones y calcula cuántos datos caben en el enlace.

## Entorno (orden de magnitud, validar con un modelo como SPENVIS/AE9-AP9)
- A 400 km e inclinación 51.6° la órbita cruza la Anomalía del Atlántico Sur (SAA), donde el flujo de protones atrapados es mucho mayor: la medición de radiación mostrará picos periódicos ligados a la SAA y a las latitudes altas. El Salvador (13.7° N) queda fuera de esas zonas: la telemetría se recibe pero la SAA ocurre en otros tramos de la órbita.
- Dosis típicas en LEO a esta altura: décimas de mSv/día (referencia ISS). Valor por confirmar con modelo.

## Opciones de sensor (a decidir por el equipo)
| Magnitud | Opciones comunes | Datos que produce | Observación |
|---|---|---|---|
| Radiación ionizante | Tubo Geiger-Müller, diodo PIN, centelleador+SiPM | Cuentas por intervalo | Geiger simple y barato; PIN/centelleador dan energía |
| Campo magnético | Magnetómetro fluxgate o magnetorresistivo | 3 ejes, nT | También sirve para actitud del 1U |
| Campo eléctrico / EM | Sonda o antena de banda ancha, medidor de potencia RF | Nivel de ruido RF | Definir banda objetivo |

## Presupuesto de datos vs enlace (netos del PDF: ${net[0]}–${net[1]} MB/día)
| Tamaño de registro | Registros por día que caben | Un registro cada |
|---|---|---|
${rows}
- Conclusión: con 1–2 MB/día netos se pueden bajar registros pequeños y comprimidos; muestreos rápidos exigen almacenamiento a bordo y envío por prioridad (promedios y eventos).
- Hacen falta: definir tipo de sensor, frecuencia de muestreo, almacenamiento a bordo y política de descarga.
`}
function S6(){ const BB=(typeof BANDS!=="undefined"&&BANDS)||{}, B=BB.bandas||[], d=BB.definida||{};
 const row=b=>`| ${b.id} | ${b.mhz[0]}–${b.mhz[1]} | ${b.servicios.slice(0,110)} | ${b.art5.slice(0,110)} | ${b.enRangoAntena?"sí":"no"} |`;
 return `# SCI_06 — Espectro y marco regulatorio de la frecuencia definida (análisis a profundidad)
**Frecuencia definida por el proyecto:** ${d.centralMHz||436.5} MHz, banda ${(d.banda||[435,438]).join("–")} MHz. Estado: ${d.estado||""}
Aviso de las fuentes: ${(BB.aviso||"").slice(0,300)}

## Bandas candidatas analizadas por los nodos
| ID | MHz | Servicios | Lectura Art. 5 | ¿Dentro de la antena? |
|---|---|---|---|---|
${B.map(row).join("\n")}

## Argumento
1. 435–438 MHz es el segmento habitual de CubeSats de aficionados; la atribución a aficionados por satélite es SECUNDARIA: no puede causar interferencia a otros servicios ni reclamar protección.
2. Una misión científica de la Universidad no es automáticamente "servicio de aficionados". Si SIGET no lo reconoce como tal, hay que usar otra atribución: la banda alternativa más cercana en los análisis es 401–402 MHz (plan B) u otras candidatas de la tabla.
3. IARU coordina frecuencias de aficionados, pero no autoriza ni sustituye a SIGET (condicional).
4. Para la UIT (API/CR, filing electrónico) el procesamiento y la coordinación pueden tardar meses: el cronograma ya usa el peor caso.
- Esta tabla NO está verificada contra la edición vigente del Reglamento de Radiocomunicaciones ni contra el CNAF de El Salvador: es la primera pregunta para SIGET.
`}
function passSim(){ const inc=51.6*Math.PI/180, a=R_E+400, w=Math.sqrt(MU/a)/a, we=7.2921159e-5, lat=13.68*Math.PI/180, lon=-89.25*Math.PI/180, emin=10*Math.PI/180;
 const st=(t,lo)=>{ const th=lo+we*t; return [R_E*Math.cos(lat)*Math.cos(lon+we*t),R_E*Math.cos(lat)*Math.sin(lon+we*t),R_E*Math.sin(lat)] };
 const res=[]; for(let ra=0;ra<360;ra+=30){ for(let ph=0;ph<360;ph+=120){ let passes=0,vis=0,inpass=false, day=3, step=10, n=day*86400/step; const raan=ra*Math.PI/180;
   for(let k=0;k<=n;k++){ const t=k*step, u=ph*Math.PI/180+w*t, x0=a*Math.cos(u), y0=a*Math.sin(u)*Math.cos(inc), z0=a*Math.sin(u)*Math.sin(inc);
     const x=x0*Math.cos(raan)-y0*Math.sin(raan), y=x0*Math.sin(raan)+y0*Math.cos(raan), z=z0; const th=we*t, sx=R_E*Math.cos(lat)*Math.cos(lon+th), sy=R_E*Math.cos(lat)*Math.sin(lon+th), sz=R_E*Math.sin(lat);
     const dx=x-sx,dy=y-sy,dz=z-sz, d=Math.hypot(dx,dy,dz), up=(dx*sx+dy*sy+dz*sz)/(d*R_E), el=Math.asin(Math.max(-1,Math.min(1,up)));
     if(el>=emin){ vis+=step; if(!inpass){ passes++; inpass=true } } else inpass=false }
   res.push({p:passes/day,v:vis/day/60}) } }
 const avg=k=>res.reduce((x,r)=>x+r[k],0)/res.length, mn=k=>Math.min(...res.map(r=>r[k])), mx=k=>Math.max(...res.map(r=>r[k]));
 return {n:res.length,p:[mn("p"),avg("p"),mx("p")],v:[mn("v"),avg("v"),mx("v")]} }
let _sim=null; function S7(){ _sim=_sim||passSim(); const s=_sim;
 return `# SCI_07 — Visibilidad y pases sobre la estación (simulación)
Simulación numérica propia: órbita circular de 400 km, inclinación 51.6°, Tierra en rotación, estación en 13.68° N / 89.25° O (Key Institute), elevación mínima 10°. Se promedian ${s.n} combinaciones de nodo ascendente y fase inicial durante 3 días (no hay TLE real).

| Resultado | Mínimo | Promedio | Máximo |
|---|---|---|---|
| Pases por día | ${fmt(s.p[0],1)} | ${fmt(s.p[1],1)} | ${fmt(s.p[2],1)} |
| Minutos visibles por día (ε ≥ 10°) | ${fmt(s.v[0],1)} | ${fmt(s.v[1],1)} | ${fmt(s.v[2],1)} |

- El PDF supone 4–5 pases/día. La simulación da ${fmt(s.p[1],1)} en promedio para esta latitud; el rango depende del plano orbital real (varía entre días: hay días con muy pocos pases útiles).
- Datos por día = pases × bytes por pase (SCI_04). Con el promedio simulado de ${fmt(s.v[1],0)} min/día de visibilidad, el volumen diario puede quedar por debajo de la estimación del PDF; usarlo como cota inferior de planificación.
- Limitaciones: sin TLE ni perturbaciones (J2, arrastre), sin obstáculos locales del horizonte.
`}
function S8(){ const rows=[["Sin LNA, LMR-400",1464.5,"46.53","6.71"],["Con LNA, LMR-400",667.3,"49.95","10.13"]].map(r=>`| ${r[0]} | ${r[1]} K | ${r[2]} | ${r[3]} |`).join("\n");
 const t0=290, Fl=Math.pow(10,0.08), Te=t0*(Fl-1), Tsys=600+Te;
 return `# SCI_08 — Ruido del sistema receptor y papel del LNA (análisis a profundidad)
- T_sys = T_ant + T_e de la cadena. Con T_ant = 600 K (ruido urbano, supuesto del equipo) el ruido del cielo/ciudad domina: el LNA solo mejora lo que la cadena añade después de la antena.
- Receptor directo sin LNA (NF 4 dB) + cable LMR-400: T_sys ≈ 1,464 K según el PDF; con LNA en mástil (NF 0.8 dB, ganancia 20 dB): ≈ 667 K. La diferencia ≈ ${fmt(10*log10(1464.5/667.3),1)} dB de G/T.
- Referencia: un LNA solo con NF 0.8 dB aporta T_e ≈ ${fmt(Te,0)} K; sumado a 600 K da ≈ ${fmt(Tsys,0)} K antes de las pérdidas de jumper y cable: coherente con el orden de magnitud del PDF.
| Configuración | T_sys | C/N0 (dB·Hz) | Eb/N0 (dB) |
|---|---|---|---|
${rows}
- Conclusión: en un entorno urbano el LNA con filtro es la mejora más barata (≈ 3.4 dB); un filtro pasa-banda UHF reduce intermodulación por transmisores cercanos (HIPÓTESIS por validar con medición en sitio).
- Medición recomendada: medir el ruido real en el techo con SDR y antena provisional para sustituir el supuesto de 600 K.
`}

/* ===================== registro ===================== */
const DEFS=[
 ["p1","00_PRINCIPAL_1_Expediente_SIGET_F03.md","Expediente y SIGET",P1,[["T-044",25],["T-042",85],["J-050",35]],"principal"],
 ["p2","00_PRINCIPAL_2_Diseno_RF_y_Balance_de_Enlace.md","Arquitectura",P2,[["T-011",75],["T-020",55],["T-021",55],["T-033",80],["T-010",55]],"principal"],
 ["p3","00_PRINCIPAL_3_Ground_Station_y_Presupuesto.md","Ground station",P3,[["G-002",90]],"principal"],
 ["p4","00_PRINCIPAL_4_Cronograma_Hitos_y_Riesgos.md","Gestión",P4,[],"principal"],
 ["p5","00_PRINCIPAL_5_Pendientes_y_Decisiones.md","Gestión",P5,[["T-044",25]],"principal"],
 ["s1","SCI_01_Fisica_del_enlace_UHF_LEO.md","Arquitectura",S1,[["T-033",85]],"sci"],
 ["s2","SCI_02_Doppler_y_seguimiento.md","Arquitectura",S2,[["T-013",85]],"sci"],
 ["s3","SCI_03_Antenas_molinete_vs_Yagi.md","Ground station",S3,[["T-012",40],["T-022",50]],"sci"],
 ["s4","SCI_04_Modulacion_FEC_y_capacidad.md","Arquitectura",S4,[["T-011",75]],"sci"],
 ["s5","SCI_05_Carga_util_radiacion_y_campo_EM.md","Arquitectura",S5,[["T-014",30]],"sci"],
 ["s6","SCI_06_Espectro_y_marco_regulatorio.md","Análisis regulatorio",S6,[["T-030",65],["T-031",65],["T-032",60]],"sci"],
 ["s7","SCI_07_Visibilidad_y_pases_Key_Institute.md","Arquitectura",S7,[["T-013",85]],"sci"],
 ["s8","SCI_08_Ruido_del_receptor_y_LNA.md","Arquitectura",S8,[["T-033",85]],"sci"]];
DEFS.forEach(([key,name,group,fn,tk,kind])=>DOCS.push({key,name,group,fn,tasks:tk,principal:kind==="principal",sci:kind==="sci"}));

/* subnodos: Sintetizador, Científico, Auditor de avance */
const done={}, once=(id,sig,fn,msg)=>{ work(id,msg); if(done[id]!==sig){ done[id]=sig; const m=fn(); learnAdd(id,m); rest(id,m,1) } else rest(id,"Al día",0) };
const kbs=(id,t,text,by)=>kbUpsert({id,type:"analysis",topic:t,title:t,text,conf:"motor",by});
function stepSin(){ const n=Object.values(files).filter(f=>f.cat==="principal").length, ap=Object.values(files).filter(f=>f.cat==="apoyo").length;
 once("ssin",n+"|"+ap+"|"+fmStats().filled,()=>{ let ch=0; Object.values(files).forEach(f=>{ if(f.gen&&!f.cat){ f.cat="apoyo"; sync.put("files",f.id,f); ch++ } }); if(ch){ saveAll(); if(typeof renderFiles==="function")renderFiles() }
  kbs("K-sub-sintesis","Síntesis de documentos",`${n} documentos PRINCIPALES (de ${DEFS.filter(d=>d[5]==="principal").length}) condensan ${ap} documentos de apoyo. Los principales se regeneran solos cuando cambian el F03 o el cronograma.`,"nodo Sintetizador"); return `sintetizó ${ap} documentos de apoyo en ${n} principales` },"Sintetizando documentos…") }
function stepCie(){ const n=Object.values(files).filter(f=>f.cat==="cientifico").length;
 once("scie",String(n),()=>{ kbs("K-sub-cientifico","Documentos científicos",`${n} análisis a profundidad: física del enlace, Doppler, antenas, modulación y FEC, carga útil, regulación, visibilidad y ruido. Cada uno separa cálculo, supuesto e hipótesis.`,"nodo Científico"); return `${n} documentos científicos/experimentales al día` },"Elaborando análisis científicos…") }
function stepAud(){ const sig=Object.values(tasks).map(t=>pct(t)).join(",")+fmStats().filled;
 once("saud",sig,()=>{ let ch=0; const bump=(id,v,why)=>{ const t=tasks[id]; if(!t)return; v=Math.min(100,Math.round(v)); if(v>pct(t)){ t.progress=v; t.upd=Date.now(); t.by="nodo Auditor"; t.v=(t.v||1)+1; sync.put("tasks",id,t); sync.log(`nodo Auditor: ${id} → ${v} % (${why})`); ch++ } };
  const ok=id=>forms[id]&&forms[id].st==="conf";
  if(ok("2.17")&&typeof BANDS!=="undefined"&&BANDS&&BANDS.definida)bump("M-002",100,"frecuencia 436.5 MHz definida y evaluada");
  if(/github\.io$/.test(location.hostname))bump("M-005",100,"Gantt compartido en línea con el equipo");
  const s1=["1.1","1.3","1.4","1.5","1.7"].filter(i=>forms[i]).length; bump("T-041",s1/7*100,`${s1}/7 datos administrativos cargados (DUI/NIT los hace la Universidad)`);
  const aud=Object.values(tasks).filter(t=>!/^M-/.test(t.id)&&t.type!=="ms").map(t=>`${t.id} ${pct(t)} %`).join(" · ");
  kbs("K-sub-auditoria","Auditoría de avances",`Avance por tarea (solo con evidencia): ${aud}`,"nodo Auditor"); if(ch){ saveAll(); refresh() } return `auditó ${Object.keys(tasks).length} tareas, ${ch} ajuste(s) respaldado(s)` },"Auditando porcentajes contra la evidencia…") }
[["ssin","doc","Sintetizador","🧩","Condensa los documentos en pocos principales",stepSin],["scie","inv","Científico","🔬","Análisis a profundidad (cálculo y simulación)",stepCie],["saud","plan","Auditor de avance","🧮","Verifica % contra evidencia y sube los respaldados",stepAud]]
 .forEach(([id,parent,name,icon,desc,step])=>{ NODES.push({id,name,icon,desc,parent,sub:true}); ns[id]={status:"idle",doing:"En espera",count:0,last:0}; SUBSTEPS.push([id,step]) });
})();
