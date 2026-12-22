/* ============================================================
   FluentDesk — TALLER 1: LECTURA
   ============================================================ */
const Reading = (()=>{

  const listEl = document.getElementById("readingList");
  const readerEl = document.getElementById("readingReader");
  let current = null;
  let karaokeOn = false;
  let wordQueue = [];
  let rate = .95;

  /* ---------- LISTA ---------- */
  function renderList(){
    readerEl.hidden = true;
    listEl.hidden = false;
    listEl.innerHTML = READINGS.map(st => {
      const done = S.readingsDone.includes(st.id);
      const score = S.quizScores[st.id];
      return `
      <button class="story-card" data-read="${st.id}">
        <div class="sc-level l-${st.level}">${st.level}</div>
        <div>
          <div class="sc-title">${st.title}</div>
          <div class="sc-sub">${st.esTitle} · nivel ${st.level}</div>
        </div>
        <div class="sc-meta">
          ${done ? `<span class="sc-done">✓ COMPLETADO${score?` · ${score.correct}/${score.total}`:""}</span>` : ""}
          <span>${st.minutes} min · ${wordCount(st)} palabras</span>
        </div>
      </button>`;
    }).join("");
  }

  function wordCount(st){
    return st.paragraphs.join(" ").split(/\s+/).length;
  }

  listEl.addEventListener("click", e=>{
    const card = e.target.closest("[data-read]");
    if(card) openReader(card.dataset.read);
  });

  /* ---------- READER ---------- */
  function openReader(id){
    current = READINGS.find(r=>r.id===id);
    stopKaraoke();
    listEl.hidden = true;
    readerEl.hidden = false;
    const lv = current.level;
    readerEl.innerHTML = `
      <button class="btn btn-ghost" id="backToList">← volver a los relatos</button>
      <header class="reader-head">
        <div class="rh-meta">
          <span class="rh-level l-${lv}">${lv}</span>
          <span class="rh-time">${current.minutes} min · ${wordCount(current)} palabras</span>
        </div>
        <h3 class="rh-title">${current.title}</h3>
        <div class="rh-estitle">${current.esTitle}</div>
      </header>
      <div class="reader-controls">
        <button class="btn btn-teal" id="btnKaraoke">▶ lectura guiada</button>
        <button class="btn btn-ghost" id="btnStop">■ detener</button>
        <div class="speed-ctl">
          <label for="rateRange">velocidad</label>
          <input type="range" id="rateRange" min="0.6" max="1.3" step="0.05" value="0.95">
          <span id="rateVal">0.95×</span>
        </div>
        <div class="ctl-hint">toca cualquier palabra → traducción + audio</div>
      </div>
      <article class="reader-body" id="readerBody"></article>
      <aside class="glossary" id="glossary">
        <div class="gl-title">Tu glosario de esta sesión</div>
        <div class="gl-empty">Las palabras que toques aparecerán aquí.</div>
      </aside>
      <section class="quiz" id="quizBox">
        <div class="quiz-title">✎ Comprensión — gana +5 XP por acierto</div>
        <div id="quizBody"></div>
      </section>`;

    // párrafos con palabras clickeables
    const body = readerEl.querySelector("#readerBody");
    current.paragraphs.forEach((p,i)=>{
      const el = document.createElement(i===0 ? "p" : "p");
      el.className = "rp" + (i===0?" first":"");
      el.innerHTML = p.split(/\s+/).map(w=>{
        return `<span class="rword" data-w="${w.replace(/"/g,'&quot;')}">${w}</span>`;
      }).join(" ");
      body.appendChild(el);
    });

    renderQuiz();
    bindControls();

    document.querySelector(".view").scrollIntoView();
    window.scrollTo({top:0});
  }

  /* ---------- CONTROLES ---------- */
  function bindControls(){
    readerEl.querySelector("#backToList").onclick = ()=>{ stopKaraoke(); renderList(); };
    readerEl.querySelector("#btnKaraoke").onclick = startKaraoke;
    readerEl.querySelector("#btnStop").onclick = stopKaraoke;
    const rng = readerEl.querySelector("#rateRange");
    rng.oninput = ()=>{ rate = parseFloat(rng.value); readerEl.querySelector("#rateVal").textContent = rate.toFixed(2)+"×"; };
  }

  readerEl.addEventListener("click", e=>{
    const w = e.target.closest(".rword");
    if(w && !karaokeOn){ openWordPop(w.dataset.w, w); }
  });

  /* ---------- KARAOKE ---------- */
  function startKaraoke(){
    stopKaraoke();
    karaokeOn = true;
    wordQueue = [...readerEl.querySelectorAll(".rword")];
    wordQueue.forEach(w=>w.classList.remove("sung","now"));
    speakNext(0);
    addXP(3);
  }
  function speakNext(i){
    if(!karaokeOn || i>=wordQueue.length){ stopKaraoke(); if(current && !S.readingsDone.includes(current.id)) finishReading(); return; }
    wordQueue.forEach(w=>w.classList.remove("now"));
    const w = wordQueue[i];
    w.classList.add("now");
    const clean = w.dataset.w.replace(/[^a-zA-Z'’-]/g,"");
    let advanced = false;
    const advance = ()=>{
      if(advanced || !karaokeOn) return;
      advanced = true;
      clearTimeout(guard);
      w.classList.remove("now"); w.classList.add("sung");
      speakNext(i+1);
    };
    // salvaguarda: si el motor de voz no dispara onend, avanza igual
    const guard = setTimeout(advance, Math.min(4000, 900 + clean.length * 120 / rate));
    speak(clean, rate, advance);
    w.scrollIntoView({block:"center", behavior:"smooth"});
  }
  function stopKaraoke(){
    karaokeOn = false;
    stopSpeak();
    if(readerEl) readerEl.querySelectorAll(".rword.now").forEach(w=>w.classList.remove("now"));
  }
  function finishReading(){    S.readingsDone.push(current.id);
    save();
    toast("¡Relato completado! +15 XP", "good");
    addXP(15);
  }

  /* ---------- QUIZ ---------- */
  let quizCorrect = 0, quizAnswered = 0;
  function renderQuiz(){
    const qb = readerEl.querySelector("#quizBody");
    quizCorrect = 0; quizAnswered = 0;
    const score = S.quizScores[current.id];
    qb.innerHTML = current.quiz.map((q,qi)=>`
      <div class="q-item" data-q="${qi}">
        <div class="q-text">${qi+1}. ${q.q}</div>
        <div class="q-opts">
          ${q.options.map((o,oi)=>`<button class="q-opt" data-o="${oi}">${o}</button>`).join("")}
        </div>
        <div class="q-feedback"></div>
      </div>`).join("")
      + (score ? `<div class="q-prev">último resultado: ${score.correct}/${score.total}</div>` : "");

    qb.querySelectorAll(".q-opt").forEach(btn=>{
      btn.onclick = ()=>{
        const item = btn.closest(".q-item");
        const qi = +item.dataset.q, oi = +btn.dataset.o;
        const ok = oi === current.quiz[qi].correct;
        if(item.classList.contains("answered")) return;
        item.classList.add("answered");
        quizAnswered++;
        item.querySelectorAll(".q-opt").forEach(b=>b.disabled=true);
        btn.classList.add(ok?"right":"wrong");
        if(!ok){
          item.querySelector(`[data-o="${current.quiz[qi].correct}"]`).classList.add("right");
        }
        item.querySelector(".q-feedback").innerHTML = ok
          ? `<span class="fb ok">¡correcto! +5 XP</span>`
          : `<span class="fb ko">casi — la respuesta marcada es la correcta</span>`;
        if(ok){ addXP(5); quizCorrect++; }
        if(quizAnswered === current.quiz.length){
          S.quizScores[current.id] = {correct:quizCorrect, total:current.quiz.length};
          save();
          toast(`Quiz: ${quizCorrect}/${current.quiz.length}`, quizCorrect>=current.quiz.length-1?"good":"");
          if(!S.readingsDone.includes(current.id)) finishReading();
        }
      };
    });
  }

  /* ---------- GLOSARIO EN VIVO ---------- */
  window.addEventListener("click", e=>{
    const w = e.target.closest(".rword");
    if(w && readerEl && !readerEl.hidden && !karaokeOn){
      setTimeout(()=>addToGlossary(w.dataset.w), 30);
    }
  }, true);
  function addToGlossary(raw){
    const clean = stripWord(raw);
    const gl = readerEl.querySelector("#glossary");
    if(!gl || gl.querySelector(`[data-g="${clean}"]`)) return;
    const entry = lookup(raw);
    gl.querySelector(".gl-empty")?.remove();
    const row = document.createElement("div");
    row.className="gl-row"; row.dataset.g = clean;
    row.innerHTML = `<b>${clean}</b><span>${entry?entry.es:"—"}</span><button data-say="${clean}">🔊</button>`;
    row.querySelector("[data-say]").onclick = ()=>speak(clean);
    gl.appendChild(row);
  }

  return {renderList, openReader};
})();
