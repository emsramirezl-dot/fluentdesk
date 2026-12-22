/* ============================================================
   FluentDesk — TALLER 3: FRASES (repetición espaciada)
   ============================================================ */
const Phrases = (()=>{

  const root = document.getElementById("phrasesRoot");
  const BOX_DAYS = [1, 2, 4, 9, 21, 45]; // días por caja (1..6)
  const DAY = 864e5, MIN = 6e4;

  function stOf(p){
    return S.phraseState[p.id] || {box:0, due:0, seen:0, streak:0};
  }
  function isDue(p){
    const st = stOf(p);
    return st.box>0 && st.due<=Date.now();
  }
  function isNew(p){ return !S.phraseState[p.id]; }
  function dueCount(){ return PHRASES.filter(isDue).length; }
  function newCount(){ return PHRASES.filter(isNew).length; }

  /* ---------- VISTA GENERAL ---------- */
  function render(){
    const decks = [...new Set(PHRASES.map(p=>p.deck))];
    const due = dueCount();
    root.innerHTML = `
      <div class="ph-session-head">
        <div class="ph-due ${due>0?"urgent":""}">
          <div class="ph-due-num">${due}</div>
          <div class="ph-due-lbl">frases por repasar ahora</div>
        </div>
        <button class="btn btn-primary btn-big" id="startReview">
          ▶ empezar repaso ${due>0?"("+due+")":"— aprender frases nuevas"}
        </button>
      </div>
      <div class="deck-grid">
        ${decks.map(d=>{
          const cards = PHRASES.filter(p=>p.deck===d);
          const learned = cards.filter(p=>stOf(p).box>=3).length;
          return `
          <div class="deck-card" data-deck="${d}">
            <div class="dk-name">${d}</div>
            <div class="dk-count">${cards.length} frases · ${learned} dominadas</div>
            <div class="dk-bar"><i style="width:${Math.round(learned/cards.length*100)}%"></i></div>
          </div>`;
        }).join("")}
      </div>
      <div class="fillblanks">
        <div class="fb-title">✎ Práctica de completar</div>
        <p class="fb-desc">Te muestro una frase con un hueco. Escribe la palabra que falta y gana +6 XP.</p>
        <button class="btn btn-teal" id="startFill">jugar</button>
      </div>`;
    root.querySelector("#startReview").onclick = startSession;
    root.querySelector("#startFill").onclick = startFillGame;
  }

  /* ---------- SESIÓN DE REPASO ---------- */
  function startSession(){
    const due = PHRASES.filter(isDue);
    const fresh = PHRASES.filter(isNew).slice(0, Math.max(0, 8-due.length));
    const queue = [...due, ...fresh].sort(()=>Math.random()-.5);
    if(queue.length===0){
      toast("¡Todo repasado! Vuelve más tarde o juega a completar frases.", "good");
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
        <div class="flash-card" id="flashCard">
          <div class="fc-face fc-front">
            <div class="fc-deck">${p.deck} · caja ${boxDots}</div>
            <div class="fc-en">${p.en}</div>
            <div class="fc-ctl">
              <button class="fc-audio" id="cardAudio">🔊 escuchar</button>
              <span class="fc-tap">toca la tarjeta para ver la traducción</span>
            </div>
          </div>
          <div class="fc-face fc-back">
            <div class="fc-deck">${p.deck}</div>
            <div class="fc-en">${p.en}</div>
            <div class="fc-es">${p.es}</div>
            ${p.hint?`<div class="fc-hint">🗣 ${p.hint}</div>`:""}
          </div>
        </div>
        <div class="grade-btns" id="gradeBtns">
          <button class="gr gr-again" data-g="again">otra vez</button>
          <button class="gr gr-hard" data-g="hard">difícil</button>
          <button class="gr gr-good" data-g="good">bien</button>
          <button class="gr gr-easy" data-g="easy">fácil</button>
        </div>`;
      const card = stage.querySelector("#flashCard");
      card.addEventListener("click", ()=>{
        if(flipped) return;
        flipped = true;
        card.classList.add("flipped");
        speak(p.en);
      });
      stage.querySelector("#cardAudio").onclick = e=>{ e.stopPropagation(); speak(p.en); };
      stage.querySelectorAll(".gr").forEach(b=>b.onclick = ()=>{
        if(!flipped){ card.classList.add("flipped"); flipped = true; }
        grade(p, b.dataset.g);
        i++; reviewed++;
        showCard();
      });
    }

    function grade(p, g){
      const st = stOf(p);
      st.seen++;
      let box = st.box;
      if(g==="again"){ st.box = 1; st.due = Date.now()+10*MIN; st.streak=0; }
      else if(g==="hard"){ st.box = Math.max(1, box); st.due = Date.now()+1*DAY; }
      else if(g==="good"){ st.box = Math.min(6, box+1); st.due = Date.now()+BOX_DAYS[Math.min(5,st.box-1)]*DAY; st.streak++; }
      else { st.box = Math.min(6, box+2); st.due = Date.now()+BOX_DAYS[Math.min(5,st.box-1)]*DAY; st.streak++; }
      if(st.box>=4 && st.streak>=3) S.phrasesMastered = PHRASES.filter(x=>stOf(x).box>=4 && stOf(x).streak>=3).length;
      S.phraseState[p.id] = st;
      save();
      if(g==="good"||g==="easy") addXP(2);
      if(S.phrasesMastered===PHRASES.length && st.seen===1){
        toast("¡TODAS las frases dominadas! Eres imparable 🏆", "good");
      }
    }

    function endSession(){
      addXP(Math.min(40, 8+reviewed*3), "¡Sesión de repaso completa!");
      root.querySelector(".flash-stage")?.remove();
      root.querySelector(".grade-btns")?.remove();
      const top = root.querySelector(".session-top");
      top.insertAdjacentHTML("afterend", `
        <div class="session-end">
          <div class="se-big">✓</div>
          <h3>Repaso terminado</h3>
          <p>${reviewed} frases repasadas · ${dueCount()} quedan pendientes</p>
          <div class="se-btns">
            <button class="btn btn-primary" id="seAgain">repasar más</button>
            <button class="btn btn-ghost" id="seHome">volver</button>
          </div>
        </div>`);
      root.querySelector("#seAgain").onclick = startSession;
      root.querySelector("#seHome").onclick = render;
    }
  }

  /* ---------- JUEGO DE COMPLETAR ---------- */
  function startFillGame(){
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
    root.querySelector("#quitFill").onclick = render;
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
      // elegir palabra "de contenido" para ocultar
      const words = p.en.replace(/[.?!]/g,"").split(" ");
      const candidates = words.filter(w=>w.length>2 && !/^(the|a|an|to|of|in|on|at|is|are|was|it|i)$/i.test(w));
      const target = candidates[Math.floor(Math.random()*candidates.length)] || words[0];
      const masked = p.en.replace(new RegExp(`\\b${target.replace(/[^a-zA-Z]/g,"")}\\b`), "____");
      const esHint = asked===0 ? `<div class="fg-es">${p.es}</div>` : `<button class="fg-hintbtn" id="fgHint">ver traducción</button>`;
      root.querySelector("#fillBar").style.width = (idx/TOTAL*100)+"%";
      root.querySelector("#fillCount").textContent = `${idx+1} / ${TOTAL}`;
      root.querySelector("#fillGame").innerHTML = `
        <div class="fg-card">
          <div class="fg-deck">${p.deck}</div>
          <div class="fg-en">${masked}</div>
          ${esHint}
          <div class="fg-input-row">
            <input id="fgInput" type="text" placeholder="escribe la palabra que falta…" autocomplete="off" spellcheck="false">
            <button class="btn btn-teal" id="fgCheck">comprobar</button>
            <button class="fc-audio" id="fgAudio">🔊</button>
          </div>
          <div class="fg-feedback" id="fgFeedback"></div>
        </div>`;
      root.querySelector("#fgAudio").onclick = ()=>speak(p.en, .85);
      root.querySelector("#fgHint") && (root.querySelector("#fgHint").onclick = ()=>{
        root.querySelector("#fgHint").outerHTML = `<div class="fg-es">${p.es}</div>`;
      });
      const input = root.querySelector("#fgInput");
      input.focus();
      const check = ()=>{
        const val = input.value.trim().toLowerCase();
        if(!val) return;
        asked++;
        const ok = normEq(val, target);
        const fb = root.querySelector("#fgFeedback");
        if(ok){
          score++;
          fb.innerHTML = `<span class="fb ok">¡exacto! «${target}» — +6 XP</span>`;
          addXP(6);
          speak(p.en);
        } else {
          fb.innerHTML = `<span class="fb ko">era «${target}» — ${p.en}</span>`;
        }
        input.disabled = true;
        root.querySelector("#fgCheck").disabled = true;
        setTimeout(()=>{ idx++; next(); }, ok?1500:2600);
      };
      root.querySelector("#fgCheck").onclick = check;
      input.addEventListener("keydown", e=>{ if(e.key==="Enter") check(); });
    }
    function normEq(a,b){
      const clean = s=>s.toLowerCase().replace(/[^a-z]/g,"");
      return clean(a)===clean(b);
    }
    next();
  }

  return {render, dueCount};
})();
