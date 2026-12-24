// Interaktywne kalkulatory / skale kliniczne pisane w Obsidianie jako zwykły
// blok kodu ```skala. Skrypt (globalny, ładowany na każdej stronie) szuka takich
// bloków i zamienia je na klikany formularz z automatycznym wynikiem i
// interpretacją. Działa też na stronach premium: zaszyfrowana treść pojawia się
// w DOM dopiero po odszyfrowaniu, więc skanujemy przy każdej zmianie DOM.
//
// Format bloku (jedna rzecz w linii):
//
//   skala: GDS-15 – Geriatryczna Skala Depresji
//   opis: Odpowiedz na pytania dotyczące ostatniego tygodnia.
//   opcje: Tak | Nie
//   - Czy jest Pan/Pani zadowolony z życia? => 0 | 1
//   - Czy porzucił Pan/Pani wiele zajęć? => 1 | 0
//   wynik 0-5: Norma | Brak podejrzenia depresji. | zielony
//   wynik 6-10: Lekka depresja | Wskazana pogłębiona ocena. | zolty
//   wynik 11-15: Ciężka depresja | Pilna diagnostyka. | czerwony
//   (punkty i progi mogą być ułamkowe, np. "=> 0 | 3,5 | 7", "wynik 0-24,5: ...")
//   zrodlo: Yesavage 1983
//   uwaga: Własny tekst zamiast domyślnego zastrzeżenia.
//
// - "opcje" = etykiety odpowiedzi (wspólne dla wszystkich pytań)
// - "=> a | b" po pytaniu = punkty za kolejne opcje; bez tego: 0, 1, 2, ...
// - pytanie może mieć własne opcje: "- Pytanie [Nigdy | Czasem | Często] => 0 | 1 | 2"
// - wynik: "a-b" lub "a+" ; "etykieta | opis | kolor" (opis i kolor opcjonalne)
//   kolory: zielony, zolty, pomaranczowy, czerwony (domyślnie dobierane automatycznie)
//
// TRYB KRYTERIÓW (np. kryteria diagnostyczne ICHD-3, DSM) – zamiast punktów:
// kalkulator na żywo pokazuje, które kryteria są spełnione i czy rozpoznanie pasuje.
//
//   skala: Migrena u dzieci – kryteria ICHD-3
//   rozpoznanie: Migrena bez aury
//   kryterium: A. Liczba napadów | wszystkie
//   - ≥5 napadów spełniających kryteria B–D
//   kryterium: C. Cechy bólu | min 2
//   - Jednostronna lokalizacja
//   - Pulsujący charakter
//   wskazowki: Ważne u dzieci
//   wskazowka: Ból często obustronny.
//   spelnione: (opcjonalnie) własny tekst, gdy wszystkie kryteria spełnione
//   niespelnione: (opcjonalnie) własny tekst, gdy kryteria nie mogą być spełnione
//
// - każda pozycja "- ..." pod kryterium = odpowiedź Tak/Nie ("Tak" = cecha obecna)
// - "wszystkie" = trzeba spełnić każdą pozycję; "min N" = co najmniej N pozycji
// - rozpoznanie jest spełnione, gdy spełnione są wszystkie jego kryteria
// - można podać kilka rozpoznań (każde zaczyna się od "rozpoznanie: ...")
//
// TRYB TABELI (np. RF-CL) – wynik nie jest sumą punktów, tylko wartością z tabeli:
//
//   skala: RF-CL
//   jednostka: %
//   grupa: Płeć | K=0 | M=1
//   pytanie: Płeć [Kobieta | Mężczyzna]
//   grupa: Czynniki ryzyka | 0-1 | 2-3 | 4-5
//   pytanie: Cukrzyca [Nie | Tak]
//   wiersz K: 0 | 1 | 2
//   wiersz M: 1 | 2 | 5
//   wynik 0-5: Bardzo niskie | Opis | zielony
//
// - punkty z pytań w grupie sumują się i wybierają przedział („etykieta=zakres” albo sam zakres)
// - ostatnia grupa = kolumny tabeli; pozostałe grupy (po przecinku) = opis wiersza
// - pytania zaczynają się od "pytanie:" (nie od "-"), więc starsza wersja skryptu
//   pokaże zwykły kod, a nie błędną sumę punktów
//
// PYTANIA WARUNKOWE – pokazują się i liczą tylko przy danej odpowiedzi:
//
//   pytanie: Główny objaw [Ból | Duszność] => 0 | 10
//   jesli: Główny objaw = Ból
//   pytanie: Ból uciskowy [Nie | Tak]
//   jesli: koniec                 (warunek kończy też następna "grupa:")

type Question = { text: string; options: string[]; points: number[]; axis?: number; cond?: Cond }
type Cond = { q: number; opt: number }
type Axis = { name: string; buckets: { label: string; min: number; max: number }[] }
type Band = { min: number; max: number; label: string; desc: string; color: string }
type Criterion = { label: string; min: number | null; items: string[] }
type Diagnosis = {
  name: string
  criteria: Criterion[]
  hintsTitle: string
  hints: string[]
  metText: string
  unmetText: string
}
type Scale = {
  title: string
  desc: string
  note: string
  source: string
  questions: Question[]
  bands: Band[]
  diagnoses: Diagnosis[]
  axes: Axis[]
  rows: Map<string, number[]>
  unit: string
}

const DEFAULT_NOTE =
  "Narzędzie ma charakter pomocniczy i nie zastępuje oceny klinicznej ani decyzji lekarza."
const COLORS = ["zielony", "zolty", "pomaranczowy", "czerwony"]
let uid = 0

// liczba z przecinkiem lub kropką („3,5” = 3.5)
function num(s: string): number {
  return Number(String(s).trim().replace(",", "."))
}

// wynik po polsku: przecinek, bez zbędnych zer i błędów zaokrągleń
function fmtScore(n: number): string {
  return Number(n.toFixed(2)).toString().replace(".", ",")
}

function splitPipes(s: string): string[] {
  return s
    .split("|")
    .map((x) => x.trim())
    .filter((x) => x.length > 0)
}

function tableKey(s: string): string {
  return s.trim().toLowerCase().replace(/[–—]/g, "-").replace(/\s+/g, " ")
}

// „0-1”, „2” albo „K=0” -> przedział z etykietą
function parseBucket(token: string) {
  const eq = token.lastIndexOf("=")
  const label = (eq >= 0 ? token.slice(0, eq) : token).trim()
  const m = token.slice(eq + 1).trim().match(/^(\d+)(?:\s*[-–—]\s*(\d+))?$/)
  return m ? { label, min: Number(m[1]), max: Number(m[2] ?? m[1]) } : null
}

// wartość z tabeli dla sum punktów w grupach; null = brak w tabeli
function lookup(scale: Scale, sums: number[]): { value: number | null; labels: string[] } {
  const idx = scale.axes.map((a, i) => a.buckets.findIndex((b) => sums[i] >= b.min && sums[i] <= b.max))
  const labels = scale.axes.map((a, i) => a.buckets[idx[i]]?.label ?? "?")
  if (idx.includes(-1)) return { value: null, labels }
  const row = scale.rows.get(labels.slice(0, -1).map(tableKey).join("|"))
  const value = row?.[idx[idx.length - 1]]
  return { value: value === undefined || Number.isNaN(value) ? null : value, labels }
}

export function parseScale(src: string): Scale | null {
  const scale: Scale = {
    title: "",
    desc: "",
    note: DEFAULT_NOTE,
    source: "",
    questions: [],
    bands: [],
    diagnoses: [],
    axes: [],
    rows: new Map(),
    unit: "",
  }
  let defaultOptions: string[] = ["Tak", "Nie"]
  let curDx: Diagnosis | null = null
  let curCrit: Criterion | null = null
  let cond: Cond | undefined

  const ensureDx = (): Diagnosis => {
    if (!curDx) {
      curDx = {
        name: scale.title || "Rozpoznanie",
        criteria: [],
        hintsTitle: "",
        hints: [],
        metText: "",
        unmetText: "",
      }
      scale.diagnoses.push(curDx)
    }
    return curDx
  }

  for (const rawLine of src.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith("#") || line.startsWith("//")) continue

    let m: RegExpMatchArray | null
    if ((m = line.match(/^skala\s*:\s*(.+)$/i))) {
      scale.title = m[1].trim()
    } else if ((m = line.match(/^opis\s*:\s*(.+)$/i))) {
      scale.desc = m[1].trim()
    } else if ((m = line.match(/^uwaga\s*:\s*(.+)$/i))) {
      scale.note = m[1].trim()
    } else if ((m = line.match(/^(?:zrodlo|źródło)\s*:\s*(.+)$/i))) {
      scale.source = m[1].trim()
    } else if ((m = line.match(/^jednostka\s*:\s*(.+)$/i))) {
      scale.unit = m[1].trim()
    } else if ((m = line.match(/^je(?:s|ś)li\s*:\s*(.+)$/i))) {
      const [qText, optText] = m[1].split("=").map(tableKey)
      const q = scale.questions.findIndex((x) => tableKey(x.text) === qText)
      const opt = q >= 0 ? scale.questions[q].options.findIndex((o) => tableKey(o) === optText) : -1
      cond = opt >= 0 ? { q, opt } : undefined
    } else if ((m = line.match(/^grupa\s*:\s*(.+)$/i))) {
      cond = undefined
      const [name, ...rest] = splitPipes(m[1])
      const buckets = rest.map(parseBucket).filter((b): b is NonNullable<typeof b> => b !== null)
      scale.axes.push({ name, buckets })
    } else if ((m = line.match(/^wiersz\s+([^:]+):\s*(.+)$/i))) {
      scale.rows.set(m[1].split(",").map(tableKey).join("|"), splitPipes(m[2]).map(num))
    } else if ((m = line.match(/^rozpoznanie\s*:\s*(.+)$/i))) {
      curDx = null
      curCrit = null
      ensureDx().name = m[1].trim()
    } else if ((m = line.match(/^kryterium\s*:\s*(.+)$/i))) {
      const parts = m[1].split("|").map((x) => x.trim())
      const spec = parts.slice(1).join(" ")
      let min: number | null = null
      const mm = spec.match(/(?:min\.?|≥|>=)\s*(\d+)/i)
      if (mm && !/wszystk/i.test(spec)) min = Number(mm[1])
      curCrit = { label: parts[0], min, items: [] }
      ensureDx().criteria.push(curCrit)
    } else if ((m = line.match(/^wskaz(?:o|ó)wki\s*:\s*(.+)$/i))) {
      ensureDx().hintsTitle = m[1].trim()
    } else if ((m = line.match(/^wskaz(?:o|ó)wka\s*:\s*(.+)$/i))) {
      ensureDx().hints.push(m[1].trim())
    } else if ((m = line.match(/^(?:spelnione|spełnione)\s*:\s*(.+)$/i))) {
      ensureDx().metText = m[1].trim()
    } else if ((m = line.match(/^(?:niespelnione|niespełnione)\s*:\s*(.+)$/i))) {
      ensureDx().unmetText = m[1].trim()
    } else if ((m = line.match(/^opcje\s*:\s*(.+)$/i))) {
      const opts = splitPipes(m[1])
      if (opts.length >= 2) defaultOptions = opts
    } else if ((m = line.match(/^wynik\s+(-?\d+(?:[.,]\d+)?)\s*(?:-|–|—)\s*(-?\d+(?:[.,]\d+)?)\s*:\s*(.+)$/i))) {
      pushBand(scale, num(m[1]), num(m[2]), m[3])
    } else if ((m = line.match(/^wynik\s+(-?\d+(?:[.,]\d+)?)\s*\+\s*:\s*(.+)$/i))) {
      pushBand(scale, num(m[1]), Infinity, m[2])
    } else if ((m = line.match(/^wynik\s+(-?\d+(?:[.,]\d+)?)\s*:\s*(.+)$/i))) {
      pushBand(scale, num(m[1]), num(m[1]), m[2])
    } else if (curCrit && (m = line.match(/^[-*]\s+(.+)$/))) {
      curCrit.items.push(m[1].trim())
    } else if ((m = line.match(/^(?:[-*]\s+|pytanie\s*:\s*)(.+)$/i))) {
      let body = m[1]
      let points: number[] | null = null
      const arrow = body.lastIndexOf("=>")
      if (arrow !== -1) {
        const parsed = splitPipes(body.slice(arrow + 2)).map(num)
        if (parsed.length > 0 && parsed.every((n) => !Number.isNaN(n))) {
          points = parsed
          body = body.slice(0, arrow).trim()
        }
      }
      let options = defaultOptions
      const own = body.match(/^(.*)\[([^\]]+)\]\s*$/)
      if (own) {
        const parsedOpts = splitPipes(own[2])
        if (parsedOpts.length >= 2) {
          options = parsedOpts
          body = own[1].trim()
        }
      }
      const finalPoints = options.map((_, i) => (points && points[i] !== undefined ? points[i] : i))
      const axis = scale.axes.length > 0 ? scale.axes.length - 1 : undefined
      scale.questions.push({ text: body, options, points: finalPoints, axis, cond })
    }
  }

  scale.diagnoses = scale.diagnoses.filter((d) => d.criteria.some((c) => c.items.length > 0))
  if (scale.questions.length === 0 && scale.diagnoses.length === 0) return null
  scale.bands.sort((a, b) => a.min - b.min)
  assignColors(scale.bands)
  return scale
}

function pushBand(scale: Scale, min: number, max: number, rest: string) {
  const parts = rest.split("|").map((x) => x.trim())
  let color = ""
  if (parts.length >= 3 && COLORS.includes(parts[parts.length - 1].toLowerCase())) {
    color = parts.pop()!.toLowerCase()
  }
  scale.bands.push({ min, max, label: parts[0] ?? "", desc: parts.slice(1).join(" | "), color })
}

function assignColors(bands: Band[]) {
  const n = bands.length
  bands.forEach((b, i) => {
    if (b.color) return
    const idx = n <= 1 ? 0 : Math.round((i * (COLORS.length - 1)) / (n - 1))
    b.color = COLORS[idx]
  })
}

// minimalne formatowanie: **pogrubienie** (bez innerHTML, więc bezpieczne)
function appendRich(parent: HTMLElement, text: string) {
  text.split(/(\*\*[^*]+\*\*)/g).forEach((chunk) => {
    if (!chunk) return
    if (chunk.startsWith("**") && chunk.endsWith("**")) {
      const strong = document.createElement("strong")
      strong.textContent = chunk.slice(2, -2)
      parent.appendChild(strong)
    } else {
      parent.appendChild(document.createTextNode(chunk))
    }
  })
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text !== undefined) node.textContent = text
  return node
}

function maxScore(scale: Scale): number {
  return scale.questions.reduce((sum, q) => sum + Math.max(...q.points), 0)
}

// Drukowanie przez ukryty iframe z kopią kalkulatora: drukuje się tylko ten
// formularz (bez reszty strony). blank=true -> pusta ankieta do wypełnienia długopisem.
function printScale(root: HTMLElement, title: string, blank: boolean) {
  const clone = root.cloneNode(true) as HTMLElement
  const src = root.querySelectorAll<HTMLInputElement>("input[type=radio]")
  const dst = clone.querySelectorAll<HTMLInputElement>("input[type=radio]")
  dst.forEach((d, i) => {
    if (!blank && src[i]?.checked) d.setAttribute("checked", "")
    else d.removeAttribute("checked")
  })
  if (blank) {
    clone.classList.add("mr-skala--blank")
    clone.querySelectorAll<HTMLElement>("fieldset[hidden]").forEach((f) => (f.hidden = false))
  }

  const iframe = document.createElement("iframe")
  iframe.setAttribute("aria-hidden", "true")
  iframe.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden"
  document.body.appendChild(iframe)
  const doc = iframe.contentDocument
  const win = iframe.contentWindow
  if (!doc || !win) {
    iframe.remove()
    return
  }
  doc.open()
  doc.write("<!doctype html><html><head><meta charset='utf-8'></head><body></body></html>")
  doc.close()
  doc.title = title || "Skala"
  document
    .querySelectorAll('style, link[rel="stylesheet"]')
    .forEach((n) => doc.head.appendChild(n.cloneNode(true)))
  doc.body.appendChild(clone)

  const cleanup = () => iframe.remove()
  win.addEventListener("afterprint", cleanup)
  setTimeout(() => {
    win.focus()
    win.print()
    setTimeout(cleanup, 60000)
  }, 500)
}

function buildScoring(scale: Scale): HTMLElement {
  const id = `mr-skala-${++uid}`
  const root = el("div", "mr-skala")
  const answers: (number | null)[] = scale.questions.map(() => null)
  const picked: (number | null)[] = scale.questions.map(() => null)
  const qEls: HTMLElement[] = []
  const numEls: HTMLElement[] = []
  const isShown = (i: number) => {
    const c = scale.questions[i].cond
    return !c || picked[c.q] === c.opt
  }
  const max = maxScore(scale)

  if (scale.title) root.appendChild(el("h3", "mr-skala-title", scale.title))
  if (scale.desc) root.appendChild(el("p", "mr-skala-desc", scale.desc))

  // widoczne tylko na wydruku: miejsce na dane pacjenta i datę
  const meta = el("div", "mr-skala-print-meta")
  meta.appendChild(el("span", undefined, "Pacjent: ______________________________"))
  meta.appendChild(el("span", undefined, "Data: ______________"))
  root.appendChild(meta)

  const progress = el("div", "mr-skala-progress")
  const bar = el("div", "mr-skala-progress-bar")
  progress.appendChild(bar)
  root.appendChild(progress)

  const form = el("div", "mr-skala-questions")
  const result = el("div", "mr-skala-result")
  result.setAttribute("role", "status")
  result.setAttribute("aria-live", "polite")
  result.hidden = true

  const status = el("p", "mr-skala-status")

  function update() {
    let total = 0
    scale.questions.forEach((_q, i) => {
      const shown = isShown(i)
      qEls[i].hidden = !shown
      if (shown) {
        numEls[i].textContent = `${++total}.`
        return
      }
      // ukryte pytanie nie może wpływać na wynik
      answers[i] = null
      picked[i] = null
      qEls[i].querySelectorAll<HTMLInputElement>("input[type=radio]").forEach((r) => (r.checked = false))
    })
    const done = answers.filter((a) => a !== null).length
    bar.style.width = `${(done / total) * 100}%`
    if (done < total) {
      status.textContent = `Odpowiedziano na ${done} z ${total} pytań`
      result.hidden = true
      return
    }
    status.textContent = `Odpowiedziano na wszystkie pytania (${total})`
    let score = answers.reduce<number>((s, a) => s + (a ?? 0), 0)
    let details = ""
    if (scale.axes.length > 0) {
      const sums = scale.axes.map(() => 0)
      scale.questions.forEach((q, i) => (sums[q.axis ?? 0] += answers[i] ?? 0))
      const found = lookup(scale, sums)
      details = scale.axes.map((a, i) => `${a.name}: ${found.labels[i]}`).join(" · ")
      if (found.value === null) {
        result.replaceChildren(el("p", "mr-skala-band-desc", `Brak wartości w tabeli (${details}).`))
        result.hidden = false
        result.dataset.color = "zolty"
        return
      }
      score = found.value
    }
    const band = scale.bands.find((b) => score >= b.min && score <= b.max)

    result.replaceChildren()
    result.hidden = false
    result.dataset.color = band?.color ?? "zolty"
    const scoreText = details
      ? `Wynik: ${fmtScore(score)}${scale.unit}`
      : `Wynik: ${fmtScore(score)} / ${fmtScore(max)} pkt`
    result.appendChild(el("div", "mr-skala-score", scoreText))
    if (details) result.appendChild(el("p", "mr-skala-band-desc", details))
    if (band) {
      const label = el("div", "mr-skala-band")
      appendRich(label, band.label)
      result.appendChild(label)
      if (band.desc) {
        const d = el("p", "mr-skala-band-desc")
        appendRich(d, band.desc)
        result.appendChild(d)
      }
    } else if (scale.bands.length > 0) {
      result.appendChild(el("p", "mr-skala-band-desc", "Brak zdefiniowanej interpretacji dla tego wyniku."))
    }
    const reset = el("button", "mr-skala-reset", "Wyczyść odpowiedzi")
    reset.type = "button"
    reset.addEventListener("click", () => {
      answers.fill(null)
      picked.fill(null)
      form.querySelectorAll<HTMLInputElement>("input[type=radio]").forEach((r) => (r.checked = false))
      update()
      root.scrollIntoView({ behavior: "smooth", block: "start" })
    })
    result.appendChild(reset)
  }

  scale.questions.forEach((q, qi) => {
    const fs = el("fieldset", "mr-skala-q")
    const legend = el("legend", "mr-skala-q-text")
    const numEl = el("span", "mr-skala-q-num", `${qi + 1}.`)
    legend.appendChild(numEl)
    qEls[qi] = fs
    numEls[qi] = numEl
    appendRich(legend, ` ${q.text}`)
    fs.appendChild(legend)

    const opts = el("div", "mr-skala-options")
    q.options.forEach((label, oi) => {
      const wrap = el("label", "mr-skala-option")
      const input = el("input")
      input.type = "radio"
      input.name = `${id}-q${qi}`
      input.value = String(oi)
      input.addEventListener("change", () => {
        answers[qi] = q.points[oi]
        picked[qi] = oi
        update()
      })
      wrap.appendChild(input)
      wrap.appendChild(el("span", "mr-skala-option-label", label))
      opts.appendChild(wrap)
    })
    fs.appendChild(opts)
    form.appendChild(fs)
  })

  root.appendChild(form)
  root.appendChild(status)
  root.appendChild(result)

  const actions = el("div", "mr-skala-actions")
  const printBtn = el("button", "mr-skala-action", "Drukuj")
  printBtn.type = "button"
  printBtn.addEventListener("click", () => printScale(root, scale.title, false))
  const blankBtn = el("button", "mr-skala-action", "Drukuj pustą ankietę")
  blankBtn.type = "button"
  blankBtn.addEventListener("click", () => printScale(root, scale.title, true))
  actions.appendChild(printBtn)
  actions.appendChild(blankBtn)
  root.appendChild(actions)

  const foot = el("p", "mr-skala-note")
  foot.textContent = scale.note + (scale.source ? ` Źródło: ${scale.source}.` : "")
  root.appendChild(foot)

  update()
  return root
}

export function build(scale: Scale): HTMLElement {
  return scale.diagnoses.length > 0 ? buildCriteria(scale) : buildScoring(scale)
}

type CritState = "met" | "unmet" | "pending"

function buildCriteria(scale: Scale): HTMLElement {
  const id = `mr-skala-${++uid}`
  const root = el("div", "mr-skala mr-skala--criteria")

  if (scale.title) root.appendChild(el("h3", "mr-skala-title", scale.title))
  if (scale.desc) root.appendChild(el("p", "mr-skala-desc", scale.desc))

  const meta = el("div", "mr-skala-print-meta")
  meta.appendChild(el("span", undefined, "Pacjent: ______________________________"))
  meta.appendChild(el("span", undefined, "Data: ______________"))
  root.appendChild(meta)

  const progress = el("div", "mr-skala-progress")
  const bar = el("div", "mr-skala-progress-bar")
  progress.appendChild(bar)
  root.appendChild(progress)

  // odpowiedzi: true = Tak, false = Nie, null = bez odpowiedzi
  const answers: (boolean | null)[][][] = scale.diagnoses.map((d) =>
    d.criteria.map((c) => c.items.map(() => null)),
  )
  const critStatusEls: HTMLElement[][] = []
  const dxResultEls: HTMLElement[] = []
  const status = el("p", "mr-skala-status")

  const body = el("div", "mr-skala-dxs")

  scale.diagnoses.forEach((dx, di) => {
    const section = el("section", "mr-skala-dx")
    section.appendChild(el("h4", "mr-skala-dx-title", dx.name))
    critStatusEls[di] = []

    dx.criteria.forEach((crit, ci) => {
      const box = el("div", "mr-skala-crit")
      const head = el("div", "mr-skala-crit-head")
      head.appendChild(el("span", "mr-skala-crit-title", crit.label))
      const n = crit.items.length
      if (crit.min !== null) {
        head.appendChild(el("span", "mr-skala-crit-req", `wymagane: ≥${crit.min} z ${n}`))
      } else if (n > 1) {
        head.appendChild(el("span", "mr-skala-crit-req", "wymagane: wszystkie"))
      }
      const st = el("span", "mr-skala-crit-status")
      head.appendChild(st)
      critStatusEls[di][ci] = st
      box.appendChild(head)

      crit.items.forEach((text, ii) => {
        const fs = el("fieldset", "mr-skala-q mr-skala-q--item")
        const legend = el("legend", "mr-skala-q-text")
        appendRich(legend, text)
        fs.appendChild(legend)
        const opts = el("div", "mr-skala-options")
        ;["Tak", "Nie"].forEach((label, oi) => {
          const wrap = el("label", "mr-skala-option")
          const input = el("input")
          input.type = "radio"
          input.name = `${id}-d${di}-c${ci}-i${ii}`
          input.value = String(oi)
          input.addEventListener("change", () => {
            answers[di][ci][ii] = oi === 0
            update()
          })
          wrap.appendChild(input)
          wrap.appendChild(el("span", "mr-skala-option-label", label))
          opts.appendChild(wrap)
        })
        fs.appendChild(opts)
        box.appendChild(fs)
      })
      section.appendChild(box)
    })

    const res = el("div", "mr-skala-dx-result")
    res.setAttribute("role", "status")
    res.setAttribute("aria-live", "polite")
    dxResultEls[di] = res
    section.appendChild(res)

    if (dx.hints.length > 0) {
      const hints = el("div", "mr-skala-hints")
      if (dx.hintsTitle) hints.appendChild(el("div", "mr-skala-hints-title", dx.hintsTitle))
      const ul = el("ul", "mr-skala-hints-list")
      dx.hints.forEach((h) => {
        const li = el("li")
        appendRich(li, h)
        ul.appendChild(li)
      })
      hints.appendChild(ul)
      section.appendChild(hints)
    }
    body.appendChild(section)
  })

  function critState(crit: Criterion, a: (boolean | null)[]): { state: CritState; yes: number } {
    const yes = a.filter((x) => x === true).length
    const unknown = a.filter((x) => x === null).length
    const need = crit.min ?? crit.items.length
    if (yes >= need) return { state: "met", yes }
    if (yes + unknown < need) return { state: "unmet", yes }
    return { state: "pending", yes }
  }

  function update() {
    let done = 0
    let total = 0
    answers.forEach((dxA) => dxA.forEach((cA) => cA.forEach((x) => (total++, x !== null && done++))))
    bar.style.width = `${total ? (done / total) * 100 : 0}%`
    status.textContent = `Odpowiedziano na ${done} z ${total} pytań`

    scale.diagnoses.forEach((dx, di) => {
      let metCount = 0
      let anyUnmet = false
      dx.criteria.forEach((crit, ci) => {
        const { state, yes } = critState(crit, answers[di][ci])
        const n = crit.items.length
        const stEl = critStatusEls[di][ci]
        stEl.dataset.state = state
        const label =
          state === "met" ? "✔ spełnione" : state === "unmet" ? "✘ niespełnione" : "… w trakcie"
        stEl.textContent = `${label} (Tak: ${yes}/${n})`
        if (state === "met") metCount++
        if (state === "unmet") anyUnmet = true
      })
      const res = dxResultEls[di]
      res.replaceChildren()
      let dState: CritState = "pending"
      if (anyUnmet) dState = "unmet"
      else if (metCount === dx.criteria.length) dState = "met"
      res.dataset.state = dState
      let text: string
      if (dState === "met") {
        text = dx.metText || `Spełnione kryteria rozpoznania: ${dx.name}.`
      } else if (dState === "unmet") {
        text = dx.unmetText || `Kryteria rozpoznania „${dx.name}” nie są spełnione.`
      } else {
        text = `${dx.name}: spełnione kryteria ${metCount} z ${dx.criteria.length} (ocena w toku).`
      }
      res.appendChild(el("div", "mr-skala-dx-verdict", text))
    })
  }

  root.appendChild(body)
  root.appendChild(status)

  const actions = el("div", "mr-skala-actions")
  const resetBtn = el("button", "mr-skala-action", "Wyczyść odpowiedzi")
  resetBtn.type = "button"
  resetBtn.addEventListener("click", () => {
    answers.forEach((dxA) => dxA.forEach((cA) => cA.fill(null)))
    body.querySelectorAll<HTMLInputElement>("input[type=radio]").forEach((r) => (r.checked = false))
    update()
  })
  const printBtn = el("button", "mr-skala-action", "Drukuj")
  printBtn.type = "button"
  printBtn.addEventListener("click", () => printScale(root, scale.title, false))
  const blankBtn = el("button", "mr-skala-action", "Drukuj pustą ankietę")
  blankBtn.type = "button"
  blankBtn.addEventListener("click", () => printScale(root, scale.title, true))
  actions.appendChild(resetBtn)
  actions.appendChild(printBtn)
  actions.appendChild(blankBtn)
  root.appendChild(actions)

  const foot = el("p", "mr-skala-note")
  foot.textContent = scale.note + (scale.source ? ` Źródło: ${scale.source}.` : "")
  root.appendChild(foot)

  update()
  return root
}
