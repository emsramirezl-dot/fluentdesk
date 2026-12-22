/* ============================================================
   FluentDesk — TALLER 2: LABORATORIO DE VOZ
   FD-07: coincidencia de transcripción (no "precisión fonética")
   ============================================================ */
const Pron = (()=>{

  const root = document.getElementById("pronRoot");
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null, recActive = false;
  let activeDrill = null;
  let sessionHits = 0;          // reconocidas en la sesión actual

  /* ---------- UTILIDADES ---------- */
  function norm(s){
    return (s||"").toLowerCase().replace(/[^a-z' ]/g,"").replace(/\s+/g," ").trim();
  }
  function similarity(a,b){
    a = norm(a); b = norm(b);
    if(!a || !b) return 0;
    const m = a.length, n = b.length;
    const d = Array.from({length:m+1},(_,i)=>[i,...Array(n).fill(0)]);
    for(let j=0;j<=n;j++) d[0][j]=j;
    for(let i=1;i<=m;i++) for(let j=1;j<=n;j++){
      d[i][j] = Math.min(d[i-1][j]+1, d[i][j-1]+1, d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));
    }
    return Math.max(0, Math.round((1 - d[m][n]/Math.max(m,n)) * 100));
  }

  /* ---------- VISTA GENERAL ---------- */
  function render(){
    activeDrill = null;
    const auto = S.pronScores.filter(r=>!r.self);
    const recent = auto.slice(-10);
    const recRate = recent.length ? Math.round(recent.filter(r=>r.ok).length/recent.length*100) : null;
    const selfCount = S.pronSelf.length;
    root.innerHTML = `
      ${!SR ? `<div class="pron-warn">⚠ Tu navegador no soporta reconocimiento de voz (prueba Chrome o Edge; en Firefox no está disponible). Puedes usar el <b>modo escucha</b>: oye el modelo, repítelo y evalúate tú mismo.</div>` : ""}
      ${SR ? `<div class="pron-privacy">ℹ El reconocimiento de voz lo procesa el servicio de tu navegador (puede enviar el audio a la nube). Nada se guarda fuera de tu equipo: aquí solo queda la palabra y si fue reconocida.</div>` : ""}
      <div class="pron-summary">
        <div><b>${auto.length}</b><span>intentos con micrófono</span></div>
        <div><b>${recRate!==null?recRate+"%":"—"}</b><span>reconocidas (últimos 10)</span></div>
        <div><b>${S.pronDrillsDone.length}/${PRON_DRILLS.length}</b><span>drills</span></div>
        <div><b>${selfCount}</b><span>autoevaluaciones</span></div>
      </div>
      <div class="drill-grid">
        ${PRON_DRILLS.map(d=>{
          const done = S.pronDrillsDone.includes(d.id);
          return `
          <button class="drill-card" data-drill="${d.id}">
            <div class="dc-pair">${d.title}</div>
            <div class="dc-ipa">${d.ipa}</div>
            <div class="dc-why">${d.why}</div>
            <div class="dc-foot">${done?"✓ practicado (3 reconocidas)":"practicar"}</div>
          </button>`;
        }).join("")}
      </div>
      <button class="challenge-banner" id="openChallenge">
        <span class="cb-star">✦</span>
        <span class="cb-body">
          <b>Reto relámpago</b>
          <em>20 palabras traicioneras — ¿cuántas puedes encadenar reconocidas?</em>
        </span>
        <span class="cb-arrow">→</span>
      </button>`;

    root.querySelectorAll("[data-drill]").forEach(b=>b.onclick=()=>{
      sessionHits = 0;
      openDrill(b.dataset.drill);
    });
    root.querySelector("#openChallenge").onclick = openChallenge;
  }

  /* ---------- SESIÓN DE DRILL ---------- */
  function openDrill(id){
    activeDrill = PRON_DRILLS.find(d=>d.id===id);
    sessionHits = 0;
    root.innerHTML = `
      <button class="btn btn-ghost" id="drillBack">← todos los drills</button>
      <div class="drill-session">
        <div class="ds-head">
          <h3 class="ds-title">${activeDrill.title}</h3>
          <div class="ds-ipa">${activeDrill.ipa}</div>
        </div>
        <div class="ds-why">${activeDrill.why}</div>
        <div class="ds-tip">💡 ${activeDrill.tip}</div>
        <div class="ds-words">
          ${activeDrill.words.map(w=> w.w==="—" ? "" : `
          <div class="word-drill" data-word="${esc(w.w)}">
            <div class="wd-info">
              <b lang="en">${esc(w.w)}</b><span>${esc(w.es)}</span>
            </div>
            <div class="wd-actions">
              <button class="wd-btn" data-act="say">🔊 1×</button>
              <button class="wd-btn" data-act="slow">🐢 0.6×</button>
              <button class="wd-btn wd-mic ${SR?"":"off"}" data-act="mic">🎙 di la palabra</button>
            </div>
            <div class="wd-result" aria-live="polite"></div>
          </div>`).join("")}
        </div>
      </div>`;
    root.querySelector("#drillBack").onclick = render;

    root.querySelectorAll(".wd-btn").forEach(btn=>{
      btn.onclick = ()=>{
        const wd = btn.closest(".word-drill");
        const word = wd.dataset.word;
        if(btn.dataset.act==="say") speak(word, 1);
        if(btn.dataset.act==="slow") speak(word, .6);
        if(btn.dataset.act==="mic"){
          if(!SR){ selfAssess(wd, word); return; }
          listen(word, btn, wd.querySelector(".wd-result"));
        }
      };
    });
  }

  /* ---------- RECONOCIMIENTO ---------- */
  function resetMicBtn(btn){
    if(!btn) return;
    recActive = false;
    btn.classList.remove("listening");
    btn.innerHTML = "🎙 di la palabra";
  }
  function listen(target, btn, out, onResult){
    if(recActive){ cancel(); return; }
    rec = new SR();
    rec.lang = "en-US"; rec.interimResults = false; rec.maxAlternatives = 3;
    recActive = true;
    btn.classList.add("listening");
    btn.innerHTML = "● grabando… (toca para cancelar)";
    out.innerHTML = `<span class="wd-listening">te escucho…</span>`;

    rec.onresult = ev=>{
      const alts = [...ev.results[0]];
      const best = alts.reduce((acc,alt)=>{
        const s = similarity(target, alt.transcript);
        return s > acc.s ? {s, t:alt.transcript} : acc;
      }, {s:0,t:""});
      recognizeAttempt(target, best.s, best.t, out, onResult);
    };
    rec.onerror = ev=>{
      resetMicBtn(btn);
      const msgs = {
        "not-allowed":"permiso de micrófono denegado — habilítalo en el candado de la barra de direcciones",
        "service-not-allowed":"el servicio de reconocimiento fue bloqueado — revisa permisos",
        "no-speech":"no oí nada — acércate al micrófono e inténtalo otra vez",
        "audio-capture":"no encuentro micrófono — revisa la conexión",
        "network":"error de red del reconocedor — inténtalo de nuevo"
      };
      out.innerHTML = `<span class="fb ko">${msgs[ev.error]||("error: "+ev.error)}</span>`;
    };
    rec.onend = ()=> resetMicBtn(btn);
    try{ rec.start(); }
    catch(e){ resetMicBtn(btn); }
  }
  function cancel(){
    if(rec && recActive){
      try{ rec.abort(); }catch(e){}
      recActive = false;
    }
  }

  /* ---------- INTENTO: reconocido / no reconocido ---------- */
  function recognizeAttempt(target, score, heard, out, onResult){
    const heardNorm = norm(heard);
    const targetNorm = norm(target);
    const ok = heardNorm===targetNorm;
    const near = !ok && score>=85;
    if(ok){
      out.innerHTML = `<span class="wd-score v-great">✓ reconocido</span><span class="wd-heard">el reconocedor entendió «${esc(heard)}»</span>`;
      S.pronScores.push({word:target, ok:true, self:false, score:100, ts:Date.now()});
    } else if(near){
      out.innerHTML = `<span class="wd-score v-good">≈ casi</span><span class="wd-heard">oí «${esc(heard)}» · objetivo «${esc(target)}» — dilo otra vez más claro</span>`;
      S.pronScores.push({word:target, ok:false, self:false, score, ts:Date.now()});
    } else {
      out.innerHTML = `<span class="wd-score v-low">✗ no reconocido</span><span class="wd-heard">oí «${esc(heard)||"—"}» · objetivo «${esc(target)}». Escucha el modelo 🐢 y repite.</span>`;
      S.pronScores.push({word:target, ok:false, self:false, score, ts:Date.now()});
      speak(target, .6);
    }
    save();
    if(ok){
      addXP(3);
      speak(target, 1);
      sessionHits++;
      // FD-07: el drill cuenta como practicado con 3 reconocidas
      if(activeDrill && sessionHits>=3 && !S.pronDrillsDone.includes(activeDrill.id)){
        S.pronDrillsDone.push(activeDrill.id); save();
        toast("Drill completado: 3 palabras reconocidas", "good");
      }
    }
    if(onResult) onResult(ok);
  }

  function selfAssess(wd, word){
    const out = wd.querySelector(".wd-result");
    out.innerHTML = `
      <span class="wd-self">modo escucha — ¿cómo te sonó?</span>
      <button class="wd-btn" data-sa="ok">lo dije bien</button>
      <button class="wd-btn" data-sa="no">otro intento</button>`;
    out.querySelectorAll("[data-sa]").forEach(b=>b.onclick=()=>{
      if(b.dataset.sa==="ok"){
        S.pronSelf.push({word, ok:true, ts:Date.now()}); save();
        out.innerHTML = `<span class="wd-score v-great">autoevaluado ✓ (no afecta la métrica de micrófono)</span>`;
      } else {
        out.innerHTML = `<span class="fb ko">escucha el modelo otra vez y repítelo</span>`;
        speak(word, .6);
      }
    });
  }

  /* ---------- RETO RELÁMPAGO ---------- */
  function openChallenge(){
    activeDrill = null;
    let streak = 0, best = 0;
    const pool = [...PRON_CHALLENGE].sort(()=>Math.random()-.5);
    let idx = 0;
    root.innerHTML = `
      <button class="btn btn-ghost" id="chBack">← volver al laboratorio</button>
      <div class="challenge-box">
        <div class="ch-stats">
          <div><b id="chStreak">0</b><span>racha</span></div>
          <div><b id="chBest">0</b><span>récord de hoy</span></div>
          <div><b id="chLeft">${pool.length}</b><span>restantes</span></div>
        </div>
        <div class="ch-word" id="chWord" lang="en">—</div>
        <div class="ch-phon" id="chPhon"></div>
        <div class="ch-actions">
          <button class="btn btn-teal" id="chHear">🔊 oír</button>
          <button class="btn btn-primary" id="chMic">🎙 tu turno</button>
          <button class="btn btn-ghost" id="chSkip">saltar →</button>
        </div>
        <div class="ch-result" id="chResult" aria-live="polite"></div>
      </div>`;
    root.querySelector("#chBack").onclick = ()=>{ cancel(); render(); };

    function show(){
      if(idx>=pool.length){ finish(); return; }
      const w = pool[idx];
      const r = root.querySelector("#chWord");
      r.textContent = w;
      r.style.animation="none"; void r.offsetWidth; r.style.animation="";
      root.querySelector("#chPhon").textContent = PRON_NOTES[w] ? "⚠ trampa: "+PRON_NOTES[w] : "";
      root.querySelector("#chLeft").textContent = pool.length-idx;
      root.querySelector("#chResult").innerHTML = "";
      root.querySelector("#chHear").onclick = ()=>speak(w, 1);
      root.querySelector("#chMic").onclick = ()=>{
        if(!SR){
          root.querySelector("#chResult").innerHTML = `<span class="fb ko">sin reconocimiento de voz en este navegador — usa el modo escucha en los drills</span>`;
          speak(w,.6); return;
        }
        listen(w, root.querySelector("#chMic"), root.querySelector("#chResult"), (ok)=>{
          if(ok){ streak++; best=Math.max(best,streak); }
          else streak=0;
          const st = root.querySelector("#chStreak"), bb = root.querySelector("#chBest");
          if(st) st.textContent = streak;
          if(bb) bb.textContent = best;
          if(ok){ setTimeout(()=>{ idx++; show(); }, 1500); }
        });
      };
      root.querySelector("#chSkip").onclick = ()=>{ idx++; streak=0; const st=root.querySelector("#chStreak"); if(st) st.textContent=0; show(); };
    }
    function finish(){
      addXP(Math.min(30, 5+best*2), `Reto terminado — mejor racha reconocida: ${best}`);
      root.querySelector(".challenge-box").innerHTML = `
        <div class="ch-done">
          <div class="ch-done-num">${best}</div>
          <p>mejor racha del reto</p>
          <button class="btn btn-primary" id="chAgain">otra ronda</button>
        </div>`;
      root.querySelector("#chAgain").onclick = openChallenge;
    }
    show();
  }

  return {render, cancel};
})();
