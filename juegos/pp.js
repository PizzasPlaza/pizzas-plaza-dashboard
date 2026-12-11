// ===== Pizzas Plaza · módulo común de los juegos (versión con registro y Google Sheet) =====
// Requiere config.js antes: const PP_API = 'https://script.google.com/macros/s/.../exec';
const PP = (()=>{
  const DESCUENTO = 15;
  const store={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
  const $=id=>document.getElementById(id);
  const fmt=d=>new Date(d).toLocaleDateString('es-MX',{day:'numeric',month:'long',year:'numeric'});
  let cfg={}, base='';
  function sucursal(){ const h=decodeURIComponent(location.hash.slice(1)); if(h && h!=='validar') { store.set('pp_suc',h.replace(/-/g,' ')); } return store.get('pp_suc')||''; }
  const capital=s=>s.replace(/\b\w/g,c=>c.toUpperCase());

  async function api(params){
    if(typeof PP_API==='undefined'||!PP_API) throw new Error('sin-api');
    const q=new URLSearchParams(params).toString();
    const r=await fetch(PP_API+'?'+q,{method:'GET',redirect:'follow'});
    const j=await r.json(); return j;
  }

  // ---------- registro ----------
  const registrado=()=>!!store.get('pp_tel')&&!!store.get('pp_nac');
  function htmlRegistro(){ return `
<div id="ppReg" class="ppCapa">
  <div class="ppMarca"><img src="${base}img/logo.png" alt="Pizzas Plaza"></div>
  <img class="ppImg" src="${cfg.img||''}" alt="" style="height:84px">
  <h1 class="ppTit">¡Bienvenido a<br>Luna Plaza Park!</h1>
  <p class="ppMsg">Regístrate solo una vez. Si ganas, tu cupón queda ligado a tu celular.</p>
  <form id="ppRegForm" class="ppForm" autocomplete="on">
    <label>Tu nombre<input id="ppNom" name="name" autocomplete="given-name" maxlength="40" required placeholder="Ej. Ana"></label>
    <label>Tu celular (10 dígitos)<input id="ppTel" name="tel" type="tel" inputmode="numeric" autocomplete="tel-national" maxlength="14" required placeholder="55 1234 5678"></label>
    <label>Tu fecha de nacimiento<span class="ppNac"><select id="ppNacD" required><option value="">Día</option>${Array.from({length:31},(_, i)=>`<option>${i+1}</option>`).join('')}</select><select id="ppNacM" required><option value="">Mes</option>${['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'].map((m,i)=>`<option value="${i+1}">${m}</option>`).join('')}</select><select id="ppNacA" required><option value="">Año</option>${Array.from({length:100},(_, i)=>`<option>${new Date().getFullYear()-10-i}</option>`).join('')}</select></span></label>
    <p class="ppMayor">Solo para mayores de 18 años.</p>
    <label class="ppCheck"><input type="checkbox" id="ppAviso" required> <span>Leí y acepto el <a href="${base}aviso.html" target="_blank" rel="noopener">aviso de privacidad</a>.</span></label>
    <label class="ppCheck"><input type="checkbox" id="ppPromos" checked> <span>Quiero recibir promociones de Pizzas Plaza por WhatsApp.</span></label>
    <div id="ppRegErr" class="ppErr"></div>
    <button class="ppBtn" id="ppRegOk" type="submit">¡LISTO, A JUGAR!</button>
  </form>
  <p class="ppSlogan">Hechas en serio, no en serie</p>
</div>`; }
  let alRegistrar=null;
  function pedirRegistro(cb){ alRegistrar=cb; if(store.get('pp_nombre')&&!$('ppNom').value) $('ppNom').value=store.get('pp_nombre'); const t=store.get('pp_tel'); if(t&&!$('ppTel').value){ $('ppTel').value=t; $('ppTel').dispatchEvent(new Event('input')); }
    if(store.get('pp_tel')&&!store.get('pp_nac')) $('ppRegErr').textContent='Nuevo: confirma tu fecha de nacimiento para seguir jugando.';
    $('ppReg').classList.add('on'); setTimeout(()=>(store.get('pp_tel')?$('ppNacD'):$('ppNom')).focus(),100); }
  function edad(a,m,d){ const h=new Date(); let e=h.getFullYear()-a; if(h.getMonth()+1<m||(h.getMonth()+1===m&&h.getDate()<d)) e--; return e; }
  async function enviarRegistro(e){
    e.preventDefault(); const tel=$('ppTel').value.replace(/\D/g,'').slice(-10), nom=$('ppNom').value.trim();
    if(nom.length<2){ $('ppRegErr').textContent='Escribe tu nombre.'; return; }
    if(tel.length!==10){ $('ppRegErr').textContent='El celular debe tener 10 dígitos.'; return; }
    const nd=+$('ppNacD').value, nm=+$('ppNacM').value, na=+$('ppNacA').value;
    if(!nd||!nm||!na){ $('ppRegErr').textContent='Elige tu fecha de nacimiento.'; return; }
    if(new Date(na,nm-1,nd).getDate()!==nd){ $('ppRegErr').textContent='Esa fecha no existe. Revísala.'; return; }
    if(edad(na,nm,nd)<18){ $('ppRegErr').textContent='Lo sentimos: el registro es solo para mayores de 18 años.'; return; }
    const nac=na+'-'+String(nm).padStart(2,'0')+'-'+String(nd).padStart(2,'0');
    if(!$('ppAviso').checked){ $('ppRegErr').textContent='Necesitas aceptar el aviso de privacidad.'; return; }
    $('ppRegOk').disabled=true; $('ppRegOk').textContent='GUARDANDO…'; $('ppRegErr').textContent='';
    try{ const r=await api({accion:'registrar',tel,nombre:nom,suc:sucursal(),promos:$('ppPromos').checked?1:'',nac}); if(!r.ok) throw new Error(r.error||'error'); }
    catch(err){ $('ppRegOk').disabled=false; $('ppRegOk').textContent='¡LISTO, A JUGAR!'; $('ppRegErr').textContent='No se pudo guardar. Revisa tu conexión e intenta otra vez.'; return; }
    store.set('pp_tel',tel); store.set('pp_nombre',nom); store.set('pp_nac',nac);
    $('ppRegOk').disabled=false; $('ppRegOk').textContent='¡LISTO, A JUGAR!';
    $('ppReg').classList.remove('on'); const cb=alRegistrar; alRegistrar=null; cb&&cb();
  }
  function antesDeJugar(cb){ if(registrado()) cb(); else pedirRegistro(cb); }
  // intercepta botones de inicio: si no hay registro, primero pide los datos
  function proteger(ids){ ids.forEach(id=>{ const b=$(id); if(!b) return;
    b.addEventListener('click',e=>{ if(registrado()){ partida('inicio'); return; } e.stopImmediatePropagation(); e.preventDefault(); pedirRegistro(()=>b.click()); },true); }); }
  function cambiarNumero(){ store.del('pp_tel'); store.del('pp_nombre'); store.del('pp_nac'); pedirRegistro(null); }

  // ---------- cupón ----------
  function htmlCupon(){ return `
<section id="ppCupon" class="ppCapa">
  <div class="ppMarca"><img src="${base}img/logo.png" alt="Pizzas Plaza"></div>
  <img class="ppImg" src="${cfg.img||''}" alt="" style="height:90px">
  <h1 class="ppTit" id="ppTitulo">${cfg.titulo}</h1>
  <p class="ppMsg" id="ppMensaje">${cfg.mensaje||''}</p>
  <div class="ppCup" id="ppCupBox">
    <div class="ppPct" id="ppPct"><span class="ppPrem">🎁</span></div>
    <div class="ppQue" id="ppQue">Tu premio sorpresa</div>
    <div class="ppCod" id="ppCod">· · ·</div>
    <div class="ppVig" id="ppVig"></div>
    <div class="ppVivo" id="ppVivo"><i></i><span id="ppReloj"></span></div>
    <div id="ppEstado"></div>
    <div class="ppVig" id="ppSuc" style="opacity:.7"></div>
    <div class="ppPas" id="ppPas" style="display:none"><canvas id="ppPasCv"></canvas><div class="ppPasTxt" id="ppPasTxt"></div></div>
    <div class="ppSloganCup">Ganado en Luna Plaza Park · Hechas en serio, no en serie</div>
  </div>
  <div class="ppComo" id="ppComo">
    <b>¿Cómo lo uso en mi próxima visita?</b>
    <span>📱 Solo di tu <b>número de celular</b> en caja, o abre Luna Plaza Park y toca <b>🎟️ Mi cupón</b>. El premio es personal: solo lo puede usar el celular que lo ganó.</span>
  </div>
  <button class="ppBtn ppVerde" id="ppCanjear">CANJEAR EN CAJA</button>
  <button class="ppBtn ppSec" id="ppReintentar" style="display:none">REINTENTAR</button>
  <p class="ppLegal">Válido en tu siguiente visita en sucursales Pizzas Plaza participantes, no en la cuenta del día en que lo ganaste. Un cupón por cliente por semana, no acumulable con otras promociones. Cada cupón canjeado suma una rebanada a tu Pasaporte Plázido.</p>
  <button class="ppBtn ppSec" id="ppRejugar">JUGAR OTRA VEZ</button>
  ${cfg.portal!==false?`<a class="ppLink" href="${base}index.html">🌙 Regresar a Luna Plaza Park</a>`:''}
</section>
<div id="ppModal"><div class="ppCaja">
  <div style="font-weight:900;font-size:19px">Solo para el cajero</div>
  <div style="font-size:14px;margin-top:4px">Escribe el PIN de tu sucursal para aplicar el descuento. El cupón quedará marcado como CANJEADO en el sistema.</div>
  <input id="ppPin" type="password" inputmode="numeric" maxlength="6" autocomplete="off">
  <div id="ppPinErr" class="ppErr"></div>
  <button id="ppPinOk" style="background:#16A34A;color:#fff">CANJEAR</button><button id="ppPinNo" style="background:#ddd">Cancelar</button>
</div></div>`; }
  let actual=null;
  function pintar(c){
    actual=c; const usado=c.estado==='CANJEADO', vencido=c.estado==='VENCIDO'||(c.estado==='ACTIVO'&&new Date(c.vence)<new Date());
    const bloqueado=!usado&&!vencido&&c.desde&&new Date(c.desde)>new Date();
    const pr=c.premio||{texto:DESCUENTO+'% de descuento',tipo:'DESCUENTO',valor:DESCUENTO,emoji:'🍕'};
    if(pr.tipo==='PRODUCTO'){ $('ppPct').innerHTML=`<span class="ppPrem">${pr.emoji||'🎁'} ${pr.texto}</span>`; $('ppQue').innerHTML='en tu <b>próxima visita</b> a Pizzas Plaza'; }
    else { $('ppPct').textContent=(pr.valor||DESCUENTO)+'%'; $('ppQue').innerHTML='de descuento en tu <b>próxima visita</b> a Pizzas Plaza'; }
    $('ppCod').textContent=c.codigo; $('ppVig').innerHTML=vencido?'Venció el '+fmt(c.vence):c.desde?`Úsalo del <b>${fmt(c.desde)}</b> al <b>${fmt(c.vence)}</b>`:'Válido hasta el '+fmt(c.vence);
    $('ppEstado').innerHTML=usado?`<div class="ppCanjeado">✓ CANJEADO</div><div class="ppVig">${c.canjeado||''}</div>`:vencido?'<div class="ppCanjeado" style="background:#92400E">VENCIDO</div>':bloqueado?`<div class="ppBloq">🔒 Se activa el ${fmt(c.desde)}</div>`:'';
    const activo=!usado&&!vencido;
    pintarPas(c.pasaporte,false);
    $('ppComo').style.display=activo?'':'none';
    $('ppCanjear').style.display=activo&&!bloqueado?'':'none'; $('ppVivo').style.display=activo?'':'none';
    $('ppCod').style.textDecoration=activo?'':'line-through'; $('ppCod').style.opacity=activo?'':'.5';
    $('ppCupBox').classList.toggle('anim',activo);
    const s=sucursal(); $('ppSuc').textContent=s?'Sucursal: '+capital(s):'';
    if(c.yaTenia && activo){ $('ppTitulo').textContent='¡Ya tienes un cupón!'; $('ppMensaje').textContent='Tu cupón activo es este. ¡Úsalo en tu próxima visita!'; }
    else if(c.yaTenia && !activo){ $('ppTitulo').textContent='¡Ganaste otra vez!'; $('ppMensaje').textContent=c.proximo&&new Date(c.proximo)>new Date()?`Ya ganaste tu cupón de esta semana. Podrás ganar otro a partir del ${fmt(c.proximo)}.`:'Este es tu último cupón.'; }
  }
  async function ganar(){
    $('ppTitulo').textContent=cfg.titulo; $('ppMensaje').textContent=cfg.mensaje||''; $('ppCod').textContent='· · ·'; $('ppVig').textContent='';
    $('ppPct').innerHTML='<span class="ppPrem ppGira">🎁</span>'; $('ppQue').innerHTML='Descubriendo tu premio sorpresa…'; $('ppPas').style.display='none';
    $('ppEstado').innerHTML=''; $('ppReintentar').style.display='none'; $('ppCanjear').style.display='none';
    $('ppCupon').classList.add('on'); $('ppCupon').scrollTop=0;
    partida('gano');
    try{ const r=await api({accion:'cupon',tel:store.get('pp_tel')||'',juego:cfg.clave,suc:sucursal()}); if(!r.ok) throw new Error(r.error); pintar(r); }
    catch(e){ $('ppCod').textContent='SIN CONEXIÓN'; $('ppVig').textContent='No pudimos generar tu cupón. Revisa tu internet y toca Reintentar.'; $('ppReintentar').style.display=''; }
  }
  // ---------- pasaporte (8 rebanadas = pizza mediana gratis) ----------
  function pintarPas(ps,animar){ const box=$('ppPas'); if(!box) return; if(!ps||typeof PASAPORTE==='undefined'){ box.style.display='none'; return; }
    box.style.display=''; PASAPORTE.pintar($('ppPasCv'),ps.rebanadas,base,animar);
    $('ppPasTxt').innerHTML=ps.pizzasListas>0?'🎉 <b>¡Completaste tu pizza!</b> Pide tu <b>pizza mediana gratis</b> en caja.':`<b>${ps.rebanadas} de 8 rebanadas.</b> Cada cupón que canjeas colorea una. Con 8, ¡pizza mediana gratis!`; }
  // ---------- recuperar el cupón en otra visita ----------
  async function miCupon(mostrar=true){
    const tel=store.get('pp_tel'); if(!tel) return null;
    try{ const r=await api({accion:'micupon',tel}); if(!r.ok||!r.existe) return r; r.yaTenia=false;
      if(mostrar){ $('ppTitulo').textContent='🎟️ Tu cupón'; $('ppMensaje').textContent=r.estado==='ACTIVO'?'Muéstralo en caja o di tu número de celular.':'Este es tu último cupón.'; pintar(r); $('ppCupon').classList.add('on'); }
      return r; }catch(e){ return null; }
  }
  function partida(resultado,puntos){ api({accion:'partida',tel:store.get('pp_tel')||'',juego:cfg.clave,resultado,puntos:puntos||0,suc:sucursal()}).catch(()=>{}); }

  function init(o){
    cfg=Object.assign({clave:'juego',titulo:'¡Ganaste!',mensaje:'',img:'',alRejugar:null,base:'../',protegidos:[]},o); base=cfg.base;
    if(location.hash==='#validar'){ location.href=base+'caja.html'; return true; }
    sucursal();
    const d=document.createElement('div'); d.innerHTML=htmlRegistro()+(cfg.sinCupon?'':htmlCupon()); document.body.appendChild(d);
    $('ppRegForm').addEventListener('submit',enviarRegistro);
    $('ppTel').addEventListener('input',e=>{ const v=e.target.value.replace(/\D/g,'').slice(0,10); e.target.value=v.replace(/(\d{2})(\d{0,4})(\d{0,4})/,(m,a,b,c)=>[a,b,c].filter(Boolean).join(' ')); });
    if(!cfg.sinCupon){
      $('ppCanjear').onclick=()=>{ $('ppPin').value=''; $('ppPinErr').textContent=''; $('ppModal').classList.add('on'); setTimeout(()=>$('ppPin').focus(),50); };
      $('ppPinNo').onclick=()=>$('ppModal').classList.remove('on');
      $('ppPinOk').onclick=async()=>{ $('ppPinOk').disabled=true; $('ppPinErr').textContent='Verificando…';
        try{ const r=await api({accion:'canjear',codigo:actual.codigo,tel:store.get('pp_tel')||'',pin:$('ppPin').value,suc:sucursal()});
          if(!r.ok){ $('ppPinErr').textContent=r.error; } else { actual.estado='CANJEADO'; actual.canjeado=r.canjeado+(r.sucursal?' · '+r.sucursal:''); actual.pasaporte=r.pasaporte; $('ppModal').classList.remove('on'); pintar(actual); pintarPas(r.pasaporte,true); }
        }catch(e){ $('ppPinErr').textContent='Sin conexión. Intenta otra vez.'; }
        $('ppPinOk').disabled=false; };
      $('ppReintentar').onclick=ganar;
      if(cfg.esPortal){ $('ppRejugar').textContent='CERRAR'; const l=document.querySelector('#ppCupon .ppLink'); if(l) l.style.display='none'; }
      $('ppRejugar').onclick=()=>{ $('ppCupon').classList.remove('on'); cfg.alRejugar&&cfg.alRejugar(); };
      setInterval(()=>{ const r=$('ppReloj'); if(r) r.textContent='Cupón en vivo · '+new Date().toLocaleTimeString('es-MX'); },500);
    }
    proteger(cfg.protegidos);
    marca();
    if(!cfg.sinCupon && !cfg.esPortal) botonCasa(cfg.casa||{bottom:'12px',right:'64px'});
    if(!cfg.esPortal && !cfg.sinCupon) api({accion:'juegos'}).then(r=>{ if(r&&r.ok&&Array.isArray(r.juegos)&&!r.juegos.includes(cfg.clave)){
      const d=document.createElement('div'); d.className='ppCapa on'; d.style.zIndex=120;
      d.innerHTML=`<img class="ppImg" src="${base}img/pose_3.webp" alt=""><h1 class="ppTit">Este juego descansa por hoy</h1><p class="ppMsg">Pero hay otros esperándote en Luna Plaza Park.</p><a class="ppBtn" href="${base}index.html" style="text-decoration:none">🌙 IR A LUNA PLAZA PARK</a>`;
      document.body.appendChild(d); } }).catch(()=>{});
    addEventListener('hashchange',()=>{ if(location.hash==='#validar') location.href=base+'caja.html'; else sucursal(); });
    return false;
  }
  // ---------- botón para regresar al portal ----------
  function botonCasa(pos){
    const b=document.createElement('button'); b.id='ppCasa'; b.setAttribute('aria-label','Regresar a Luna Plaza Park'); b.innerHTML='🏠';
    Object.assign(b.style,pos); document.body.appendChild(b);
    const m=document.createElement('div'); m.id='ppSalir'; m.innerHTML=`<div class="ppCaja"><div style="font-weight:900;font-size:20px">¿Regresar a Luna Plaza Park?</div>
      <div style="font-size:14px;margin:6px 0 12px">Si estás jugando, se pierde la partida actual.</div>
      <button id="ppSalirSi" style="background:#422913;color:#FCC10C">SÍ, SALIR</button><button id="ppSalirNo" style="background:#ddd">SEGUIR JUGANDO</button></div>`;
    document.body.appendChild(m);
    const ir=()=>{ const s=store.get('pp_suc'); location.href=base+'index.html'+(s?'#'+encodeURIComponent(s.replace(/ /g,'-')):''); };
    b.addEventListener('pointerdown',e=>{ e.preventDefault(); e.stopPropagation(); m.classList.add('on'); });
    m.querySelector('#ppSalirSi').onclick=ir; m.querySelector('#ppSalirNo').onclick=()=>m.classList.remove('on');
  }
  // ---------- marca: pantalla de bienvenida y slogan ----------
  function marca(){
    // slogan debajo del primer logo de la pantalla de inicio
    const l=document.querySelector('.logoBox, img.logo, .logo'); if(l && !document.querySelector('.ppSloganIni')){ const s=document.createElement('p'); s.className='ppSlogan ppSloganIni'; s.textContent='Hechas en serio, no en serie'; (l.closest('.logoBox')||l).after(s);
      if(!cfg.sinCupon && !cfg.esPortal){ const w=document.createElement('div'); w.innerHTML='<div class="lpp"><span class="lppLuna"></span><span>LUNA PLAZA <b>PARK</b></span></div>'; (l.closest('.logoBox')||l).before(w.firstChild); } }
    document.querySelectorAll('#fin, #entre').forEach(sc=>{ if(sc.querySelector('.ppMini')) return; const m=document.createElement('div'); m.className='ppMini'; m.innerHTML=`<img src="${base}img/logo.png" alt="Pizzas Plaza"><span>Hechas en serio, no en serie</span>`; sc.appendChild(m); });
    let visto=false; try{ visto=sessionStorage.getItem('pp_splash')==='1'; sessionStorage.setItem('pp_splash','1'); }catch(e){}
    if(visto) return;
    const d=document.createElement('div'); d.id='ppSplash';
    d.innerHTML=`<div class="ppMarca grande"><img src="${base}img/logo.png" alt="Pizzas Plaza"></div><div class="lpp grande"><span class="lppLuna"></span><span>LUNA PLAZA <b>PARK</b></span></div><img class="ppSplashP" src="${base}img/saludando.webp" alt=""><p class="ppSlogan grande">Hechas en serio,<br>no en serie</p>`;
    document.body.appendChild(d); const fuera=()=>{ d.classList.add('fuera'); setTimeout(()=>d.remove(),500); };
    d.addEventListener('pointerdown',fuera); setTimeout(fuera,1800);
  }
  function record(clave,valor,mayorEsMejor=true){ const k='pp_'+clave+'_record'; const r=store.get(k); const n=r===null?null:+r;
    if(valor!==undefined && (n===null || (mayorEsMejor?valor>n:valor<n))){ store.set(k,valor); return valor; } return n; }

  // ===== Marca en el escenario de cada juego =====
  const SLOGAN='HECHAS EN SERIO, NO EN SERIE';
  const LOGO=new Image(); LOGO.src=(document.currentScript&&document.currentScript.src)?new URL('img/logo.png',document.currentScript.src).href:'../img/logo.png';
  function conLogo(fn){ if(LOGO.complete&&LOGO.naturalWidth) fn(); else LOGO.addEventListener('load',()=>fn(),{once:true}); }
  function letra(g,t,mw,fz){ g.font=`900 ${fz}px "Bebas Neue",Impact,sans-serif`; const w=g.measureText(t).width; if(w>mw) g.font=`900 ${fz*mw/w}px "Bebas Neue",Impact,sans-serif`; }
  function slogan(g,x,y,mw,fz,color='#FCC10C',sombra){ g.save(); letra(g,SLOGAN,mw,fz); g.textAlign='center'; g.textBaseline='middle'; if(sombra){ g.shadowColor=sombra; g.shadowBlur=8; } g.fillStyle=color; g.fillText(SLOGAN,x,y); g.restore(); }
  // logo (con placa crema opcional) + slogan debajo
  function marcaAgua(g,x,y,w,o={}){ if(!(LOGO.complete&&LOGO.naturalWidth)) return; const a=o.alpha??.22, h=w*LOGO.height/LOGO.width, p=w*.05;
    g.save(); g.globalAlpha=a;
    if(o.placa){ g.fillStyle='#FFF8E7'; g.strokeStyle=o.borde||'#FCC10C'; g.lineWidth=3; g.beginPath(); (g.roundRect?g.roundRect(x-w/2-p,y-h/2-p,w+2*p,h+2*p,12):g.rect(x-w/2-p,y-h/2-p,w+2*p,h+2*p)); g.fill(); g.stroke(); }
    g.drawImage(LOGO,x-w/2,y-h/2,w,h);
    if(o.slogan!==false){ letra(g,SLOGAN,w*1.08,o.fz||Math.max(14,w*.11)); g.textAlign='center'; g.textBaseline='top'; g.fillStyle=o.color||'#FFF8E7'; g.fillText(SLOGAN,x,y+h/2+p+6); }
    g.restore(); }
  return {SLOGAN,LOGO,conLogo,slogan,marcaAgua,init,ganar,miCupon,partida,pintarPas,record,store,api,antesDeJugar,proteger,registrado,cambiarNumero,sucursal,DESCUENTO};
})();

// ===== Audio sintetizado compartido =====
const SND=(()=>{
  let AC=null, muted=PP.store.get('pp_mute')==='1';
  function on(){ if(!AC){ try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch(e){} } if(AC&&AC.state==='suspended') AC.resume(); }
  function t(f,d,tipo='square',vol=.07,desliz=0,cuando=0){ if(!AC||muted) return; const a=AC.currentTime+cuando,o=AC.createOscillator(),g=AC.createGain();
    o.type=tipo; o.frequency.setValueAtTime(f,a); if(desliz) o.frequency.exponentialRampToValueAtTime(Math.max(30,f+desliz),a+d);
    g.gain.setValueAtTime(vol,a); g.gain.exponentialRampToValueAtTime(.0001,a+d); o.connect(g).connect(AC.destination); o.start(a); o.stop(a+d+.02); }
  const seq=(arr,tipo='triangle',vol=.08,paso=.1)=>arr.forEach((f,i)=>t(f,paso*1.4,tipo,vol,0,i*paso));
  return { on, t, seq, get ctx(){return AC},
    get muted(){return muted}, toggle(){ muted=!muted; PP.store.set('pp_mute',muted?'1':'0'); on(); return muted; },
    ok:()=>seq([660,880],'square',.06,.07), bien:()=>seq([523,659,784,1046],'triangle',.08,.09),
    mal:()=>{t(220,.25,'sawtooth',.08,-120)}, click:()=>t(900,.04,'square',.04),
    gana:()=>seq([523,659,784,1046,784,1046,1318],'triangle',.09,.13), pierde:()=>seq([392,330,262,196],'sawtooth',.06,.18) };
})();
window.vib=window.vib||(ms=>{try{navigator.vibrate&&navigator.vibrate(ms)}catch(e){}});

// ===== Jingle de fondo en las pantallas iniciales (parque, avatar y portada de cada juego) =====
const JINGLE=(()=>{
  const base=(document.currentScript&&document.currentScript.src)||location.href;
  const VOL=.35; let au=null, quiere=false, desbloq=false, fade=null, btn=null;
  const visible=el=>{ if(!el||!el.getClientRects().length) return false; const cs=getComputedStyle(el); return cs.display!=='none'&&cs.visibility!=='hidden'&&parseFloat(cs.opacity)>.05; };
  // ¿Estamos en una pantalla inicial? Parque/avatar: siempre (data-jingle en <body>). Juegos: mientras se vea #inicio.
  const enInicio=()=>document.body&&(document.body.dataset.jingle==='1'||visible(document.getElementById('inicio')));
  function crear(){ if(au) return; au=new Audio(new URL('audio/jingle.mp3',base).href); au.loop=true; au.preload='auto'; au.volume=0; au.setAttribute('playsinline',''); }
  function rampa(v,ms,fin){ clearInterval(fade); const v0=au.volume,t0=performance.now();
    fade=setInterval(()=>{ const k=Math.min(1,(performance.now()-t0)/ms); au.volume=Math.max(0,Math.min(1,v0+(v-v0)*k)); if(k>=1){ clearInterval(fade); fin&&fin(); } },40); }
  let objetivo=0;
  function tick(){
    const mute=typeof SND!=='undefined'&&SND.muted, ini=enInicio();
    quiere=ini&&!mute&&!document.hidden&&desbloq;
    if(btn){ btn.style.display=ini?'':'none'; btn.textContent=mute?'🔇':'🎵'; }
    if(!desbloq) return; crear();
    if(quiere&&objetivo!==VOL){ objetivo=VOL; const p=au.paused?au.play():Promise.resolve(); p.then(()=>rampa(VOL,900)).catch(()=>{ objetivo=0; }); }
    else if(!quiere&&objetivo!==0){ objetivo=0; rampa(0,450,()=>{ if(objetivo===0) au.pause(); }); }
  }
  function desbloquear(){ if(desbloq) return; desbloq=true; crear(); tick(); }
  ['pointerdown','keydown','touchend'].forEach(ev=>addEventListener(ev,desbloquear,{capture:true,passive:true}));
  document.addEventListener('visibilitychange',tick);
  function botonPropio(){ // solo si la página no trae su propio botón de sonido
    if(document.getElementById('mute')) return;
    btn=document.createElement('button'); btn.id='ppJingleBtn'; btn.setAttribute('aria-label','Música');
    btn.style.cssText='position:fixed;left:10px;bottom:calc(10px + env(safe-area-inset-bottom));z-index:9999;width:42px;height:42px;border-radius:50%;border:3px solid #FCC10C;background:#C8102E;color:#fff;font-size:20px;line-height:1;cursor:pointer;box-shadow:0 3px 8px rgba(0,0,0,.3)';
    btn.onclick=e=>{ e.stopPropagation(); if(typeof SND!=='undefined') SND.toggle(); desbloquear(); tick(); };
    document.body.appendChild(btn); }
  function init(){ botonPropio(); setInterval(tick,300); tick(); }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else init();
  return { tick, get audio(){return au} };
})();
