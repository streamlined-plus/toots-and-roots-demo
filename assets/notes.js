/* Toots & Roots demo — Maddy's notes overlay.
   No backend: notes live in this browser (localStorage) until copied out. */
(function () {
  "use strict";
  var KEY = "trMaddyNotes";
  var page = location.pathname.split("/").pop() || "index.html";

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; }
  }
  function save(all) {
    try { localStorage.setItem(KEY, JSON.stringify(all)); } catch (e) {}
  }

  var css = "" +
    ".tn-fab{position:fixed;right:18px;bottom:18px;z-index:9000;display:flex;align-items:center;gap:8px;" +
    "background:#184C2E;color:#FDFEF2;border:none;border-radius:999px;padding:12px 18px;cursor:pointer;" +
    "font:600 14px/1 Inter,system-ui,sans-serif;box-shadow:0 4px 14px rgba(7,7,7,.25)}" +
    ".tn-fab.on{background:#F8C9A9;color:#070707}" +
    ".tn-fab .tn-count{background:#CCEFAC;color:#070707;border-radius:999px;padding:3px 8px;font-size:12px}" +
    "body.tn-mode{cursor:crosshair}" +
    ".tn-layer{position:absolute;top:0;left:0;width:100%;z-index:8500;pointer-events:none}" +
    ".tn-pin{position:absolute;transform:translate(-50%,-50%);width:28px;height:28px;border-radius:999px;" +
    "background:#F8C9A9;color:#070707;border:2px solid #184C2E;font:700 13px/24px Inter,sans-serif;" +
    "text-align:center;cursor:pointer;pointer-events:auto;box-shadow:0 2px 8px rgba(7,7,7,.3)}" +
    ".tn-box{position:absolute;z-index:8600;width:min(300px,82vw);background:#FDFEF2;border:1px solid #184C2E;" +
    "border-radius:12px;padding:12px;box-shadow:0 10px 30px rgba(7,7,7,.3);pointer-events:auto;" +
    "font:14px/1.45 Inter,system-ui,sans-serif;color:#070707}" +
    ".tn-box textarea{width:100%;box-sizing:border-box;min-height:74px;border:1px solid #DBCCB5;border-radius:8px;" +
    "padding:8px;font:14px/1.45 Inter,sans-serif;background:#fff;color:#070707;resize:vertical}" +
    ".tn-box .tn-row{display:flex;gap:8px;margin-top:8px;justify-content:flex-end}" +
    ".tn-box button{border:none;border-radius:999px;padding:7px 14px;font:600 13px/1 Inter,sans-serif;cursor:pointer}" +
    ".tn-save{background:#45754E;color:#FDFEF2}.tn-del{background:transparent;color:#8a2b2b}" +
    ".tn-close{background:#DBCCB5;color:#070707}" +
    ".tn-panel{position:fixed;right:18px;bottom:72px;z-index:9000;width:min(340px,88vw);max-height:60vh;overflow:auto;" +
    "background:#FDFEF2;border:1px solid #184C2E;border-radius:14px;padding:14px;box-shadow:0 12px 34px rgba(7,7,7,.3);" +
    "font:14px/1.5 Inter,system-ui,sans-serif;color:#070707}" +
    ".tn-panel h4{margin:0 0 6px;font:700 15px/1.2 Inter,sans-serif;color:#184C2E}" +
    ".tn-panel .tn-hint{color:#555;font-size:12.5px;margin:0 0 10px}" +
    ".tn-item{border-top:1px solid rgba(24,76,46,.15);padding:8px 0;display:flex;gap:8px;align-items:flex-start}" +
    ".tn-item b{color:#184C2E}" +
    ".tn-copy{display:block;width:100%;margin-top:10px;background:#184C2E;color:#FDFEF2;border:none;border-radius:999px;" +
    "padding:10px;font:600 14px/1 Inter,sans-serif;cursor:pointer}" +
    ".tn-copy.ok{background:#45754E}";
  var style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);

  var layer = document.createElement("div");
  layer.className = "tn-layer";
  document.body.appendChild(layer);

  var fab = document.createElement("button");
  fab.className = "tn-fab";
  fab.type = "button";
  document.body.appendChild(fab);

  var panel = null, box = null, mode = false;

  function notes() { var a = load(); return a[page] || []; }
  function setNotes(list) { var a = load(); a[page] = list; save(a); render(); }

  function totalCount() {
    var a = load(), n = 0;
    for (var k in a) n += a[k].length;
    return n;
  }

  function fabLabel() {
    var t = totalCount();
    fab.innerHTML = (mode ? "Click the page to pin a note" : "&#9998; Leave a note") +
      (t ? ' <span class="tn-count">' + t + "</span>" : "");
  }

  function layerSize() {
    layer.style.height = document.documentElement.scrollHeight + "px";
  }

  function render() {
    layerSize();
    layer.innerHTML = "";
    notes().forEach(function (n, i) {
      var p = document.createElement("div");
      p.className = "tn-pin";
      p.textContent = i + 1;
      p.style.left = n.x + "%";
      p.style.top = n.y + "%";
      p.onclick = function (e) { e.stopPropagation(); openBox(i); };
      layer.appendChild(p);
    });
    fabLabel();
    if (panel) renderPanel();
  }

  function closeBox() { if (box) { box.remove(); box = null; } }

  function openBox(i, fresh) {
    closeBox();
    var list = notes(), n = list[i];
    box = document.createElement("div");
    box.className = "tn-box";
    var x = Math.min(Math.max(n.x, 8), 78);
    box.style.left = x + "%";
    box.style.top = "calc(" + n.y + "% + 20px)";
    var ta = document.createElement("textarea");
    ta.placeholder = "What should change here?";
    ta.value = n.t || "";
    var row = document.createElement("div");
    row.className = "tn-row";
    var del = document.createElement("button");
    del.className = "tn-del"; del.textContent = "Delete";
    del.onclick = function () { list.splice(i, 1); setNotes(list); closeBox(); };
    var ok = document.createElement("button");
    ok.className = "tn-save"; ok.textContent = "Save note";
    ok.onclick = function () {
      n.t = ta.value.trim();
      if (!n.t) { list.splice(i, 1); } else { n.d = new Date().toISOString().slice(0, 10); }
      setNotes(list); closeBox();
    };
    row.appendChild(del); row.appendChild(ok);
    box.appendChild(ta); box.appendChild(row);
    layer.appendChild(box);
    ta.focus();
    if (fresh) ta.scrollIntoView({ block: "nearest" });
  }

  function placeNote(e) {
    var doc = document.documentElement;
    var x = ((e.pageX) / doc.scrollWidth) * 100;
    var y = ((e.pageY) / doc.scrollHeight) * 100;
    var list = notes();
    list.push({ x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100, t: "", d: "" });
    setNotes(list);
    setMode(false);
    openBox(list.length - 1, true);
  }

  function setMode(on) {
    mode = on;
    document.body.classList.toggle("tn-mode", on);
    fab.classList.toggle("on", on);
    fabLabel();
  }

  document.addEventListener("click", function (e) {
    if (!mode) return;
    if (fab.contains(e.target) || (panel && panel.contains(e.target))) return;
    e.preventDefault();
    e.stopPropagation();
    placeNote(e);
  }, true);

  function formatAll() {
    var a = load(), out = "Toots & Roots demo — notes from Maddy (" +
      new Date().toLocaleDateString() + ")\n";
    var pages = Object.keys(a).filter(function (k) { return a[k].length; });
    pages.forEach(function (k) {
      out += "\n" + k + "\n";
      a[k].forEach(function (n, i) {
        out += "  " + (i + 1) + ". " + (n.t || "(empty)") +
          "  [about " + Math.round(n.y) + "% down the page]\n";
      });
    });
    return pages.length ? out : "No notes yet.";
  }

  function renderPanel() {
    panel.innerHTML = "";
    var h = document.createElement("h4");
    h.textContent = "Notes on this demo";
    var hint = document.createElement("p");
    hint.className = "tn-hint";
    hint.textContent = "Notes save in this browser only. When you're done, copy them all and text or email the lot to Jon.";
    panel.appendChild(h); panel.appendChild(hint);
    var list = notes();
    if (!list.length) {
      var e = document.createElement("p");
      e.className = "tn-hint";
      e.textContent = "No notes on this page yet — hit “Leave a note,” then click the thing you want to talk about.";
      panel.appendChild(e);
    }
    list.forEach(function (n, i) {
      var it = document.createElement("div");
      it.className = "tn-item";
      it.innerHTML = "<b>" + (i + 1) + ".</b>";
      var t = document.createElement("span");
      t.textContent = n.t || "(empty — click the pin to write it)";
      it.appendChild(t);
      it.style.cursor = "pointer";
      it.onclick = function () {
        var pin = layer.querySelectorAll(".tn-pin")[i];
        if (pin) pin.scrollIntoView({ block: "center", behavior: "smooth" });
      };
      panel.appendChild(it);
    });
    var other = totalCount() - list.length;
    if (other > 0) {
      var o = document.createElement("p");
      o.className = "tn-hint";
      o.textContent = "+ " + other + " note" + (other > 1 ? "s" : "") + " on other pages (the copy button grabs those too).";
      panel.appendChild(o);
    }
    var cp = document.createElement("button");
    cp.className = "tn-copy";
    cp.textContent = "Copy all notes for Jon";
    cp.onclick = function () {
      var txt = formatAll();
      function done() { cp.textContent = "Copied — paste it to Jon ❤"; cp.classList.add("ok"); }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(done, function () { fallback(txt, done); });
      } else { fallback(txt, done); }
    };
    panel.appendChild(cp);
  }

  function fallback(txt, done) {
    var ta = document.createElement("textarea");
    ta.value = txt;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); done(); } catch (e) { prompt("Copy these notes:", txt); }
    ta.remove();
  }

  function togglePanel() {
    if (panel) { panel.remove(); panel = null; return; }
    panel = document.createElement("div");
    panel.className = "tn-panel";
    document.body.appendChild(panel);
    renderPanel();
  }

  fab.onclick = function (e) {
    e.stopPropagation();
    if (mode) { setMode(false); return; }
    if (!notes().length && !panel) { setMode(true); return; }
    // has notes: first click opens the panel; long-press not needed — panel holds everything
    togglePanel();
    if (!panel) return;
    // add a small "new note" affordance inside panel
    var add = document.createElement("button");
    add.className = "tn-copy";
    add.style.background = "#F8C9A9";
    add.style.color = "#070707";
    add.style.marginTop = "8px";
    add.textContent = "+ Pin another note";
    add.onclick = function () { togglePanel(); setMode(true); };
    panel.appendChild(add);
  };

  addEventListener("resize", layerSize);
  render();
})();
