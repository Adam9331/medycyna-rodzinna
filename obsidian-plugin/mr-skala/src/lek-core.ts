// Wspólna logika kart leków, kalkulatora dawek i kart zaleceń dla pacjenta.
// Używana przez stronę (lek.inline.ts) i plugin do Obsidiana (obsidian-plugin/mr-skala).
//
// SKŁADNIA (blok kodu w Obsidianie – tak samo jak ```skala):
//
// ```lek
// nazwa: Olodon Free 1 mg/ml
// substancja: olopatadyna
// dawkowanie: 1 kropla do oka 2 × dziennie
// typ: Rp                      (opcjonalnie: Rp | Rpw | OTC; Rp./D.S. dodawane tylko dla Rp i Rpw)
// rp: Rp.                      (opcjonalnie: własny prefiks, domyślnie "Rp.")
// ds: D.S.                     (opcjonalnie: własny prefiks, domyślnie "D.S.")
// dawkowanie_recepty: Do oczu, 1 kropla 2 razy dziennie   (opcjonalnie: tekst po D.S.)
// zamienniki: https://...      (opcjonalnie: bezpośredni link; brak = strona główna bazy)
// refundacja: ... | laktacja: ... | chpl: ...
// kalkulator: true
// tryb: mg/kg/dawke            (albo mg/kg/dobe) – WYMAGANE przy kalkulatorze
// dawka_domyslna: 5
// podania_na_dobe: 3
// stezenie_mg: 100             (opcjonalnie; razem ze stezenie_ml)
// stezenie_ml: 5
// maks_dawka_jednorazowa_mg:   (puste = brak danych, NIE brak ograniczeń)
// maks_dawka_dobowa_mg:
// masa_min_kg: / masa_max_kg: / wiek_min_mies: / wiek_max_mies:
// zaokraglenie_ml: 0.5         (opcjonalnie: krok odmierzania objętości)
// droga: Doustnie              (opcjonalnie: dodawane do D.S. przy przeliczonej recepcie)
// ```
//
// Tryb „tabletki” – stała dawka składnika przeliczana na liczbę tabletek/kapsułek:
// kalkulator: true
// tryb: tabletki
// skladnik: wapnia elementarnego (opcjonalnie: nazwa składnika w dopełniaczu, domyślnie substancja)
// zawartosc_mg: 400            (WYMAGANE: mg składnika w 1 tabletce/kapsułce)
// jednostka: tabl.             (opcjonalnie: tabl. | kaps. | sasz. ...; domyślnie „tabl.”)
// dawka_domyslna: 500          (mg składnika na dawkę)
// podania_na_dobe: 2
// podzial: 0.5                 (opcjonalnie: krok dzielenia; 1 = tylko całe, np. kapsułki; domyślnie 1)
// maks_dawka_jednorazowa_mg: / maks_dawka_dobowa_mg:   (w mg składnika)
//
// ```zalecenia
// tytul: Zalecenia — ostre zapalenie gardła
// 1. Odpoczynek i odpowiednie nawodnienie.
// 2. ...
// ```

export type LinkKey = "zamienniki" | "refundacja" | "laktacja" | "chpl"
export type Mode = "dose" | "day" | "units"

export type CalcDef = {
  mode: Mode | null
  defaultDose: number | null
  defaultFreq: number | null
  concMg: number | null
  concMl: number | null
  maxSingleMg: number | null
  maxDailyMg: number | null
  weightMin: number | null
  weightMax: number | null
  ageMin: number | null
  ageMax: number | null
  roundMl: number | null
  route: string
  // tryb „tabletki”
  unitMg: number | null
  unitLabel: string
  ingredient: string
  splitStep: number | null
  errors: string[]
}

export type Drug = {
  name: string
  route: string
  substance: string
  dosing: string
  isRx: boolean
  kind: DrugKind
  rpPrefix: string
  dsPrefix: string
  rxDosing: string
  info: string[]
  links: Record<LinkKey, string>
  calc: CalcDef | null
}

// Rp = na receptę, Rpw = z wykazu substancji odurzających/psychotropowych, OTC = bez recepty
export type DrugKind = "Rp" | "Rpw" | "OTC" | ""

function drugKind(typ: string | undefined): DrugKind {
  const t = (typ || "").trim().toLowerCase().replace(/[.\s]/g, "")
  if (!t) return ""
  if (t.startsWith("rpw")) return "Rpw"
  if (t.startsWith("rp")) return "Rp"
  if (t === "otc" || t.startsWith("bezrecepty")) return "OTC"
  return ""
}

export type Recommendations = { title: string; body: string }

const LINK_HOMES: Record<LinkKey, string> = {
  zamienniki: "https://zamienniki.pharmindex.pl/",
  refundacja: "https://bartoszmowi.pl/drugs",
  laktacja: "https://www.e-lactancia.org/",
  chpl: "https://rejestry.ezdrowie.gov.pl/rpl/search/public",
}
const LINK_LABELS: Record<LinkKey, string> = {
  zamienniki: "Zamienniki",
  refundacja: "Refundacja",
  laktacja: "e-lactancia",
  chpl: "ChPL",
}
// Automatyczne linki: z nazwy handlowej i substancji budowane są adresy wyszukiwania.
// {q} = fraza do wyszukania. Gdy poznamy dokładne adresy wyszukiwarek tych baz,
// wystarczy podmienić poniższe szablony (np. "https://baza.pl/szukaj?q={q}").
const LINK_AUTO: Record<
  LinkKey,
  { template: string; from: "name" | "substance"; plus?: boolean }
> = {
  zamienniki: {
    template: "https://indeks.mp.pl/leki/subst.html?phrase={q}",
    from: "name",
    plus: true,
  },
  refundacja: {
    template: "https://www.google.com/search?q=site%3Abartoszmowi.pl+{q}&udm=14&hl=pl",
    from: "name",
    plus: true,
  },
  laktacja: {
    template: "https://www.google.com/search?q=e-lactancia+{q}&udm=14&hl=pl",
    from: "substance",
    plus: true,
  },
  chpl: {
    template: "https://www.google.com/search?q=ChPL+{q}&udm=14&hl=pl",
    from: "substance",
    plus: true,
  },
}

// „Olodon Free 1 mg/ml” -> „Olodon Free” (bez mocy i postaci)
export function searchName(name: string): string {
  return name.replace(/\s+\d.*$/, "").trim() || name.trim()
}

function autoLink(k: LinkKey, name: string, substance: string): string {
  const a = LINK_AUTO[k]
  const raw = a.from === "name" ? searchName(name) : substance.trim()
  if (!raw) return LINK_HOMES[k]
  let q = encodeURIComponent(raw)
  if (a.plus) q = q.replace(/%20/g, "+")
  return a.template.replace("{q}", q)
}

const LINK_KEYS: LinkKey[] = ["zamienniki", "refundacja", "laktacja", "chpl"]

let uid = 0

/* ───────────── pomocnicze ───────────── */

export function normKey(k: string): string {
  return k
    .trim()
    .toLowerCase()
    .replace(/ł/g, "l")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[\s-]+/g, "_")
}

// Liczba z polskim przecinkiem. Zwraca null dla pustego, NaN dla nieprawidłowego.
export function parseNum(s: string | null | undefined): number | null {
  if (s === null || s === undefined) return null
  const t = String(s).trim()
  if (t === "") return null
  if (!/^\d+([.,]\d+)?$/.test(t)) return NaN
  const n = Number(t.replace(",", "."))
  return Number.isFinite(n) ? n : NaN
}

// Format polski: przecinek, bez zbędnych zer.
export function fmt(n: number, maxDecimals = 2): string {
  const d = Math.abs(n) > 0 && Math.abs(n) < 0.1 ? Math.max(maxDecimals, 3) : maxDecimals
  const s = Number(n.toFixed(d)).toString()
  return s.replace(".", ",")
}

export function safeUrl(raw: string): string | null {
  try {
    const u = new URL(raw.trim())
    if (u.protocol !== "https:" && u.protocol !== "http:") return null
    return u.toString()
  } catch {
    return null
  }
}

function truthy(v: string): boolean {
  return /^(true|tak|yes|1|prawda)$/i.test(v.trim())
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag)
  if (className) e.className = className
  if (text !== undefined) e.textContent = text
  return e
}

// **pogrubienie** bez innerHTML (ochrona przed XSS)
function appendRich(parent: HTMLElement, text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g)
  for (const p of parts) {
    if (!p) continue
    if (p.startsWith("**") && p.endsWith("**") && p.length > 4) {
      parent.appendChild(el("strong", undefined, p.slice(2, -2)))
    } else {
      parent.appendChild(document.createTextNode(p))
    }
  }
}

// do schowka trafia czysty tekst: bez ** (pogrubienie widać tylko na karcie)
export function plainText(text: string): string {
  return text.replace(/\*\*/g, "")
}

export async function copyText(raw: string): Promise<boolean> {
  const text = plainText(raw)
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // próbujemy zapasowej metody
  }
  try {
    const ta = document.createElement("textarea")
    ta.value = text
    ta.setAttribute("readonly", "")
    ta.style.position = "fixed"
    ta.style.top = "-1000px"
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand("copy")
    ta.remove()
    return ok
  } catch {
    return false
  }
}

type IconKind = "copy" | "external" | "chevron-down" | "chevron-up"

function icon(kind: IconKind): SVGElement {
  const NS = "http://www.w3.org/2000/svg"
  const svg = document.createElementNS(NS, "svg")
  svg.setAttribute("viewBox", "0 0 24 24")
  svg.setAttribute("width", "1em")
  svg.setAttribute("height", "1em")
  svg.setAttribute("fill", "none")
  svg.setAttribute("stroke", "currentColor")
  svg.setAttribute("stroke-width", "2")
  svg.setAttribute("stroke-linecap", "round")
  svg.setAttribute("stroke-linejoin", "round")
  svg.setAttribute("aria-hidden", "true")
  svg.setAttribute("focusable", "false")
  svg.setAttribute("class", "mr-ico")
  const add = (tag: string, attrs: Record<string, string>) => {
    const e = document.createElementNS(NS, tag)
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v)
    svg.appendChild(e)
  }
  if (kind === "copy") {
    add("rect", { x: "9", y: "9", width: "11", height: "11", rx: "2.5" })
    add("path", { d: "M5 15V6.5A2.5 2.5 0 0 1 7.5 4H15" })
  } else if (kind === "external") {
    add("path", { d: "M14 4h6v6" })
    add("path", { d: "M20 4l-9 9" })
    add("path", { d: "M18 14v4.5A1.5 1.5 0 0 1 16.5 20h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10" })
  } else if (kind === "chevron-down") {
    add("path", { d: "M6 9l6 6 6-6" })
  } else {
    add("path", { d: "M6 15l6-6 6 6" })
  }
  return svg
}

function setLabel(b: HTMLElement, label: string, ico?: IconKind, iconFirst = false) {
  b.textContent = ""
  const span = el("span", "mr-btn-label", label)
  if (ico && iconFirst) b.appendChild(icon(ico))
  b.appendChild(span)
  if (ico && !iconFirst) b.appendChild(icon(ico))
}

function makeCopyButton(
  label: string,
  getText: () => string | null,
  className = "mr-drug-btn",
  ico?: IconKind,
  iconFirst = false,
) {
  const b = el("button", className)
  b.type = "button"
  setLabel(b, label, ico, iconFirst)
  let timer: ReturnType<typeof setTimeout> | undefined
  b.addEventListener("click", async () => {
    const text = getText()
    if (text === null) return
    const ok = await copyText(text)
    b.dataset.state = ok ? "copied" : "failed"
    setLabel(b, ok ? "Skopiowano" : "Nie udało się", ico, iconFirst)
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => {
      setLabel(b, label, ico, iconFirst)
      delete b.dataset.state
    }, 1600)
  })
  return b
}

/* ───────────── parser karty leku ───────────── */

export function parseDrug(src: string): Drug | null {
  const f: Record<string, string> = {}
  const infoLines: string[] = []
  let cur = ""
  for (const raw of src.split(/\r?\n/)) {
    const line = raw.trim()
    if (!line || line.startsWith("#") || line.startsWith("//")) continue
    // linie informacji: wypunktowania „- ...” i wcięte kontynuacje po „informacje:”
    if (cur === "informacje" && (/^[-*•]\s+/.test(line) || /^\s/.test(raw))) {
      infoLines.push(line)
      continue
    }
    const m = line.match(/^([^:]+?)\s*:\s*(.*)$/)
    if (!m) continue
    // przy duplikatach wygrywa pierwsze wystąpienie
    const k = normKey(m[1])
    const key = k === "info" ? "informacje" : k
    cur = key
    if (key === "informacje") {
      if (m[2].trim()) infoLines.unshift(m[2].trim())
      continue
    }
    if (!(key in f)) f[key] = m[2].trim()
  }
  if (!f.nazwa) return null

  const kind = drugKind(f.typ)
  const isRx = kind === "Rp" || kind === "Rpw"
  const links = {} as Record<LinkKey, string>
  for (const k of LINK_KEYS) {
    const custom = f[k] ? safeUrl(f[k]) : null
    const subst = k === "laktacja" && f.substancja_en ? f.substancja_en : f.substancja || ""
    links[k] = custom || autoLink(k, f.nazwa, subst)
  }

  let calc: CalcDef | null = null
  if (f.kalkulator && truthy(f.kalkulator)) {
    const errors: string[] = []
    const num = (key: string, label: string, positive = true): number | null => {
      const v = parseNum(f[key])
      if (v === null) return null
      if (Number.isNaN(v) || (positive && v <= 0)) {
        errors.push(`Nieprawidłowa wartość pola „${label}”.`)
        return null
      }
      return v
    }
    let mode: Mode | null = null
    if (f.tryb) {
      const t = normKey(f.tryb)
      if (/tabl|kaps|jednost|sztuk|szt|sasz/.test(t)) mode = "units"
      else if (/dob/.test(t)) mode = "day"
      else if (/dawk/.test(t)) mode = "dose"
    }
    if (!mode) {
      errors.push(
        "Nie określono trybu dawkowania. Ustaw „tryb: mg/kg/dawke”, „tryb: mg/kg/dobe” albo „tryb: tabletki”.",
      )
    }
    const unitMg = num("zawartosc_mg", "zawartosc_mg")
    if (mode === "units" && unitMg === null && !errors.some((e) => e.includes("zawartosc_mg"))) {
      errors.push("Tryb „tabletki” wymaga pola „zawartosc_mg” (mg składnika w 1 tabletce/kapsułce).")
    }
    const concMg = num("stezenie_mg", "stezenie_mg")
    const concMl = num("stezenie_ml", "stezenie_ml")
    if ((concMg === null) !== (concMl === null)) {
      errors.push("Stężenie wymaga obu pól: stezenie_mg i stezenie_ml.")
    }
    calc = {
      mode,
      defaultDose: num("dawka_domyslna", "dawka_domyslna"),
      defaultFreq: num("podania_na_dobe", "podania_na_dobe"),
      concMg,
      concMl,
      maxSingleMg: num("maks_dawka_jednorazowa_mg", "maks_dawka_jednorazowa_mg"),
      maxDailyMg: num("maks_dawka_dobowa_mg", "maks_dawka_dobowa_mg"),
      weightMin: num("masa_min_kg", "masa_min_kg"),
      weightMax: num("masa_max_kg", "masa_max_kg"),
      ageMin: num("wiek_min_mies", "wiek_min_mies", false),
      ageMax: num("wiek_max_mies", "wiek_max_mies", false),
      roundMl: num("zaokraglenie_ml", "zaokraglenie_ml"),
      route: f.droga || "",
      unitMg,
      unitLabel: (f.jednostka || "tabl.").trim(),
      ingredient: (f.skladnik || f.substancja || "").trim(),
      splitStep: num("podzial", "podzial"),
      errors,
    }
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
    calc,
  }
}

export function prescriptionText(d: Drug): string {
  if (d.isRx) {
    const lines = [`${d.rpPrefix} ${d.name}`]
    if (d.rxDosing) lines.push(`${d.dsPrefix} ${d.rxDosing}`)
    return lines.join("\n")
  }
  return d.dosing ? `${d.name}\n${d.dosing}` : d.name
}

/* ───────────── obliczenia (czysta funkcja – testowana) ───────────── */

export type CalcInput = {
  weight: number | null
  dose: number | null
  freq: number | null
  mode: Mode
  concMg: number | null
  concMl: number | null
  age: number | null
}

export type CalcResult = {
  errors: string[] // błędy danych wejściowych – brak wyniku
  blocks: string[] // przekroczone limity / ograniczenia – wynik jest, kopiowanie zablokowane
  infos: string[]
  singleMg: number | null
  dailyMg: number | null
  singleMl: number | null // objętość pokazywana (po ewentualnym zaokrągleniu)
  exactMl: number | null // objętość przed zaokrągleniem
  rounded: boolean
  readyText: string | null
  rxText: string | null
  formula: string
  blocked: boolean
  // dawka obcięta do limitów z karty – tylko gdy jedyną przyczyną blokady jest przekroczenie dawki maksymalnej
  cap: CalcCap | null
}

export type CalcCap = {
  singleMg: number
  dailyMg: number
  singleMl: number | null
  readyText: string
  rxText: string
}

export function timesText(n: number): string {
  return n === 1 ? "raz dziennie" : `${fmt(n)} razy dziennie`
}

export function calculate(def: CalcDef, inp: CalcInput, drug: Drug): CalcResult {
  const r: CalcResult = {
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
    cap: null,
  }
  const ok = (v: number | null): v is number => v !== null && Number.isFinite(v) && v > 0

  if (!ok(inp.weight)) r.errors.push("Podaj masę ciała większą od 0 kg.")
  if (!ok(inp.dose)) r.errors.push("Podaj dawkę większą od 0 mg/kg.")
  if (!ok(inp.freq) || !Number.isInteger(inp.freq) || inp.freq > 24) {
    r.errors.push("Liczba podań na dobę musi być liczbą całkowitą od 1 do 24.")
  }
  const hasConc = inp.concMg !== null || inp.concMl !== null
  if (hasConc && !(ok(inp.concMg) && ok(inp.concMl))) {
    r.errors.push("Stężenie: podaj obie wartości większe od 0 (mg i ml) albo wyczyść oba pola.")
  }
  if (r.errors.length) {
    r.blocked = true
    return r
  }
  const weight = inp.weight as number
  const dose = inp.dose as number
  const freq = inp.freq as number

  let singleMg: number
  let dailyMg: number
  if (inp.mode === "dose") {
    singleMg = weight * dose
    dailyMg = singleMg * freq
  } else {
    dailyMg = weight * dose
    singleMg = dailyMg / freq
  }

  let singleMl: number | null = null
  if (hasConc) {
    const mg = inp.concMg as number
    const ml = inp.concMl as number
    const exact = (singleMg * ml) / mg
    r.exactMl = exact
    singleMl = exact
    if (def.roundMl && def.roundMl > 0) {
      const step = def.roundMl
      const rounded = Math.round(exact / step) * step
      if (rounded > 0 && Math.abs(rounded - exact) > 1e-9) {
        singleMl = Number(rounded.toFixed(6))
        r.rounded = true
        // dawka faktycznie podana po zaokrągleniu objętości
        singleMg = (singleMl * mg) / ml
        dailyMg = singleMg * freq
        r.infos.push(
          `Objętość zaokrąglono do kroku ${fmt(step)} ml (dokładnie ${fmt(exact)} ml). ` +
            `Faktyczna dawka: ${fmt(singleMg)} mg (${fmt(singleMg / weight)} mg/kg).`,
        )
      }
    }
  }
  r.singleMg = singleMg
  r.dailyMg = dailyMg
  r.singleMl = singleMl

  r.formula =
    inp.mode === "dose"
      ? `${fmt(weight)} kg × ${fmt(dose)} mg/kg/dawkę = ${fmt(singleMg)} mg na dawkę; × ${fmt(freq)} = ${fmt(dailyMg)} mg na dobę`
      : `${fmt(weight)} kg × ${fmt(dose)} mg/kg/dobę = ${fmt(dailyMg)} mg na dobę; ÷ ${fmt(freq)} = ${fmt(singleMg)} mg na dawkę`

  // limity i ograniczenia
  const EPS = 1e-9
  const hasAnyLimit = def.maxSingleMg !== null || def.maxDailyMg !== null
  let exceededSingle = false
  let exceededDaily = false
  if (!hasAnyLimit) {
    r.infos.push(
      "Nie zdefiniowano maksymalnych dawek dla tego leku – nie można zweryfikować bezpieczeństwa dawkowania.",
    )
  } else {
    if (def.maxSingleMg === null) {
      r.infos.push("Brak zdefiniowanej maksymalnej dawki jednorazowej – nie sprawdzono.")
    } else if (singleMg > def.maxSingleMg + EPS) {
      exceededSingle = true
      r.blocks.push(
        `Przekroczono maksymalną dawkę jednorazową: ${fmt(singleMg)} mg > ${fmt(def.maxSingleMg)} mg.`,
      )
    }
    if (def.maxDailyMg === null) {
      r.infos.push("Brak zdefiniowanej maksymalnej dawki dobowej – nie sprawdzono.")
    } else if (dailyMg > def.maxDailyMg + EPS) {
      exceededDaily = true
      r.blocks.push(
        `Przekroczono maksymalną dawkę dobową: ${fmt(dailyMg)} mg > ${fmt(def.maxDailyMg)} mg.`,
      )
    }
  }
  if (def.weightMin !== null && weight < def.weightMin - EPS) {
    r.blocks.push(`Masa ciała poniżej zdefiniowanego minimum (${fmt(def.weightMin)} kg).`)
  }
  if (def.weightMax !== null && weight > def.weightMax + EPS) {
    r.blocks.push(`Masa ciała powyżej zdefiniowanego maksimum (${fmt(def.weightMax)} kg).`)
  }
  if (def.ageMin !== null || def.ageMax !== null) {
    if (inp.age === null || !Number.isFinite(inp.age)) {
      r.blocks.push("Dla tego leku zdefiniowano ograniczenia wieku – podaj wiek, aby je zweryfikować.")
    } else {
      if (def.ageMin !== null && inp.age < def.ageMin - EPS) {
        r.blocks.push(`Wiek poniżej zdefiniowanego minimum (${fmt(def.ageMin)} mies.).`)
      }
      if (def.ageMax !== null && inp.age > def.ageMax + EPS) {
        r.blocks.push(`Wiek powyżej zdefiniowanego maksimum (${fmt(def.ageMax)} mies.).`)
      }
    }
  }
  r.blocked = r.blocks.length > 0

  const volPart = singleMl !== null ? ` (${fmt(singleMl)} ml)` : ""
  r.readyText = `${fmt(singleMg)} mg${volPart} × ${timesText(freq)}`
  const route = def.route ? `${def.route}, ` : ""
  r.rxText = drug.isRx
    ? `${drug.rpPrefix} ${drug.name}\n${drug.dsPrefix} ${route}${r.readyText}`
    : `${drug.name}\n${route}${r.readyText}`

  // dawka maksymalna z karty: tylko gdy blokada wynika wyłącznie z przekroczenia limitów dawki
  // (nie przy ograniczeniach wieku/masy – wtedy lek może nie być wskazany w ogóle)
  const doseBlocks = (exceededSingle ? 1 : 0) + (exceededDaily ? 1 : 0)
  if (doseBlocks > 0 && r.blocks.length === doseBlocks) {
    let capMg = singleMg
    if (def.maxSingleMg !== null) capMg = Math.min(capMg, def.maxSingleMg)
    if (def.maxDailyMg !== null) capMg = Math.min(capMg, def.maxDailyMg / freq)
    let capMl: number | null = null
    if (hasConc) {
      const cmg = inp.concMg as number
      const cml = inp.concMl as number
      capMl = (capMg * cml) / cmg
      if (def.roundMl && def.roundMl > 0) {
        // zaokrąglamy w dół do kroku, żeby nie przekroczyć limitu
        capMl = Number((Math.floor(capMl / def.roundMl + 1e-9) * def.roundMl).toFixed(6))
        capMg = (capMl * cmg) / cml
      }
    }
    if (capMg > 0) {
      const capVol = capMl !== null ? ` (${fmt(capMl)} ml)` : ""
      const capReady = `${fmt(capMg)} mg${capVol} × ${timesText(freq)}`
      r.cap = {
        singleMg: capMg,
        dailyMg: capMg * freq,
        singleMl: capMl,
        readyText: capReady,
        rxText: drug.isRx
          ? `${drug.rpPrefix} ${drug.name}\n${drug.dsPrefix} ${route}${capReady}`
          : `${drug.name}\n${route}${capReady}`,
      }
    }
  }
  return r
}

/* ───────────── tryb „tabletki” (czysta funkcja – testowana) ───────────── */

export type UnitInput = {
  dose: number | null // mg składnika na dawkę
  freq: number | null
  unitMg: number | null // mg składnika w 1 jednostce
}

export type UnitResult = {
  errors: string[]
  blocks: string[]
  infos: string[]
  exactUnits: number | null
  units: number | null // po zaokrągleniu do kroku podziału
  singleMg: number | null // faktyczna dawka składnika po zaokrągleniu
  dailyMg: number | null
  dailyUnits: number | null
  readyText: string | null
  rxText: string | null
  formula: string
  blocked: boolean
}

export function calculateUnits(def: CalcDef, inp: UnitInput, drug: Drug): UnitResult {
  const r: UnitResult = {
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
    blocked: false,
  }
  const ok = (v: number | null): v is number => v !== null && Number.isFinite(v) && v > 0
  const ing = def.ingredient || "składnika"
  const unit = def.unitLabel || "tabl."
  if (!ok(inp.dose)) r.errors.push(`Podaj dawkę (mg ${ing}) większą od 0.`)
  if (!ok(inp.freq) || !Number.isInteger(inp.freq) || inp.freq > 24) {
    r.errors.push("Liczba podań na dobę musi być liczbą całkowitą od 1 do 24.")
  }
  if (!ok(inp.unitMg)) r.errors.push(`Podaj zawartość ${ing} w 1 ${unit} (mg) większą od 0.`)
  if (r.errors.length) {
    r.blocked = true
    return r
  }
  const dose = inp.dose as number
  const freq = inp.freq as number
  const unitMg = inp.unitMg as number
  const step = def.splitStep && def.splitStep > 0 ? def.splitStep : 1

  const exact = dose / unitMg
  r.exactUnits = exact
  // najbliższa możliwa część; remis (np. 2,5) zaokrąglany w dół, żeby nie zawyżać dawki
  let units = Math.round(exact / step - 1e-9) * step
  units = Number(units.toFixed(6))
  if (units <= 0) {
    r.blocks.push(
      `Dawka ${fmt(dose)} mg to tylko ${fmt(exact)} ${unit} – mniej niż najmniejsza możliwa część (${fmt(step)} ${unit}).`,
    )
    r.blocked = true
    return r
  }
  const singleMg = units * unitMg
  const dailyMg = singleMg * freq
  r.units = units
  r.singleMg = singleMg
  r.dailyMg = dailyMg
  r.dailyUnits = units * freq
  if (Math.abs(units - exact) > 1e-9) {
    r.infos.push(
      `Zaokrąglono do ${step === 1 ? `całych ${unit}` : `kroku ${fmt(step)} ${unit}`} (dokładnie ${fmt(exact)} ${unit}). ` +
        `Faktyczna dawka: ${fmt(singleMg)} mg ${ing} zamiast ${fmt(dose)} mg.`,
    )
  }
  r.formula = `${fmt(dose)} mg ÷ ${fmt(unitMg)} mg w 1 ${unit} = ${fmt(exact)} ${unit} → ${fmt(units)} ${unit} na dawkę; × ${fmt(freq)} = ${fmt(dailyMg)} mg na dobę`

  const EPS = 1e-9
  const hasAnyLimit = def.maxSingleMg !== null || def.maxDailyMg !== null
  if (!hasAnyLimit) {
    r.infos.push(
      "Nie zdefiniowano maksymalnych dawek dla tego leku – nie można zweryfikować bezpieczeństwa dawkowania.",
    )
  } else {
    if (def.maxSingleMg === null) {
      r.infos.push("Brak zdefiniowanej maksymalnej dawki jednorazowej – nie sprawdzono.")
    } else if (singleMg > def.maxSingleMg + EPS) {
      r.blocks.push(
        `Przekroczono maksymalną dawkę jednorazową: ${fmt(singleMg)} mg > ${fmt(def.maxSingleMg)} mg.`,
      )
    }
    if (def.maxDailyMg === null) {
      r.infos.push("Brak zdefiniowanej maksymalnej dawki dobowej – nie sprawdzono.")
    } else if (dailyMg > def.maxDailyMg + EPS) {
      r.blocks.push(
        `Przekroczono maksymalną dawkę dobową: ${fmt(dailyMg)} mg > ${fmt(def.maxDailyMg)} mg.`,
      )
    }
  }
  r.blocked = r.blocks.length > 0

  const ingPart = def.ingredient ? ` ${def.ingredient}` : ""
  r.readyText = `${fmt(units)} ${unit} (${fmt(singleMg)} mg${ingPart}) × ${timesText(freq)}`
  const route = def.route ? `${def.route}, ` : ""
  r.rxText = drug.isRx
    ? `${drug.rpPrefix} ${drug.name}\n${drug.dsPrefix} ${route}${r.readyText}`
    : `${drug.name}\n${route}${r.readyText}`
  return r
}

/* ───────────── budowa karty leku ───────────── */

// **pogrubienie** i [tekst](https://adres) bez innerHTML (ochrona przed XSS)
function appendInfoRich(parent: HTMLElement, text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/g)
  for (const p of parts) {
    if (!p) continue
    const link = p.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/)
    if (link) {
      const url = safeUrl(link[2])
      if (url) {
        const a = el("a", "mr-drug-info-link", link[1])
        a.href = url
        a.target = "_blank"
        a.rel = "noopener noreferrer"
        a.setAttribute("data-router-ignore", "")
        parent.appendChild(a)
        continue
      }
    }
    if (p.startsWith("**") && p.endsWith("**") && p.length > 4) {
      parent.appendChild(el("strong", undefined, p.slice(2, -2)))
    } else {
      parent.appendChild(document.createTextNode(p))
    }
  }
}

function appendInfo(parent: HTMLElement, lines: string[]) {
  let ul: HTMLUListElement | null = null
  for (const l of lines) {
    const b = l.match(/^[-*•]\s+(.*)$/)
    if (b) {
      if (!ul) {
        ul = el("ul", "mr-drug-info-list")
        parent.appendChild(ul)
      }
      const li = el("li")
      appendInfoRich(li, b[1])
      ul.appendChild(li)
    } else {
      ul = null
      const p = el("p", "mr-drug-info-text")
      appendInfoRich(p, l)
      parent.appendChild(p)
    }
  }
}

export function buildDrug(d: Drug): HTMLElement {
  const id = `mr-drug-${++uid}`
  const root = el("article", "mr-drug")

  // nagłówek: [Rp.] nazwa + substancja  |  Kopiuj (cała recepta)
  const head = el("div", "mr-drug-head")
  const titleBox = el("div", "mr-drug-title")
  if (d.kind === "Rp") titleBox.appendChild(el("span", "mr-drug-badge", d.rpPrefix))
  else if (d.kind === "Rpw") {
    const b = el("span", "mr-drug-badge mr-drug-badge--rpw", "Rpw")
    b.title = "Lek z wykazu substancji odurzających / psychotropowych (recepta Rpw)"
    titleBox.appendChild(b)
  } else if (d.kind === "OTC") {
    const b = el("span", "mr-drug-badge mr-drug-badge--otc", "OTC")
    b.title = "Lek bez recepty"
    titleBox.appendChild(b)
  }
  const titles = el("div", "mr-drug-titles")
  const nameRow = el("div", "mr-drug-namerow")
  nameRow.appendChild(el("h4", "mr-drug-name", d.name))
  nameRow.appendChild(
    makeCopyButton("Kopiuj", () => prescriptionText(d), "mr-drug-copy-main", "copy", true),
  )
  titles.appendChild(nameRow)
  if (d.substance) titles.appendChild(el("p", "mr-drug-substance", d.substance))
  titleBox.appendChild(titles)
  head.appendChild(titleBox)
  root.appendChild(head)

  // wiersz dawkowania: tekst | [Kalkulator]
  const row = el("div", "mr-drug-dosing-row")
  const dosing = el("p", "mr-drug-dosing")
  appendRich(dosing, d.dosing || "—")
  if (d.route) {
    const rt = el("span", "mr-drug-route")
    rt.appendChild(el("strong", undefined, "Droga: "))
    rt.appendChild(document.createTextNode(d.route))
    dosing.appendChild(rt)
  }
  row.appendChild(dosing)
  const toggles = el("div", "mr-drug-toggles")

  let calcBtn: HTMLButtonElement | null = null
  let calcPanel: HTMLElement | null = null
  if (d.calc) {
    calcBtn = el("button", "mr-drug-btn mr-drug-btn--toggle")
    calcBtn.type = "button"
    setLabel(calcBtn, "Kalkulator", "chevron-down")
    calcBtn.setAttribute("aria-expanded", "false")
    calcBtn.setAttribute("aria-controls", `${id}-calc`)
    toggles.appendChild(calcBtn)
  }
  row.appendChild(toggles)
  root.appendChild(row)

  // panel kalkulatora (rozwijany)
  if (d.calc && calcBtn) {
    calcPanel = buildCalculator(d, d.calc, id)
    calcPanel.id = `${id}-calc`
    calcPanel.hidden = true
    root.appendChild(calcPanel)
    calcBtn.addEventListener("click", () => {
      const open = calcPanel!.hidden === true
      calcPanel!.hidden = !open
      calcBtn!.setAttribute("aria-expanded", String(open))
      calcBtn!.classList.toggle("is-open", open)
      setLabel(calcBtn!, "Kalkulator", open ? "chevron-up" : "chevron-down")
    })
  }

  // zawsze widoczne: szybkie przyciski + informacje o leku / ChPL
  const more = el("div", "mr-drug-more")
  more.id = `${id}-more`

  const pills = el("div", "mr-drug-actions")
  pills.appendChild(makeCopyButton("Nazwa", () => d.name, "mr-drug-btn mr-drug-pill", "copy"))
  pills.appendChild(
    makeCopyButton("Dawkowanie", () => d.dosing, "mr-drug-btn mr-drug-pill", "copy"),
  )
  for (const k of LINK_KEYS) {
    if (k === "chpl") continue
    pills.appendChild(makeLink(LINK_LABELS[k], d.links[k]))
  }
  more.appendChild(pills)

  const infoId = `${id}-info`
  const infoToggle = el("button", "mr-drug-info-toggle")
  infoToggle.type = "button"
  infoToggle.setAttribute("aria-expanded", "false")
  infoToggle.setAttribute("aria-controls", infoId)
  setInfoLabel(infoToggle, false)
  more.appendChild(infoToggle)
  const infoBody = el("div", "mr-drug-info")
  infoBody.id = infoId
  infoBody.hidden = true
  appendInfo(infoBody, d.info)
  infoBody.appendChild(makeLink("Otwórz ChPL w rejestrze", d.links.chpl))
  more.appendChild(infoBody)
  infoToggle.addEventListener("click", () => {
    const open = infoBody.hidden === true
    infoBody.hidden = !open
    infoToggle.setAttribute("aria-expanded", String(open))
    setInfoLabel(infoToggle, open)
  })
  root.appendChild(more)

  return root
}

function setInfoLabel(b: HTMLElement, open: boolean) {
  b.textContent = ""
  b.appendChild(el("span", "mr-btn-label", "Informacje o leku / ChPL"))
  b.appendChild(el("span", "mr-drug-info-hint", open ? "Zwiń" : "Przeczytaj więcej"))
  b.appendChild(icon(open ? "chevron-up" : "chevron-down"))
}

function makeLink(label: string, href: string): HTMLAnchorElement {
  const a = el("a", "mr-drug-btn mr-drug-pill mr-drug-link")
  a.href = href
  a.target = "_blank"
  a.rel = "noopener noreferrer"
  a.setAttribute("data-router-ignore", "")
  a.appendChild(el("span", "mr-btn-label", label))
  a.appendChild(icon("external"))
  return a
}

/* ───────────── kalkulator dawek ───────────── */

function buildCalculator(d: Drug, def: CalcDef, id: string): HTMLElement {
  const panel = el("div", "mr-calc")

  if (def.errors.length || !def.mode) {
    const err = el("p", "mr-calc-fatal")
    err.setAttribute("role", "alert")
    err.textContent = "Kalkulator wyłączony: " + def.errors.join(" ")
    panel.appendChild(err)
    return panel
  }
  if (def.mode === "units") return buildUnitCalculator(d, def, id, panel)

  const defaults = {
    mode: def.mode as Mode,
    weight: "",
    dose: def.defaultDose !== null ? fmt(def.defaultDose, 4) : "",
    freq: def.defaultFreq !== null ? fmt(def.defaultFreq, 4) : "",
    concMg: def.concMg !== null ? fmt(def.concMg, 4) : "",
    concMl: def.concMl !== null ? fmt(def.concMl, 4) : "",
    age: "",
  }
  const state = { ...defaults }
  const hasConcDef = def.concMg !== null && def.concMl !== null
  const needsAge = def.ageMin !== null || def.ageMax !== null

  // pomocnik: pole z podpisem
  const mkField = (
    key: "weight" | "dose" | "freq" | "concMg" | "concMl" | "age",
    label: string,
    unit: string,
    cls = "",
  ) => {
    const wrap = el("label", `mr-calc-field ${cls}`.trim())
    const input = el("input", "mr-calc-input")
    input.type = "text"
    input.inputMode = "decimal"
    input.autocomplete = "off"
    input.value = state[key]
    input.id = `${id}-${key}`
    const sr = el("span", "mr-calc-sr", label)
    const u = el("span", "mr-calc-unit", unit)
    wrap.appendChild(sr)
    wrap.appendChild(input)
    wrap.appendChild(u)
    input.addEventListener("input", () => {
      state[key] = input.value
      update()
    })
    return { wrap, input, unit: u, sr }
  }

  // tryb dawkowania – zawsze widoczny
  const modeBox = el("fieldset", "mr-calc-mode")
  modeBox.appendChild(el("legend", "mr-calc-legend", "Tryb dawkowania"))
  const modeInputs: HTMLInputElement[] = []
  const modes: { v: Mode; label: string }[] = [
    { v: "dose", label: "mg/kg mc./dawkę" },
    { v: "day", label: "mg/kg mc./dobę" },
  ]
  for (const m of modes) {
    const lab = el("label", "mr-calc-mode-opt")
    const r = el("input")
    r.type = "radio"
    r.name = `${id}-mode`
    r.value = m.v
    r.checked = m.v === state.mode
    r.addEventListener("change", () => {
      if (r.checked) {
        state.mode = m.v
        modeChanged = m.v !== defaults.mode
        update()
      }
    })
    modeInputs.push(r)
    lab.appendChild(r)
    lab.appendChild(el("span", undefined, m.label))
    modeBox.appendChild(lab)
  }
  let modeChanged = false
  panel.appendChild(modeBox)

  const modeWarn = el("p", "mr-calc-warn")
  modeWarn.setAttribute("role", "status")
  panel.appendChild(modeWarn)

  // wiersz 1: masa × dawka × podania
  const row1 = el("div", "mr-calc-row")
  const fWeight = mkField("weight", "Masa ciała (kg)", "kg")
  const fDose = mkField("dose", "Dawka", "mg/kg/dawkę")
  const fFreq = mkField("freq", "Liczba podań na dobę", "/dobę")
  row1.appendChild(fWeight.wrap)
  row1.appendChild(el("span", "mr-calc-op", "×"))
  row1.appendChild(fDose.wrap)
  row1.appendChild(el("span", "mr-calc-op", "×"))
  row1.appendChild(fFreq.wrap)
  panel.appendChild(row1)

  // wiek (tylko gdy autor zdefiniował ograniczenia wieku)
  let fAge: ReturnType<typeof mkField> | null = null
  if (needsAge) {
    const rowAge = el("div", "mr-calc-row")
    fAge = mkField("age", "Wiek dziecka (miesiące)", "mies.")
    rowAge.appendChild(fAge.wrap)
    panel.appendChild(rowAge)
  }

  // wiersz 2: stężenie
  const row2 = el("div", "mr-calc-row mr-calc-row--conc")
  row2.appendChild(el("span", "mr-calc-rowlabel", "Stężenie preparatu:"))
  const fMg = mkField("concMg", "Ilość substancji (mg)", "mg")
  const fMl = mkField("concMl", "Objętość referencyjna (ml)", "ml")
  row2.appendChild(fMg.wrap)
  row2.appendChild(el("span", "mr-calc-op", "w"))
  row2.appendChild(fMl.wrap)
  panel.appendChild(row2)
  const concHint = el("p", "mr-calc-hint", "Np. „100 mg w 5 ml” – ilość substancji zawarta w podanej objętości. Puste = tylko mg.")
  panel.appendChild(concHint)

  // wyniki
  const results = el("table", "mr-calc-results")
  const thead = el("thead")
  const hr = el("tr")
  for (const h of ["Na dawkę", "Objętość na dawkę", "Na dobę"]) hr.appendChild(el("th", undefined, h))
  thead.appendChild(hr)
  const tbody = el("tbody")
  const vr = el("tr")
  const cSingle = el("td")
  const cVol = el("td")
  const cDaily = el("td")
  vr.appendChild(cSingle)
  vr.appendChild(cVol)
  vr.appendChild(cDaily)
  tbody.appendChild(vr)
  results.appendChild(thead)
  results.appendChild(tbody)
  panel.appendChild(results)

  const scheme = el("p", "mr-calc-scheme")
  panel.appendChild(scheme)
  const formula = el("p", "mr-calc-formula")
  panel.appendChild(formula)

  const msgs = el("div", "mr-calc-msgs")
  msgs.setAttribute("role", "alert")
  msgs.setAttribute("aria-live", "polite")
  panel.appendChild(msgs)

  // gotowy tekst + kopiowanie
  const ready = el("div", "mr-calc-ready")
  const readyText = el("p", "mr-calc-ready-text")
  ready.appendChild(readyText)
  const readyActions = el("div", "mr-drug-actions")
  let current: CalcResult | null = null
  const copyReady = makeCopyButton("Kopiuj", () =>
    current && !current.blocked && current.readyText ? current.readyText : null,
  )
  const copyRx = makeCopyButton("Kopiuj receptę z przeliczoną dawką", () =>
    current && !current.blocked && current.rxText ? current.rxText : null,
  )
  readyActions.appendChild(copyReady)
  readyActions.appendChild(copyRx)
  ready.appendChild(readyActions)
  panel.appendChild(ready)

  // dawka maksymalna z karty (pokazywana tylko po przekroczeniu limitu)
  const capBox = el("div", "mr-calc-ready mr-calc-cap")
  capBox.hidden = true
  capBox.appendChild(el("p", "mr-calc-cap-title", "Zastosuj dawkę maksymalną z karty:"))
  const capText = el("p", "mr-calc-ready-text mr-calc-cap-text")
  capBox.appendChild(capText)
  const capActions = el("div", "mr-drug-actions")
  const copyCap = makeCopyButton("Kopiuj dawkę maksymalną", () =>
    current && current.cap ? current.cap.readyText : null,
  )
  const copyCapRx = makeCopyButton("Kopiuj receptę z dawką maksymalną", () =>
    current && current.cap ? current.cap.rxText : null,
  )
  capActions.appendChild(copyCap)
  capActions.appendChild(copyCapRx)
  capBox.appendChild(capActions)
  panel.appendChild(capBox)

  // stopka: zmodyfikowano + reset
  const foot = el("div", "mr-calc-foot")
  const modBadge = el("span", "mr-calc-badge", "Zmodyfikowano")
  modBadge.hidden = true
  const resetBtn = el("button", "mr-drug-btn", "Przywróć domyślne")
  resetBtn.type = "button"
  foot.appendChild(modBadge)
  foot.appendChild(resetBtn)
  panel.appendChild(foot)

  panel.appendChild(
    el(
      "p",
      "mr-calc-disclaimer",
      "Narzędzie pomocnicze dla osób wykonujących zawód medyczny. Nie weryfikuje klinicznej poprawności dawki – sprawdź dawkowanie w ChPL. Dane nie są zapisywane.",
    ),
  )

  const inputs: Record<string, HTMLInputElement> = {
    weight: fWeight.input,
    dose: fDose.input,
    freq: fFreq.input,
    concMg: fMg.input,
    concMl: fMl.input,
  }
  if (fAge) inputs.age = fAge.input

  resetBtn.addEventListener("click", () => {
    // masa i wiek należą do pacjenta – reset przywraca tylko ustawienia leku
    const keep = { weight: state.weight, age: state.age }
    Object.assign(state, defaults, keep)
    modeChanged = false
    for (const [k, inp] of Object.entries(inputs)) inp.value = state[k as keyof typeof state] as string
    modeInputs.forEach((r) => (r.checked = r.value === state.mode))
    update()
  })

  function setInvalid(input: HTMLInputElement, bad: boolean) {
    input.setAttribute("aria-invalid", bad ? "true" : "false")
    input.classList.toggle("is-invalid", bad)
  }

  function update() {
    const w = parseNum(state.weight)
    const dz = parseNum(state.dose)
    const fr = parseNum(state.freq)
    const cmg = parseNum(state.concMg)
    const cml = parseNum(state.concMl)
    const ag = needsAge ? parseNum(state.age) : null

    const isBad = (v: number | null) => v !== null && Number.isNaN(v)
    setInvalid(fWeight.input, w === null || isBad(w) || (w as number) <= 0)
    setInvalid(fDose.input, dz === null || isBad(dz) || (dz as number) <= 0)
    setInvalid(fFreq.input, fr === null || isBad(fr))
    setInvalid(fMg.input, isBad(cmg))
    setInvalid(fMl.input, isBad(cml))
    if (fAge) setInvalid(fAge.input, isBad(ag))

    // etykiety zależne od trybu
    const unit = state.mode === "dose" ? "mg/kg/dawkę" : "mg/kg/dobę"
    fDose.unit.textContent = unit
    fDose.sr.textContent = `Dawka (${unit})`
    fDose.input.setAttribute("aria-label", `Dawka ${unit}`)

    modeWarn.textContent = modeChanged
      ? `Zmieniono tryb dawkowania: wartość „${state.dose || "—"}” jest teraz interpretowana jako ${unit}. Sprawdź dawkę.`
      : ""
    modeWarn.hidden = !modeChanged

    const hasNaN = [w, dz, fr, cmg, cml, ag].some((v) => v !== null && Number.isNaN(v))
    const modified =
      modeChanged ||
      (Object.keys(defaults) as (keyof typeof defaults)[]).some(
        (k) => k !== "mode" && k !== "weight" && k !== "age" && state[k].trim() !== defaults[k].trim(),
      )
    modBadge.hidden = !modified

    const res = hasNaN
      ? null
      : calculate(
          def,
          {
            weight: w,
            dose: dz,
            freq: fr,
            mode: state.mode,
            concMg: cmg,
            concMl: cml,
            age: ag,
          },
          d,
        )
    current = res
    msgs.replaceChildren()

    const showEmpty = () => {
      cSingle.textContent = "—"
      cVol.textContent = "—"
      cDaily.textContent = "—"
      scheme.textContent = ""
      formula.textContent = ""
      readyText.textContent = "—"
      capBox.hidden = true
    }

    if (!res || res.errors.length) {
      showEmpty()
      const list = res ? res.errors : ["Wpisz poprawne liczby (np. 12,5). Znak dziesiętny: przecinek lub kropka."]
      for (const e of list) msgs.appendChild(el("p", "mr-calc-msg mr-calc-msg--error", e))
      copyReady.disabled = true
      copyRx.disabled = true
      return
    }

    cSingle.textContent = `${fmt(res.singleMg as number)} mg`
    cVol.textContent = res.singleMl !== null ? `${fmt(res.singleMl)} ml` : "—"
    cDaily.textContent = `${fmt(res.dailyMg as number)} mg`
    scheme.textContent =
      `Schemat: ${fmt(dz as number)} ${unit} × ${fmt(fr as number)} ${fr === 1 ? "podanie" : "podań"}/dobę, masa ${fmt(w as number)} kg.`
    formula.textContent = `Wzór: ${res.formula}`
    readyText.textContent = res.readyText || "—"

    for (const b of res.blocks) msgs.appendChild(el("p", "mr-calc-msg mr-calc-msg--block", b))
    if (res.blocked) {
      msgs.appendChild(
        el("p", "mr-calc-msg mr-calc-msg--block", "Kopiowanie przeliczonej dawki zablokowane. Dawka nie została zmieniona ani obcięta."),
      )
    }
    if (res.cap) {
      msgs.appendChild(
        el(
          "p",
          "mr-calc-msg mr-calc-msg--block",
          `Konieczne zastosowanie dawki maksymalnej: ${res.cap.readyText}.`,
        ),
      )
    }
    for (const i of res.infos) msgs.appendChild(el("p", "mr-calc-msg mr-calc-msg--info", i))
    copyReady.disabled = res.blocked
    copyRx.disabled = res.blocked
    readyText.classList.toggle("is-blocked", res.blocked)
    capBox.hidden = !res.cap
    if (res.cap) capText.textContent = res.cap.readyText
  }

  void hasConcDef
  update()
  return panel
}

/* ───────────── kalkulator: dawka składnika → liczba tabletek ───────────── */

function buildUnitCalculator(d: Drug, def: CalcDef, id: string, panel: HTMLElement): HTMLElement {
  const ing = def.ingredient || "składnik"
  const unit = def.unitLabel || "tabl."
  const defaults = {
    dose: def.defaultDose !== null ? fmt(def.defaultDose, 4) : "",
    freq: def.defaultFreq !== null ? fmt(def.defaultFreq, 4) : "",
    unitMg: def.unitMg !== null ? fmt(def.unitMg, 4) : "",
  }
  const state = { ...defaults }

  const mkField = (key: keyof typeof state, label: string, unitText: string) => {
    const wrap = el("label", "mr-calc-field")
    const input = el("input", "mr-calc-input")
    input.type = "text"
    input.inputMode = "decimal"
    input.autocomplete = "off"
    input.value = state[key]
    input.id = `${id}-${key}`
    input.setAttribute("aria-label", label)
    wrap.appendChild(el("span", "mr-calc-sr", label))
    wrap.appendChild(input)
    wrap.appendChild(el("span", "mr-calc-unit", unitText))
    input.addEventListener("input", () => {
      state[key] = input.value
      update()
    })
    return { wrap, input }
  }

  panel.appendChild(el("p", "mr-calc-legend", `Dawka ${ing} → liczba ${unit}`))

  const row1 = el("div", "mr-calc-row")
  const fDose = mkField("dose", `Dawka ${ing} na dawkę (mg)`, `mg ${ing}`)
  const fFreq = mkField("freq", "Liczba podań na dobę", "/dobę")
  row1.appendChild(fDose.wrap)
  row1.appendChild(el("span", "mr-calc-op", "×"))
  row1.appendChild(fFreq.wrap)
  panel.appendChild(row1)

  const row2 = el("div", "mr-calc-row mr-calc-row--conc")
  row2.appendChild(el("span", "mr-calc-rowlabel", `Zawartość w 1 ${unit}:`))
  const fUnit = mkField("unitMg", `Zawartość ${ing} w 1 ${unit} (mg)`, `mg ${ing}`)
  row2.appendChild(fUnit.wrap)
  panel.appendChild(row2)
  const step = def.splitStep && def.splitStep > 0 ? def.splitStep : 1
  panel.appendChild(
    el(
      "p",
      "mr-calc-hint",
      step === 1
        ? `Wynik zaokrąglany do całych ${unit} (bez dzielenia).`
        : `Wynik zaokrąglany do kroku ${fmt(step)} ${unit}.`,
    ),
  )

  const results = el("table", "mr-calc-results")
  const thead = el("thead")
  const hr = el("tr")
  for (const h of [`${unit} na dawkę`, `${ing} na dawkę`, "Na dobę"]) hr.appendChild(el("th", undefined, h))
  thead.appendChild(hr)
  const tbody = el("tbody")
  const vr = el("tr")
  const cUnits = el("td")
  const cSingle = el("td")
  const cDaily = el("td")
  vr.appendChild(cUnits)
  vr.appendChild(cSingle)
  vr.appendChild(cDaily)
  tbody.appendChild(vr)
  results.appendChild(thead)
  results.appendChild(tbody)
  panel.appendChild(results)

  const formula = el("p", "mr-calc-formula")
  panel.appendChild(formula)
  const msgs = el("div", "mr-calc-msgs")
  msgs.setAttribute("role", "alert")
  msgs.setAttribute("aria-live", "polite")
  panel.appendChild(msgs)

  const ready = el("div", "mr-calc-ready")
  const readyText = el("p", "mr-calc-ready-text")
  ready.appendChild(readyText)
  const readyActions = el("div", "mr-drug-actions")
  let current: UnitResult | null = null
  const copyReady = makeCopyButton("Kopiuj", () =>
    current && !current.blocked && current.readyText ? current.readyText : null,
  )
  const copyRx = makeCopyButton("Kopiuj receptę z przeliczoną dawką", () =>
    current && !current.blocked && current.rxText ? current.rxText : null,
  )
  readyActions.appendChild(copyReady)
  readyActions.appendChild(copyRx)
  ready.appendChild(readyActions)
  panel.appendChild(ready)

  const foot = el("div", "mr-calc-foot")
  const modBadge = el("span", "mr-calc-badge", "Zmodyfikowano")
  modBadge.hidden = true
  const resetBtn = el("button", "mr-drug-btn", "Przywróć domyślne")
  resetBtn.type = "button"
  foot.appendChild(modBadge)
  foot.appendChild(resetBtn)
  panel.appendChild(foot)
  panel.appendChild(
    el(
      "p",
      "mr-calc-disclaimer",
      "Narzędzie pomocnicze dla osób wykonujących zawód medyczny. Nie weryfikuje klinicznej poprawności dawki – sprawdź dawkowanie w ChPL. Dane nie są zapisywane.",
    ),
  )

  const inputs = { dose: fDose.input, freq: fFreq.input, unitMg: fUnit.input }
  resetBtn.addEventListener("click", () => {
    Object.assign(state, defaults)
    for (const [k, inp] of Object.entries(inputs)) inp.value = state[k as keyof typeof state]
    update()
  })

  function update() {
    const dz = parseNum(state.dose)
    const fr = parseNum(state.freq)
    const um = parseNum(state.unitMg)
    const isBad = (v: number | null) => v === null || Number.isNaN(v) || v <= 0
    for (const [inp, v] of [
      [fDose.input, dz],
      [fFreq.input, fr],
      [fUnit.input, um],
    ] as [HTMLInputElement, number | null][]) {
      inp.setAttribute("aria-invalid", isBad(v) ? "true" : "false")
      inp.classList.toggle("is-invalid", isBad(v))
    }
    modBadge.hidden = !(Object.keys(defaults) as (keyof typeof defaults)[]).some(
      (k) => state[k].trim() !== defaults[k].trim(),
    )

    const hasNaN = [dz, fr, um].some((v) => v !== null && Number.isNaN(v))
    const res = hasNaN ? null : calculateUnits(def, { dose: dz, freq: fr, unitMg: um }, d)
    current = res
    msgs.replaceChildren()

    if (!res || res.errors.length || res.units === null) {
      cUnits.textContent = "—"
      cSingle.textContent = "—"
      cDaily.textContent = "—"
      formula.textContent = ""
      readyText.textContent = "—"
      const list = !res
        ? ["Wpisz poprawne liczby (np. 12,5). Znak dziesiętny: przecinek lub kropka."]
        : res.errors.length
          ? res.errors
          : res.blocks
      for (const e of list) msgs.appendChild(el("p", "mr-calc-msg mr-calc-msg--error", e))
      copyReady.disabled = true
      copyRx.disabled = true
      return
    }

    cUnits.textContent = `${fmt(res.units)} ${unit}`
    cSingle.textContent = `${fmt(res.singleMg as number)} mg`
    cDaily.textContent = `${fmt(res.dailyMg as number)} mg (${fmt(res.dailyUnits as number)} ${unit})`
    formula.textContent = `Wzór: ${res.formula}`
    readyText.textContent = res.readyText || "—"

    for (const b of res.blocks) msgs.appendChild(el("p", "mr-calc-msg mr-calc-msg--block", b))
    if (res.blocked) {
      msgs.appendChild(
        el("p", "mr-calc-msg mr-calc-msg--block", "Kopiowanie przeliczonej dawki zablokowane. Dawka nie została zmieniona ani obcięta."),
      )
    }
    for (const i of res.infos) msgs.appendChild(el("p", "mr-calc-msg mr-calc-msg--info", i))
    copyReady.disabled = res.blocked
    copyRx.disabled = res.blocked
    readyText.classList.toggle("is-blocked", res.blocked)
  }

  update()
  return panel
}

/* ───────────── karta zaleceń ───────────── */

export function parseRecommendations(src: string): Recommendations | null {
  const lines = src.replace(/\r\n/g, "\n").split("\n")
  let title = ""
  const body: string[] = []
  let started = false
  for (const line of lines) {
    if (!started) {
      const m = line.match(/^\s*tytu[lł]\s*:\s*(.*)$/i)
      if (m) {
        title = m[1].trim()
        continue
      }
      if (line.trim() === "") continue
      started = true
    }
    body.push(line.replace(/\s+$/, ""))
  }
  while (body.length && body[body.length - 1] === "") body.pop()
  if (body.length === 0) return null
  return { title: title || "Zalecenia", body: body.join("\n") }
}

const LONG_LINES = 8
const LONG_CHARS = 600

export function buildRecommendations(r: Recommendations): HTMLElement {
  const id = `mr-rec-${++uid}`
  const root = el("article", "mr-rec")
  const head = el("div", "mr-rec-head")
  head.appendChild(el("h4", "mr-rec-title", r.title))
  const actions = el("div", "mr-rec-actions")
  // kopiuje cały tekst (nie tylko widoczny podgląd), z numeracją i nowymi liniami, bez znaczników ** (pogrubienie widać tylko w karcie)
  actions.appendChild(makeCopyButton("Kopiuj", () => r.body.replace(/\*\*([^*]+)\*\*/g, "$1")))

  const lines = r.body.split("\n")
  const isLong = lines.filter((l) => l.trim()).length > LONG_LINES || r.body.length > LONG_CHARS

  const body = el("div", "mr-rec-body")
  body.id = `${id}-body`
  for (const line of lines) {
    if (line.trim() === "") {
      body.appendChild(el("div", "mr-rec-gap"))
      continue
    }
    const p = el("p", "mr-rec-line")
    const m = line.match(/^(\s*)(\d+[.)])\s+(.*)$/)
    if (m) {
      p.classList.add("mr-rec-line--num")
      p.appendChild(el("span", "mr-rec-num", m[2]))
      const t = el("span", "mr-rec-text")
      appendRich(t, m[3])
      p.appendChild(t)
    } else {
      appendRich(p, line.trim())
    }
    body.appendChild(p)
  }

  if (isLong) {
    body.classList.add("is-collapsed")
    const tgl = el("button", "mr-drug-btn mr-drug-btn--toggle", "Rozwiń ˅")
    tgl.type = "button"
    tgl.setAttribute("aria-expanded", "false")
    tgl.setAttribute("aria-controls", body.id)
    tgl.addEventListener("click", () => {
      const collapsed = body.classList.toggle("is-collapsed")
      tgl.setAttribute("aria-expanded", String(!collapsed))
      tgl.textContent = collapsed ? "Rozwiń ˅" : "Zwiń ˄"
    })
    actions.appendChild(tgl)
  }
  head.appendChild(actions)
  root.appendChild(head)
  root.appendChild(body)
  return root
}

/* ───────────── kafelki badania (```badanie) ─────────────
//
// SKŁADNIA:
// ```badanie
// tytul: Badanie fizykalne
// format: linie                (opcjonalnie: linie = każde zdanie w nowej linii; domyślnie zdania w jednym akapicie)
// grupa: Akcja serca
// - miarowa | Czynność serca miarowa, tony czyste.
// - niemiarowa | Czynność serca niemiarowa.
// grupa: Neurologiczne [wiele]  (domyślnie w grupie wybiera się jeden kafelek; [wiele] = można kilka)
// - bez ubytków | Badanie neurologiczne bez ubytków ogniskowych.
// grupa: Zaprzecza [wiele] | Zaprzecza: {}.   (grupa zbiorcza: zaznaczone kafelki łączą się po przecinku w jedno zdanie;
//                                                {} w zdaniu grupy = miejsce na listę; w kafelku liczy się tekst po „|”)
// - gorączce | gorączce
// - utracie masy ciała | utracie masy ciała
// grupa: Parametry [wiele]
// - RR | Ciśnienie tętnicze {120/80} mmHg.   ({...} = pole do wpisania; tekst w nawiasie to podpowiedź)
// - tętno | Tętno {} /min, miarowe.           ({} = puste pole; może być kilka pól w jednym zdaniu)
// ```
// zestaw: Standardowy | miękki, niebolesny, RR=135/85, tętno=72;98
//                              (zestaw = jedno kliknięcie zaznacza wiele kafelków po etykietach, rozdzielonych przecinkami;
//                               „etykieta=wartość” wpisuje też pola, kilka pól rozdzielasz średnikiem)
// Kafelek: „krótka etykieta | całe zdanie”. Bez „|” etykieta jest też zdaniem.
// Puste pole w gotowym tekście wyświetla się jako „___”.
// Zestaw nadpisuje tylko te grupy, w których zaznacza kafelki — pozostałe zostają bez zmian.
*/

export type ExamTile = { label: string; text: string; hints: string[] }
export type ExamGroup = { title: string; multi: boolean; join: string; tiles: ExamTile[] }
export type ExamPresetItem = { label: string; values: string[] }
export type ExamPreset = { name: string; items: ExamPresetItem[] }
export type Exam = { title: string; lines: boolean; groups: ExamGroup[]; presets: ExamPreset[] }

const EXAM_FIELD = /\{([^{}]*)\}/g
const EXAM_BLANK = "___"

export function parseExam(src: string): Exam | null {
  const out: Exam = { title: "", lines: false, groups: [], presets: [] }
  let cur: ExamGroup | null = null
  for (const raw of src.replace(/\r\n/g, "\n").split("\n")) {
    const line = raw.trim()
    if (!line) continue
    let m = line.match(/^tytu[lł]\s*:\s*(.*)$/i)
    if (m) {
      out.title = m[1].trim()
      continue
    }
    m = line.match(/^format\s*:\s*(.*)$/i)
    if (m) {
      out.lines = /^(linie|lines|akapity|osobno)/i.test(m[1].trim())
      continue
    }
    m = line.match(/^(?:zestaw|preset)\s*:\s*(.*)$/i)
    if (m) {
      const bar = m[1].indexOf("|")
      if (bar > 0) {
        const name = m[1].slice(0, bar).trim()
        const items: ExamPresetItem[] = []
        for (const part of m[1].slice(bar + 1).split(",")) {
          const t = part.trim()
          if (!t) continue
          const eq = t.indexOf("=")
          if (eq >= 0) {
            items.push({
              label: t.slice(0, eq).trim(),
              values: t.slice(eq + 1).split(";").map((v) => v.trim()),
            })
          } else {
            items.push({ label: t, values: [] })
          }
        }
        if (name && items.length) out.presets.push({ name, items })
      }
      continue
    }
    m = line.match(/^grupa\s*:\s*(.*)$/i)
    if (m) {
      let name = m[1].trim()
      let join = ""
      const gbar = name.indexOf("|")
      if (gbar >= 0) {
        join = name.slice(gbar + 1).trim()
        name = name.slice(0, gbar).trim()
        if (!join.includes("{}")) join = ""
      }
      let multi = false
      const mm = name.match(/\s*[\[(]\s*(wiele|multi|kilka)\s*[\])]\s*$/i)
      if (mm) {
        multi = true
        name = name.slice(0, mm.index).trim()
      }
      cur = { title: name, multi, join, tiles: [] }
      out.groups.push(cur)
      continue
    }
    m = line.match(/^[-*]\s+(.*)$/)
    if (m) {
      const body = m[1]
      const bar = body.indexOf("|")
      const label = (bar >= 0 ? body.slice(0, bar) : body).trim()
      const text = (bar >= 0 ? body.slice(bar + 1) : body).trim()
      if (!label || !text) continue
      const hints = Array.from(text.matchAll(EXAM_FIELD), (h) => h[1].trim())
      if (!cur) {
        cur = { title: "", multi: false, join: "", tiles: [] }
        out.groups.push(cur)
      }
      cur.tiles.push({ label, text, hints })
    }
  }
  out.groups = out.groups.filter((g) => g.tiles.length > 0)
  return out.groups.length ? out : null
}

export function buildExam(x: Exam): HTMLElement {
  const root = el("article", "mr-rec mr-exam")
  const head = el("div", "mr-rec-head")
  head.appendChild(el("h4", "mr-rec-title", x.title || "Badanie"))
  root.appendChild(head)
  const presetBar = el("div", "mr-exam-presets")
  if (x.presets.length) {
    presetBar.appendChild(el("span", "mr-exam-presets-title", "Zestawy:"))
    root.appendChild(presetBar)
  }

  // wybrane kafelki (indeks grupy -> zbiór indeksów) i wpisane wartości pól (grupa/kafelek -> lista)
  const selected: Set<number>[] = x.groups.map(() => new Set<number>())
  const values: string[][][] = x.groups.map((g) => g.tiles.map((t) => t.hints.map(() => "")))

  const out = el("div", "mr-exam-out")
  const placeholder = "Kliknij kafelki — tekst złoży się tutaj."

  const tileText = (gi: number, ti: number): string => {
    let k = 0
    return x.groups[gi].tiles[ti].text.replace(EXAM_FIELD, () => {
      const v = (values[gi][ti][k++] || "").trim()
      return v || EXAM_BLANK
    })
  }

  const composed = (): string => {
    const parts: string[] = []
    x.groups.forEach((g, gi) => {
      const picked: string[] = []
      g.tiles.forEach((_t, ti) => {
        if (selected[gi].has(ti)) picked.push(tileText(gi, ti))
      })
      if (!picked.length) return
      // grupa zbiorcza: wszystkie zaznaczone kafelki w jednym zdaniu, po przecinku
      if (g.join) parts.push(g.join.replace("{}", picked.join(", ")))
      else parts.push(...picked)
    })
    return parts.join(x.lines ? "\n" : " ")
  }

  const copyBtn = makeCopyButton(
    "Kopiuj",
    () => {
      const t = composed()
      return t ? t : null
    },
    "mr-drug-btn",
    "copy",
    true,
  )
  const clearBtn = el("button", "mr-drug-btn", "Wyczyść")
  clearBtn.type = "button"

  type TileUi = { btn: HTMLButtonElement; inputs: HTMLInputElement[] }
  const ui: TileUi[][] = []

  const update = () => {
    const text = composed()
    out.textContent = ""
    if (!text) {
      out.classList.add("is-empty")
      out.appendChild(document.createTextNode(placeholder))
    } else {
      out.classList.remove("is-empty")
      const lines = x.lines ? text.split("\n") : [text]
      lines.forEach((l) => out.appendChild(el("p", "mr-rec-line", l)))
    }
    copyBtn.disabled = !text
    clearBtn.disabled = !text
    ui.forEach((row, gi) =>
      row.forEach((u, ti) => {
        const on = selected[gi].has(ti)
        u.btn.classList.toggle("is-on", on)
        u.btn.setAttribute("aria-pressed", String(on))
        u.inputs.forEach((inp) => {
          inp.hidden = !on
        })
      }),
    )
  }

  const norm = (v: string) => v.trim().toLowerCase()
  const applyPreset = (pr: ExamPreset) => {
    const hits: { gi: number; ti: number; values: string[] }[] = []
    pr.items.forEach((it) => {
      x.groups.forEach((g, gi) =>
        g.tiles.forEach((t, ti) => {
          if (norm(t.label) === norm(it.label)) hits.push({ gi, ti, values: it.values })
        }),
      )
    })
    if (!hits.length) return
    // nadpisujemy tylko grupy, których dotyczy zestaw
    new Set(hits.map((h) => h.gi)).forEach((gi) => selected[gi].clear())
    hits.forEach(({ gi, ti, values: vals }) => {
      if (!x.groups[gi].multi) selected[gi].clear()
      selected[gi].add(ti)
      vals.forEach((v, k) => {
        if (k < values[gi][ti].length) {
          values[gi][ti][k] = v
          ui[gi][ti].inputs[k].value = v
        }
      })
    })
    update()
  }
  x.presets.forEach((pr) => {
    const b = el("button", "mr-drug-btn mr-exam-preset", pr.name)
    b.type = "button"
    b.title = pr.items.map((i) => i.label).join(", ")
    b.addEventListener("click", () => applyPreset(pr))
    presetBar.appendChild(b)
  })

  x.groups.forEach((g, gi) => {
    const box = el("div", "mr-exam-group")
    if (g.title) box.appendChild(el("div", "mr-exam-group-title", g.title))
    const tiles = el("div", "mr-exam-tiles")
    const row: TileUi[] = []
    g.tiles.forEach((t, ti) => {
      const wrap = el("span", "mr-exam-tilewrap")
      const b = el("button", "mr-exam-tile", t.label)
      b.type = "button"
      b.title = t.text
      b.setAttribute("aria-pressed", "false")
      wrap.appendChild(b)
      const inputs: HTMLInputElement[] = t.hints.map((hint, k) => {
        const inp = el("input", "mr-exam-input")
        inp.type = "text"
        inp.hidden = true
        inp.placeholder = hint
        inp.setAttribute("aria-label", `${t.label} — pole ${k + 1}`)
        inp.value = values[gi][ti][k]
        inp.addEventListener("input", () => {
          values[gi][ti][k] = inp.value
          update()
        })
        inp.addEventListener("keydown", (e) => {
          if (e.key === "Enter") {
            e.preventDefault()
            inp.blur()
          }
        })
        wrap.appendChild(inp)
        return inp
      })
      b.addEventListener("click", () => {
        const set = selected[gi]
        if (set.has(ti)) {
          set.delete(ti)
        } else {
          if (!g.multi) set.clear()
          set.add(ti)
        }
        update()
        if (set.has(ti) && inputs.length) inputs[0].focus()
      })
      tiles.appendChild(wrap)
      row.push({ btn: b, inputs })
    })
    ui.push(row)
    box.appendChild(tiles)
    root.appendChild(box)
  })

  clearBtn.addEventListener("click", () => {
    selected.forEach((s) => s.clear())
    values.forEach((g, gi) =>
      g.forEach((v, ti) =>
        v.forEach((_x, k) => {
          values[gi][ti][k] = ""
          ui[gi][ti].inputs[k].value = ""
        }),
      ),
    )
    update()
  })

  const bar = el("div", "mr-exam-bar")
  bar.appendChild(out)
  const actions = el("div", "mr-rec-actions mr-exam-actions")
  actions.appendChild(copyBtn)
  actions.appendChild(clearBtn)
  bar.appendChild(actions)
  root.appendChild(bar)
  update()
  return root
}


/* ───────────── schemat postępowania (```schemat) ─────────────
//
// SKŁADNIA:
// ```schemat
// tytul: Praktyczny schemat rozpoczęcia leczenia
// etap: Dzień 1.
// - Enoksaparyna 1 mg/kg s.c. co 12 h.
// - Warfaryna 5 mg 1 × dz. **LUB** acenokumarol 2–4 mg 1 × dz.
// etap: Dzień 5. lub później | Odstawienie HDCz po spełnieniu obu warunków:
// - Minimum 5 dni jednoczesnego stosowania HDCz i VKA.
// - INR w zakresie terapeutycznym przez 2 kolejne dni.
// etap: Leczenie przewlekłe | Monoterapia VKA pod kontrolą INR 2,0–3,0.
// ```
// „etap:” = ramka kroku (po „|” opcjonalny tekst wstępny). Linie „- ...” to punkty, zwykłe linie to akapity.
// Między etapami rysowana jest strzałka; ostatni etap jest wyróżniony.
*/

export type FlowStep = { title: string; paras: string[]; items: string[] }
export type Flow = { title: string; steps: FlowStep[] }

export function parseFlow(src: string): Flow | null {
  const out: Flow = { title: "", steps: [] }
  let cur: FlowStep | null = null
  for (const raw of src.replace(/\r\n/g, "\n").split("\n")) {
    const line = raw.trim()
    if (!line || line.startsWith("//")) continue
    let m = line.match(/^tytu[lł]\s*:\s*(.*)$/i)
    if (m) {
      out.title = m[1].trim()
      continue
    }
    m = line.match(/^(?:etap|krok)\s*:\s*(.*)$/i)
    if (m) {
      const bar = m[1].indexOf("|")
      const title = (bar >= 0 ? m[1].slice(0, bar) : m[1]).trim()
      const intro = bar >= 0 ? m[1].slice(bar + 1).trim() : ""
      if (!title) continue
      cur = { title, paras: intro ? [intro] : [], items: [] }
      out.steps.push(cur)
      continue
    }
    if (!cur) continue
    m = line.match(/^[-*•]\s+(.*)$/)
    if (m) cur.items.push(m[1].trim())
    else cur.paras.push(line)
  }
  return out.steps.length ? out : null
}

export function buildFlow(x: Flow): HTMLElement {
  const root = el("article", "mr-rec mr-flow")
  if (x.title) {
    const head = el("div", "mr-rec-head")
    head.appendChild(el("h4", "mr-rec-title", x.title))
    root.appendChild(head)
  }
  const list = el("div", "mr-flow-steps")
  x.steps.forEach((s, i) => {
    const last = i === x.steps.length - 1
    const box = el("div", last && x.steps.length > 1 ? "mr-flow-step is-final" : "mr-flow-step")
    const t = el("div", "mr-flow-step-title")
    appendRich(t, s.title)
    box.appendChild(t)
    s.paras.forEach((p) => {
      const pe = el("p", "mr-flow-step-text")
      appendRich(pe, p)
      box.appendChild(pe)
    })
    if (s.items.length) {
      const ul = el("ul", "mr-flow-list")
      s.items.forEach((it) => {
        const li = el("li")
        appendRich(li, it)
        ul.appendChild(li)
      })
      box.appendChild(ul)
    }
    list.appendChild(box)
    if (!last) {
      const arrow = el("div", "mr-flow-arrow")
      arrow.setAttribute("aria-hidden", "true")
      arrow.appendChild(icon("chevron-down"))
      list.appendChild(arrow)
    }
  })
  root.appendChild(list)
  return root
}
