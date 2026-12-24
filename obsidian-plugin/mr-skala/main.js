"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/main.ts
var main_exports = {};
__export(main_exports, {
  default: () => MrSkalaPlugin
});
module.exports = __toCommonJS(main_exports);
var import_obsidian = require("obsidian");

// src/skala-core.ts
var DEFAULT_NOTE = "Narz\u0119dzie ma charakter pomocniczy i nie zast\u0119puje oceny klinicznej ani decyzji lekarza.";
var COLORS = ["zielony", "zolty", "pomaranczowy", "czerwony"];
var uid = 0;
function num(s) {
  return Number(String(s).trim().replace(",", "."));
}
function fmtScore(n) {
  return Number(n.toFixed(2)).toString().replace(".", ",");
}
function splitPipes(s) {
  return s.split("|").map((x) => x.trim()).filter((x) => x.length > 0);
}
function tableKey(s) {
  return s.trim().toLowerCase().replace(/[–—]/g, "-").replace(/\s+/g, " ");
}
function parseBucket(token) {
  var _a;
  const eq = token.lastIndexOf("=");
  const label = (eq >= 0 ? token.slice(0, eq) : token).trim();
  const m = token.slice(eq + 1).trim().match(/^(\d+)(?:\s*[-–—]\s*(\d+))?$/);
  return m ? { label, min: Number(m[1]), max: Number((_a = m[2]) != null ? _a : m[1]) } : null;
}
function lookup(scale, sums) {
  const idx = scale.axes.map((a, i) => a.buckets.findIndex((b) => sums[i] >= b.min && sums[i] <= b.max));
  const labels = scale.axes.map((a, i) => {
    var _a, _b;
    return (_b = (_a = a.buckets[idx[i]]) == null ? void 0 : _a.label) != null ? _b : "?";
  });
  if (idx.includes(-1)) return { value: null, labels };
  const row = scale.rows.get(labels.slice(0, -1).map(tableKey).join("|"));
  const value = row == null ? void 0 : row[idx[idx.length - 1]];
  return { value: value === void 0 || Number.isNaN(value) ? null : value, labels };
}
function parseScale(src) {
  const scale = {
    title: "",
    desc: "",
    note: DEFAULT_NOTE,
    source: "",
    questions: [],
    bands: [],
    diagnoses: [],
    axes: [],
    rows: /* @__PURE__ */ new Map(),
    unit: ""
  };
  let defaultOptions = ["Tak", "Nie"];
  let curDx = null;
  let curCrit = null;
  let cond;
  const ensureDx = () => {
    if (!curDx) {
      curDx = {
        name: scale.title || "Rozpoznanie",
        criteria: [],
        hintsTitle: "",
        hints: [],
        metText: "",
        unmetText: ""
      };
      scale.diagnoses.push(curDx);
    }
    return curDx;
  };
  for (const rawLine of src.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#") || line.startsWith("//")) continue;
    let m;
    if (m = line.match(/^skala\s*:\s*(.+)$/i)) {
      scale.title = m[1].trim();
    } else if (m = line.match(/^opis\s*:\s*(.+)$/i)) {
      scale.desc = m[1].trim();
    } else if (m = line.match(/^uwaga\s*:\s*(.+)$/i)) {
      scale.note = m[1].trim();
    } else if (m = line.match(/^(?:zrodlo|źródło)\s*:\s*(.+)$/i)) {
      scale.source = m[1].trim();
    } else if (m = line.match(/^jednostka\s*:\s*(.+)$/i)) {
      scale.unit = m[1].trim();
    } else if (m = line.match(/^je(?:s|ś)li\s*:\s*(.+)$/i)) {
      const [qText, optText] = m[1].split("=").map(tableKey);
      const q = scale.questions.findIndex((x) => tableKey(x.text) === qText);
      const opt = q >= 0 ? scale.questions[q].options.findIndex((o) => tableKey(o) === optText) : -1;
      cond = opt >= 0 ? { q, opt } : void 0;
    } else if (m = line.match(/^grupa\s*:\s*(.+)$/i)) {
      cond = void 0;
      const [name, ...rest] = splitPipes(m[1]);
      const buckets = rest.map(parseBucket).filter((b) => b !== null);
      scale.axes.push({ name, buckets });
    } else if (m = line.match(/^wiersz\s+([^:]+):\s*(.+)$/i)) {
      scale.rows.set(m[1].split(",").map(tableKey).join("|"), splitPipes(m[2]).map(num));
    } else if (m = line.match(/^rozpoznanie\s*:\s*(.+)$/i)) {
      curDx = null;
      curCrit = null;
      ensureDx().name = m[1].trim();
    } else if (m = line.match(/^kryterium\s*:\s*(.+)$/i)) {
      const parts = m[1].split("|").map((x) => x.trim());
      const spec = parts.slice(1).join(" ");
      let min = null;
      const mm = spec.match(/(?:min\.?|≥|>=)\s*(\d+)/i);
      if (mm && !/wszystk/i.test(spec)) min = Number(mm[1]);
      curCrit = { label: parts[0], min, items: [] };
      ensureDx().criteria.push(curCrit);
    } else if (m = line.match(/^wskaz(?:o|ó)wki\s*:\s*(.+)$/i)) {
      ensureDx().hintsTitle = m[1].trim();
    } else if (m = line.match(/^wskaz(?:o|ó)wka\s*:\s*(.+)$/i)) {
      ensureDx().hints.push(m[1].trim());
    } else if (m = line.match(/^(?:spelnione|spełnione)\s*:\s*(.+)$/i)) {
      ensureDx().metText = m[1].trim();
    } else if (m = line.match(/^(?:niespelnione|niespełnione)\s*:\s*(.+)$/i)) {
      ensureDx().unmetText = m[1].trim();
    } else if (m = line.match(/^opcje\s*:\s*(.+)$/i)) {
      const opts = splitPipes(m[1]);
      if (opts.length >= 2) defaultOptions = opts;
    } else if (m = line.match(/^wynik\s+(-?\d+(?:[.,]\d+)?)\s*(?:-|–|—)\s*(-?\d+(?:[.,]\d+)?)\s*:\s*(.+)$/i)) {
      pushBand(scale, num(m[1]), num(m[2]), m[3]);
    } else if (m = line.match(/^wynik\s+(-?\d+(?:[.,]\d+)?)\s*\+\s*:\s*(.+)$/i)) {
      pushBand(scale, num(m[1]), Infinity, m[2]);
    } else if (m = line.match(/^wynik\s+(-?\d+(?:[.,]\d+)?)\s*:\s*(.+)$/i)) {
      pushBand(scale, num(m[1]), num(m[1]), m[2]);
    } else if (curCrit && (m = line.match(/^[-*]\s+(.+)$/))) {
      curCrit.items.push(m[1].trim());
    } else if (m = line.match(/^(?:[-*]\s+|pytanie\s*:\s*)(.+)$/i)) {
      let body = m[1];
      let points = null;
      const arrow = body.lastIndexOf("=>");
      if (arrow !== -1) {
        const parsed = splitPipes(body.slice(arrow + 2)).map(num);
        if (parsed.length > 0 && parsed.every((n) => !Number.isNaN(n))) {
          points = parsed;
          body = body.slice(0, arrow).trim();
        }
      }
      let options = defaultOptions;
      const own = body.match(/^(.*)\[([^\]]+)\]\s*$/);
      if (own) {
        const parsedOpts = splitPipes(own[2]);
        if (parsedOpts.length >= 2) {
          options = parsedOpts;
          body = own[1].trim();
        }
      }
      const finalPoints = options.map((_, i) => points && points[i] !== void 0 ? points[i] : i);
      const axis = scale.axes.length > 0 ? scale.axes.length - 1 : void 0;
      scale.questions.push({ text: body, options, points: finalPoints, axis, cond });
    }
  }
  scale.diagnoses = scale.diagnoses.filter((d) => d.criteria.some((c) => c.items.length > 0));
  if (scale.questions.length === 0 && scale.diagnoses.length === 0) return null;
  scale.bands.sort((a, b) => a.min - b.min);
  assignColors(scale.bands);
  return scale;
}
function pushBand(scale, min, max, rest) {
  var _a;
  const parts = rest.split("|").map((x) => x.trim());
  let color = "";
  if (parts.length >= 3 && COLORS.includes(parts[parts.length - 1].toLowerCase())) {
    color = parts.pop().toLowerCase();
  }
  scale.bands.push({ min, max, label: (_a = parts[0]) != null ? _a : "", desc: parts.slice(1).join(" | "), color });
}
function assignColors(bands) {
  const n = bands.length;
  bands.forEach((b, i) => {
    if (b.color) return;
    const idx = n <= 1 ? 0 : Math.round(i * (COLORS.length - 1) / (n - 1));
    b.color = COLORS[idx];
  });
}
function appendRich(parent, text) {
  text.split(/(\*\*[^*]+\*\*)/g).forEach((chunk) => {
    if (!chunk) return;
    if (chunk.startsWith("**") && chunk.endsWith("**")) {
      const strong = document.createElement("strong");
      strong.textContent = chunk.slice(2, -2);
      parent.appendChild(strong);
    } else {
      parent.appendChild(document.createTextNode(chunk));
    }
  });
}
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== void 0) node.textContent = text;
  return node;
}
function maxScore(scale) {
  return scale.questions.reduce((sum, q) => sum + Math.max(...q.points), 0);
}
function printScale(root, title, blank) {
  const clone = root.cloneNode(true);
  const src = root.querySelectorAll("input[type=radio]");
  const dst = clone.querySelectorAll("input[type=radio]");
  dst.forEach((d, i) => {
    var _a;
    if (!blank && ((_a = src[i]) == null ? void 0 : _a.checked)) d.setAttribute("checked", "");
    else d.removeAttribute("checked");
  });
  if (blank) {
    clone.classList.add("mr-skala--blank");
    clone.querySelectorAll("fieldset[hidden]").forEach((f) => f.hidden = false);
  }
  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden";
  document.body.appendChild(iframe);
  const doc = iframe.contentDocument;
  const win = iframe.contentWindow;
  if (!doc || !win) {
    iframe.remove();
    return;
  }
  doc.open();
  doc.write("<!doctype html><html><head><meta charset='utf-8'></head><body></body></html>");
  doc.close();
  doc.title = title || "Skala";
  document.querySelectorAll('style, link[rel="stylesheet"]').forEach((n) => doc.head.appendChild(n.cloneNode(true)));
  doc.body.appendChild(clone);
  const cleanup = () => iframe.remove();
  win.addEventListener("afterprint", cleanup);
  setTimeout(() => {
    win.focus();
    win.print();
    setTimeout(cleanup, 6e4);
  }, 500);
}
function buildScoring(scale) {
  const id = `mr-skala-${++uid}`;
  const root = el("div", "mr-skala");
  const answers = scale.questions.map(() => null);
  const picked = scale.questions.map(() => null);
  const qEls = [];
  const numEls = [];
  const isShown = (i) => {
    const c = scale.questions[i].cond;
    return !c || picked[c.q] === c.opt;
  };
  const max = maxScore(scale);
  if (scale.title) root.appendChild(el("h3", "mr-skala-title", scale.title));
  if (scale.desc) root.appendChild(el("p", "mr-skala-desc", scale.desc));
  const meta = el("div", "mr-skala-print-meta");
  meta.appendChild(el("span", void 0, "Pacjent: ______________________________"));
  meta.appendChild(el("span", void 0, "Data: ______________"));
  root.appendChild(meta);
  const progress = el("div", "mr-skala-progress");
  const bar = el("div", "mr-skala-progress-bar");
  progress.appendChild(bar);
  root.appendChild(progress);
  const form = el("div", "mr-skala-questions");
  const result = el("div", "mr-skala-result");
  result.setAttribute("role", "status");
  result.setAttribute("aria-live", "polite");
  result.hidden = true;
  const status = el("p", "mr-skala-status");
  function update() {
    var _a;
    let total = 0;
    scale.questions.forEach((_q, i) => {
      const shown = isShown(i);
      qEls[i].hidden = !shown;
      if (shown) {
        numEls[i].textContent = `${++total}.`;
        return;
      }
      answers[i] = null;
      picked[i] = null;
      qEls[i].querySelectorAll("input[type=radio]").forEach((r) => r.checked = false);
    });
    const done = answers.filter((a) => a !== null).length;
    bar.style.width = `${done / total * 100}%`;
    if (done < total) {
      status.textContent = `Odpowiedziano na ${done} z ${total} pyta\u0144`;
      result.hidden = true;
      return;
    }
    status.textContent = `Odpowiedziano na wszystkie pytania (${total})`;
    let score = answers.reduce((s, a) => s + (a != null ? a : 0), 0);
    let details = "";
    if (scale.axes.length > 0) {
      const sums = scale.axes.map(() => 0);
      scale.questions.forEach((q, i) => {
        var _a2, _b;
        return sums[(_a2 = q.axis) != null ? _a2 : 0] += (_b = answers[i]) != null ? _b : 0;
      });
      const found = lookup(scale, sums);
      details = scale.axes.map((a, i) => `${a.name}: ${found.labels[i]}`).join(" \xB7 ");
      if (found.value === null) {
        result.replaceChildren(el("p", "mr-skala-band-desc", `Brak warto\u015Bci w tabeli (${details}).`));
        result.hidden = false;
        result.dataset.color = "zolty";
        return;
      }
      score = found.value;
    }
    const band = scale.bands.find((b) => score >= b.min && score <= b.max);
    result.replaceChildren();
    result.hidden = false;
    result.dataset.color = (_a = band == null ? void 0 : band.color) != null ? _a : "zolty";
    const scoreText = details ? `Wynik: ${fmtScore(score)}${scale.unit}` : `Wynik: ${fmtScore(score)} / ${fmtScore(max)} pkt`;
    result.appendChild(el("div", "mr-skala-score", scoreText));
    if (details) result.appendChild(el("p", "mr-skala-band-desc", details));
    if (band) {
      const label = el("div", "mr-skala-band");
      appendRich(label, band.label);
      result.appendChild(label);
      if (band.desc) {
        const d = el("p", "mr-skala-band-desc");
        appendRich(d, band.desc);
        result.appendChild(d);
      }
    } else if (scale.bands.length > 0) {
      result.appendChild(el("p", "mr-skala-band-desc", "Brak zdefiniowanej interpretacji dla tego wyniku."));
    }
    const reset = el("button", "mr-skala-reset", "Wyczy\u015B\u0107 odpowiedzi");
    reset.type = "button";
    reset.addEventListener("click", () => {
      answers.fill(null);
      picked.fill(null);
      form.querySelectorAll("input[type=radio]").forEach((r) => r.checked = false);
      update();
      root.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    result.appendChild(reset);
  }
  scale.questions.forEach((q, qi) => {
    const fs = el("fieldset", "mr-skala-q");
    const legend = el("legend", "mr-skala-q-text");
    const numEl = el("span", "mr-skala-q-num", `${qi + 1}.`);
    legend.appendChild(numEl);
    qEls[qi] = fs;
    numEls[qi] = numEl;
    appendRich(legend, ` ${q.text}`);
    fs.appendChild(legend);
    const opts = el("div", "mr-skala-options");
    q.options.forEach((label, oi) => {
      const wrap = el("label", "mr-skala-option");
      const input = el("input");
      input.type = "radio";
      input.name = `${id}-q${qi}`;
      input.value = String(oi);
      input.addEventListener("change", () => {
        answers[qi] = q.points[oi];
        picked[qi] = oi;
        update();
      });
      wrap.appendChild(input);
      wrap.appendChild(el("span", "mr-skala-option-label", label));
      opts.appendChild(wrap);
    });
    fs.appendChild(opts);
    form.appendChild(fs);
  });
  root.appendChild(form);
  root.appendChild(status);
  root.appendChild(result);
  const actions = el("div", "mr-skala-actions");
  const printBtn = el("button", "mr-skala-action", "Drukuj");
  printBtn.type = "button";
  printBtn.addEventListener("click", () => printScale(root, scale.title, false));
  const blankBtn = el("button", "mr-skala-action", "Drukuj pust\u0105 ankiet\u0119");
  blankBtn.type = "button";
  blankBtn.addEventListener("click", () => printScale(root, scale.title, true));
  actions.appendChild(printBtn);
  actions.appendChild(blankBtn);
  root.appendChild(actions);
  const foot = el("p", "mr-skala-note");
  foot.textContent = scale.note + (scale.source ? ` \u0179r\xF3d\u0142o: ${scale.source}.` : "");
  root.appendChild(foot);
  update();
  return root;
}
function build(scale) {
  return scale.diagnoses.length > 0 ? buildCriteria(scale) : buildScoring(scale);
}
function buildCriteria(scale) {
  const id = `mr-skala-${++uid}`;
  const root = el("div", "mr-skala mr-skala--criteria");
  if (scale.title) root.appendChild(el("h3", "mr-skala-title", scale.title));
  if (scale.desc) root.appendChild(el("p", "mr-skala-desc", scale.desc));
  const meta = el("div", "mr-skala-print-meta");
  meta.appendChild(el("span", void 0, "Pacjent: ______________________________"));
  meta.appendChild(el("span", void 0, "Data: ______________"));
  root.appendChild(meta);
  const progress = el("div", "mr-skala-progress");
  const bar = el("div", "mr-skala-progress-bar");
  progress.appendChild(bar);
  root.appendChild(progress);
  const answers = scale.diagnoses.map(
    (d) => d.criteria.map((c) => c.items.map(() => null))
  );
  const critStatusEls = [];
  const dxResultEls = [];
  const status = el("p", "mr-skala-status");
  const body = el("div", "mr-skala-dxs");
  scale.diagnoses.forEach((dx, di) => {
    const section = el("section", "mr-skala-dx");
    section.appendChild(el("h4", "mr-skala-dx-title", dx.name));
    critStatusEls[di] = [];
    dx.criteria.forEach((crit, ci) => {
      const box = el("div", "mr-skala-crit");
      const head = el("div", "mr-skala-crit-head");
      head.appendChild(el("span", "mr-skala-crit-title", crit.label));
      const n = crit.items.length;
      if (crit.min !== null) {
        head.appendChild(el("span", "mr-skala-crit-req", `wymagane: \u2265${crit.min} z ${n}`));
      } else if (n > 1) {
        head.appendChild(el("span", "mr-skala-crit-req", "wymagane: wszystkie"));
      }
      const st = el("span", "mr-skala-crit-status");
      head.appendChild(st);
      critStatusEls[di][ci] = st;
      box.appendChild(head);
      crit.items.forEach((text, ii) => {
        const fs = el("fieldset", "mr-skala-q mr-skala-q--item");
        const legend = el("legend", "mr-skala-q-text");
        appendRich(legend, text);
        fs.appendChild(legend);
        const opts = el("div", "mr-skala-options");
        ["Tak", "Nie"].forEach((label, oi) => {
          const wrap = el("label", "mr-skala-option");
          const input = el("input");
          input.type = "radio";
          input.name = `${id}-d${di}-c${ci}-i${ii}`;
          input.value = String(oi);
          input.addEventListener("change", () => {
            answers[di][ci][ii] = oi === 0;
            update();
          });
          wrap.appendChild(input);
          wrap.appendChild(el("span", "mr-skala-option-label", label));
          opts.appendChild(wrap);
        });
        fs.appendChild(opts);
        box.appendChild(fs);
      });
      section.appendChild(box);
    });
    const res = el("div", "mr-skala-dx-result");
    res.setAttribute("role", "status");
    res.setAttribute("aria-live", "polite");
    dxResultEls[di] = res;
    section.appendChild(res);
    if (dx.hints.length > 0) {
      const hints = el("div", "mr-skala-hints");
      if (dx.hintsTitle) hints.appendChild(el("div", "mr-skala-hints-title", dx.hintsTitle));
      const ul = el("ul", "mr-skala-hints-list");
      dx.hints.forEach((h) => {
        const li = el("li");
        appendRich(li, h);
        ul.appendChild(li);
      });
      hints.appendChild(ul);
      section.appendChild(hints);
    }
    body.appendChild(section);
  });
  function critState(crit, a) {
    var _a;
    const yes = a.filter((x) => x === true).length;
    const unknown = a.filter((x) => x === null).length;
    const need = (_a = crit.min) != null ? _a : crit.items.length;
    if (yes >= need) return { state: "met", yes };
    if (yes + unknown < need) return { state: "unmet", yes };
    return { state: "pending", yes };
  }
  function update() {
    let done = 0;
    let total = 0;
    answers.forEach((dxA) => dxA.forEach((cA) => cA.forEach((x) => (total++, x !== null && done++))));
    bar.style.width = `${total ? done / total * 100 : 0}%`;
    status.textContent = `Odpowiedziano na ${done} z ${total} pyta\u0144`;
    scale.diagnoses.forEach((dx, di) => {
      let metCount = 0;
      let anyUnmet = false;
      dx.criteria.forEach((crit, ci) => {
        const { state, yes } = critState(crit, answers[di][ci]);
        const n = crit.items.length;
        const stEl = critStatusEls[di][ci];
        stEl.dataset.state = state;
        const label = state === "met" ? "\u2714 spe\u0142nione" : state === "unmet" ? "\u2718 niespe\u0142nione" : "\u2026 w trakcie";
        stEl.textContent = `${label} (Tak: ${yes}/${n})`;
        if (state === "met") metCount++;
        if (state === "unmet") anyUnmet = true;
      });
      const res = dxResultEls[di];
      res.replaceChildren();
      let dState = "pending";
      if (anyUnmet) dState = "unmet";
      else if (metCount === dx.criteria.length) dState = "met";
      res.dataset.state = dState;
      let text;
      if (dState === "met") {
        text = dx.metText || `Spe\u0142nione kryteria rozpoznania: ${dx.name}.`;
      } else if (dState === "unmet") {
        text = dx.unmetText || `Kryteria rozpoznania \u201E${dx.name}\u201D nie s\u0105 spe\u0142nione.`;
      } else {
        text = `${dx.name}: spe\u0142nione kryteria ${metCount} z ${dx.criteria.length} (ocena w toku).`;
      }
      res.appendChild(el("div", "mr-skala-dx-verdict", text));
    });
  }
  root.appendChild(body);
  root.appendChild(status);
  const actions = el("div", "mr-skala-actions");
  const resetBtn = el("button", "mr-skala-action", "Wyczy\u015B\u0107 odpowiedzi");
  resetBtn.type = "button";
  resetBtn.addEventListener("click", () => {
    answers.forEach((dxA) => dxA.forEach((cA) => cA.fill(null)));
    body.querySelectorAll("input[type=radio]").forEach((r) => r.checked = false);
    update();
  });
  const printBtn = el("button", "mr-skala-action", "Drukuj");
  printBtn.type = "button";
  printBtn.addEventListener("click", () => printScale(root, scale.title, false));
  const blankBtn = el("button", "mr-skala-action", "Drukuj pust\u0105 ankiet\u0119");
  blankBtn.type = "button";
  blankBtn.addEventListener("click", () => printScale(root, scale.title, true));
  actions.appendChild(resetBtn);
  actions.appendChild(printBtn);
  actions.appendChild(blankBtn);
  root.appendChild(actions);
  const foot = el("p", "mr-skala-note");
  foot.textContent = scale.note + (scale.source ? ` \u0179r\xF3d\u0142o: ${scale.source}.` : "");
  root.appendChild(foot);
  update();
  return root;
}

// src/sekcje.ts
var MIN_HEADINGS = 2;
var SIZER = ".markdown-preview-view .markdown-preview-sizer";
var SKIP_CONTAINER = ".markdown-embed, .hover-popover, .popover, .canvas-node";
var INDICATOR = ".heading-collapse-indicator";
var states = /* @__PURE__ */ new WeakMap();
function stateOf(s) {
  let st = states.get(s);
  if (!st) {
    st = { mode: "collapse", handled: /* @__PURE__ */ new Set() };
    states.set(s, st);
  }
  return st;
}
function indicators(sizer) {
  return Array.from(sizer.querySelectorAll(INDICATOR));
}
function isCollapsed(ind) {
  var _a;
  return ind.classList.contains("is-collapsed") || !!((_a = ind.parentElement) == null ? void 0 : _a.classList.contains("is-collapsed"));
}
function keyOf(ind) {
  var _a, _b;
  const h = ind.closest("[data-heading]");
  const text = (h && h.getAttribute("data-heading") || ((_a = ind.parentElement) == null ? void 0 : _a.textContent) || "").trim();
  const tag = ((_b = ind.closest("h1,h2,h3,h4,h5,h6")) == null ? void 0 : _b.tagName) || "";
  return `${tag}:${text}`;
}
function applyDefault(sizer) {
  const st = stateOf(sizer);
  const inds = indicators(sizer);
  if (st.mode === "collapse") {
    for (const ind of inds) {
      const k = keyOf(ind);
      if (st.handled.has(k)) continue;
      st.handled.add(k);
      if (!isCollapsed(ind)) ind.click();
    }
  }
  ensureBar(sizer, inds.length);
}
function ensureBar(sizer, count) {
  const existing = sizer.querySelector(".mr-sec-bar");
  if (count < MIN_HEADINGS) {
    existing == null ? void 0 : existing.remove();
    return;
  }
  if (existing) return;
  const bar = document.createElement("div");
  bar.className = "mr-sec-bar";
  const mk = (label, open) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "mr-sec-bar-btn";
    b.textContent = label;
    b.addEventListener("click", () => {
      const st = stateOf(sizer);
      st.mode = open ? "open" : "collapse";
      st.handled.clear();
      for (const ind of indicators(sizer)) {
        st.handled.add(keyOf(ind));
        if (isCollapsed(ind) === open) ind.click();
      }
    });
    return b;
  };
  bar.appendChild(mk("Rozwi\u0144 wszystko", true));
  bar.appendChild(mk("Zwi\u0144 wszystko", false));
  const header = sizer.querySelector(":scope > .mod-header");
  if (header) header.appendChild(bar);
  else sizer.insertBefore(bar, sizer.querySelector(":scope > div:not(.markdown-preview-pusher)"));
}
function removeAll(sizer) {
  sizer.querySelectorAll(".mr-sec-bar").forEach((b) => b.remove());
  states.delete(sizer);
}
function startSections(plugin, isEnabled) {
  const app = plugin.app;
  let scheduled = false;
  const enableNativeFolding = () => {
    var _a, _b, _c, _d, _e, _f, _g;
    try {
      if (((_b = (_a = app.vault) == null ? void 0 : _a.getConfig) == null ? void 0 : _b.call(_a, "foldHeading")) !== true) {
        (_d = (_c = app.vault) == null ? void 0 : _c.setConfig) == null ? void 0 : _d.call(_c, "foldHeading", true);
        (_g = (_f = (_e = app.workspace) == null ? void 0 : _e.getLeavesOfType) == null ? void 0 : _f.call(_e, "markdown")) == null ? void 0 : _g.forEach((l) => {
          var _a2, _b2, _c2;
          (_c2 = (_b2 = (_a2 = l.view) == null ? void 0 : _a2.previewMode) == null ? void 0 : _b2.rerender) == null ? void 0 : _c2.call(_b2, true);
        });
      }
    } catch (e) {
      console.error("mr-skala: nie uda\u0142o si\u0119 w\u0142\u0105czy\u0107 zwijania nag\u0142\xF3wk\xF3w", e);
    }
  };
  const run = () => {
    scheduled = false;
    try {
      if (!isEnabled()) return;
      document.querySelectorAll(SIZER).forEach((s) => {
        if (s.closest(SKIP_CONTAINER)) return;
        applyDefault(s);
      });
    } catch (e) {
      console.error("mr-skala: zwijanie nag\u0142\xF3wk\xF3w", e);
    }
  };
  const schedule = () => {
    if (scheduled) return;
    scheduled = true;
    window.requestAnimationFrame(run);
  };
  const obs = new MutationObserver((muts) => {
    for (const m of muts) {
      const t = m.target;
      if (t.closest && t.closest(".mr-sec-bar")) continue;
      schedule();
      return;
    }
  });
  obs.observe(document.body, { childList: true, subtree: true });
  plugin.register(() => obs.disconnect());
  plugin.registerEvent(plugin.app.workspace.on("layout-change", schedule));
  plugin.registerEvent(plugin.app.workspace.on("active-leaf-change", schedule));
  if (isEnabled()) enableNativeFolding();
  schedule();
  return {
    refresh: () => {
      if (isEnabled()) {
        enableNativeFolding();
        schedule();
      } else {
        document.querySelectorAll(SIZER).forEach((s) => removeAll(s));
      }
    }
  };
}

// src/lek-core.ts
function drugKind(typ) {
  const t = (typ || "").trim().toLowerCase().replace(/[.\s]/g, "");
  if (!t) return "";
  if (t.startsWith("rpw")) return "Rpw";
  if (t.startsWith("rp")) return "Rp";
  if (t === "otc" || t.startsWith("bezrecepty")) return "OTC";
  return "";
}
var LINK_HOMES = {
  zamienniki: "https://zamienniki.pharmindex.pl/",
  refundacja: "https://bartoszmowi.pl/drugs",
  laktacja: "https://www.e-lactancia.org/",
  chpl: "https://rejestry.ezdrowie.gov.pl/rpl/search/public"
};
var LINK_LABELS = {
  zamienniki: "Zamienniki",
  refundacja: "Refundacja",
  laktacja: "e-lactancia",
  chpl: "ChPL"
};
var LINK_AUTO = {
  zamienniki: {
    template: "https://indeks.mp.pl/leki/subst.html?phrase={q}",
    from: "name",
    plus: true
  },
  refundacja: {
    template: "https://www.google.com/search?q=site%3Abartoszmowi.pl+{q}&udm=14&hl=pl",
    from: "name",
    plus: true
  },
  laktacja: {
    template: "https://www.google.com/search?q=e-lactancia+{q}&udm=14&hl=pl",
    from: "substance",
    plus: true
  },
  chpl: {
    template: "https://www.google.com/search?q=ChPL+{q}&udm=14&hl=pl",
    from: "substance",
    plus: true
  }
};
function searchName(name) {
  return name.replace(/\s+\d.*$/, "").trim() || name.trim();
}
function autoLink(k, name, substance) {
  const a = LINK_AUTO[k];
  const raw = a.from === "name" ? searchName(name) : substance.trim();
  if (!raw) return LINK_HOMES[k];
  let q = encodeURIComponent(raw);
  if (a.plus) q = q.replace(/%20/g, "+");
  return a.template.replace("{q}", q);
}
var LINK_KEYS = ["zamienniki", "refundacja", "laktacja", "chpl"];
var uid2 = 0;
function normKey(k) {
  return k.trim().toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[\s-]+/g, "_");
}
function parseNum(s) {
  if (s === null || s === void 0) return null;
  const t = String(s).trim();
  if (t === "") return null;
  if (!/^\d+([.,]\d+)?$/.test(t)) return NaN;
  const n = Number(t.replace(",", "."));
  return Number.isFinite(n) ? n : NaN;
}
function fmt(n, maxDecimals = 2) {
  const d = Math.abs(n) > 0 && Math.abs(n) < 0.1 ? Math.max(maxDecimals, 3) : maxDecimals;
  const s = Number(n.toFixed(d)).toString();
  return s.replace(".", ",");
}
function safeUrl(raw) {
  try {
    const u = new URL(raw.trim());
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    return u.toString();
  } catch (e) {
    return null;
  }
}
function truthy(v) {
  return /^(true|tak|yes|1|prawda)$/i.test(v.trim());
}
function el2(tag, className, text) {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (text !== void 0) e.textContent = text;
  return e;
}
function appendRich2(parent, text) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  for (const p of parts) {
    if (!p) continue;
    if (p.startsWith("**") && p.endsWith("**") && p.length > 4) {
      parent.appendChild(el2("strong", void 0, p.slice(2, -2)));
    } else {
      parent.appendChild(document.createTextNode(p));
    }
  }
}
function plainText(text) {
  return text.replace(/\*\*/g, "");
}
async function copyText(raw) {
  const text = plainText(raw);
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (e) {
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-1000px";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  } catch (e) {
    return false;
  }
}
function icon(kind) {
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", "1em");
  svg.setAttribute("height", "1em");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  svg.setAttribute("class", "mr-ico");
  const add = (tag, attrs) => {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    svg.appendChild(e);
  };
  if (kind === "copy") {
    add("rect", { x: "9", y: "9", width: "11", height: "11", rx: "2.5" });
    add("path", { d: "M5 15V6.5A2.5 2.5 0 0 1 7.5 4H15" });
  } else if (kind === "external") {
    add("path", { d: "M14 4h6v6" });
    add("path", { d: "M20 4l-9 9" });
    add("path", { d: "M18 14v4.5A1.5 1.5 0 0 1 16.5 20h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10" });
  } else if (kind === "chevron-down") {
    add("path", { d: "M6 9l6 6 6-6" });
  } else {
    add("path", { d: "M6 15l6-6 6 6" });
  }
  return svg;
}
function setLabel(b, label, ico, iconFirst = false) {
  b.textContent = "";
  const span = el2("span", "mr-btn-label", label);
  if (ico && iconFirst) b.appendChild(icon(ico));
  b.appendChild(span);
  if (ico && !iconFirst) b.appendChild(icon(ico));
}
function makeCopyButton(label, getText, className = "mr-drug-btn", ico, iconFirst = false) {
  const b = el2("button", className);
  b.type = "button";
  setLabel(b, label, ico, iconFirst);
  let timer;
  b.addEventListener("click", async () => {
    const text = getText();
    if (text === null) return;
    const ok = await copyText(text);
    b.dataset.state = ok ? "copied" : "failed";
    setLabel(b, ok ? "Skopiowano" : "Nie uda\u0142o si\u0119", ico, iconFirst);
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      setLabel(b, label, ico, iconFirst);
      delete b.dataset.state;
    }, 1600);
  });
  return b;
}
function parseDrug(src) {
  const f = {};
  const infoLines = [];
  let cur = "";
  for (const raw of src.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#") || line.startsWith("//")) continue;
    if (cur === "informacje" && (/^[-*•]\s+/.test(line) || /^\s/.test(raw))) {
      infoLines.push(line);
      continue;
    }
    const m = line.match(/^([^:]+?)\s*:\s*(.*)$/);
    if (!m) continue;
    const k = normKey(m[1]);
    const key = k === "info" ? "informacje" : k;
    cur = key;
    if (key === "informacje") {
      if (m[2].trim()) infoLines.unshift(m[2].trim());
      continue;
    }
    if (!(key in f)) f[key] = m[2].trim();
  }
  if (!f.nazwa) return null;
  const kind = drugKind(f.typ);
  const isRx = kind === "Rp" || kind === "Rpw";
  const links = {};
  for (const k of LINK_KEYS) {
    const custom = f[k] ? safeUrl(f[k]) : null;
    const subst = k === "laktacja" && f.substancja_en ? f.substancja_en : f.substancja || "";
    links[k] = custom || autoLink(k, f.nazwa, subst);
  }
  let calc = null;
  if (f.kalkulator && truthy(f.kalkulator)) {
    const errors = [];
    const num2 = (key, label, positive = true) => {
      const v = parseNum(f[key]);
      if (v === null) return null;
      if (Number.isNaN(v) || positive && v <= 0) {
        errors.push(`Nieprawid\u0142owa warto\u015B\u0107 pola \u201E${label}\u201D.`);
        return null;
      }
      return v;
    };
    let mode = null;
    if (f.tryb) {
      const t = normKey(f.tryb);
      if (/tabl|kaps|jednost|sztuk|szt|sasz/.test(t)) mode = "units";
      else if (/dob/.test(t)) mode = "day";
      else if (/dawk/.test(t)) mode = "dose";
    }
    if (!mode) {
      errors.push(
        "Nie okre\u015Blono trybu dawkowania. Ustaw \u201Etryb: mg/kg/dawke\u201D, \u201Etryb: mg/kg/dobe\u201D albo \u201Etryb: tabletki\u201D."
      );
    }
    const unitMg = num2("zawartosc_mg", "zawartosc_mg");
    if (mode === "units" && unitMg === null && !errors.some((e) => e.includes("zawartosc_mg"))) {
      errors.push("Tryb \u201Etabletki\u201D wymaga pola \u201Ezawartosc_mg\u201D (mg sk\u0142adnika w 1 tabletce/kapsu\u0142ce).");
    }
    const concMg = num2("stezenie_mg", "stezenie_mg");
    const concMl = num2("stezenie_ml", "stezenie_ml");
    if (concMg === null !== (concMl === null)) {
      errors.push("St\u0119\u017Cenie wymaga obu p\xF3l: stezenie_mg i stezenie_ml.");
    }
    calc = {
      mode,
      defaultDose: num2("dawka_domyslna", "dawka_domyslna"),
      defaultFreq: num2("podania_na_dobe", "podania_na_dobe"),
      concMg,
      concMl,
      maxSingleMg: num2("maks_dawka_jednorazowa_mg", "maks_dawka_jednorazowa_mg"),
      maxDailyMg: num2("maks_dawka_dobowa_mg", "maks_dawka_dobowa_mg"),
      weightMin: num2("masa_min_kg", "masa_min_kg"),
      weightMax: num2("masa_max_kg", "masa_max_kg"),
      ageMin: num2("wiek_min_mies", "wiek_min_mies", false),
      ageMax: num2("wiek_max_mies", "wiek_max_mies", false),
      roundMl: num2("zaokraglenie_ml", "zaokraglenie_ml"),
      route: f.droga || "",
      unitMg,
      unitLabel: (f.jednostka || "tabl.").trim(),
      ingredient: (f.skladnik || f.substancja || "").trim(),
      splitStep: num2("podzial", "podzial"),
      errors
    };
  }
  return {
    name: f.nazwa,
    substance: f.substancja || "",
    dosing: f.dawkowanie || "",
    route: f.droga || "",
    isRx,
    kind,
    rpPrefix: f.rp || "Rp.",
    dsPrefix: f.ds || "D.S.",
    rxDosing: f.dawkowanie_recepty || f.dawkowanie || "",
    info: infoLines,
    links,
    calc
  };
}
function prescriptionText(d) {
  if (d.isRx) {
    const lines = [`${d.rpPrefix} ${d.name}`];
    if (d.rxDosing) lines.push(`${d.dsPrefix} ${d.rxDosing}`);
    return lines.join("\n");
  }
  return d.dosing ? `${d.name}
${d.dosing}` : d.name;
}
function timesText(n) {
  return n === 1 ? "raz dziennie" : `${fmt(n)} razy dziennie`;
}
function calculate(def, inp, drug) {
  const r = {
    errors: [],
    blocks: [],
    infos: [],
    singleMg: null,
    dailyMg: null,
    singleMl: null,
    exactMl: null,
    rounded: false,
    readyText: null,
    rxText: null,
    formula: "",
    blocked: false,
    cap: null
  };
  const ok = (v) => v !== null && Number.isFinite(v) && v > 0;
  if (!ok(inp.weight)) r.errors.push("Podaj mas\u0119 cia\u0142a wi\u0119ksz\u0105 od 0 kg.");
  if (!ok(inp.dose)) r.errors.push("Podaj dawk\u0119 wi\u0119ksz\u0105 od 0 mg/kg.");
  if (!ok(inp.freq) || !Number.isInteger(inp.freq) || inp.freq > 24) {
    r.errors.push("Liczba poda\u0144 na dob\u0119 musi by\u0107 liczb\u0105 ca\u0142kowit\u0105 od 1 do 24.");
  }
  const hasConc = inp.concMg !== null || inp.concMl !== null;
  if (hasConc && !(ok(inp.concMg) && ok(inp.concMl))) {
    r.errors.push("St\u0119\u017Cenie: podaj obie warto\u015Bci wi\u0119ksze od 0 (mg i ml) albo wyczy\u015B\u0107 oba pola.");
  }
  if (r.errors.length) {
    r.blocked = true;
    return r;
  }
  const weight = inp.weight;
  const dose = inp.dose;
  const freq = inp.freq;
  let singleMg;
  let dailyMg;
  if (inp.mode === "dose") {
    singleMg = weight * dose;
    dailyMg = singleMg * freq;
  } else {
    dailyMg = weight * dose;
    singleMg = dailyMg / freq;
  }
  let singleMl = null;
  if (hasConc) {
    const mg = inp.concMg;
    const ml = inp.concMl;
    const exact = singleMg * ml / mg;
    r.exactMl = exact;
    singleMl = exact;
    if (def.roundMl && def.roundMl > 0) {
      const step = def.roundMl;
      const rounded = Math.round(exact / step) * step;
      if (rounded > 0 && Math.abs(rounded - exact) > 1e-9) {
        singleMl = Number(rounded.toFixed(6));
        r.rounded = true;
        singleMg = singleMl * mg / ml;
        dailyMg = singleMg * freq;
        r.infos.push(
          `Obj\u0119to\u015B\u0107 zaokr\u0105glono do kroku ${fmt(step)} ml (dok\u0142adnie ${fmt(exact)} ml). Faktyczna dawka: ${fmt(singleMg)} mg (${fmt(singleMg / weight)} mg/kg).`
        );
      }
    }
  }
  r.singleMg = singleMg;
  r.dailyMg = dailyMg;
  r.singleMl = singleMl;
  r.formula = inp.mode === "dose" ? `${fmt(weight)} kg \xD7 ${fmt(dose)} mg/kg/dawk\u0119 = ${fmt(singleMg)} mg na dawk\u0119; \xD7 ${fmt(freq)} = ${fmt(dailyMg)} mg na dob\u0119` : `${fmt(weight)} kg \xD7 ${fmt(dose)} mg/kg/dob\u0119 = ${fmt(dailyMg)} mg na dob\u0119; \xF7 ${fmt(freq)} = ${fmt(singleMg)} mg na dawk\u0119`;
  const EPS = 1e-9;
  const hasAnyLimit = def.maxSingleMg !== null || def.maxDailyMg !== null;
  let exceededSingle = false;
  let exceededDaily = false;
  if (!hasAnyLimit) {
    r.infos.push(
      "Nie zdefiniowano maksymalnych dawek dla tego leku \u2013 nie mo\u017Cna zweryfikowa\u0107 bezpiecze\u0144stwa dawkowania."
    );
  } else {
    if (def.maxSingleMg === null) {
      r.infos.push("Brak zdefiniowanej maksymalnej dawki jednorazowej \u2013 nie sprawdzono.");
    } else if (singleMg > def.maxSingleMg + EPS) {
      exceededSingle = true;
      r.blocks.push(
        `Przekroczono maksymaln\u0105 dawk\u0119 jednorazow\u0105: ${fmt(singleMg)} mg > ${fmt(def.maxSingleMg)} mg.`
      );
    }
    if (def.maxDailyMg === null) {
      r.infos.push("Brak zdefiniowanej maksymalnej dawki dobowej \u2013 nie sprawdzono.");
    } else if (dailyMg > def.maxDailyMg + EPS) {
      exceededDaily = true;
      r.blocks.push(
        `Przekroczono maksymaln\u0105 dawk\u0119 dobow\u0105: ${fmt(dailyMg)} mg > ${fmt(def.maxDailyMg)} mg.`
      );
    }
  }
  if (def.weightMin !== null && weight < def.weightMin - EPS) {
    r.blocks.push(`Masa cia\u0142a poni\u017Cej zdefiniowanego minimum (${fmt(def.weightMin)} kg).`);
  }
  if (def.weightMax !== null && weight > def.weightMax + EPS) {
    r.blocks.push(`Masa cia\u0142a powy\u017Cej zdefiniowanego maksimum (${fmt(def.weightMax)} kg).`);
  }
  if (def.ageMin !== null || def.ageMax !== null) {
    if (inp.age === null || !Number.isFinite(inp.age)) {
      r.blocks.push("Dla tego leku zdefiniowano ograniczenia wieku \u2013 podaj wiek, aby je zweryfikowa\u0107.");
    } else {
      if (def.ageMin !== null && inp.age < def.ageMin - EPS) {
        r.blocks.push(`Wiek poni\u017Cej zdefiniowanego minimum (${fmt(def.ageMin)} mies.).`);
      }
      if (def.ageMax !== null && inp.age > def.ageMax + EPS) {
        r.blocks.push(`Wiek powy\u017Cej zdefiniowanego maksimum (${fmt(def.ageMax)} mies.).`);
      }
    }
  }
  r.blocked = r.blocks.length > 0;
  const volPart = singleMl !== null ? ` (${fmt(singleMl)} ml)` : "";
  r.readyText = `${fmt(singleMg)} mg${volPart} \xD7 ${timesText(freq)}`;
  const route = def.route ? `${def.route}, ` : "";
  r.rxText = drug.isRx ? `${drug.rpPrefix} ${drug.name}
${drug.dsPrefix} ${route}${r.readyText}` : `${drug.name}
${route}${r.readyText}`;
  const doseBlocks = (exceededSingle ? 1 : 0) + (exceededDaily ? 1 : 0);
  if (doseBlocks > 0 && r.blocks.length === doseBlocks) {
    let capMg = singleMg;
    if (def.maxSingleMg !== null) capMg = Math.min(capMg, def.maxSingleMg);
    if (def.maxDailyMg !== null) capMg = Math.min(capMg, def.maxDailyMg / freq);
    let capMl = null;
    if (hasConc) {
      const cmg = inp.concMg;
      const cml = inp.concMl;
      capMl = capMg * cml / cmg;
      if (def.roundMl && def.roundMl > 0) {
        capMl = Number((Math.floor(capMl / def.roundMl + 1e-9) * def.roundMl).toFixed(6));
        capMg = capMl * cmg / cml;
      }
    }
    if (capMg > 0) {
      const capVol = capMl !== null ? ` (${fmt(capMl)} ml)` : "";
      const capReady = `${fmt(capMg)} mg${capVol} \xD7 ${timesText(freq)}`;
      r.cap = {
        singleMg: capMg,
        dailyMg: capMg * freq,
        singleMl: capMl,
        readyText: capReady,
        rxText: drug.isRx ? `${drug.rpPrefix} ${drug.name}
${drug.dsPrefix} ${route}${capReady}` : `${drug.name}
${route}${capReady}`
      };
    }
  }
  return r;
}
function calculateUnits(def, inp, drug) {
  const r = {
    errors: [],
    blocks: [],
    infos: [],
    exactUnits: null,
    units: null,
    singleMg: null,
    dailyMg: null,
    dailyUnits: null,
    readyText: null,
    rxText: null,
    formula: "",
    blocked: false
  };
  const ok = (v) => v !== null && Number.isFinite(v) && v > 0;
  const ing = def.ingredient || "sk\u0142adnika";
  const unit = def.unitLabel || "tabl.";
  if (!ok(inp.dose)) r.errors.push(`Podaj dawk\u0119 (mg ${ing}) wi\u0119ksz\u0105 od 0.`);
  if (!ok(inp.freq) || !Number.isInteger(inp.freq) || inp.freq > 24) {
    r.errors.push("Liczba poda\u0144 na dob\u0119 musi by\u0107 liczb\u0105 ca\u0142kowit\u0105 od 1 do 24.");
  }
  if (!ok(inp.unitMg)) r.errors.push(`Podaj zawarto\u015B\u0107 ${ing} w 1 ${unit} (mg) wi\u0119ksz\u0105 od 0.`);
  if (r.errors.length) {
    r.blocked = true;
    return r;
  }
  const dose = inp.dose;
  const freq = inp.freq;
  const unitMg = inp.unitMg;
  const step = def.splitStep && def.splitStep > 0 ? def.splitStep : 1;
  const exact = dose / unitMg;
  r.exactUnits = exact;
  let units = Math.round(exact / step - 1e-9) * step;
  units = Number(units.toFixed(6));
  if (units <= 0) {
    r.blocks.push(
      `Dawka ${fmt(dose)} mg to tylko ${fmt(exact)} ${unit} \u2013 mniej ni\u017C najmniejsza mo\u017Cliwa cz\u0119\u015B\u0107 (${fmt(step)} ${unit}).`
    );
    r.blocked = true;
    return r;
  }
  const singleMg = units * unitMg;
  const dailyMg = singleMg * freq;
  r.units = units;
  r.singleMg = singleMg;
  r.dailyMg = dailyMg;
  r.dailyUnits = units * freq;
  if (Math.abs(units - exact) > 1e-9) {
    r.infos.push(
      `Zaokr\u0105glono do ${step === 1 ? `ca\u0142ych ${unit}` : `kroku ${fmt(step)} ${unit}`} (dok\u0142adnie ${fmt(exact)} ${unit}). Faktyczna dawka: ${fmt(singleMg)} mg ${ing} zamiast ${fmt(dose)} mg.`
    );
  }
  r.formula = `${fmt(dose)} mg \xF7 ${fmt(unitMg)} mg w 1 ${unit} = ${fmt(exact)} ${unit} \u2192 ${fmt(units)} ${unit} na dawk\u0119; \xD7 ${fmt(freq)} = ${fmt(dailyMg)} mg na dob\u0119`;
  const EPS = 1e-9;
  const hasAnyLimit = def.maxSingleMg !== null || def.maxDailyMg !== null;
  if (!hasAnyLimit) {
    r.infos.push(
      "Nie zdefiniowano maksymalnych dawek dla tego leku \u2013 nie mo\u017Cna zweryfikowa\u0107 bezpiecze\u0144stwa dawkowania."
    );
  } else {
    if (def.maxSingleMg === null) {
      r.infos.push("Brak zdefiniowanej maksymalnej dawki jednorazowej \u2013 nie sprawdzono.");
    } else if (singleMg > def.maxSingleMg + EPS) {
      r.blocks.push(
        `Przekroczono maksymaln\u0105 dawk\u0119 jednorazow\u0105: ${fmt(singleMg)} mg > ${fmt(def.maxSingleMg)} mg.`
      );
    }
    if (def.maxDailyMg === null) {
      r.infos.push("Brak zdefiniowanej maksymalnej dawki dobowej \u2013 nie sprawdzono.");
    } else if (dailyMg > def.maxDailyMg + EPS) {
      r.blocks.push(
        `Przekroczono maksymaln\u0105 dawk\u0119 dobow\u0105: ${fmt(dailyMg)} mg > ${fmt(def.maxDailyMg)} mg.`
      );
    }
  }
  r.blocked = r.blocks.length > 0;
  const ingPart = def.ingredient ? ` ${def.ingredient}` : "";
  r.readyText = `${fmt(units)} ${unit} (${fmt(singleMg)} mg${ingPart}) \xD7 ${timesText(freq)}`;
  const route = def.route ? `${def.route}, ` : "";
  r.rxText = drug.isRx ? `${drug.rpPrefix} ${drug.name}
${drug.dsPrefix} ${route}${r.readyText}` : `${drug.name}
${route}${r.readyText}`;
  return r;
}
function appendInfoRich(parent, text) {
  const parts = text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/g);
  for (const p of parts) {
    if (!p) continue;
    const link = p.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    if (link) {
      const url = safeUrl(link[2]);
      if (url) {
        const a = el2("a", "mr-drug-info-link", link[1]);
        a.href = url;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.setAttribute("data-router-ignore", "");
        parent.appendChild(a);
        continue;
      }
    }
    if (p.startsWith("**") && p.endsWith("**") && p.length > 4) {
      parent.appendChild(el2("strong", void 0, p.slice(2, -2)));
    } else {
      parent.appendChild(document.createTextNode(p));
    }
  }
}
function appendInfo(parent, lines) {
  let ul = null;
  for (const l of lines) {
    const b = l.match(/^[-*•]\s+(.*)$/);
    if (b) {
      if (!ul) {
        ul = el2("ul", "mr-drug-info-list");
        parent.appendChild(ul);
      }
      const li = el2("li");
      appendInfoRich(li, b[1]);
      ul.appendChild(li);
    } else {
      ul = null;
      const p = el2("p", "mr-drug-info-text");
      appendInfoRich(p, l);
      parent.appendChild(p);
    }
  }
}
function buildDrug(d) {
  const id = `mr-drug-${++uid2}`;
  const root = el2("article", "mr-drug");
  const head = el2("div", "mr-drug-head");
  const titleBox = el2("div", "mr-drug-title");
  if (d.kind === "Rp") titleBox.appendChild(el2("span", "mr-drug-badge", d.rpPrefix));
  else if (d.kind === "Rpw") {
    const b = el2("span", "mr-drug-badge mr-drug-badge--rpw", "Rpw");
    b.title = "Lek z wykazu substancji odurzaj\u0105cych / psychotropowych (recepta Rpw)";
    titleBox.appendChild(b);
  } else if (d.kind === "OTC") {
    const b = el2("span", "mr-drug-badge mr-drug-badge--otc", "OTC");
    b.title = "Lek bez recepty";
    titleBox.appendChild(b);
  }
  const titles = el2("div", "mr-drug-titles");
  const nameRow = el2("div", "mr-drug-namerow");
  nameRow.appendChild(el2("h4", "mr-drug-name", d.name));
  nameRow.appendChild(
    makeCopyButton("Kopiuj", () => prescriptionText(d), "mr-drug-copy-main", "copy", true)
  );
  titles.appendChild(nameRow);
  if (d.substance) titles.appendChild(el2("p", "mr-drug-substance", d.substance));
  titleBox.appendChild(titles);
  head.appendChild(titleBox);
  root.appendChild(head);
  const row = el2("div", "mr-drug-dosing-row");
  const dosing = el2("p", "mr-drug-dosing");
  appendRich2(dosing, d.dosing || "\u2014");
  if (d.route) {
    const rt = el2("span", "mr-drug-route");
    rt.appendChild(el2("strong", void 0, "Droga: "));
    rt.appendChild(document.createTextNode(d.route));
    dosing.appendChild(rt);
  }
  row.appendChild(dosing);
  const toggles = el2("div", "mr-drug-toggles");
  let calcBtn = null;
  let calcPanel = null;
  if (d.calc) {
    calcBtn = el2("button", "mr-drug-btn mr-drug-btn--toggle");
    calcBtn.type = "button";
    setLabel(calcBtn, "Kalkulator", "chevron-down");
    calcBtn.setAttribute("aria-expanded", "false");
    calcBtn.setAttribute("aria-controls", `${id}-calc`);
    toggles.appendChild(calcBtn);
  }
  row.appendChild(toggles);
  root.appendChild(row);
  if (d.calc && calcBtn) {
    calcPanel = buildCalculator(d, d.calc, id);
    calcPanel.id = `${id}-calc`;
    calcPanel.hidden = true;
    root.appendChild(calcPanel);
    calcBtn.addEventListener("click", () => {
      const open = calcPanel.hidden === true;
      calcPanel.hidden = !open;
      calcBtn.setAttribute("aria-expanded", String(open));
      calcBtn.classList.toggle("is-open", open);
      setLabel(calcBtn, "Kalkulator", open ? "chevron-up" : "chevron-down");
    });
  }
  const more = el2("div", "mr-drug-more");
  more.id = `${id}-more`;
  const pills = el2("div", "mr-drug-actions");
  pills.appendChild(makeCopyButton("Nazwa", () => d.name, "mr-drug-btn mr-drug-pill", "copy"));
  pills.appendChild(
    makeCopyButton("Dawkowanie", () => d.dosing, "mr-drug-btn mr-drug-pill", "copy")
  );
  for (const k of LINK_KEYS) {
    if (k === "chpl") continue;
    pills.appendChild(makeLink(LINK_LABELS[k], d.links[k]));
  }
  more.appendChild(pills);
  const infoId = `${id}-info`;
  const infoToggle = el2("button", "mr-drug-info-toggle");
  infoToggle.type = "button";
  infoToggle.setAttribute("aria-expanded", "false");
  infoToggle.setAttribute("aria-controls", infoId);
  setInfoLabel(infoToggle, false);
  more.appendChild(infoToggle);
  const infoBody = el2("div", "mr-drug-info");
  infoBody.id = infoId;
  infoBody.hidden = true;
  appendInfo(infoBody, d.info);
  infoBody.appendChild(makeLink("Otw\xF3rz ChPL w rejestrze", d.links.chpl));
  more.appendChild(infoBody);
  infoToggle.addEventListener("click", () => {
    const open = infoBody.hidden === true;
    infoBody.hidden = !open;
    infoToggle.setAttribute("aria-expanded", String(open));
    setInfoLabel(infoToggle, open);
  });
  root.appendChild(more);
  return root;
}
function setInfoLabel(b, open) {
  b.textContent = "";
  b.appendChild(el2("span", "mr-btn-label", "Informacje o leku / ChPL"));
  b.appendChild(el2("span", "mr-drug-info-hint", open ? "Zwi\u0144" : "Przeczytaj wi\u0119cej"));
  b.appendChild(icon(open ? "chevron-up" : "chevron-down"));
}
function makeLink(label, href) {
  const a = el2("a", "mr-drug-btn mr-drug-pill mr-drug-link");
  a.href = href;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  a.setAttribute("data-router-ignore", "");
  a.appendChild(el2("span", "mr-btn-label", label));
  a.appendChild(icon("external"));
  return a;
}
function buildCalculator(d, def, id) {
  const panel = el2("div", "mr-calc");
  if (def.errors.length || !def.mode) {
    const err = el2("p", "mr-calc-fatal");
    err.setAttribute("role", "alert");
    err.textContent = "Kalkulator wy\u0142\u0105czony: " + def.errors.join(" ");
    panel.appendChild(err);
    return panel;
  }
  if (def.mode === "units") return buildUnitCalculator(d, def, id, panel);
  const defaults = {
    mode: def.mode,
    weight: "",
    dose: def.defaultDose !== null ? fmt(def.defaultDose, 4) : "",
    freq: def.defaultFreq !== null ? fmt(def.defaultFreq, 4) : "",
    concMg: def.concMg !== null ? fmt(def.concMg, 4) : "",
    concMl: def.concMl !== null ? fmt(def.concMl, 4) : "",
    age: ""
  };
  const state = { ...defaults };
  const hasConcDef = def.concMg !== null && def.concMl !== null;
  const needsAge = def.ageMin !== null || def.ageMax !== null;
  const mkField = (key, label, unit, cls = "") => {
    const wrap = el2("label", `mr-calc-field ${cls}`.trim());
    const input = el2("input", "mr-calc-input");
    input.type = "text";
    input.inputMode = "decimal";
    input.autocomplete = "off";
    input.value = state[key];
    input.id = `${id}-${key}`;
    const sr = el2("span", "mr-calc-sr", label);
    const u = el2("span", "mr-calc-unit", unit);
    wrap.appendChild(sr);
    wrap.appendChild(input);
    wrap.appendChild(u);
    input.addEventListener("input", () => {
      state[key] = input.value;
      update();
    });
    return { wrap, input, unit: u, sr };
  };
  const modeBox = el2("fieldset", "mr-calc-mode");
  modeBox.appendChild(el2("legend", "mr-calc-legend", "Tryb dawkowania"));
  const modeInputs = [];
  const modes = [
    { v: "dose", label: "mg/kg mc./dawk\u0119" },
    { v: "day", label: "mg/kg mc./dob\u0119" }
  ];
  for (const m of modes) {
    const lab = el2("label", "mr-calc-mode-opt");
    const r = el2("input");
    r.type = "radio";
    r.name = `${id}-mode`;
    r.value = m.v;
    r.checked = m.v === state.mode;
    r.addEventListener("change", () => {
      if (r.checked) {
        state.mode = m.v;
        modeChanged = m.v !== defaults.mode;
        update();
      }
    });
    modeInputs.push(r);
    lab.appendChild(r);
    lab.appendChild(el2("span", void 0, m.label));
    modeBox.appendChild(lab);
  }
  let modeChanged = false;
  panel.appendChild(modeBox);
  const modeWarn = el2("p", "mr-calc-warn");
  modeWarn.setAttribute("role", "status");
  panel.appendChild(modeWarn);
  const row1 = el2("div", "mr-calc-row");
  const fWeight = mkField("weight", "Masa cia\u0142a (kg)", "kg");
  const fDose = mkField("dose", "Dawka", "mg/kg/dawk\u0119");
  const fFreq = mkField("freq", "Liczba poda\u0144 na dob\u0119", "/dob\u0119");
  row1.appendChild(fWeight.wrap);
  row1.appendChild(el2("span", "mr-calc-op", "\xD7"));
  row1.appendChild(fDose.wrap);
  row1.appendChild(el2("span", "mr-calc-op", "\xD7"));
  row1.appendChild(fFreq.wrap);
  panel.appendChild(row1);
  let fAge = null;
  if (needsAge) {
    const rowAge = el2("div", "mr-calc-row");
    fAge = mkField("age", "Wiek dziecka (miesi\u0105ce)", "mies.");
    rowAge.appendChild(fAge.wrap);
    panel.appendChild(rowAge);
  }
  const row2 = el2("div", "mr-calc-row mr-calc-row--conc");
  row2.appendChild(el2("span", "mr-calc-rowlabel", "St\u0119\u017Cenie preparatu:"));
  const fMg = mkField("concMg", "Ilo\u015B\u0107 substancji (mg)", "mg");
  const fMl = mkField("concMl", "Obj\u0119to\u015B\u0107 referencyjna (ml)", "ml");
  row2.appendChild(fMg.wrap);
  row2.appendChild(el2("span", "mr-calc-op", "w"));
  row2.appendChild(fMl.wrap);
  panel.appendChild(row2);
  const concHint = el2("p", "mr-calc-hint", "Np. \u201E100 mg w 5 ml\u201D \u2013 ilo\u015B\u0107 substancji zawarta w podanej obj\u0119to\u015Bci. Puste = tylko mg.");
  panel.appendChild(concHint);
  const results = el2("table", "mr-calc-results");
  const thead = el2("thead");
  const hr = el2("tr");
  for (const h of ["Na dawk\u0119", "Obj\u0119to\u015B\u0107 na dawk\u0119", "Na dob\u0119"]) hr.appendChild(el2("th", void 0, h));
  thead.appendChild(hr);
  const tbody = el2("tbody");
  const vr = el2("tr");
  const cSingle = el2("td");
  const cVol = el2("td");
  const cDaily = el2("td");
  vr.appendChild(cSingle);
  vr.appendChild(cVol);
  vr.appendChild(cDaily);
  tbody.appendChild(vr);
  results.appendChild(thead);
  results.appendChild(tbody);
  panel.appendChild(results);
  const scheme = el2("p", "mr-calc-scheme");
  panel.appendChild(scheme);
  const formula = el2("p", "mr-calc-formula");
  panel.appendChild(formula);
  const msgs = el2("div", "mr-calc-msgs");
  msgs.setAttribute("role", "alert");
  msgs.setAttribute("aria-live", "polite");
  panel.appendChild(msgs);
  const ready = el2("div", "mr-calc-ready");
  const readyText = el2("p", "mr-calc-ready-text");
  ready.appendChild(readyText);
  const readyActions = el2("div", "mr-drug-actions");
  let current = null;
  const copyReady = makeCopyButton(
    "Kopiuj",
    () => current && !current.blocked && current.readyText ? current.readyText : null
  );
  const copyRx = makeCopyButton(
    "Kopiuj recept\u0119 z przeliczon\u0105 dawk\u0105",
    () => current && !current.blocked && current.rxText ? current.rxText : null
  );
  readyActions.appendChild(copyReady);
  readyActions.appendChild(copyRx);
  ready.appendChild(readyActions);
  panel.appendChild(ready);
  const capBox = el2("div", "mr-calc-ready mr-calc-cap");
  capBox.hidden = true;
  capBox.appendChild(el2("p", "mr-calc-cap-title", "Zastosuj dawk\u0119 maksymaln\u0105 z karty:"));
  const capText = el2("p", "mr-calc-ready-text mr-calc-cap-text");
  capBox.appendChild(capText);
  const capActions = el2("div", "mr-drug-actions");
  const copyCap = makeCopyButton(
    "Kopiuj dawk\u0119 maksymaln\u0105",
    () => current && current.cap ? current.cap.readyText : null
  );
  const copyCapRx = makeCopyButton(
    "Kopiuj recept\u0119 z dawk\u0105 maksymaln\u0105",
    () => current && current.cap ? current.cap.rxText : null
  );
  capActions.appendChild(copyCap);
  capActions.appendChild(copyCapRx);
  capBox.appendChild(capActions);
  panel.appendChild(capBox);
  const foot = el2("div", "mr-calc-foot");
  const modBadge = el2("span", "mr-calc-badge", "Zmodyfikowano");
  modBadge.hidden = true;
  const resetBtn = el2("button", "mr-drug-btn", "Przywr\xF3\u0107 domy\u015Blne");
  resetBtn.type = "button";
  foot.appendChild(modBadge);
  foot.appendChild(resetBtn);
  panel.appendChild(foot);
  panel.appendChild(
    el2(
      "p",
      "mr-calc-disclaimer",
      "Narz\u0119dzie pomocnicze dla os\xF3b wykonuj\u0105cych zaw\xF3d medyczny. Nie weryfikuje klinicznej poprawno\u015Bci dawki \u2013 sprawd\u017A dawkowanie w ChPL. Dane nie s\u0105 zapisywane."
    )
  );
  const inputs = {
    weight: fWeight.input,
    dose: fDose.input,
    freq: fFreq.input,
    concMg: fMg.input,
    concMl: fMl.input
  };
  if (fAge) inputs.age = fAge.input;
  resetBtn.addEventListener("click", () => {
    const keep = { weight: state.weight, age: state.age };
    Object.assign(state, defaults, keep);
    modeChanged = false;
    for (const [k, inp] of Object.entries(inputs)) inp.value = state[k];
    modeInputs.forEach((r) => r.checked = r.value === state.mode);
    update();
  });
  function setInvalid(input, bad) {
    input.setAttribute("aria-invalid", bad ? "true" : "false");
    input.classList.toggle("is-invalid", bad);
  }
  function update() {
    const w = parseNum(state.weight);
    const dz = parseNum(state.dose);
    const fr = parseNum(state.freq);
    const cmg = parseNum(state.concMg);
    const cml = parseNum(state.concMl);
    const ag = needsAge ? parseNum(state.age) : null;
    const isBad = (v) => v !== null && Number.isNaN(v);
    setInvalid(fWeight.input, w === null || isBad(w) || w <= 0);
    setInvalid(fDose.input, dz === null || isBad(dz) || dz <= 0);
    setInvalid(fFreq.input, fr === null || isBad(fr));
    setInvalid(fMg.input, isBad(cmg));
    setInvalid(fMl.input, isBad(cml));
    if (fAge) setInvalid(fAge.input, isBad(ag));
    const unit = state.mode === "dose" ? "mg/kg/dawk\u0119" : "mg/kg/dob\u0119";
    fDose.unit.textContent = unit;
    fDose.sr.textContent = `Dawka (${unit})`;
    fDose.input.setAttribute("aria-label", `Dawka ${unit}`);
    modeWarn.textContent = modeChanged ? `Zmieniono tryb dawkowania: warto\u015B\u0107 \u201E${state.dose || "\u2014"}\u201D jest teraz interpretowana jako ${unit}. Sprawd\u017A dawk\u0119.` : "";
    modeWarn.hidden = !modeChanged;
    const hasNaN = [w, dz, fr, cmg, cml, ag].some((v) => v !== null && Number.isNaN(v));
    const modified = modeChanged || Object.keys(defaults).some(
      (k) => k !== "mode" && k !== "weight" && k !== "age" && state[k].trim() !== defaults[k].trim()
    );
    modBadge.hidden = !modified;
    const res = hasNaN ? null : calculate(
      def,
      {
        weight: w,
        dose: dz,
        freq: fr,
        mode: state.mode,
        concMg: cmg,
        concMl: cml,
        age: ag
      },
      d
    );
    current = res;
    msgs.replaceChildren();
    const showEmpty = () => {
      cSingle.textContent = "\u2014";
      cVol.textContent = "\u2014";
      cDaily.textContent = "\u2014";
      scheme.textContent = "";
      formula.textContent = "";
      readyText.textContent = "\u2014";
      capBox.hidden = true;
    };
    if (!res || res.errors.length) {
      showEmpty();
      const list = res ? res.errors : ["Wpisz poprawne liczby (np. 12,5). Znak dziesi\u0119tny: przecinek lub kropka."];
      for (const e of list) msgs.appendChild(el2("p", "mr-calc-msg mr-calc-msg--error", e));
      copyReady.disabled = true;
      copyRx.disabled = true;
      return;
    }
    cSingle.textContent = `${fmt(res.singleMg)} mg`;
    cVol.textContent = res.singleMl !== null ? `${fmt(res.singleMl)} ml` : "\u2014";
    cDaily.textContent = `${fmt(res.dailyMg)} mg`;
    scheme.textContent = `Schemat: ${fmt(dz)} ${unit} \xD7 ${fmt(fr)} ${fr === 1 ? "podanie" : "poda\u0144"}/dob\u0119, masa ${fmt(w)} kg.`;
    formula.textContent = `Wz\xF3r: ${res.formula}`;
    readyText.textContent = res.readyText || "\u2014";
    for (const b of res.blocks) msgs.appendChild(el2("p", "mr-calc-msg mr-calc-msg--block", b));
    if (res.blocked) {
      msgs.appendChild(
        el2("p", "mr-calc-msg mr-calc-msg--block", "Kopiowanie przeliczonej dawki zablokowane. Dawka nie zosta\u0142a zmieniona ani obci\u0119ta.")
      );
    }
    if (res.cap) {
      msgs.appendChild(
        el2(
          "p",
          "mr-calc-msg mr-calc-msg--block",
          `Konieczne zastosowanie dawki maksymalnej: ${res.cap.readyText}.`
        )
      );
    }
    for (const i of res.infos) msgs.appendChild(el2("p", "mr-calc-msg mr-calc-msg--info", i));
    copyReady.disabled = res.blocked;
    copyRx.disabled = res.blocked;
    readyText.classList.toggle("is-blocked", res.blocked);
    capBox.hidden = !res.cap;
    if (res.cap) capText.textContent = res.cap.readyText;
  }
  void hasConcDef;
  update();
  return panel;
}
function buildUnitCalculator(d, def, id, panel) {
  const ing = def.ingredient || "sk\u0142adnik";
  const unit = def.unitLabel || "tabl.";
  const defaults = {
    dose: def.defaultDose !== null ? fmt(def.defaultDose, 4) : "",
    freq: def.defaultFreq !== null ? fmt(def.defaultFreq, 4) : "",
    unitMg: def.unitMg !== null ? fmt(def.unitMg, 4) : ""
  };
  const state = { ...defaults };
  const mkField = (key, label, unitText) => {
    const wrap = el2("label", "mr-calc-field");
    const input = el2("input", "mr-calc-input");
    input.type = "text";
    input.inputMode = "decimal";
    input.autocomplete = "off";
    input.value = state[key];
    input.id = `${id}-${key}`;
    input.setAttribute("aria-label", label);
    wrap.appendChild(el2("span", "mr-calc-sr", label));
    wrap.appendChild(input);
    wrap.appendChild(el2("span", "mr-calc-unit", unitText));
    input.addEventListener("input", () => {
      state[key] = input.value;
      update();
    });
    return { wrap, input };
  };
  panel.appendChild(el2("p", "mr-calc-legend", `Dawka ${ing} \u2192 liczba ${unit}`));
  const row1 = el2("div", "mr-calc-row");
  const fDose = mkField("dose", `Dawka ${ing} na dawk\u0119 (mg)`, `mg ${ing}`);
  const fFreq = mkField("freq", "Liczba poda\u0144 na dob\u0119", "/dob\u0119");
  row1.appendChild(fDose.wrap);
  row1.appendChild(el2("span", "mr-calc-op", "\xD7"));
  row1.appendChild(fFreq.wrap);
  panel.appendChild(row1);
  const row2 = el2("div", "mr-calc-row mr-calc-row--conc");
  row2.appendChild(el2("span", "mr-calc-rowlabel", `Zawarto\u015B\u0107 w 1 ${unit}:`));
  const fUnit = mkField("unitMg", `Zawarto\u015B\u0107 ${ing} w 1 ${unit} (mg)`, `mg ${ing}`);
  row2.appendChild(fUnit.wrap);
  panel.appendChild(row2);
  const step = def.splitStep && def.splitStep > 0 ? def.splitStep : 1;
  panel.appendChild(
    el2(
      "p",
      "mr-calc-hint",
      step === 1 ? `Wynik zaokr\u0105glany do ca\u0142ych ${unit} (bez dzielenia).` : `Wynik zaokr\u0105glany do kroku ${fmt(step)} ${unit}.`
    )
  );
  const results = el2("table", "mr-calc-results");
  const thead = el2("thead");
  const hr = el2("tr");
  for (const h of [`${unit} na dawk\u0119`, `${ing} na dawk\u0119`, "Na dob\u0119"]) hr.appendChild(el2("th", void 0, h));
  thead.appendChild(hr);
  const tbody = el2("tbody");
  const vr = el2("tr");
  const cUnits = el2("td");
  const cSingle = el2("td");
  const cDaily = el2("td");
  vr.appendChild(cUnits);
  vr.appendChild(cSingle);
  vr.appendChild(cDaily);
  tbody.appendChild(vr);
  results.appendChild(thead);
  results.appendChild(tbody);
  panel.appendChild(results);
  const formula = el2("p", "mr-calc-formula");
  panel.appendChild(formula);
  const msgs = el2("div", "mr-calc-msgs");
  msgs.setAttribute("role", "alert");
  msgs.setAttribute("aria-live", "polite");
  panel.appendChild(msgs);
  const ready = el2("div", "mr-calc-ready");
  const readyText = el2("p", "mr-calc-ready-text");
  ready.appendChild(readyText);
  const readyActions = el2("div", "mr-drug-actions");
  let current = null;
  const copyReady = makeCopyButton(
    "Kopiuj",
    () => current && !current.blocked && current.readyText ? current.readyText : null
  );
  const copyRx = makeCopyButton(
    "Kopiuj recept\u0119 z przeliczon\u0105 dawk\u0105",
    () => current && !current.blocked && current.rxText ? current.rxText : null
  );
  readyActions.appendChild(copyReady);
  readyActions.appendChild(copyRx);
  ready.appendChild(readyActions);
  panel.appendChild(ready);
  const foot = el2("div", "mr-calc-foot");
  const modBadge = el2("span", "mr-calc-badge", "Zmodyfikowano");
  modBadge.hidden = true;
  const resetBtn = el2("button", "mr-drug-btn", "Przywr\xF3\u0107 domy\u015Blne");
  resetBtn.type = "button";
  foot.appendChild(modBadge);
  foot.appendChild(resetBtn);
  panel.appendChild(foot);
  panel.appendChild(
    el2(
      "p",
      "mr-calc-disclaimer",
      "Narz\u0119dzie pomocnicze dla os\xF3b wykonuj\u0105cych zaw\xF3d medyczny. Nie weryfikuje klinicznej poprawno\u015Bci dawki \u2013 sprawd\u017A dawkowanie w ChPL. Dane nie s\u0105 zapisywane."
    )
  );
  const inputs = { dose: fDose.input, freq: fFreq.input, unitMg: fUnit.input };
  resetBtn.addEventListener("click", () => {
    Object.assign(state, defaults);
    for (const [k, inp] of Object.entries(inputs)) inp.value = state[k];
    update();
  });
  function update() {
    const dz = parseNum(state.dose);
    const fr = parseNum(state.freq);
    const um = parseNum(state.unitMg);
    const isBad = (v) => v === null || Number.isNaN(v) || v <= 0;
    for (const [inp, v] of [
      [fDose.input, dz],
      [fFreq.input, fr],
      [fUnit.input, um]
    ]) {
      inp.setAttribute("aria-invalid", isBad(v) ? "true" : "false");
      inp.classList.toggle("is-invalid", isBad(v));
    }
    modBadge.hidden = !Object.keys(defaults).some(
      (k) => state[k].trim() !== defaults[k].trim()
    );
    const hasNaN = [dz, fr, um].some((v) => v !== null && Number.isNaN(v));
    const res = hasNaN ? null : calculateUnits(def, { dose: dz, freq: fr, unitMg: um }, d);
    current = res;
    msgs.replaceChildren();
    if (!res || res.errors.length || res.units === null) {
      cUnits.textContent = "\u2014";
      cSingle.textContent = "\u2014";
      cDaily.textContent = "\u2014";
      formula.textContent = "";
      readyText.textContent = "\u2014";
      const list = !res ? ["Wpisz poprawne liczby (np. 12,5). Znak dziesi\u0119tny: przecinek lub kropka."] : res.errors.length ? res.errors : res.blocks;
      for (const e of list) msgs.appendChild(el2("p", "mr-calc-msg mr-calc-msg--error", e));
      copyReady.disabled = true;
      copyRx.disabled = true;
      return;
    }
    cUnits.textContent = `${fmt(res.units)} ${unit}`;
    cSingle.textContent = `${fmt(res.singleMg)} mg`;
    cDaily.textContent = `${fmt(res.dailyMg)} mg (${fmt(res.dailyUnits)} ${unit})`;
    formula.textContent = `Wz\xF3r: ${res.formula}`;
    readyText.textContent = res.readyText || "\u2014";
    for (const b of res.blocks) msgs.appendChild(el2("p", "mr-calc-msg mr-calc-msg--block", b));
    if (res.blocked) {
      msgs.appendChild(
        el2("p", "mr-calc-msg mr-calc-msg--block", "Kopiowanie przeliczonej dawki zablokowane. Dawka nie zosta\u0142a zmieniona ani obci\u0119ta.")
      );
    }
    for (const i of res.infos) msgs.appendChild(el2("p", "mr-calc-msg mr-calc-msg--info", i));
    copyReady.disabled = res.blocked;
    copyRx.disabled = res.blocked;
    readyText.classList.toggle("is-blocked", res.blocked);
  }
  update();
  return panel;
}
function parseRecommendations(src) {
  const lines = src.replace(/\r\n/g, "\n").split("\n");
  let title = "";
  const body = [];
  let started = false;
  for (const line of lines) {
    if (!started) {
      const m = line.match(/^\s*tytu[lł]\s*:\s*(.*)$/i);
      if (m) {
        title = m[1].trim();
        continue;
      }
      if (line.trim() === "") continue;
      started = true;
    }
    body.push(line.replace(/\s+$/, ""));
  }
  while (body.length && body[body.length - 1] === "") body.pop();
  if (body.length === 0) return null;
  return { title: title || "Zalecenia", body: body.join("\n") };
}
var LONG_LINES = 8;
var LONG_CHARS = 600;
function buildRecommendations(r) {
  const id = `mr-rec-${++uid2}`;
  const root = el2("article", "mr-rec");
  const head = el2("div", "mr-rec-head");
  head.appendChild(el2("h4", "mr-rec-title", r.title));
  const actions = el2("div", "mr-rec-actions");
  actions.appendChild(makeCopyButton("Kopiuj", () => r.body.replace(/\*\*([^*]+)\*\*/g, "$1")));
  const lines = r.body.split("\n");
  const isLong = lines.filter((l) => l.trim()).length > LONG_LINES || r.body.length > LONG_CHARS;
  const body = el2("div", "mr-rec-body");
  body.id = `${id}-body`;
  for (const line of lines) {
    if (line.trim() === "") {
      body.appendChild(el2("div", "mr-rec-gap"));
      continue;
    }
    const p = el2("p", "mr-rec-line");
    const m = line.match(/^(\s*)(\d+[.)])\s+(.*)$/);
    if (m) {
      p.classList.add("mr-rec-line--num");
      p.appendChild(el2("span", "mr-rec-num", m[2]));
      const t = el2("span", "mr-rec-text");
      appendRich2(t, m[3]);
      p.appendChild(t);
    } else {
      appendRich2(p, line.trim());
    }
    body.appendChild(p);
  }
  if (isLong) {
    body.classList.add("is-collapsed");
    const tgl = el2("button", "mr-drug-btn mr-drug-btn--toggle", "Rozwi\u0144 \u02C5");
    tgl.type = "button";
    tgl.setAttribute("aria-expanded", "false");
    tgl.setAttribute("aria-controls", body.id);
    tgl.addEventListener("click", () => {
      const collapsed = body.classList.toggle("is-collapsed");
      tgl.setAttribute("aria-expanded", String(!collapsed));
      tgl.textContent = collapsed ? "Rozwi\u0144 \u02C5" : "Zwi\u0144 \u02C4";
    });
    actions.appendChild(tgl);
  }
  head.appendChild(actions);
  root.appendChild(head);
  root.appendChild(body);
  return root;
}
var EXAM_FIELD = /\{([^{}]*)\}/g;
var EXAM_BLANK = "___";
function parseExam(src) {
  const out = { title: "", lines: false, groups: [], presets: [] };
  let cur = null;
  for (const raw of src.replace(/\r\n/g, "\n").split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    let m = line.match(/^tytu[lł]\s*:\s*(.*)$/i);
    if (m) {
      out.title = m[1].trim();
      continue;
    }
    m = line.match(/^format\s*:\s*(.*)$/i);
    if (m) {
      out.lines = /^(linie|lines|akapity|osobno)/i.test(m[1].trim());
      continue;
    }
    m = line.match(/^(?:zestaw|preset)\s*:\s*(.*)$/i);
    if (m) {
      const bar = m[1].indexOf("|");
      if (bar > 0) {
        const name = m[1].slice(0, bar).trim();
        const items = [];
        for (const part of m[1].slice(bar + 1).split(",")) {
          const t = part.trim();
          if (!t) continue;
          const eq = t.indexOf("=");
          if (eq >= 0) {
            items.push({
              label: t.slice(0, eq).trim(),
              values: t.slice(eq + 1).split(";").map((v) => v.trim())
            });
          } else {
            items.push({ label: t, values: [] });
          }
        }
        if (name && items.length) out.presets.push({ name, items });
      }
      continue;
    }
    m = line.match(/^grupa\s*:\s*(.*)$/i);
    if (m) {
      let name = m[1].trim();
      let join = "";
      const gbar = name.indexOf("|");
      if (gbar >= 0) {
        join = name.slice(gbar + 1).trim();
        name = name.slice(0, gbar).trim();
        if (!join.includes("{}")) join = "";
      }
      let multi = false;
      const mm = name.match(/\s*[\[(]\s*(wiele|multi|kilka)\s*[\])]\s*$/i);
      if (mm) {
        multi = true;
        name = name.slice(0, mm.index).trim();
      }
      cur = { title: name, multi, join, tiles: [] };
      out.groups.push(cur);
      continue;
    }
    m = line.match(/^[-*]\s+(.*)$/);
    if (m) {
      const body = m[1];
      const bar = body.indexOf("|");
      const label = (bar >= 0 ? body.slice(0, bar) : body).trim();
      const text = (bar >= 0 ? body.slice(bar + 1) : body).trim();
      if (!label || !text) continue;
      const hints = Array.from(text.matchAll(EXAM_FIELD), (h) => h[1].trim());
      if (!cur) {
        cur = { title: "", multi: false, join: "", tiles: [] };
        out.groups.push(cur);
      }
      cur.tiles.push({ label, text, hints });
    }
  }
  out.groups = out.groups.filter((g) => g.tiles.length > 0);
  return out.groups.length ? out : null;
}
function buildExam(x) {
  const root = el2("article", "mr-rec mr-exam");
  const head = el2("div", "mr-rec-head");
  head.appendChild(el2("h4", "mr-rec-title", x.title || "Badanie"));
  root.appendChild(head);
  const presetBar = el2("div", "mr-exam-presets");
  if (x.presets.length) {
    presetBar.appendChild(el2("span", "mr-exam-presets-title", "Zestawy:"));
    root.appendChild(presetBar);
  }
  const selected = x.groups.map(() => /* @__PURE__ */ new Set());
  const values = x.groups.map((g) => g.tiles.map((t) => t.hints.map(() => "")));
  const out = el2("div", "mr-exam-out");
  const placeholder = "Kliknij kafelki \u2014 tekst z\u0142o\u017Cy si\u0119 tutaj.";
  const tileText = (gi, ti) => {
    let k = 0;
    return x.groups[gi].tiles[ti].text.replace(EXAM_FIELD, () => {
      const v = (values[gi][ti][k++] || "").trim();
      return v || EXAM_BLANK;
    });
  };
  const composed = () => {
    const parts = [];
    x.groups.forEach((g, gi) => {
      const picked = [];
      g.tiles.forEach((_t, ti) => {
        if (selected[gi].has(ti)) picked.push(tileText(gi, ti));
      });
      if (!picked.length) return;
      if (g.join) parts.push(g.join.replace("{}", picked.join(", ")));
      else parts.push(...picked);
    });
    return parts.join(x.lines ? "\n" : " ");
  };
  const copyBtn = makeCopyButton(
    "Kopiuj",
    () => {
      const t = composed();
      return t ? t : null;
    },
    "mr-drug-btn",
    "copy",
    true
  );
  const clearBtn = el2("button", "mr-drug-btn", "Wyczy\u015B\u0107");
  clearBtn.type = "button";
  const ui = [];
  const update = () => {
    const text = composed();
    out.textContent = "";
    if (!text) {
      out.classList.add("is-empty");
      out.appendChild(document.createTextNode(placeholder));
    } else {
      out.classList.remove("is-empty");
      const lines = x.lines ? text.split("\n") : [text];
      lines.forEach((l) => out.appendChild(el2("p", "mr-rec-line", l)));
    }
    copyBtn.disabled = !text;
    clearBtn.disabled = !text;
    ui.forEach(
      (row, gi) => row.forEach((u, ti) => {
        const on = selected[gi].has(ti);
        u.btn.classList.toggle("is-on", on);
        u.btn.setAttribute("aria-pressed", String(on));
        u.inputs.forEach((inp) => {
          inp.hidden = !on;
        });
      })
    );
  };
  const norm = (v) => v.trim().toLowerCase();
  const applyPreset = (pr) => {
    const hits = [];
    pr.items.forEach((it) => {
      x.groups.forEach(
        (g, gi) => g.tiles.forEach((t, ti) => {
          if (norm(t.label) === norm(it.label)) hits.push({ gi, ti, values: it.values });
        })
      );
    });
    if (!hits.length) return;
    new Set(hits.map((h) => h.gi)).forEach((gi) => selected[gi].clear());
    hits.forEach(({ gi, ti, values: vals }) => {
      if (!x.groups[gi].multi) selected[gi].clear();
      selected[gi].add(ti);
      vals.forEach((v, k) => {
        if (k < values[gi][ti].length) {
          values[gi][ti][k] = v;
          ui[gi][ti].inputs[k].value = v;
        }
      });
    });
    update();
  };
  x.presets.forEach((pr) => {
    const b = el2("button", "mr-drug-btn mr-exam-preset", pr.name);
    b.type = "button";
    b.title = pr.items.map((i) => i.label).join(", ");
    b.addEventListener("click", () => applyPreset(pr));
    presetBar.appendChild(b);
  });
  x.groups.forEach((g, gi) => {
    const box = el2("div", "mr-exam-group");
    if (g.title) box.appendChild(el2("div", "mr-exam-group-title", g.title));
    const tiles = el2("div", "mr-exam-tiles");
    const row = [];
    g.tiles.forEach((t, ti) => {
      const wrap = el2("span", "mr-exam-tilewrap");
      const b = el2("button", "mr-exam-tile", t.label);
      b.type = "button";
      b.title = t.text;
      b.setAttribute("aria-pressed", "false");
      wrap.appendChild(b);
      const inputs = t.hints.map((hint, k) => {
        const inp = el2("input", "mr-exam-input");
        inp.type = "text";
        inp.hidden = true;
        inp.placeholder = hint;
        inp.setAttribute("aria-label", `${t.label} \u2014 pole ${k + 1}`);
        inp.value = values[gi][ti][k];
        inp.addEventListener("input", () => {
          values[gi][ti][k] = inp.value;
          update();
        });
        inp.addEventListener("keydown", (e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            inp.blur();
          }
        });
        wrap.appendChild(inp);
        return inp;
      });
      b.addEventListener("click", () => {
        const set = selected[gi];
        if (set.has(ti)) {
          set.delete(ti);
        } else {
          if (!g.multi) set.clear();
          set.add(ti);
        }
        update();
        if (set.has(ti) && inputs.length) inputs[0].focus();
      });
      tiles.appendChild(wrap);
      row.push({ btn: b, inputs });
    });
    ui.push(row);
    box.appendChild(tiles);
    root.appendChild(box);
  });
  clearBtn.addEventListener("click", () => {
    selected.forEach((s) => s.clear());
    values.forEach(
      (g, gi) => g.forEach(
        (v, ti) => v.forEach((_x, k) => {
          values[gi][ti][k] = "";
          ui[gi][ti].inputs[k].value = "";
        })
      )
    );
    update();
  });
  const bar = el2("div", "mr-exam-bar");
  bar.appendChild(out);
  const actions = el2("div", "mr-rec-actions mr-exam-actions");
  actions.appendChild(copyBtn);
  actions.appendChild(clearBtn);
  bar.appendChild(actions);
  root.appendChild(bar);
  update();
  return root;
}
function parseFlow(src) {
  const out = { title: "", steps: [] };
  let cur = null;
  for (const raw of src.replace(/\r\n/g, "\n").split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith("//")) continue;
    let m = line.match(/^tytu[lł]\s*:\s*(.*)$/i);
    if (m) {
      out.title = m[1].trim();
      continue;
    }
    m = line.match(/^(?:etap|krok)\s*:\s*(.*)$/i);
    if (m) {
      const bar = m[1].indexOf("|");
      const title = (bar >= 0 ? m[1].slice(0, bar) : m[1]).trim();
      const intro = bar >= 0 ? m[1].slice(bar + 1).trim() : "";
      if (!title) continue;
      cur = { title, paras: intro ? [intro] : [], items: [] };
      out.steps.push(cur);
      continue;
    }
    if (!cur) continue;
    m = line.match(/^[-*•]\s+(.*)$/);
    if (m) cur.items.push(m[1].trim());
    else cur.paras.push(line);
  }
  return out.steps.length ? out : null;
}
function buildFlow(x) {
  const root = el2("article", "mr-rec mr-flow");
  if (x.title) {
    const head = el2("div", "mr-rec-head");
    head.appendChild(el2("h4", "mr-rec-title", x.title));
    root.appendChild(head);
  }
  const list = el2("div", "mr-flow-steps");
  x.steps.forEach((s, i) => {
    const last = i === x.steps.length - 1;
    const box = el2("div", last && x.steps.length > 1 ? "mr-flow-step is-final" : "mr-flow-step");
    const t = el2("div", "mr-flow-step-title");
    appendRich2(t, s.title);
    box.appendChild(t);
    s.paras.forEach((p) => {
      const pe = el2("p", "mr-flow-step-text");
      appendRich2(pe, p);
      box.appendChild(pe);
    });
    if (s.items.length) {
      const ul = el2("ul", "mr-flow-list");
      s.items.forEach((it) => {
        const li = el2("li");
        appendRich2(li, it);
        ul.appendChild(li);
      });
      box.appendChild(ul);
    }
    list.appendChild(box);
    if (!last) {
      const arrow = el2("div", "mr-flow-arrow");
      arrow.setAttribute("aria-hidden", "true");
      arrow.appendChild(icon("chevron-down"));
      list.appendChild(arrow);
    }
  });
  root.appendChild(list);
  return root;
}

// src/main.ts
var MrSkalaPlugin = class extends import_obsidian.Plugin {
  constructor() {
    super(...arguments);
    this.settings = { ramki: true };
    this.refreshSections = () => {
    };
  }
  async onload() {
    this.settings = Object.assign({ ramki: true }, await this.loadData());
    const sec = startSections(this, () => this.settings.ramki);
    this.refreshSections = sec.refresh;
    this.addSettingTab(new MrSkalaSettingTab(this));
    this.registerMarkdownCodeBlockProcessor("skala", (source, el3) => {
      const scale = parseScale(source);
      if (!scale) {
        el3.createEl("pre", { text: "Nieprawid\u0142owa skala: brak pyta\u0144 (linie zaczynaj\u0105ce si\u0119 od \u201E- \u201D)." });
        return;
      }
      el3.appendChild(build(scale));
    });
    this.registerMarkdownCodeBlockProcessor("lek", (source, el3) => {
      const drug = parseDrug(source);
      if (!drug) {
        el3.createEl("pre", { text: "Nieprawid\u0142owa karta leku: brak linii \u201Enazwa: ...\u201D." });
        return;
      }
      el3.appendChild(buildDrug(drug));
    });
    this.registerMarkdownCodeBlockProcessor("zalecenia", (source, el3) => {
      const rec = parseRecommendations(source);
      if (!rec) {
        el3.createEl("pre", { text: "Puste zalecenia: dodaj tre\u015B\u0107 pod lini\u0105 \u201Etytul: ...\u201D." });
        return;
      }
      el3.appendChild(buildRecommendations(rec));
    });
    this.registerMarkdownCodeBlockProcessor("schemat", (source, el3) => {
      const flow = parseFlow(source);
      if (!flow) {
        el3.createEl("pre", { text: "Pusty schemat: dodaj etapy (\u201Eetap: ...\u201D) i punkty (\u201E- ...\u201D)." });
        return;
      }
      el3.appendChild(buildFlow(flow));
    });
    this.registerMarkdownCodeBlockProcessor("badanie", (source, el3) => {
      const exam = parseExam(source);
      if (!exam) {
        el3.createEl("pre", { text: "Puste badanie: dodaj grupy (\u201Egrupa: ...\u201D) i kafelki (\u201E- etykieta | zdanie\u201D)." });
        return;
      }
      el3.appendChild(buildExam(exam));
    });
  }
};
var MrSkalaSettingTab = class extends import_obsidian.PluginSettingTab {
  constructor(plugin) {
    super(plugin.app, plugin);
    this.plugin = plugin;
  }
  display() {
    const { containerEl } = this;
    containerEl.empty();
    new import_obsidian.Setting(containerEl).setName("Ramki sekcji w trybie czytania").setDesc(
      "Nag\u0142\xF3wki zwini\u0119te domy\u015Blnie (natywne zwijanie Obsidiana) + przyciski Rozwi\u0144/Zwi\u0144 wszystko. W\u0142\u0105cza te\u017C opcj\u0119 Obsidiana \u201EZwijaj nag\u0142\xF3wki\u201D."
    ).addToggle(
      (t) => t.setValue(this.plugin.settings.ramki).onChange(async (v) => {
        this.plugin.settings.ramki = v;
        await this.plugin.saveData(this.plugin.settings);
        this.plugin.refreshSections();
      })
    );
  }
};
