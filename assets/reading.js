/* ============================================================
   FluentDesk — TALLER 1: LECTURA
   FD-01 (escape), FD-06 (karaoke por oraciones), FD-10 (import)
   ============================================================ */
const Reading = (()=>{

  const listEl = document.getElementById("readingList");
  const readerEl = document.getElementById("readingReader");
  let current = null;
  let karaokeOn = false, karaokePaused = false;
  let kToken = 0;               // invalida callbacks de sesiones viejas
  let guardTimer = null;
  let rate = null;              // se inicializa desde ajustes de voz

  /* ---------- BIBLIOTECA PROPIA ---------- */
  const LIB_KEY = "fd_books_v1";
  const MAX_CHARS = 300000;
  const MAX_PARAS = 800;
  function loadBooks(){ try{ return JSON.parse(localStorage.getItem(LIB_KEY)||"[]"); }catch(e){ return []; } }
  function saveBooks(books){
    try{ localStorage.setItem(LIB_KEY, JSON.stringify(books)); return true; }
    catch(e){ return false; }
  }

  async function importFiles(files){
    const books = loadBooks();
    const snapshot = JSON.stringify(books); // respaldo antes de tocar nada (FD-02/10)
    let added = 0, failed = [];
    for(const f of files){
      try{
        const ext = (f.name.split(".").pop()||"").toLowerCase();
        let paragraphs = [];
        if(ext==="epub"){
          paragraphs = await parseEpub(await f.arrayBuffer());
        } else {
          const text = await f.text();
          if(ext==="html"||ext==="htm") paragraphs = parseHtml(text);
          else paragraphs = parseTxt(text);
        }
        paragraphs = paragraphs.map(p=>String(p).replace(/\s+/g," ").trim()).filter(p=>p.split(/\s+/).length>1);
        if(!paragraphs.length) throw new Error("no encontré texto legible");
        let truncated = false;
        if(paragraphs.length > MAX_PARAS){ paragraphs = paragraphs.slice(0, MAX_PARAS); truncated = true; }
        let total = paragraphs.join(" ").length;
        if(total > MAX_CHARS){
          truncated = true;
          let acc = 0, cut = paragraphs.length;
          for(let i=0;i<paragraphs.length;i++){
            acc += paragraphs[i].length+1;
            if(acc > MAX_CHARS){ cut = i; break; }   // sin incluir el que excede
          }
          paragraphs = paragraphs.slice(0, Math.max(1,cut));
        }
        books.unshift({
          id: "b"+Date.now().toString(36)+Math.random().toString(36).slice(2,6),
          title: f.name.replace(/\.[^.]+$/,"").slice(0,120),
          ext, paragraphs, truncated, added: Date.now()
        });
        added++;
      }catch(err){
        failed.push(f.name+" ("+err.message+")");
      }
    }
    if(added > 0){
      if(!saveBooks(books)){
        // cuota agotada: revertir y conservar lo anterior (FD-10)
        localStorage.setItem(LIB_KEY, snapshot);
        toast("El libro no cupo en el almacenamiento del navegador; se conservó tu biblioteca anterior. Prueba con un archivo más pequeño.", "bad");
        renderList();
        return;
      }
      toast(`Importados ${added} libro${added>1?"s":""}${failed.length?"; fallidos: "+failed.join(", "):""} (se recortan a ${Math.round(MAX_CHARS/1000)}k caracteres)`+(added===1&&books[0].truncated?" · este libro se recortó":""), "good");
      addXP(5); // solo por importación real y exitosa (FD-10)
    } else {
      toast("No pude importar: "+failed.join(", "), "bad");
    }
    renderList();
  }

  function parseTxt(text){
    let paras = text.split(/\r?\n\s*\r?\n/).map(p=>p.replace(/\r?\n/g," ").trim()).filter(Boolean);
    if(paras.length < 3){
      paras = text.split(/\r?\n/).map(p=>p.trim()).filter(Boolean);
    }
    return paras;
  }
  function parseHtml(text){
    const doc = new DOMParser().parseFromString(text, "text/html");
    doc.querySelectorAll("script,style,nav,header,footer").forEach(x=>x.remove());
    const nodes = doc.querySelectorAll("p,h1,h2,h3,h4,blockquote,li");
    if(nodes.length) return [...nodes].map(n=>n.textContent.trim()).filter(Boolean);
    return parseTxt(doc.body ? doc.body.textContent : text);
  }

  /* ---------- EPUB: lector de ZIP en JS puro ---------- */
  async function parseEpub(buf){
    if(buf.byteLength < 100) throw new Error("archivo demasiado pequeño");
    const dv = new DataView(buf);
    let i = buf.byteLength - 22;
    for(; i>=0; i--){ if(dv.getUint32(i,true)===0x06054b50) break; }
    if(i<0) throw new Error("no es un EPUB válido");
    const count = dv.getUint16(i+10,true);
    let p = dv.getUint32(i+16,true);
    const entries = {};
    for(let n=0; n<count; n++){
      if(dv.getUint32(p,true)!==0x02014b50) break;
      const method = dv.getUint16(p+10,true);
      const csize = dv.getUint32(p+20,true);
      const nameLen = dv.getUint16(p+28,true);
      const extraLen = dv.getUint16(p+30,true);
      const commLen = dv.getUint16(p+32,true);
      const lho = dv.getUint32(p+42,true);
      if(csize > 100*1024*1024) throw new Error("entrada demasiado grande en el ZIP");
      const name = new TextDecoder().decode(new Uint8Array(buf, p+46, nameLen));
      entries[name] = {method, csize, lho};
      p += 46 + nameLen + extraLen + commLen;
    }
    async function readZip(name){
      const e = entries[name];
      if(!e) return null;
      const nameLen = dv.getUint16(e.lho+26,true);
      const extraLen = dv.getUint16(e.lho+28,true);
      const start = e.lho+30+nameLen+extraLen;
      if(start+e.csize > buf.byteLength) return null;
      const raw = new Uint8Array(buf, start, e.csize);
      if(e.method===0) return raw;
      if(e.method!==8) return null;
      const ds = new DecompressionStream("deflate-raw");
      const stream = new Blob([raw]).stream().pipeThrough(ds);
      return new Uint8Array(await new Response(stream).arrayBuffer());
    }
    const dec = new TextDecoder();
    const container = dec.decode(await readZip("META-INF/container.xml"));
    const opfPath = (container.match(/full-path\s*=\s*"([^"]+)"/)||[])[1];
    const docs = [];
    if(opfPath){
      const opfXml = dec.decode(await readZip(opfPath));
      if(!opfXml) throw new Error("EPUB dañado o con DRM: no pude leer el índice");
      const opf = new DOMParser().parseFromString(opfXml, "application/xml");
      const base = opfPath.includes("/") ? opfPath.slice(0, opfPath.lastIndexOf("/")+1) : "";
      const man = {};
      opf.querySelectorAll("manifest > item").forEach(it=>{
        man[it.getAttribute("id")] = {href: it.getAttribute("href")||"", type: it.getAttribute("media-type")||""};
      });
      const order = [...opf.querySelectorAll("spine > itemref")]
        .map(ir=>man[ir.getAttribute("idref")])
        .filter(m=>m && (/x?html/i.test(m.type) || /\.x?html?$/i.test(m.href)));
      for(const m of order){
        const raw = await readZip(base + decodeURIComponent(m.href));
        if(raw) docs.push(dec.decode(raw));
      }
    }
    if(!docs.length){
      const names = Object.keys(entries).filter(n=>/\.x?html?$/i.test(n) && !/^__MACOSX/i.test(n)).sort();
      for(const n of names){
        const raw = await readZip(n);
        if(raw) docs.push(dec.decode(raw));
      }
    }
    if(!docs.length) throw new Error("no encontré capítulos legibles (¿DRM?)");
    const paras = [];
    for(const d of docs){
      const doc = new DOMParser().parseFromString(d, "text/html");
      doc.querySelectorAll("script,style").forEach(x=>x.remove());
      doc.querySelectorAll("p,h1,h2,h3,h4,blockquote,li").forEach(el=>{
        const t = el.textContent.replace(/\s+/g," ").trim();
        if(t.length>2) paras.push(t);
      });
    }
    return paras;
  }

  /* ---------- LISTA ---------- */
  function renderList(){
    stopSession();
    readerEl.hidden = true;
    listEl.hidden = false;
    const books = loadBooks();
    listEl.innerHTML = READINGS.map(st => {
      const done = S.readingsDone.includes(st.id);
      const score = S.quizScores[st.id];
      return `
      <button class="story-card" data-read="${st.id}">
        <div class="sc-level l-${st.level}">${st.level}</div>
        <div>
          <div class="sc-title">${esc(st.title)}</div>
          <div class="sc-sub">${esc(st.esTitle)} · nivel ${st.level}</div>
        </div>
        <div class="sc-meta">
          ${done ? `<span class="sc-done">✓ COMPLETADO${score?` · ${score.correct}/${score.total}`:""}</span>` : ""}
          <span>${st.minutes} min · ${wordCount(st)} palabras</span>
        </div>
      </button>`;
    }).join("") + `
    <div class="library">
      <div class="lib-head">
        <div>
          <div class="lib-kicker">tu biblioteca</div>
          <div class="lib-title">Carga tus propios libros</div>
        </div>
        <button class="lib-import" id="importBtn">＋ importar libro</button>
        <input type="file" id="importInput" hidden accept=".txt,.md,.html,.htm,.epub" multiple>
      </div>
      <p class="lib-formats">Formatos: <b>.epub</b> · <b>.txt</b> · <b>.md</b> · <b>.html</b> — texto en inglés recomendado. Se guarda en tu navegador, no sale de tu equipo. Se recorta a ${Math.round(MAX_CHARS/1000)}k caracteres si es enorme.</p>
      ${books.length ? books.map(b=>{
        const done = S.readingsDone.includes(b.id);
        return `
        <div class="story-card sc-lib" data-book="${esc(b.id)}" role="button" tabindex="0">
          <div class="sc-level l-LIB">📖</div>
          <div>
            <div class="sc-title">${esc(b.title)}</div>
            <div class="sc-sub">importado (${esc(b.ext)})${b.truncated?" · recortado":""} · ${wordCount(b)} palabras</div>
          </div>
          <div class="sc-meta">
            ${done ? `<span class="sc-done">✓ LEÍDO</span>` : ""}
            <button class="lib-del" data-del="${esc(b.id)}" title="eliminar libro">✕ eliminar</button>
          </div>
        </div>`;
      }).join("") : `<p class="lib-empty">Todavía no has importado libros. Un EPUB de dominio público en inglés (Project Gutenberg, por ejemplo) funciona perfecto.</p>`}
    </div>`;
    const input = listEl.querySelector("#importInput");
    listEl.querySelector("#importBtn").onclick = ()=>input.click();
    input.onchange = ()=>{
      if(input.files.length) importFiles([...input.files]);
      input.value = "";
    };
  }

  function wordCount(st){
    return st.paragraphs.join(" ").split(/\s+/).length;
  }

  listEl.addEventListener("click", e=>{
    const del = e.target.closest("[data-del]");
    if(del){
      e.stopPropagation();
      const books = loadBooks();
      const b = books.find(x=>x.id===del.dataset.del);
      if(confirm(`¿Eliminar «${b?b.title:""}» de tu biblioteca? (tu progreso de lectura se conserva)`)){
        saveBooks(books.filter(x=>x.id!==del.dataset.del));
        delete S.bookPos[del.dataset.del];
        save();
        renderList();
        toast("Libro eliminado", "bad");
      }
      return;
    }
    const book = e.target.closest("[data-book]");
    if(book){ openBook(book.dataset.book); return; }
    const card = e.target.closest("[data-read]");
    if(card) openReader(card.dataset.read);
  });
  listEl.addEventListener("keydown", e=>{
    if(e.key==="Enter" || e.key===" "){
      const book = e.target.closest?.("[data-book]");
      if(book){ e.preventDefault(); openBook(book.dataset.book); }
    }
  });

  function openBook(id){
    const b = loadBooks().find(x=>x.id===id);
    if(!b) { renderList(); return; }
    openReading({
      id: b.id,
      level: "LIB",
      title: b.title,
      esTitle: "tu libro importado · formato "+b.ext,
      minutes: Math.max(1, Math.round(wordCount(b)/130)),
      paragraphs: b.paragraphs,
      quiz: null
    });
  }

  /* ---------- READER ---------- */
  function openReader(id){
    openReading(READINGS.find(r=>r.id===id));
  }
  function openReading(src){
    current = src;
    stopSession();
    listEl.hidden = true;
    readerEl.hidden = false;
    if(rate===null) rate = (VOICE_SETTINGS.rate!=null?VOICE_SETTINGS.rate:1);
    readerEl.innerHTML = `
      <button class="btn btn-ghost" id="backToList">← volver a los relatos</button>
      <header class="reader-head">
        <div class="rh-meta">
          <span class="rh-level l-${current.level==="LIB"?"LIB":current.level}">${current.level==="LIB"?"TUYO":current.level}</span>
          <span class="rh-time">${current.minutes} min · ${wordCount(current)} palabras</span>
        </div>
        <h3 class="rh-title">${esc(current.title)}</h3>
        <div class="rh-estitle">${esc(current.esTitle)}</div>
      </header>
      <div class="reader-controls">
        <button class="btn btn-teal" id="btnKaraoke" aria-label="Lectura guiada en voz alta">▶ lectura guiada</button>
        <button class="btn btn-ghost" id="btnStop" aria-label="Detener la voz">■ detener</button>
        <div class="speed-ctl">
          <label for="rateRange">velocidad</label>
          <input type="range" id="rateRange" min="0.6" max="1.3" step="0.05" value="${rate.toFixed(2)}">
          <span id="rateVal">${rate.toFixed(2)}×</span>
        </div>
        <button class="btn btn-ghost" id="voiceQuick">⚙ voz</button>
      </div>
      <article class="reader-body" id="readerBody" lang="en"></article>
      <aside class="glossary" id="glossary">
        <div class="gl-title">Tu glosario de esta sesión</div>
        <div class="gl-empty">Las palabras que toques aparecerán aquí.</div>
      </aside>
      <section class="quiz" id="quizBox"></section>`;

    // FD-01: contenido importado como TEXTO, nunca como HTML
    const body = readerEl.querySelector("#readerBody");
    const frag = document.createDocumentFragment();
    current.paragraphs.forEach((p,i)=>{
      const el = document.createElement("p");
      el.className = "rp" + (i===0?" first":"");
      el.dataset.p = i;
      splitSentences(p).forEach(s=>{
        const sent = document.createElement("span");
        sent.className = "sent";
        s.text.split(/\s+/).forEach(w=>{
          const ws = document.createElement("span");
          ws.className = "rword";
          ws.textContent = w;                 // texto literal, sin innerHTML
          ws.setAttribute("data-w", w);
          sent.appendChild(ws);
          sent.appendChild(document.createTextNode(" "));
        });
        el.appendChild(sent);
      });
      frag.appendChild(el);
    });
    body.appendChild(frag);

    if(current.quiz){ renderQuiz(); } else { renderMarkRead(); }
    bindControls();

    // FD-10: restaurar posición guardada
    const pos = S.bookPos[current.id];
    if(pos>0){
      const target = body.querySelector(`[data-p="${pos}"]`);
      if(target) setTimeout(()=>target.scrollIntoView({block:"start"}), 80);
    }
    window.scrollTo({top:0});
  }

  function splitSentences(p){
    const out = [];
    const parts = p.match(/[^.!?;:]+[.!?;:]+["')\]]*\s*|[^.!?;:]+$/g) || [p];
    parts.forEach(s=>{
      const text = s.trim();
      if(text) out.push({text});
    });
    return out.length ? out : [{text:p}];
  }

  function renderMarkRead(){
    const box = readerEl.querySelector("#quizBox");
    const done = S.readingsDone.includes(current.id);
    box.innerHTML = `
      <div class="quiz-title">✎ Este es tu libro importado</div>
      <p class="mark-note">Los libros propios no traen quiz, pero puedes tocar palabras, usar el karaoke y coleccionar vocabulario igual que en los relatos. Tu posición se guarda al volver.</p>
      ${done
        ? `<span class="sc-done">✓ MARCADO COMO LEÍDO</span>`
        : `<button class="btn btn-primary" id="markRead">✔ marcar como leído (+15 XP)</button>`}`;
    const btn = box.querySelector("#markRead");
    if(btn) btn.onclick = ()=>{ finishReading(); renderMarkRead(); };
  }

  /* ---------- CONTROLES ---------- */
  function bindControls(){
    readerEl.querySelector("#backToList").onclick = ()=>{ savePosition(); stopSession(); renderList(); };
    readerEl.querySelector("#btnKaraoke").onclick = ()=>{
      if(karaokeOn){ karaokePaused ? resumeKaraoke() : pauseKaraoke(); return; }
      startKaraoke();
    };
    readerEl.querySelector("#btnStop").onclick = stopSession;
    const vq = readerEl.querySelector("#voiceQuick");
    if(vq) vq.onclick = ()=>document.getElementById("voiceGear").click();
    const rng = readerEl.querySelector("#rateRange");
    rng.oninput = ()=>{
      rate = parseFloat(rng.value);
      readerEl.querySelector("#rateVal").textContent = rate.toFixed(2)+"×";
    };
  }

  readerEl.addEventListener("click", e=>{
    const w = e.target.closest(".rword");
    if(w && !karaokeOn){ openWordPop(w.dataset.w, w); }
  });

  function savePosition(){
    if(!current || !readerEl.querySelector("#readerBody")) return;
    const paras = [...readerEl.querySelectorAll(".rp")];
    let idx = 0, best = -1;
    paras.forEach((p,i)=>{
      const r = p.getBoundingClientRect();
      if(r.top < window.innerHeight*0.6 && r.bottom > window.innerHeight*0.15) best = i;
      if(r.bottom <= 0) idx = i;
    });
    S.bookPos[current.id] = Math.max(idx, best, 0);
    save();
  }

  /* ---------- KARAOKE POR ORACIONES (FD-06) ----------
     Lee oraciones completas (prosodia natural) y resalta la
     palabra actual con onboundary cuando el motor lo permite. */
  let sentences = [];
  function startKaraoke(){
    if(!("speechSynthesis" in window)){ toast("Tu navegador no soporta voz sintética."); return; }
    if(allVoices().length===0){
      toast("No hay voces instaladas en este navegador. Lee manualmente: toca las palabras para escucharlas una a una.", "bad");
      return;
    }
    stopSession();
    kToken++;
    const myToken = kToken;
    karaokeOn = true; karaokePaused = false;
    // construir oraciones con sus palabras y offsets
    sentences = [];
    readerEl.querySelectorAll(".rp").forEach(p=>{
      p.querySelectorAll(".sent").forEach(sent=>{
        const words = [...sent.querySelectorAll(".rword")];
        const text = words.map(w=>w.textContent).join(" ");
        let off = 0;
        const wdata = words.map(w=>{
          const start = text.indexOf(w.textContent, off);
          const end = start + w.textContent.length;
          off = end;
          return {el:w, start, end};
        });
        sentences.push({sent, words: wdata, text});
      });
    });
    readerEl.querySelectorAll(".rword").forEach(w=>w.classList.remove("sung","now"));
    readerEl.querySelector("#btnKaraoke").innerHTML = "⏸ pausar";
    addXP(3);
    speakSentence(0, myToken);
  }

  function speakSentence(i, myToken){
    const alive = ()=> karaokeOn && myToken===kToken;
    if(!alive() || i>=sentences.length){
      if(alive() && i>=sentences.length){
        stopSession();
        if(current && !S.readingsDone.includes(current.id)) finishReading();
      }
      return;
    }
    const s = sentences[i];
    clearSentenceMark(s);
    s.sent.classList.add("sent-now");
    s.sent.scrollIntoView({block:"center", behavior:"smooth"});
    let ended = false;
    const done = ()=>{
      if(ended || !alive()) return;
      ended = true;
      clearTimeout(guardTimer);
      s.words.forEach(w=>{ w.el.classList.remove("now"); w.el.classList.add("sung"); });
      s.sent.classList.remove("sent-now");
      speakSentence(i+1, myToken);
    };
    const u = speak(s.text, rate, done);
    if(u){
      u.onboundary = ev=>{
        if(!alive() || ended) return;
        if(ev.name && ev.name!=="word") return;
        const cw = s.words.find(w=>ev.charIndex>=w.start && ev.charIndex<w.end)
               || s.words.find(w=>ev.charIndex>=w.start);
        if(cw){
          s.words.forEach(w=>w.el.classList.remove("now"));
          cw.el.classList.add("now");
        }
      };
    }
    // salvaguarda: solo avanza si el motor realmente está hablando
    guardTimer = setTimeout(()=>{
      if(!alive() || ended) return;
      if(speechSynthesis.speaking || speechSynthesis.pending){
        done();
      } else {
        stopSession();
        toast("El motor de voz se detuvo inesperadamente. Sesión de lectura cancelada.", "bad");
      }
    }, 1500 + s.text.length * 90 / rate);
  }
  function clearSentenceMark(s){
    s.sent.classList.remove("sent-now");
    s.words.forEach(w=>w.el.classList.remove("now"));
  }

  function pauseKaraoke(){
    karaokePaused = true;
    speechSynthesis.pause();
    const b = readerEl.querySelector("#btnKaraoke");
    if(b) b.innerHTML = "▶ continuar";
  }
  function resumeKaraoke(){
    karaokePaused = false;
    speechSynthesis.resume();
    const b = readerEl.querySelector("#btnKaraoke");
    if(b) b.innerHTML = "⏸ pausar";
  }
  function stopSession(){
    karaokeOn = false; karaokePaused = false;
    kToken++;                            // invalida callbacks pendientes
    clearTimeout(guardTimer);
    stopSpeak();
    if(readerEl){
      readerEl.querySelectorAll(".rword.now").forEach(w=>w.classList.remove("now"));
      readerEl.querySelectorAll(".sent-now").forEach(x=>x.classList.remove("sent-now"));
      const b = readerEl.querySelector("#btnKaraoke");
      if(b) b.innerHTML = "▶ lectura guiada";
    }
  }
  function finishReading(){
    S.readingsDone.push(current.id);
    delete S.bookPos[current.id];
    save();
    toast("¡Completado! +15 XP", "good");
    addXP(15);
  }

  /* ---------- QUIZ ---------- */
  let quizCorrect = 0, quizAnswered = 0;
  function renderQuiz(){
    const box = readerEl.querySelector("#quizBox");
    quizCorrect = 0; quizAnswered = 0;
    const score = S.quizScores[current.id];
    box.innerHTML = `
      <div class="quiz-title">✎ Comprensión — gana +5 XP por acierto</div>
      <div id="quizBody">${current.quiz.map((q,qi)=>`
      <div class="q-item" data-q="${qi}">
        <div class="q-text">${qi+1}. ${esc(q.q)}</div>
        <div class="q-opts">
          ${q.options.map((o,oi)=>`<button class="q-opt" data-o="${oi}">${esc(o)}</button>`).join("")}
        </div>
        <div class="q-feedback" aria-live="polite"></div>
      </div>`).join("")
      + (score ? `<div class="q-prev">último resultado: ${score.correct}/${score.total}</div>` : "")}
      </div>`;
    const qb = box.querySelector("#quizBody");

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
    if(!gl || !clean || gl.querySelector(`[data-g="${CSS.escape(clean)}"]`)) return;
    const entry = lookup(raw);
    const empty = gl.querySelector(".gl-empty");
    if(empty) empty.remove();
    const row = document.createElement("div");
    row.className="gl-row"; row.dataset.g = clean;
    const b = document.createElement("b"); b.textContent = clean; row.appendChild(b);
    const sp = document.createElement("span"); sp.textContent = entry?entry.es:"—"; row.appendChild(sp);
    const btn = document.createElement("button"); btn.textContent="🔊";
    btn.onclick = ()=>speak(clean); btn.setAttribute("aria-label","Escuchar "+clean);
    row.appendChild(btn);
    gl.appendChild(row);
  }

  return {renderList, openReader, loadBooks, saveBooks, stopSession};
})();
