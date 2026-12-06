---
title: Szablon schematu postępowania
draft: true
---

Blok ```` ```schemat ```` rysuje schemat: kolejne etapy w ramkach połączone strzałkami (ostatni etap jest wyróżniony). Działa w Obsidianie (plugin mr-skala) i na stronie.

## Składnia

| Linia | Znaczenie |
| --- | --- |
| `tytul:` | tytuł schematu (opcjonalnie) |
| `etap: Tytuł` | nowa ramka; po `\|` można dopisać tekst wstępny, np. `etap: Dzień 5. \| Odstawienie HDCz po spełnieniu obu warunków:` |
| `- tekst` | punkt w ramce |
| zwykła linia | akapit w ramce |

W tekście działa `**pogrubienie**`. Między etapami strzałka rysuje się sama.

## Przykład: początek leczenia VKA w APS (z notatki Adama)

````text
```schemat
tytul: Praktyczny schemat rozpoczęcia leczenia
etap: Dzień 1.
- Enoksaparyna 1 mg/kg mc. s.c. co 12 h (przy odpowiedniej funkcji nerek).
- Warfaryna 5 mg 1 × dz. **LUB** acenokumarol 2–4 mg 1 × dz.
- Wyjściowo: INR, APTT, morfologia, kreatynina, parametry wątrobowe.
etap: Dni 2.–5.
- Kontynuacja HDCz w dawce terapeutycznej.
- Kontrola INR.
- Modyfikacja dawkowania VKA zależnie od INR.
etap: Dzień 5. lub później | Odstawienie HDCz po spełnieniu obu warunków:
- Minimum 5 dni jednoczesnego stosowania HDCz i VKA.
- INR w zakresie terapeutycznym przez 2 kolejne dni.
etap: Leczenie przewlekłe | Monoterapia VKA pod kontrolą INR 2,0–3,0.
```
````

## Prompt do tworzenia schematów

````text
Zamień opis postępowania (poniżej) na schemat w składni bloku ```schemat: "tytul:", potem kolejne "etap: Tytuł" (opcjonalnie "etap: Tytuł | tekst wstępny"), pod nim punkty "- ...". Każdy etap to jeden krok w czasie lub jedna decyzja. Pogrubiaj **kluczowe słowa**. Nie dodawaj nic od siebie ani dawek spoza mojego tekstu. Zwróć tylko blok w ```schemat ... ```.
OPIS:
[tu wklej]
````
