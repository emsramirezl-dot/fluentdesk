/* ============================================================
   FluentDesk — TALLER 2: LABORATORIO DE VOZ
   ============================================================ */
const Pron = (()=>{

  const root = document.getElementById("pronRoot");
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null, recActive = false, recTarget = null, recBtn = null;
  let activeDrill = null;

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
  function verdict(score){
    if(score>=85) return {label:"¡excelente!", cls:"v-great"};
    if(score>=65) return {label:"muy bien", cls:"v-good"};
    if(score>=40) return {label:"casi — otro intento", cls:"v-mid"};
    return {label:"inténtalo de nuevo", cls:"v-low"};
  }

  /* ---------- VISTA GENERAL ---------- */
  function render(){
    activeDrill = null;
    const avg = S.pronScores.length
      ? Math.round(S.pronScores.slice(-10).reduce((a,b)=>a+b.score,0)/Math.min(S.pronScores.length,10)) : null;
    root.innerHTML = `
      ${!SR ? `<div class="pron-warn">⚠ Tu navegador no soporta reconocimiento de voz (prueba Chrome o Edge). Puedes usar el <b>modo escucha</b>: oye el modelo, repítelo y evalúate tú mismo.</div>` : ""}
      <div class="pron-summary">
        <div><b>${S.pronScores.length}</b><span>intentos</span></div>
        <div><b>${avg!==null?avg+"%":"—"}</b><span>precisión</span></div>
        <div><b>${S.pronDrillsDone.length}/${PRON_DRILLS.length}</b><span>drills</span></div>
      </div>
      <div class="drill-grid">
        ${PRON_DRILLS.map(d=>{
          const done = S.pronDrillsDone.includes(d.id);
          return `
          <button class="drill-card" data-drill="${d.id}">
            <div class="dc-pair">${d.title}</div>
            <div class="dc-ipa">${d.ipa}</div>
            <div class="dc-why">${d.why}</div>
            <div class="dc-foot">${done?"✓ practicado":"practicar"}</div>
          </button>`;
        }).join("")}
      </div>
      <button class="challenge-banner" id="openChallenge">
        <span class="cb-star">✦</span>
        <span class="cb-body">
          <b>Reto relámpago</b>
          <em>20 palabras traicioneras — ¿cuántas puedes encadenar bien?</em>
        </span>
        <span class="cb-arrow">→</span>
      </button>`;

    root.querySelectorAll("[data-drill]").forEach(b=>b.onclick=()=>openDrill(b.dataset.drill));
    root.querySelector("#openChallenge").onclick = openChallenge;
  }

  /* ---------- SEISÓN DE DRILL ---------- */
  function openDrill(id){
    activeDrill = PRON_DRILLS.find(d=>d.id===id);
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
          <div class="word-drill" data-word="${w.w}">
            <div class="wd-info">
              <b>${w.w}</b><span>${w.es}</span>
            </div>
            <div class="wd-actions">
              <button class="wd-btn" data-act="say">🔊 1×</button>
              <button class="wd-btn" data-act="slow">🐢 0.6×</button>
              <button class="wd-btn wd-mic ${SR?"":"off"}" data-act="mic">🎙 di la palabra</button>
            </div>
            <div class="wd-result"></div>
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
          listen(word, wd.querySelector(".wd-mic"), wd.querySelector(".wd-result"));
        }
      };
    });
  }

  /* ---------- RECONOCIMIENTO ---------- */
  function listen(target, btn, out, onScore){
    if(recActive){ rec && rec.stop(); return; }
    rec = new SR();
    rec.lang = "en-US"; rec.interimResults = false; rec.maxAlternatives = 3;
    recActive = true; recTarget = target; recBtn = btn;
    btn.classList.add("listening");
    btn.innerHTML = "● grabando… (toca para cancelar)";
    out.innerHTML = `<span class="wd-listening">te escucho…</span>`;

    rec.onresult = ev=>{
      const alts = [...ev.results[0]];
      const best = alts.reduce((acc,alt)=>{
        const s = similarity(target, alt.transcript);
        return s > acc.s ? {s, t:alt.transcript} : acc;
      }, {s:0,t:""});
      scoreAttempt(target, best.s, best.t, out, onScore);
    };
    rec.onerror = ev=>{
      out.innerHTML = `<span class="fb ko">mic error (${ev.error}) — revisa permisos</span>`;
    };
    rec.onend = ()=>{
      recActive = false;
      btn.classList.remove("listening");
      btn.innerHTML = "🎙 di la palabra";
    };
    try{ rec.start(); }catch(e){ recActive=false; btn.classList.remove("listening"); }
  }

  function scoreAttempt(target, score, heard, out, onScore){
    const v = verdict(score);
    out.innerHTML = `
      <span class="wd-score ${v.cls}">${score}% ${v.label}</span>
      <span class="wd-heard">oí: «${heard||"—"}» · objetivo: «${target}»</span>`;
    S.pronScores.push({word:target, score, ts:Date.now()});
    if(S.pronScores.length % 5 === 0 && score>=65) addXP(10);
    if(score>=85) addXP(3);
    save();
    if(score>=65 && activeDrill && !S.pronDrillsDone.includes(activeDrill.id)){
      const session = root.querySelector(".ds-words");
      if(session && session.dataset.practiced!=="1"){
        session.dataset.practiced = "1";
        S.pronDrillsDone.push(activeDrill.id); save();
      }
    }
    if(score>=85) speak(target, 1);
    if(onScore) onScore(score);
  }

  function selfAssess(wd, word){
    const out = wd.querySelector(".wd-result");
    out.innerHTML = `
      <span class="wd-self">¿cómo te sonó?</span>
      <button class="wd-btn" data-sa="ok">bien (+)</button>
      <button class="wd-btn" data-sa="no">otro intento</button>`;
    out.querySelectorAll("[data-sa]").forEach(b=>b.onclick=()=>{
      if(b.dataset.sa==="ok"){
        S.pronScores.push({word, score:85, ts:Date.now()}); save(); addXP(3);
        out.innerHTML = `<span class="wd-score v-great">registrado ✓</span>`;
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
        <div class="ch-word" id="chWord">—</div>
        <div class="ch-phon" id="chPhon"></div>
        <div class="ch-actions">
          <button class="btn btn-teal" id="chHear">🔊 oír</button>
          <button class="btn btn-primary" id="chMic">🎙 tu turno</button>
          <button class="btn btn-ghost" id="chSkip">saltar →</button>
        </div>
        <div class="ch-result" id="chResult"></div>
      </div>`;
    root.querySelector("#chBack").onclick = render;

    function show(){
      if(idx>=pool.length){
        finish(); return;
      }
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
          const out = root.querySelector("#chResult");
          out.innerHTML = `<span class="fb ko">sin micrófono disponible — usa el modo escucha</span>`;
          speak(w,.6); return;
        }
        listen(w, root.querySelector("#chMic"), root.querySelector("#chResult"), (score)=>{
          if(score>=65){ streak++; best=Math.max(best,streak); }
          else streak=0;
          const st = root.querySelector("#chStreak"), bb = root.querySelector("#chBest");
          if(st) st.textContent = streak;
          if(bb) bb.textContent = best;
          if(score>=65){ setTimeout(()=>{ idx++; show(); }, 1500); }
        });
      };
      root.querySelector("#chSkip").onclick = ()=>{ idx++; streak=0; root.querySelector("#chStreak").textContent=0; show(); };
    }
    function finish(){
      addXP(Math.min(30, 5+best*2), `Reto terminado — racha máxima: ${best}`);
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

  return {render};
})();
