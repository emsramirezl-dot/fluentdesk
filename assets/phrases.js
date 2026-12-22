/* ============================================================
   FluentDesk — TALLER 3: FRASES (repetición espaciada)
   FD-08: mazos activos, revelar antes de calificar, dominio consistente
   ============================================================ */
const Phrases = (()=>{

  const root = document.getElementById("phrasesRoot");
  const BOX_DAYS = [1, 2, 4, 9, 21, 45]; // días por caja (1..6)
  const DAY = 864e5, MIN = 6e4;
  const NEW_PER_SESSION = 3;
  let fillTimer = null;

  function stOf(p){
    return S.phraseState[p.id] || {box:0, due:0, seen:0, streak:0};
  }
  function isDue(p){
    const st = stOf(p);
    return st.box>0 && st.due<=Date.now();
  }
  function isNew(p){ return !S.phraseState[p.id]; }
  function dueCount(){ return PHRASES.filter(isDue).length; }
  function isMastered(p){ const st = stOf(p); return st.box>=4 && st.streak>=3; }
  function masteredCount(){ return PHRASES.filter(isMastered).length; }
  function cancelTimers(){ clearTimeout(fillTimer); }

  /* ---------- VISTA GENERAL ---------- */
  function render(){
    cancelTimers();
    const decks = [...new Set(PHRASES.map(p=>p.deck))];
    const due = dueCount();
    const newCards = PHRASES.filter(isNew).length;
    root.innerHTML = `
      <div class="ph-session-head">
        <div class="ph-due ${due>0?"urgent":""}">
          <div class="ph-due-num">${due}</div>
          <div class="ph-due-lbl">frases vencidas por repasar</div>
        </div>
        <button class="btn btn-primary btn-big" id="startReview">
          ▶ ${due>0 ? "repasar "+due+" vencidas" : (newCards ? "aprender frases nuevas" : "repaso general")}
        </button>
      </div>
      <div class="deck-grid">
        ${decks.map(d=>{
          const cards = PHRASES.filter(p=>p.deck===d);
          const learned = cards.filter(isMastered).length;
          const dueDeck = cards.filter(isDue).length;
          return `
          <button class="deck-card" data-deck="${esc(d)}" title="practicar este mazo">
            <div class="dk-name">${esc(d)}</div>
            <div class="dk-count">${cards.length} frases · ${learned} dominadas${dueDeck?" · "+dueDeck+" vencidas":""}</div>
            <div class="dk-bar"><i style="width:${Math.round(learned/cards.length*100)}%"></i></div>
            <div class="dk-go">practicar mazo →</div>
          </button>`;
        }).join("")}
      </div>
      <div class="fillblanks">
        <div class="fb-title">✎ Práctica de completar</div>
        <p class="fb-desc">Te muestro una frase con un hueco. Escribe la palabra que falta y gana +6 XP.</p>
        <button class="btn btn-teal" id="startFill">jugar</button>
      </div>`;
    root.querySelector("#startReview").onclick = ()=>startSession(null);
    root.querySelector("#startFill").onclick = startFillGame;
    root.querySelectorAll(".deck-card").forEach(c=>{
      c.onclick = ()=>startSession(c.dataset.deck);
    });
  }

  /* ---------- SESIÓN DE REPASO (FD-08) ---------- */
  function startSession(deck){
    cancelTimers();
    const scope = deck ? PHRASES.filter(p=>p.deck===deck) : PHRASES;
    const due = scope.filter(isDue);
    const fresh = scope.filter(isNew).slice(0, NEW_PER_SESSION);
    // vencidas primero (FD-08), barajadas dentro de cada grupo
    const shuffle = a => [...a].sort(()=>Math.random()-.5);
    const queue = [...shuffle(due), ...shuffle(fresh)];
    if(queue.length===0){
      toast(deck
        ? `Nada vencido ni nuevo en «${deck}» — vuelve cuando venzan.`
        : "Nada vencido ahora mismo y ya viste todas las frases. Vuelve cuando venzan.", "good");
      return;
    }
    let i = 0, reviewed = 0, flipped = false;
    root.innerHTML = `
      <div class="session-top">
        <button class="btn btn-ghost" id="quitSession">← salir</button>
        <div class="session-progress"><i id="sessBar"></i></div>
        <div class="session-count" id="sessCount"></div>
      </div>
      <div class="flash-stage" id="flashStage"></div>`;
    root.querySelector("#quitSession").onclick = render;
    showCard();

    function showCard(){
      if(i>=queue.length){ endSession(); return; }
      flipped = false;
      const p = queue[i];
      root.querySelector("#sessBar").style.width = (i/queue.length*100)+"%";
      root.querySelector("#sessCount").textContent = `${i+1} / ${queue.length}`;
      const st = stOf(p);
      const boxDots = "●".repeat(Math.min(6,st.box)) + "○".repeat(Math.max(0,6-Math.min(6,st.box)));
      const stage = root.querySelector("#flashStage");
      stage.innerHTML = `
        <div class="flash-card" id="flashCard" role="button" tabindex="0" aria-label="Tarjeta de frase: toca para revelar la traducción">
          <div class="fc-face fc-front">
            <div class="fc-deck">${esc(p.deck)} · caja ${boxDots}</div>
            <div class="fc-en" lang="en">${esc(p.en)}</div>
            <div class="fc-ctl">
              <button class="fc-audio" id="cardAudio" aria-label="Escuchar la frase">🔊 escuchar</button>
              <span class="fc-tap">toca la tarjeta para ver la traducción</span>
            </div>
          </div>
          <div class="fc-face fc-back">
            <div class="fc-deck">${esc(p.deck)}</div>
            <div class="fc-en" lang="en">${esc(p.en)}</div>
            <div class="fc-es">${esc(p.es)}</div>
            ${p.hint?`<div class="fc-hint">🗣 ${esc(p.hint)}</div>`:""}
          </div>
        </div>
        <div class="grade-btns" id="gradeBtns">
          <button class="gr gr-again" data-g="again" disabled>otra vez</button>
          <button class="gr gr-hard" data-g="hard" disabled>difícil</button>
          <button class="gr gr-good" data-g="good" disabled>bien</button>
          <button class="gr gr-easy" data-g="easy" disabled>fácil</button>
        </div>`;
      const card = stage.querySelector("#flashCard");
      const reveal = ()=>{
        if(flipped) return;
        flipped = true;
        card.classList.add("flipped");
        speak(p.en);
        stage.querySelectorAll(".gr").forEach(b=>b.disabled=false); // FD-08: calificar solo tras revelar
      };
      card.addEventListener("click", reveal);
      card.addEventListener("keydown", e=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); reveal(); } });
      stage.querySelector("#cardAudio").onclick = e=>{ e.stopPropagation(); speak(p.en); };
      stage.querySelectorAll(".gr").forEach(b=>b.onclick = ()=>{
        if(!flipped) return;
        grade(p, b.dataset.g);
        i++; reviewed++;
        showCard();
      });
    }

    function grade(p, g){
      const st = stOf(p);
      st.seen++;
      const box = st.box;
      if(g==="again"){ st.box = 1; st.due = Date.now()+10*MIN; st.streak=0; }
      else if(g==="hard"){ st.box = Math.max(1, box); st.due = Date.now()+1*DAY; }
      else if(g==="good"){ st.box = Math.min(6, box+1); st.due = Date.now()+BOX_DAYS[Math.min(5,st.box-1)]*DAY; st.streak++; }
      else { st.box = Math.min(6, box+2); st.due = Date.now()+BOX_DAYS[Math.min(5,st.box-1)]*DAY; st.streak++; }
      S.phraseState[p.id] = st;
      save();
      if(g==="good"||g==="easy") addXP(2);
      if(masteredCount()===PHRASES.length && st.seen===1){
        toast("¡TODAS las frases dominadas! Eres imparable 🏆", "good");
      }
    }

    function endSession(){
      addXP(Math.min(40, 8+reviewed*3), "¡Sesión de repaso completa!");
      const stage = root.querySelector(".flash-stage");
      const gb = root.querySelector(".grade-btns");
      if(stage) stage.remove();
      if(gb) gb.remove();
      root.querySelector(".session-top").insertAdjacentHTML("afterend", `
        <div class="session-end">
          <div class="se-big">✓</div>
          <h3>Repaso terminado</h3>
          <p>${reviewed} frases repasadas · ${dueCount()} quedan vencidas · dominadas en total: ${masteredCount()}/${PHRASES.length}</p>
          <div class="se-btns">
            <button class="btn btn-primary" id="seAgain">repasar más</button>
            <button class="btn btn-ghost" id="seHome">volver</button>
          </div>
        </div>`);
      root.querySelector("#seAgain").onclick = ()=>startSession(deck);
      root.querySelector("#seHome").onclick = render;
    }
  }

  /* ---------- JUEGO DE COMPLETAR (FD-08: tokens, no regex destructiva) ---------- */
  function startFillGame(){
    cancelTimers();
    let score = 0, asked = 0;
    const TOTAL = 8;
    const pool = [...PHRASES].sort(()=>Math.random()-.5).slice(0, TOTAL);
    root.innerHTML = `
      <div class="session-top">
        <button class="btn btn-ghost" id="quitFill">← salir</button>
        <div class="session-progress"><i id="fillBar"></i></div>
        <div class="session-count" id="fillCount"></div>
      </div>
      <div class="fill-game" id="fillGame"></div>`;
    root.querySelector("#quitFill").onclick = ()=>{ cancelTimers(); render(); };
    let idx = 0;

    function next(){
      if(idx>=TOTAL){
        addXP(10+score*4, `Completar frases: ${score}/${TOTAL}`);
        root.querySelector("#fillGame").innerHTML = `
          <div class="session-end">
            <div class="se-big">${score}/${TOTAL}</div>
            <h3>frases completadas</h3>
            <div class="se-btns">
              <button class="btn btn-primary" id="fillAgain">otra ronda</button>
              <button class="btn btn-ghost" id="fillHome">volver</button>
            </div>
          </div>`;
        root.querySelector("#fillAgain").onclick = startFillGame;
        root.querySelector("#fillHome").onclick = render;
        return;
      }
      const p = pool[idx];
      const words = p.en.replace(/[.?!]/g,"").split(" ");
      const candidates = words.filter(w=>w.length>2 && !/^(the|a|an|to|of|in|on|at|is|are|was|it|i)$/i.test(w));
      const target = candidates[Math.floor(Math.random()*candidates.length)] || words[0];
      const masked = p.en.replace(target, "＿＿＿");  // reemplazo literal: respeta apóstrofos
      const bar = root.querySelector("#fillBar");
      const count = root.querySelector("#fillCount");
      const game = root.querySelector("#fillGame");
      if(!bar || !count || !game) return;   // la vista ya no existe (FD-08)
      bar.style.width = (idx/TOTAL*100)+"%";
      count.textContent = `${idx+1} / ${TOTAL}`;
      game.innerHTML = `
        <div class="fg-card">
          <div class="fg-deck">${esc(p.deck)}</div>
          <div class="fg-en" lang="en">${esc(masked)}</div>
          ${asked===0 ? `<div class="fg-es">${esc(p.es)}</div>` : `<button class="fg-hintbtn" id="fgHint">ver traducción</button>`}
          <div class="fg-input-row">
            <input id="fgInput" type="text" placeholder="escribe la palabra que falta…" autocomplete="off" spellcheck="false" aria-label="Palabra que falta">
            <button class="btn btn-teal" id="fgCheck">comprobar</button>
            <button class="fc-audio" id="fgAudio" aria-label="Escuchar frase">🔊</button>
          </div>
          <div class="fg-feedback" id="fgFeedback" aria-live="polite"></div>
        </div>`;
      const audioBtn = root.querySelector("#fgAudio");
      if(audioBtn) audioBtn.onclick = ()=>speak(p.en, .85);
      const hintBtn = root.querySelector("#fgHint");
      if(hintBtn) hintBtn.onclick = ()=>{ hintBtn.outerHTML = `<div class="fg-es">${esc(p.es)}</div>`; };
      const input = root.querySelector("#fgInput");
      if(input) input.focus();
      const check = ()=>{
        const fbEl = root.querySelector("#fgFeedback");
        const checkBtn = root.querySelector("#fgCheck");
        if(!fbEl || !input || input.disabled) return;   // sin doble envío
        const val = input.value.trim().toLowerCase();
        if(!val) return;
        asked++;
        const normEq = (a,b)=>{
          const clean = s=>s.toLowerCase().replace(/[^a-z]/g,"");
          return clean(a)===clean(b);
        };
        const ok = normEq(val, target);
        if(ok){
          score++;
          fbEl.innerHTML = `<span class="fb ok">¡exacto! «${esc(target)}» — +6 XP</span>`;
          addXP(6);
          speak(p.en);
        } else {
          fbEl.innerHTML = `<span class="fb ko">era «${esc(target)}» — ${esc(p.en)}</span>`;
        }
        input.disabled = true;
        if(checkBtn) checkBtn.disabled = true;
        cancelTimers();
        fillTimer = setTimeout(()=>{
          const g = root.querySelector("#fillGame");
          if(g){ idx++; next(); }
        }, ok?1500:2600);
      };
      const checkBtn = root.querySelector("#fgCheck");
      if(checkBtn) checkBtn.onclick = check;
      if(input) input.addEventListener("keydown", e=>{ if(e.key==="Enter") check(); });
    }
    next();
  }

  return {render, dueCount, cancelTimers};
})();
