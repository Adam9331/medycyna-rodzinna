---
title: Szablon skali
draft: true
---

Skopiuj blok poniżej do nowej notatki (folder Kalkulatory) i zmień treść.

- `opcje:` etykiety odpowiedzi wspólne dla pytań
- `=> a | b` po pytaniu = punkty za kolejne opcje (bez tego: 0, 1, 2...)
- własne opcje dla jednego pytania: `- Pytanie [Nigdy | Czasem | Często] => 0 | 1 | 2`
- `wynik a-b:` lub `wynik a+:` → `etykieta | opis | kolor` (kolory: zielony, zolty, pomaranczowy, czerwony; opis i kolor opcjonalne)

```skala
skala: Nazwa skali
opis: Krótka instrukcja dla użytkownika.
opcje: Tak | Nie
- Pytanie 1 => 0 | 1
- Pytanie 2 => 1 | 0
wynik 0-1: Niskie ryzyko | Opis interpretacji. | zielony
wynik 2-2: Wysokie ryzyko | Opis interpretacji. | czerwony
zrodlo: Autor, rok
```

## Tryb kryteriów (rozpoznania, np. ICHD-3, DSM)

Zamiast punktów kalkulator pokazuje na żywo, czy kryteria są spełnione.

- `rozpoznanie:` nazwa (można kilka; każde oceniane osobno)
- `kryterium: Etykieta | min N` – wystarczy N pozycji "Tak"; `| wszystkie` lub bez wartości = każda pozycja musi być "Tak"
- `- pozycja` pod kryterium = pytanie Tak/Nie
- `wskazowki: Tytuł` + `wskazowka: tekst` – ramka z uwagami pod rozpoznaniem
- `spelnione:` / `niespelnione:` – własny tekst wyniku (opcjonalnie)

```skala
skala: Nazwa kryteriów
opis: Zaznacz cechy obecne u pacjenta.
rozpoznanie: Nazwa rozpoznania
kryterium: A. Warunek konieczny
- Cecha 1
kryterium: B. Objawy | min 2
- Objaw 1
- Objaw 2
- Objaw 3
wskazowki: Ważne
wskazowka: Dodatkowa uwaga.
zrodlo: Autor, rok
```


## Tryb tabeli (np. RF-CL)

Wynik to wartość odczytana z tabeli, a nie suma punktów.

- `grupa: Nazwa | 0-1 | 2-3` – przedziały sumy punktów z pytań w grupie (`K=0` = etykieta i wartość)
- `pytanie:` zamiast `-` (starsza wersja pluginu pokaże wtedy kod zamiast błędnego wyniku)
- ostatnia grupa = kolumny; `wiersz etykieta, etykieta: a | b | c` = wiersze
- `jednostka:` dopisek do wyniku, np. `%`

```skala
skala: Nazwa tabeli
jednostka: %
grupa: Płeć | K=0 | M=1
pytanie: Płeć [Kobieta | Mężczyzna]
grupa: Czynniki ryzyka | 0 | 1-2
pytanie: Czynnik 1 [Nie | Tak]
pytanie: Czynnik 2 [Nie | Tak]
wiersz K: 1 | 5
wiersz M: 3 | 9
wynik 0-4: Niskie | Opis. | zielony
wynik 5-9: Wyższe | Opis. | zolty
```

### Pytania warunkowe

Pokazują się i liczą tylko przy danej odpowiedzi na wcześniejsze pytanie. Warunek kończy następna `grupa:` albo `jesli: koniec`.

````text
pytanie: Główny objaw [Ból | Duszność] => 0 | 10
jesli: Główny objaw = Ból
pytanie: Ból uciskowy [Nie | Tak]
jesli: koniec
````
