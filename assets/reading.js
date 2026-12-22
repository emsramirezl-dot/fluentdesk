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

  /* ---------- BIBLIOTECA PROPIA ---------- */
  const LIB_KEY = "fd_books_v1";
  const MAX_CHARS = 300000;
  function loadBooks(){ try{ return JSON.parse(localStorage.getItem(LIB_KEY)||"[]"); }catch(e){ return []; } }
  function saveBooks(books){
    try{ localStorage.setItem(LIB_KEY, JSON.stringify(books)); return true; }
    catch(e){ toast("El libro es demasiado grande para guardar en el navegador. Se abrió en modo temporal.", "bad"); return false; }
  }

  async function importFiles(files){
    const books = loadBooks();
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
        paragraphs = paragraphs.map(p=>p.replace(/\s+/g," ").trim()).filter(p=>p.split(/\s+/).length>1).slice(0,800);
        if(!paragraphs.length) throw new Error("no encontré texto legible");
        let truncated = false;
        let total = paragraphs.join(" ").length;
        if(total > MAX_CHARS){
          truncated = true;
          let acc = 0, cut = paragraphs.length;
          for(let i=0;i<paragraphs.length;i++){
            acc += paragraphs[i].length+1;
            if(acc > MAX_CHARS){ cut = i+1; break; }
          }
          paragraphs = paragraphs.slice(0, cut);
        }
        const book = {
          id: "b"+Date.now().toString(36)+Math.random().toString(36).slice(2,6),
          title: f.name.replace(/\.[^.]+$/,""),
          ext, paragraphs, truncated, added: Date.now()
        };
        books.unshift(book);
      }catch(err){
        toast(`No pude leer «${f.name}»: ${err.message}`, "bad");
      }
    }
    if(!saveBooks(books)){
      // el último libro no cupo: lo abrimos sin guardarlo
      renderList();
      return;
    }
    toast(books.length ? "Libros en tu biblioteca: "+books.length : "", "good");
    addXP(5);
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
    const dv = new DataView(buf);
    // localizar EOCD (firma 0x06054b50)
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
      const raw = new Uint8Array(buf, start, e.csize);
      if(e.method===0) return raw;
      if(e.method!==8) return null;
      const ds = new DecompressionStream("deflate-raw");
      const stream = new Blob([raw]).stream().pipeThrough(ds);
      return new Uint8Array(await new Response(stream).arrayBuffer());
    }
    const dec = new TextDecoder();
    // container.xml → ruta del OPF
    const container = dec.decode(await readZip("META-INF/container.xml"));
    const opfPath = (container.match(/full-path\s*=\s*"([^"]+)"/)||[])[1];
    const docs = [];
    if(opfPath){
      const opfXml = dec.decode(await readZip(opfPath));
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
      // respaldo: todos los xhtml del zip, en orden alfabético
      const names = Object.keys(entries).filter(n=>/\.x?html?$/i.test(n) && !/^__MACOSX/i.test(n)).sort();
      for(const n of names){
        const raw = await readZip(n);
        if(raw) docs.push(dec.decode(raw));
      }
    }
    if(!docs.length) throw new Error("no encontré capítulos en el EPUB");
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
          <div class="sc-title">${st.title}</div>
          <div class="sc-sub">${st.esTitle} · nivel ${st.level}</div>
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
      <p class="lib-formats">Formatos: <b>.epub</b> · <b>.txt</b> · <b>.md</b> · <b>.html</b> — texto en inglés recomendado. Se guarda en tu navegador, no sale de tu equipo.</p>
      ${books.length ? books.map(b=>{
        const done = S.readingsDone.includes(b.id);
        return `
        <div class="story-card sc-lib" data-book="${b.id}">
          <div class="sc-level l-LIB">📖</div>
          <div>
            <div class="sc-title">${b.title}</div>
            <div class="sc-sub">importado (${b.ext})${b.truncated?" · recortado":""} · ${wordCount(b)} palabras</div>
          </div>
          <div class="sc-meta">
            ${done ? `<span class="sc-done">✓ LEÍDO</span>` : ""}
            <button class="lib-del" data-del="${b.id}" title="eliminar libro">✕ eliminar</button>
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
      if(confirm(`¿Eliminar «${b?b.title:""}» de tu biblioteca?`)){
        saveBooks(books.filter(x=>x.id!==del.dataset.del));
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
    stopKaraoke();
    listEl.hidden = true;
    readerEl.hidden = false;
    const lv = current.level;
    readerEl.innerHTML = `
      <button class="btn btn-ghost" id="backToList">← volver a los relatos</button>
      <header class="reader-head">
        <div class="rh-meta">
          <span class="rh-level l-${lv}">${lv==="LIB"?"TUYO":lv}</span>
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
        <button class="btn btn-ghost" id="voiceQuick">⚙ voz</button>
        <div class="ctl-hint">toca cualquier palabra → traducción + audio</div>
      </div>
      <article class="reader-body" id="readerBody"></article>
      <aside class="glossary" id="glossary">
        <div class="gl-title">Tu glosario de esta sesión</div>
        <div class="gl-empty">Las palabras que toques aparecerán aquí.</div>
      </aside>
      <section class="quiz" id="quizBox"></section>`;

    // párrafos con palabras clickeables
    const body = readerEl.querySelector("#readerBody");
    const frag = document.createDocumentFragment();
    current.paragraphs.forEach((p,i)=>{
      const el = document.createElement("p");
      el.className = "rp" + (i===0?" first":"");
      el.innerHTML = p.split(/\s+/).map(w=>{
        return `<span class="rword" data-w="${w.replace(/"/g,'&quot;')}">${w}</span>`;
      }).join(" ");
      frag.appendChild(el);
    });
    body.appendChild(frag);

    if(current.quiz){ renderQuiz(); } else { renderMarkRead(); }
    bindControls();

    window.scrollTo({top:0});
  }

  function renderMarkRead(){
    const box = readerEl.querySelector("#quizBox");
    const done = S.readingsDone.includes(current.id);
    box.innerHTML = `
      <div class="quiz-title">✎ Este es tu libro importado</div>
      <p class="mark-note">Los libros propios no traen quiz, pero puedes tocar palabras, usar el karaoke y coleccionar vocabulario igual que en los relatos.</p>
      ${done
        ? `<span class="sc-done">✓ MARCADO COMO LEÍDO</span>`
        : `<button class="btn btn-primary" id="markRead">✔ marcar como leído (+15 XP)</button>`}`;
    const btn = box.querySelector("#markRead");
    if(btn) btn.onclick = ()=>{ finishReading(); renderMarkRead(); };
  }

  /* ---------- CONTROLES ---------- */
  function bindControls(){
    readerEl.querySelector("#backToList").onclick = ()=>{ stopKaraoke(); renderList(); };
    readerEl.querySelector("#btnKaraoke").onclick = startKaraoke;
    readerEl.querySelector("#btnStop").onclick = stopKaraoke;
    const vq = readerEl.querySelector("#voiceQuick");
    if(vq) vq.onclick = ()=>document.getElementById("voiceGear").click();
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
  function finishReading(){
    S.readingsDone.push(current.id);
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
        <div class="q-text">${qi+1}. ${q.q}</div>
        <div class="q-opts">
          ${q.options.map((o,oi)=>`<button class="q-opt" data-o="${oi}">${o}</button>`).join("")}
        </div>
        <div class="q-feedback"></div>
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
    if(!gl || gl.querySelector(`[data-g="${clean}"]`)) return;
    const entry = lookup(raw);
    gl.querySelector(".gl-empty")?.remove();
    const row = document.createElement("div");
    row.className="gl-row"; row.dataset.g = clean;
    row.innerHTML = `<b>${clean}</b><span>${entry?entry.es:"—"}</span><button data-say="${clean}">🔊</button>`;
    row.querySelector("[data-say]").onclick = ()=>speak(clean);
    gl.appendChild(row);
  }

  return {renderList, openReader, loadBooks, saveBooks};
})();
