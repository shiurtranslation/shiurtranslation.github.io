// settings_ui.js -- the one settings panel used on every screen (gear button) and in the Host tab editor.
// Built to be used with a mouse from across the room: big buttons, no sliders, every number has - and +
// (hold the button to keep going) and a small live example beside it. Only what the owner wants
// changed is offered: bold, direction, how words appear and other colours are fixed.
"use strict";
(function () {
  const FONTS = ["Segoe UI", "Arial", "Tahoma", "Verdana", "Calibri", "Trebuchet MS", "Times New Roman", "David", "Narkisim", "Miriam", "Courier New"];
  const BORDER_COLORS = [["#2F6FED", "Blue"], ["#7C5CE0", "Purple"], ["#3CCF75", "Green"], ["#F0A93B", "Orange"], ["#E2556B", "Red"], ["#ffffff", "White"], ["#000000", "Black"]];
  const DEF = {fontSize: 5.5, lineHeight: 1.3, paraSpacing: 0.15, marginLeft: 3, marginRight: 3, marginTop: 2, marginBottom: 2, borderWidth: 0, rotate: 0,
    textColor: "#ffffff", bgColor: "#000000", borderColor: "#2F6FED", fontFamily: "Segoe UI", customFont: "", bold: false, direction: "ltr",
    invertOutside: true, wordByWord: true, typewriter: true, typingDots: true, flashChanges: true};
  // key: [label, min, max, step, how the number is shown]
  const NUM = {
    fontSize: ["Text size", 1.5, 16, 0.25, v => v.toFixed(2).replace(/0$/, "")],
    lineHeight: ["Line spacing", 0.9, 2.6, 0.05, v => v.toFixed(2)],
    paraSpacing: ["Gap after each typed line", 0, 2, 0.05, v => v.toFixed(2)],
    marginLeft: ["Left edge", 0, 40, 0.5, v => v.toFixed(1) + "%"],
    marginRight: ["Right edge", 0, 40, 0.5, v => v.toFixed(1) + "%"],
    marginTop: ["Top edge", 0, 40, 0.5, v => v.toFixed(1) + "%"],
    marginBottom: ["Bottom edge", 0, 40, 0.5, v => v.toFixed(1) + "%"],
    borderWidth: ["Frame thickness", 0, 60, 1, v => v ? v + " px" : "None"],
    rotate: ["Tilt", -15, 15, 0.1, v => (v > 0 ? "+" : "") + v.toFixed(1) + "°"]};
  const TABS = [["text", "Text"], ["colours", "Colours"], ["edges", "Margins"], ["tilt", "Tilt"]];
  // the only two colour choices (the corners around a tilted picture stay black either way)
  const SCHEMES = [["wb", "White text on black", "#000000", "#ffffff"], ["bw", "Black text on white", "#ffffff", "#000000"]];
  const remembered = {};   // the tab last open, per panel

  const CSS = `
  .sui { font: 16px/1.35 "Segoe UI", system-ui, Arial, sans-serif; color: #f2f2f2; direction: ltr; text-align: left; }
  .sui * { box-sizing: border-box; }
  .sui .su-schemes { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  .sui .su-schemes button { padding: 10px; border-radius: 14px; border: 2px solid rgba(255,255,255,.22); background: rgba(255,255,255,.05); color: inherit; cursor: pointer; display: flex; flex-direction: column; gap: 8px; align-items: stretch; font: inherit; }
  .sui .su-schemes button:hover { border-color: rgba(255,255,255,.5); }
  .sui .su-schemes button.on { border-color: #2F6FED; box-shadow: 0 0 0 3px rgba(47,111,237,.4); }
  .sui .su-schemes .su-sp { display: block; padding: 14px 10px; border-radius: 8px; font: 18px/1.3 "Segoe UI", Arial, sans-serif; text-align: center; border: 1px solid rgba(255,255,255,.2); }
  .sui .su-schemes b { font-size: 15px; text-align: center; }
  .sui .su-tabs { display: flex; flex-wrap: wrap; gap: 6px; margin: 0 0 14px; }
  .sui .su-tabs button { flex: 1 1 auto; height: 46px; padding: 0 14px; border-radius: 12px; border: 1px solid rgba(255,255,255,.22); background: rgba(255,255,255,.06);
    color: #fff; font: 600 16px "Segoe UI", system-ui, sans-serif; cursor: pointer; }
  .sui .su-tabs button:hover { background: rgba(255,255,255,.14); }
  .sui .su-tabs button.on { background: var(--su-on, #2F6FED); border-color: var(--su-line, #2F6FED); }
  .sui .su-sec { display: none; } .sui .su-sec.on { display: block; }
  .sui .su-h { margin: 16px 0 8px; font-size: 13px; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; color: #9fb0d0; }
  .sui .su-h:first-child { margin-top: 0; }
  .sui .su-num { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px 14px; padding: 10px 0; border-bottom: 1px solid rgba(255,255,255,.08); }
  .sui .su-num:last-child { border-bottom: 0; }
  .sui .su-num .su-lb { flex-basis: 100%; font-size: 15px; color: #d8d8d8; }
  .sui .su-step { display: flex; align-items: center; gap: 8px; }
  .sui .su-step button { width: 58px; height: 54px; border-radius: 12px; border: 1px solid rgba(255,255,255,.25); background: rgba(255,255,255,.1); color: #fff;
    font: 700 28px/1 "Segoe UI", system-ui, sans-serif; cursor: pointer; user-select: none; touch-action: none; }
  .sui .su-step button.su-sm { width: 50px; font-size: 15px; }
  .sui .su-step button:hover { background: rgba(255,255,255,.2); }
  .sui .su-step button:active, .sui .su-step button.su-held { background: #2F6FED; border-color: #2F6FED; }
  .sui .su-step .su-v { min-width: 84px; text-align: center; font: 700 22px "Segoe UI", system-ui, sans-serif; font-variant-numeric: tabular-nums; }
  .sui .su-ex { width: 150px; height: 84px; border-radius: 8px; overflow: hidden; position: relative; border: 1px solid rgba(255,255,255,.25); flex: none; }
  .sui .su-ex .su-t { position: absolute; left: 8px; right: 8px; bottom: 6px; white-space: normal; overflow: hidden; }
  .sui .su-ex .su-t p { margin: 0; }
  .sui .su-ex .su-m { position: absolute; background: rgba(47,111,237,.7); }
  .sui .su-ex .su-blk { position: absolute; display: flex; flex-direction: column; justify-content: flex-end; gap: 3px; overflow: hidden; }
  .sui .su-ex .su-blk i { display: block; height: 4px; border-radius: 2px; opacity: .85; }
  .sui .su-ex .su-tilt { position: absolute; inset: 10px 18px; border: 2px solid; display: grid; place-items: center; font: 700 12px sans-serif; }
  .sui .su-ex .su-lev { position: absolute; left: 0; right: 0; top: 50%; border-top: 1px dashed rgba(255,255,255,.45); }
  /* margins: the screen in miniature, with - and + on each of its four sides */
  .sui .su-mg { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; grid-template-rows: auto auto auto; gap: 8px; align-items: center; justify-items: center; }
  .sui .su-mgc { display: flex; align-items: center; gap: 6px; }
  .sui .su-mgc.vert { flex-direction: column; }
  .sui .su-mgc .su-v { min-width: 0; font-size: 17px; }
  .sui .su-mgc small { display: block; font-size: 12px; color: #a9b3cc; text-align: center; font-weight: 600; }
  .sui .su-mgc .su-w { text-align: center; line-height: 1.1; }
  .sui .su-mgc button { width: 50px; height: 50px; border-radius: 12px; border: 1px solid rgba(255,255,255,.25); background: rgba(255,255,255,.1); color: #fff;
    font: 700 26px/1 "Segoe UI", system-ui, sans-serif; cursor: pointer; user-select: none; touch-action: none; }
  .sui .su-mgc button:active, .sui .su-mgc button.su-held { background: #2F6FED; border-color: #2F6FED; }
  .sui .su-mgbox { width: 100%; max-width: 300px; aspect-ratio: 16 / 9; position: relative; border-radius: 8px; overflow: hidden; border: 1px solid rgba(255,255,255,.3); }
  .sui .su-mgbox .su-m { position: absolute; background: rgba(47,111,237,.55); }
  .sui .su-mgbox .su-blk { position: absolute; display: flex; flex-direction: column; justify-content: flex-end; gap: 4px; overflow: hidden; }
  .sui .su-mgbox .su-blk i { display: block; height: 5px; border-radius: 3px; opacity: .85; }
  .sui .su-row2 { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  .sui .su-sw { display: flex; flex-wrap: wrap; gap: 8px; }
  .sui .su-sw button { width: 50px; height: 50px; border-radius: 12px; border: 2px solid rgba(255,255,255,.3); cursor: pointer; position: relative; padding: 0; }
  .sui .su-sw button.on { outline: 3px solid #2F6FED; outline-offset: 3px; }
  .sui .su-sw button.on::after { content: "✓"; position: absolute; inset: 0; display: grid; place-items: center; font: 800 22px sans-serif; color: #2F6FED;
    text-shadow: 0 0 3px #fff, 0 0 3px #fff; }
  .sui .su-sw label.su-more { height: 50px; padding: 0 14px; border-radius: 12px; border: 1px dashed rgba(255,255,255,.4); display: inline-flex; align-items: center; gap: 8px; cursor: pointer; font-size: 14px; color: #ddd; }
  .sui .su-sw label.su-more input { width: 0; height: 0; opacity: 0; position: absolute; }
  .sui .su-styles { display: grid; grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: 8px; }
  .sui .su-styles button { height: 64px; border-radius: 12px; border: 2px solid rgba(255,255,255,.25); cursor: pointer; font: 15px "Segoe UI", sans-serif; }
  .sui .su-styles button.on { outline: 3px solid #2F6FED; outline-offset: 2px; }
  .sui .su-fonts { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 8px; }
  .sui .su-fonts button { height: 54px; border-radius: 12px; border: 1px solid rgba(255,255,255,.22); background: rgba(255,255,255,.06); color: #fff; cursor: pointer; font-size: 19px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; padding: 0 8px; }
  .sui .su-fonts button.on { background: var(--su-on, #2F6FED); border-color: var(--su-line, #2F6FED); }
  .sui .su-seg { display: flex; gap: 6px; }
  .sui .su-seg button { flex: 1; height: 54px; border-radius: 12px; border: 1px solid rgba(255,255,255,.22); background: rgba(255,255,255,.06); color: #fff; cursor: pointer; font: 16px "Segoe UI", sans-serif; }
  .sui .su-seg button.on { background: var(--su-on, #2F6FED); border-color: var(--su-line, #2F6FED); font-weight: 600; }
  .sui .su-tog { display: flex; align-items: center; justify-content: space-between; gap: 14px; width: 100%; min-height: 58px; padding: 8px 14px; margin: 0 0 8px; border-radius: 12px;
    border: 1px solid rgba(255,255,255,.16); background: rgba(255,255,255,.05); color: #eee; text-align: left; cursor: pointer; font: 15px/1.3 "Segoe UI", sans-serif; }
  .sui .su-tog:hover { background: rgba(255,255,255,.1); }
  .sui .su-tog .su-k { flex: none; width: 58px; height: 32px; border-radius: 16px; background: #555; position: relative; transition: background .15s; }
  .sui .su-tog .su-k::after { content: ""; position: absolute; top: 3px; left: 3px; width: 26px; height: 26px; border-radius: 50%; background: #fff; transition: left .15s; }
  .sui .su-tog.on .su-k { background: #3CCF75; } .sui .su-tog.on .su-k::after { left: 29px; }
  .sui .su-big { width: 100%; height: 58px; border-radius: 12px; border: 0; background: var(--su-on, #2F6FED); color: #fff; font: 600 17px "Segoe UI", sans-serif; cursor: pointer; margin: 4px 0 6px; }
  .sui .su-big:hover { filter: brightness(1.1); }
  .sui .su-plain { height: 50px; padding: 0 18px; border-radius: 12px; border: 1px solid rgba(255,255,255,.3); background: rgba(255,255,255,.06); color: #fff; font: 15px "Segoe UI", sans-serif; cursor: pointer; }
  .sui .su-plain.su-warn { border-color: #e2556b; background: #c2416f; }
  .sui input[type=text] { width: 100%; height: 50px; padding: 0 12px; border-radius: 12px; border: 1px solid rgba(255,255,255,.3); background: rgba(0,0,0,.35); color: #fff; font: 16px "Segoe UI", sans-serif; }
  .sui .su-note { font-size: 13px; color: #a9a9a9; margin: 6px 0 0; }
  .sui.compact .su-ex { width: 120px; height: 68px; }
  .sui.compact .su-step button { width: 50px; height: 48px; }
  .sui.compact .su-step .su-v { min-width: 70px; font-size: 19px; }
  @media (max-width: 470px) { .sui .su-ex { width: 104px; height: 60px; } .sui .su-step { gap: 6px; } .sui .su-step button { width: 52px; height: 52px; }
    .sui .su-step button.su-sm { width: 44px; } .sui .su-step .su-v { min-width: 60px; font-size: 20px; } .sui .su-tabs button { height: 48px; padding: 0 10px; font-size: 15px; }
    .sui .su-fonts, .sui .su-styles { grid-template-columns: 1fr 1fr; } .sui .su-sw button { width: 46px; height: 46px; } }
  `;

  function esc(s) { return String(s).replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c])); }
  function addCss() {
    if (document.getElementById("suiCss")) return;
    const st = document.createElement("style"); st.id = "suiCss"; st.textContent = CSS; document.head.appendChild(st);
  }
  const num = (s, k) => (typeof s[k] === "number" && isFinite(s[k]) ? s[k] : DEF[k]);
  const fontOf = s => `"${String((s.customFont && s.customFont.trim()) || s.fontFamily || "Segoe UI").replace(/["\\]/g, "")}", "Segoe UI", Arial, sans-serif`;

  // ---- the little live examples beside each number ----
  function example(kind, s) {
    const bg = esc(s.bgColor || "#000"), fg = esc(s.textColor || "#fff"), ff = esc(fontOf(s)), wt = 400;
    const base = `background:${bg};`;
    const txt = `color:${fg};font-family:${ff};font-weight:${wt};direction:${s.direction === "rtl" ? "rtl" : "ltr"};`;
    const fs = num(s, "fontSize"), lh = num(s, "lineHeight"), ps = num(s, "paraSpacing");
    if (kind === "fontSize")   // a third of the screen, at true proportion: how big the letters are and how much fits
      return `<div class="su-ex" style="${base}"><div class="su-t" style="${txt}font-size:${(fs * 2.5).toFixed(1)}px;line-height:1.1;white-space:nowrap">Shiur Aa</div></div>`;
    if (kind === "lineHeight")
      return `<div class="su-ex" style="${base}"><div class="su-t" style="${txt}font-size:12px;line-height:${lh};white-space:nowrap">First line<br>Second line<br>Third line</div></div>`;
    if (kind === "paraSpacing")
      return `<div class="su-ex" style="${base}"><div class="su-t" style="${txt}font-size:12px;line-height:${lh}"><p style="margin-bottom:${ps}em">First typed line</p><p>Second typed line</p></div></div>`;
    if (kind === "margins") {   // the whole screen in miniature: the four margins in blue, the text between them
      const z = v => Math.min(45, v * 2);
      const L = z(num(s, "marginLeft")), R = z(num(s, "marginRight")), T = z(num(s, "marginTop")), B = z(num(s, "marginBottom"));
      const lines = [64, 90, 82, 55].map(w => `<i style="width:${w}%;background:${fg}"></i>`).join("");
      return `<div style="position:absolute;inset:0;${base}"><div class="su-m" style="left:0;top:0;bottom:0;width:${L}%"></div><div class="su-m" style="right:0;top:0;bottom:0;width:${R}%"></div>
        <div class="su-m" style="left:0;right:0;top:0;height:${T}%"></div><div class="su-m" style="left:0;right:0;bottom:0;height:${B}%"></div>
        <div class="su-blk" style="left:${L}%;right:${R}%;top:${T}%;bottom:${B}%">${lines}</div></div>`;
    }
    if (kind && kind.startsWith("margin")) {   // the whole screen in miniature, the edge being changed in blue
      // shown twice as wide as on the real screen, so a small change is easy to see
      const z = v => Math.min(45, v * 2);
      const L = z(num(s, "marginLeft")), R = z(num(s, "marginRight")), T = z(num(s, "marginTop")), B = z(num(s, "marginBottom"));
      const hi = {marginLeft: `left:0;top:0;bottom:0;width:${L}%`, marginRight: `right:0;top:0;bottom:0;width:${R}%`,
        marginTop: `left:0;right:0;top:0;height:${T}%`, marginBottom: `left:0;right:0;bottom:0;height:${B}%`}[kind];
      const lines = [70, 92, 85, 60].map(w => `<i style="width:${w}%;background:${fg}"></i>`).join("");
      return `<div class="su-ex" style="${base}"><div class="su-m" style="${hi}"></div><div class="su-blk" style="left:${L}%;right:${R}%;top:${T}%;bottom:${B}%">${lines}</div></div>`;
    }
    if (kind === "borderWidth") {
      const w = num(s, "borderWidth"), px = w ? Math.max(1, Math.round(w / 4)) : 0;
      return `<div class="su-ex" style="${base}box-shadow:inset 0 0 0 ${px}px ${esc(s.borderColor || "#2F6FED")}"><div class="su-t" style="${txt}font-size:12px">${w ? "Frame around the screen" : "No frame"}</div></div>`;
    }
    if (kind === "rotate") {
      const d = num(s, "rotate");
      return `<div class="su-ex" style="background:#000"><div class="su-lev"></div><div class="su-tilt" style="background:${bg};color:${fg};border-color:${fg};transform:rotate(${d}deg)">${d ? (d > 0 ? "↻ " : "↺ ") + Math.abs(d).toFixed(1) + "°" : "Straight"}</div></div>`;
    }
    return "";
  }

  function build(host, opt) {
    // opt: {get() -> settings, set(patch), id, tilt() (opens the tilt tool; optional), reset() (optional), compact, note}
    addCss();
    const id = opt.id || "p";
    const root = document.createElement("div");
    root.className = "sui" + (opt.compact ? " compact" : "");
    const TABS2 = opt.extraTab ? TABS.concat([[opt.extraTab.key || "lang", opt.extraTab.label]]) : TABS;
    const tabsHtml = TABS2.map(([k, t]) => `<button data-tab="${k}">${t}</button>`).join("");
    const stepRow = (k, extra) => {
      const [label] = NUM[k];
      return `<div class="su-num" data-k="${k}"><div class="su-lb">${label}</div><div class="su-step">${extra ? `<button class="su-sm" data-d="-10" title="10 steps less">−1°</button>` : ""}<button data-d="-1" title="Less">−</button>
        <span class="su-v"></span><button data-d="1" title="More">+</button>${extra ? `<button class="su-sm" data-d="10" title="10 steps more">+1°</button>` : ""}</div><div class="su-exw" data-ex="${k}"></div></div>`;
    };
    // one side of the margins picture: its name, - value +
    const mg = (k, name, vert) => vert
      ? `<div class="su-mgc vert" data-k="${k}"><button data-d="1" title="Wider ${name.toLowerCase()} margin">+</button><div class="su-w"><small>${name}</small><span class="su-v"></span></div><button data-d="-1" title="Narrower ${name.toLowerCase()} margin">−</button></div>`
      : `<div class="su-mgc" data-k="${k}"><button data-d="-1" title="Narrower ${name.toLowerCase()} margin">−</button><div class="su-w"><small>${name}</small><span class="su-v"></span></div><button data-d="1" title="Wider ${name.toLowerCase()} margin">+</button></div>`;
    const swatches = (key, list) => `<div class="su-sw" data-sw="${key}">${list.map(([c, n]) => `<button data-c="${c}" title="${n}" style="background:${c}"></button>`).join("")}</div>`;
    root.innerHTML = `<div class="su-tabs">${tabsHtml}</div>
      <div class="su-sec" data-sec="text">
        ${stepRow("fontSize")}${stepRow("lineHeight")}
        <div class="su-h">Font</div><div class="su-fonts">${FONTS.map(f => `<button data-font="${esc(f)}" style="font-family:'${esc(f)}'">${esc(f)}</button>`).join("")}</div>
      </div>
      <div class="su-sec" data-sec="colours">
        <div class="su-schemes">${SCHEMES.map(([k, n, bg, fg]) => `<button data-scheme="${k}"><span class="su-sp" style="background:${bg};color:${fg}">Shalom aleichem<br>Shalom aleichem</span><b>${n}</b></button>`).join("")}</div>
        <p class="su-note">The corners around a tilted picture stay black with either choice.</p>
      </div>
      <div class="su-sec" data-sec="edges">
        <div class="su-h">Margins: the space between the text and each side of the screen</div>
        <div class="su-mg">
          <span></span>${mg("marginTop", "Top", false)}<span></span>
          ${mg("marginLeft", "Left", true)}<div class="su-mgbox" data-ex="margins"></div>${mg("marginRight", "Right", true)}
          <span></span>${mg("marginBottom", "Bottom", false)}<span></span>
        </div>
        <p class="su-note">+ makes that margin wider (the text moves away from that side), − makes it narrower. Hold a button to keep going.</p>
      </div>
      <div class="su-sec" data-sec="tilt">
        ${stepRow("rotate", true)}
        <div class="su-seg" style="margin:6px 0 4px"><button data-act="straight">Make it straight (0°)</button></div>
        <p class="su-note">The corners left around a tilted picture are always black.</p>
      </div>
      ${opt.extraTab ? `<div class="su-sec" data-sec="${opt.extraTab.key || "lang"}"></div>` : ""}
      ${opt.note ? `<p class="su-note su-foot">${esc(opt.note)}</p>` : ""}`;
    host.appendChild(root);
    if (opt.extraTab && opt.extraTab.mount) opt.extraTab.mount(root.querySelector(`[data-sec="${opt.extraTab.key || "lang"}"]`));

    let tab = remembered[id] || "text";
    function showTab(k) {
      tab = remembered[id] = k;
      for (const b of root.querySelectorAll("[data-tab]")) b.classList.toggle("on", b.dataset.tab === k);
      for (const s of root.querySelectorAll("[data-sec]")) s.classList.toggle("on", s.dataset.sec === k);
    }
    showTab(tab);

    const S = () => Object.assign({}, DEF, opt.get() || {});
    function stepBy(k, n) {
      const [, mn, mx, st] = NUM[k], s = S();
      let v = num(s, k) + n * st;
      v = Math.max(mn, Math.min(mx, Math.round(v / st) * st));
      v = +v.toFixed(2);
      if (k === "rotate" && Math.abs(v) < 0.05) v = 0;
      opt.set({[k]: v}); sync();
    }
    function allEdges(n) {
      const s = S(), p = {};
      for (const k of ["marginLeft", "marginRight", "marginTop", "marginBottom"]) p[k] = +Math.max(0, Math.min(40, num(s, k) + n * 0.5)).toFixed(1);
      opt.set(p); sync();
    }
    // hold a - or + button to keep going (slowly at first, then faster)
    let hold = null;
    function stopHold() { if (hold) { clearTimeout(hold.t); hold.b.classList.remove("su-held"); hold = null; } }
    root.addEventListener("pointerdown", e => {
      const b = e.target.closest("[data-d],[data-all]"); if (!b || e.button !== 0) return;
      e.preventDefault();
      const go = () => b.dataset.all ? allEdges(+b.dataset.all) : stepBy(b.closest("[data-k]").dataset.k, +b.dataset.d);
      go(); stopHold();
      hold = {b, n: 0}; b.classList.add("su-held");
      const again = () => { if (!hold) return; go(); hold.n++; hold.t = setTimeout(again, hold.n < 6 ? 140 : 60); };
      hold.t = setTimeout(again, 450);
      try { b.setPointerCapture(e.pointerId); } catch (x) {}
    });
    root.addEventListener("pointerup", stopHold); root.addEventListener("pointercancel", stopHold); root.addEventListener("lostpointercapture", stopHold);
    root.addEventListener("click", e => {
      const t = e.target.closest("button"); if (!t) return;
      if (t.dataset.tab) return showTab(t.dataset.tab);
      if (t.dataset.d || t.dataset.all) return;   // handled on pointerdown
      if (t.dataset.c) { opt.set({[t.closest("[data-sw]").dataset.sw]: t.dataset.c}); return sync(); }
      if (t.dataset.scheme) { const m = SCHEMES.find(x => x[0] === t.dataset.scheme); opt.set({bgColor: m[2], textColor: m[3]}); return sync(); }
      if (t.dataset.font) { opt.set({fontFamily: t.dataset.font, customFont: ""}); return sync(); }
      if (t.dataset.val !== undefined) {
        const k = t.closest("[data-seg]").dataset.seg;
        opt.set({[k]: k === "bold" ? t.dataset.val === "1" : t.dataset.val}); return sync();
      }
      if (t.dataset.tog) { const s = S(); opt.set({[t.dataset.tog]: s[t.dataset.tog] === false}); return sync(); }
      const a = t.dataset.act;
      if (a === "straight") { opt.set({rotate: 0}); return sync(); }
      if (a === "reset" && opt.reset) {
        if (t.classList.contains("su-warn")) { t.classList.remove("su-warn"); t.textContent = "Reset everything on this screen to the defaults"; opt.reset(); return; }
        t.classList.add("su-warn"); t.textContent = "Click again to reset everything";
        setTimeout(() => { t.classList.remove("su-warn"); t.textContent = "Reset everything on this screen to the defaults"; }, 4000);
      }
    });
    root.addEventListener("input", e => {
      const t = e.target;
      if (t.dataset.pick) opt.set({[t.dataset.pick]: t.value});
    });
    root.addEventListener("change", e => {
      const t = e.target;
      if (t.dataset.text) opt.set({[t.dataset.text]: t.value});
      sync();
    });

    let lastSig = "";
    function sync() {
      const s = S();
      const sig = JSON.stringify(s);
      if (sig === lastSig) return;
      lastSig = sig;
      for (const row of root.querySelectorAll(".su-num[data-k], .su-mgc[data-k]")) {
        const k = row.dataset.k; row.querySelector(".su-v").textContent = NUM[k][4](num(s, k));
      }
      for (const w of root.querySelectorAll("[data-ex]")) w.innerHTML = example(w.dataset.ex, s);
      for (const g of root.querySelectorAll("[data-sw]")) {
        const cur = String(s[g.dataset.sw] || "").toLowerCase();
        for (const b of g.querySelectorAll("[data-c]")) b.classList.toggle("on", b.dataset.c.toLowerCase() === cur);
        const pk = g.querySelector("input[type=color]"); if (pk && document.activeElement !== pk && /^#[0-9a-f]{6}$/i.test(cur)) pk.value = cur;
      }
      const light = String(s.bgColor).toLowerCase() === "#ffffff";
      for (const b of root.querySelectorAll("[data-scheme]")) b.classList.toggle("on", (b.dataset.scheme === "bw") === light);
      for (const b of root.querySelectorAll("[data-font]")) b.classList.toggle("on", !String(s.customFont || "").trim() && b.dataset.font === s.fontFamily);
      for (const g of root.querySelectorAll("[data-seg]")) {
        const k = g.dataset.seg, v = k === "bold" ? (s.bold ? "1" : "0") : String(s[k]);
        for (const b of g.querySelectorAll("[data-val]")) b.classList.toggle("on", b.dataset.val === v);
      }
      for (const b of root.querySelectorAll("[data-tog]")) b.classList.toggle("on", s[b.dataset.tog] !== false);
      const ti = root.querySelector("[data-text]"); if (ti && document.activeElement !== ti) ti.value = s.customFont || "";
    }
    sync();
    return {root, sync, showTab, refresh() { lastSig = ""; sync(); }};
  }

  window.SettingsUI = {build, DEF};
})();
