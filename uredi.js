/* Privremeni režim uređivanja probne strane (novi/): dugme "Uredi stranicu" dole desno uključuje menjanje svakog
   teksta (klik) i svake slike / okvira slike (klik otvara izbor fajla). Izmene se čuvaju u localStorage ovog
   pregledača i primenjuju se pri svakom učitavanju; "Sačuvaj i pošalji" deli ili preuzima celu stranu sa izmenama kao jedan HTML.
   Isključenje: obrisati red <script src="uredi.js" defer></script> u novi/index.html. Bez zavisnosti, bez servera. */
(() => {
  const KEY = "uredi:";  // localStorage: "uredi:t:<id>" = tekst (JSON stablo), "uredi:i:<id>" = slika (data URL)
  const MAX_BYTES = 5 * 1024 * 1024, MAX_SIDE = 1600;
  const scope = [...document.querySelectorAll("body > header, body > main, body > footer")];
  const inScope = sel => scope.flatMap(s => [...s.querySelectorAll(sel)]);
  const TEXT = "h1, h2, h3, p, li, a";
  // Tekst: najdublji element od TEXT (npr. link u stavci liste), da ugnežđeni ne dobiju dva ključa.
  const texts = inScope(TEXT).filter(e => !e.querySelector(TEXT) && !e.closest(".frame"));
  const images = inScope(".frame:not(.frame--icon), img").filter(e => !e.closest(".frame") || e.matches(".frame"));
  texts.forEach((e, n) => e.dataset.urediId = "t" + n);
  images.forEach((e, n) => e.dataset.urediId = "i" + n);

  // Tekst se čuva kao stablo dozvoljenih oznaka (bez innerHTML): string ili [oznaka, atributi, deca].
  const TAGS = ["STRONG", "EM", "B", "I", "BR", "SPAN"], ATTRS = ["class", "role", "aria-label", "title"];
  const ser = node => [...node.childNodes].flatMap(c => {
    if (c.nodeType === Node.TEXT_NODE) return [c.data];
    if (c.nodeType !== Node.ELEMENT_NODE) return [];
    if (TAGS.includes(c.tagName))
      return [[c.tagName, Object.fromEntries(ATTRS.filter(a => c.hasAttribute(a)).map(a => [a, c.getAttribute(a)])), ser(c)]];
    return (c.tagName === "DIV" || c.tagName === "P" ? [["BR", {}, []]] : []).concat(ser(c)); // novi red iz Enter
  });
  const build = list => {
    const f = document.createDocumentFragment();
    for (const x of list) {
      if (typeof x === "string") { f.append(x); continue; }
      const [tag, attrs, kids] = x;
      if (!TAGS.includes(tag)) continue;
      const el = document.createElement(tag);
      for (const a of ATTRS) if (a in attrs) el.setAttribute(a, attrs[a]);
      el.append(build(kids));
      f.append(el);
    }
    return f;
  };

  let warned = false;
  const store = (k, v) => {
    try { localStorage.setItem(KEY + k, v); }
    catch (err) {
      console.warn("uredi.js: izmena nije sačuvana", err);
      if (!warned) { warned = true; alert("Prostor za čuvanje u pregledaču je pun. Poslednja izmena nije sačuvana; kliknite \"Sačuvaj i pošalji\" da je ne izgubite."); }
    }
  };

  const showImage = (unit, url) => {
    if (unit.tagName === "IMG") { unit.src = url; return; }
    const img = document.createElement("img");
    img.src = url; img.alt = "";
    // Apsolutno postavljena slika ne menja veličinu okvira.
    img.style.cssText = "position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block";
    unit.style.position = "relative"; unit.style.overflow = "hidden";
    unit.replaceChildren(img);
  };

  // Otisak izvorne strane (djb2) čuva se uz izmene; ako se strana promenila, stare izmene se brišu, ne primenjuju.
  let hash = 5381;
  for (const e of [...texts, ...images])
    for (const ch of e.tagName + "|" + (e.tagName === "IMG" ? e.getAttribute("src") : e.textContent.trim()))
      hash = ((hash * 33) ^ ch.charCodeAt(0)) >>> 0;
  const VER = String(hash);
  const saved = Object.keys(localStorage).filter(k => k.startsWith(KEY) && k !== KEY + "v");
  const stale = saved.length > 0 && localStorage.getItem(KEY + "v") !== VER;
  if (stale) saved.forEach(k => localStorage.removeItem(k));
  store("v", VER);
  if (stale) {
    const note = document.createElement("div");
    note.className = "uredi-ui"; note.setAttribute("role", "status");
    note.style.cssText = "position:fixed;left:12px;right:12px;bottom:70px;z-index:1001;padding:12px 16px;border-radius:8px;background:#2f2a24;color:#fff;font:15px/1.4 system-ui,sans-serif";
    note.textContent = "Stranica je ažurirana na novu verziju; ranije izmene sa ovog telefona su obrisane.";
    document.body.append(note);
    setTimeout(() => note.remove(), 6000);
  }

  // Sačuvane izmene važe i kad je režim uređivanja isključen.
  for (const e of texts) {
    const v = localStorage.getItem(KEY + "t:" + e.dataset.urediId);
    if (v !== null) try { e.replaceChildren(build(JSON.parse(v))); } catch (err) { console.warn("uredi.js: oštećen tekst", e.dataset.urediId, err); }
  }
  for (const e of images) {
    const v = localStorage.getItem(KEY + "i:" + e.dataset.urediId);
    if (v && v.startsWith("data:image/")) showImage(e, v);
  }

  const css = document.createElement("style");
  css.className = "uredi-ui";
  css.textContent = `
.uredi-dugme { position: fixed; right: 12px; bottom: 12px; z-index: 1000; min-width: 44px; min-height: 44px;
  padding: 0 16px; border: 0; border-radius: 22px; background: #2f2a24; color: #fff; font: 600 15px/1 system-ui, sans-serif;
  box-shadow: 0 2px 8px rgba(0,0,0,.3); cursor: pointer; }
.uredi-traka { display: none; }
html.uredi-na .uredi-traka { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; padding: 10px 12px;
  background: #fff4c7; border-bottom: 1px solid #b89a2e; color: #222; font: 15px/1.4 system-ui, sans-serif; }
.uredi-traka span { flex: 1 1 220px; }
.uredi-traka button { min-width: 44px; min-height: 44px; padding: 0 14px; border: 1px solid #2f2a24; border-radius: 6px;
  background: #fff; color: #2f2a24; font: 600 15px/1 system-ui, sans-serif; cursor: pointer; }
html.uredi-na [data-uredi-id] { outline: 1px dashed #1f5fbf; outline-offset: 2px; cursor: text; }
html.uredi-na [data-uredi-id^="i"] { cursor: pointer; }`;
  document.head.append(css);

  const bar = document.createElement("div");
  bar.className = "uredi-ui uredi-traka";
  const hint = document.createElement("span");
  hint.textContent = "Kliknite na tekst da ga promenite, na sliku da izaberete novu. Izmene se čuvaju u ovom pregledaču.";
  const saveBtn = document.createElement("button"), resetBtn = document.createElement("button");
  saveBtn.type = resetBtn.type = "button";
  saveBtn.textContent = "Sačuvaj i pošalji"; resetBtn.textContent = "Poništi sve izmene";
  bar.append(hint, saveBtn, resetBtn);

  const toggle = document.createElement("button");
  toggle.type = "button"; toggle.className = "uredi-ui uredi-dugme"; toggle.textContent = "Uredi stranicu";
  toggle.setAttribute("aria-pressed", "false");

  const picker = document.createElement("input");
  picker.type = "file"; picker.accept = "image/jpeg,image/png,image/webp"; picker.className = "uredi-ui"; picker.hidden = true;
  document.body.prepend(bar);
  document.body.append(toggle, picker);

  let on = false, target = null;
  toggle.addEventListener("click", () => {
    on = !on;
    document.documentElement.classList.toggle("uredi-na", on);
    toggle.textContent = on ? "Završi uređivanje" : "Uredi stranicu";
    toggle.setAttribute("aria-pressed", String(on));
    for (const e of texts) on ? e.setAttribute("contenteditable", "true") : e.removeAttribute("contenteditable");
  });

  document.addEventListener("click", e => {
    if (!on || e.target.closest(".uredi-ui")) return;
    const img = images.find(u => u.contains(e.target));
    if (img) { e.preventDefault(); target = img; picker.value = ""; picker.click(); return; }
    if (e.target.closest("a")) e.preventDefault();  // link se ne otvara dok se uređuje
  }, true);

  for (const e of texts) {
    e.addEventListener("input", () => store("t:" + e.dataset.urediId, JSON.stringify(ser(e))));
    e.addEventListener("paste", ev => {  // samo običan tekst, bez HTML-a iz međuspremnika
      ev.preventDefault();
      document.execCommand("insertText", false, ev.clipboardData.getData("text/plain"));
    });
    e.addEventListener("drop", ev => ev.preventDefault());
  }

  picker.addEventListener("change", async () => {
    const file = picker.files[0], unit = target;
    if (!file || !unit) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) { alert("Izaberite sliku u formatu JPG, PNG ili WEBP."); return; }
    if (file.size > MAX_BYTES) { alert("Slika je veća od 5 MB. Izaberite manju sliku."); return; }
    let url;
    try {
      const bmp = await createImageBitmap(file);
      const k = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
      const c = document.createElement("canvas");
      c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
      url = c.toDataURL("image/jpeg", 0.85);
    } catch (err) {
      console.warn("uredi.js: slika nije učitana", err);
      alert("Ova slika ne može da se otvori. Pokušajte sa drugom.");
      return;
    }
    showImage(unit, url);
    store("i:" + unit.dataset.urediId, url);
  });

  resetBtn.addEventListener("click", () => {
    if (!confirm("Obrisati sve izmene na ovoj strani i vratiti početni izgled?")) return;
    Object.keys(localStorage).filter(k => k.startsWith(KEY)).forEach(k => localStorage.removeItem(k));
    location.reload();
  });

  const toDataUrl = blob => new Promise((ok, fail) => {
    const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => fail(r.error); r.readAsDataURL(blob);
  });

  // Cela strana sa izmenama: stil ubačen u stranu (bez fontova), slike kao data URL, bez režima uređivanja.
  const buildHtml = async () => {
    const doc = document.documentElement.cloneNode(true);
    doc.classList.remove("uredi-na");
    if (!doc.classList.length) doc.removeAttribute("class");
    doc.querySelectorAll("[contenteditable]").forEach(e => e.removeAttribute("contenteditable"));
    doc.querySelectorAll("[data-uredi-id]").forEach(e => e.removeAttribute("data-uredi-id"));
    doc.querySelectorAll(".uredi-ui, script[src$='uredi.js'], link[rel=preload]").forEach(e => e.remove());
    for (const link of doc.querySelectorAll("link[rel=stylesheet]")) {
      const res = await fetch(link.href);
      if (!res.ok) throw new Error(res.status + " " + link.href);
      const style = document.createElement("style");
      style.textContent = (await res.text()).replace(/@font-face\s*\{[^}]*\}\s*/g, "");
      link.replaceWith(style);
    }
    for (const img of doc.querySelectorAll("img")) {
      if (img.src.startsWith("data:")) continue;
      const res = await fetch(img.src);
      if (!res.ok) throw new Error(res.status + " " + img.src);
      img.src = await toDataUrl(await res.blob());
    }
    return "<!doctype html>\n" + doc.outerHTML;
  };
  const FILE_NAME = "stranica-izmenjena.html";
  const download = html => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([html], { type: "text/html" })); a.download = FILE_NAME;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  };
  const failed = err => {
    console.warn("uredi.js: fajl nije napravljen", err);
    alert("Fajl nije napravljen. Otvorite stranu preko interneta (ne iz fajla na disku) i pokušajte ponovo.");
  };

  // "Sačuvaj i pošalji": deli fajl (telefon: izbor aplikacije); bez deljenja preuzima fajl i kaže šta dalje.
  saveBtn.addEventListener("click", async () => {
    let html;
    try { html = await buildHtml(); } catch (err) { failed(err); return; }
    const file = new File([html], FILE_NAME, { type: "text/html" });
    try {
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: "Izmene sajta" });
        return;
      }
    } catch (err) {
      if (err && err.name === "AbortError") return;  // odustala je, bez poruke
      console.error("uredi.js: deljenje nije uspelo", err);
    }
    download(html);
    alert("Fajl je sačuvan, pošaljite ga bratu.");
  });
})();
