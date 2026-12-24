---
publish: true
created: 2026-12-24T12:26:06.654Z
modified: 2026-12-24T12:36:32.264Z
published: 2026-12-24T12:36:32.264Z
---

## Powiązania

---

Model **RF-CL** (_Risk Factor-weighted Clinical Likelihood_) szacuje prawdopodobieństwo **istotnego zwężenia tętnic wieńcowych** u **stabilnego** pacjenta z objawami sugerującymi przewlekły zespół wieńcowy.

> [!danger] Nie w ostrym bólu Nie używaj kalkulatora przy podejrzeniu **ostrego zespołu wieńcowego** (ból spoczynkowy, narastający lub świeży, niestabilność hemodynamiczna) – pilnie EKG i szpital.

## Kalkulator

```skala
skala: RF-CL – prawdopodobieństwo istotnej choroby wieńcowej
opis: Dla stabilnych pacjentów w wieku 30–80 lat z bólem w klatce piersiowej lub dusznością wysiłkową.
jednostka: %
grupa: Objawy (pkt) | 0-1 | 2 | 3 | 2=10
pytanie: Główny objaw [Ból w klatce piersiowej | Duszność wysiłkowa] => 0 | 10
jesli: Główny objaw = Ból w klatce piersiowej
pytanie: Ucisk za mostkiem lub w szyi, szczęce, barku albo ramieniu [Nie | Tak] => 0 | 1
pytanie: Nasila się przy wysiłku lub stresie emocjonalnym [Nie | Tak] => 0 | 1
pytanie: Ustępuje w ciągu 5 minut po odpoczynku lub azotanach [Nie | Tak] => 0 | 1
jesli: koniec
grupa: Płeć | K=0 | M=1
pytanie: Płeć [Kobieta | Mężczyzna] => 0 | 1
grupa: Wiek | 30-39=0 | 40-49=1 | 50-59=2 | 60-69=3 | 70-80=4
pytanie: Wiek [30–39 | 40–49 | 50–59 | 60–69 | 70–80] => 0 | 1 | 2 | 3 | 4
grupa: Czynniki ryzyka | 0-1 | 2-3 | 4-5
pytanie: Wczesna choroba wieńcowa u krewnego 1. stopnia (mężczyzna <55 lat, kobieta <65 lat) [Nie | Tak] => 0 | 1
pytanie: Palenie tytoniu (obecnie lub w przeszłości) [Nie | Tak] => 0 | 1
pytanie: Dyslipidemia [Nie | Tak] => 0 | 1
pytanie: Nadciśnienie tętnicze [Nie | Tak] => 0 | 1
pytanie: Cukrzyca [Nie | Tak] => 0 | 1
wiersz 0-1, K, 30-39: 0 | 1 | 2
wiersz 0-1, K, 40-49: 1 | 1 | 3
wiersz 0-1, K, 50-59: 1 | 2 | 5
wiersz 0-1, K, 60-69: 2 | 4 | 7
wiersz 0-1, K, 70-80: 4 | 7 | 11
wiersz 0-1, M, 30-39: 1 | 2 | 5
wiersz 0-1, M, 40-49: 2 | 4 | 8
wiersz 0-1, M, 50-59: 4 | 7 | 12
wiersz 0-1, M, 60-69: 8 | 12 | 17
wiersz 0-1, M, 70-80: 15 | 19 | 24
wiersz 2, K, 30-39: 0 | 1 | 3
wiersz 2, K, 40-49: 1 | 2 | 5
wiersz 2, K, 50-59: 2 | 3 | 7
wiersz 2, K, 60-69: 3 | 6 | 11
wiersz 2, K, 70-80: 6 | 10 | 16
wiersz 2, M, 30-39: 2 | 4 | 8
wiersz 2, M, 40-49: 3 | 6 | 12
wiersz 2, M, 50-59: 6 | 11 | 17
wiersz 2, M, 60-69: 12 | 17 | 25
wiersz 2, M, 70-80: 22 | 27 | 34
wiersz 3, K, 30-39: 2 | 5 | 10
wiersz 3, K, 40-49: 4 | 7 | 12
wiersz 3, K, 50-59: 6 | 10 | 15
wiersz 3, K, 60-69: 10 | 14 | 19
wiersz 3, K, 70-80: 16 | 19 | 23
wiersz 3, M, 30-39: 9 | 14 | 22
wiersz 3, M, 40-49: 14 | 20 | 27
wiersz 3, M, 50-59: 21 | 27 | 33
wiersz 3, M, 60-69: 32 | 35 | 39
wiersz 3, M, 70-80: 44 | 44 | 45
wynik 0-5: Bardzo niskie prawdopodobieństwo (≤5%) | Rozważ odstąpienie od dalszej diagnostyki w kierunku CAD i poszukaj innej przyczyny objawów. | zielony
wynik 6-15: Niskie prawdopodobieństwo (>5–15%) | Rozważ ocenę uwapnienia tętnic wieńcowych (CACS), aby doprecyzować ryzyko; badaniem obrazowym jest angio-TK. | zolty
wynik 16-50: Umiarkowane prawdopodobieństwo (>15–50%) | Skieruj na diagnostykę: angio-TK tętnic wieńcowych lub obrazowe badanie czynnościowe. | pomaranczowy
uwaga: Wynik skoryguj o EKG, echo i obraz kliniczny. Nie stosować w podejrzeniu ostrego zespołu wieńcowego.
zrodlo: Winther i wsp.; wytyczne ESC 2024 (Kardiologia Polska, Zeszyty Edukacyjne 4–5/2024, ryc. 4)
```

## Interpretacja

|RF-CL|Prawdopodobieństwo|Postępowanie|
|---|---|---|
|**≤5%**|bardzo niskie|rozważ odstąpienie od dalszych badań|
|**>5–15%**|niskie|rozważ **CACS**; w razie potrzeby angio-TK|
|**>15–50%**|umiarkowane|**angio-TK** lub obrazowe badanie czynnościowe|

## Co może podnieść prawdopodobieństwo

Tabela to punkt wyjścia. Oceń prawdopodobieństwo wyżej, gdy są:

- nieprawidłowe **EKG** (spoczynkowe lub wysiłkowe),
- nieprawidłowe **echo serca**,
- **komorowe zaburzenia rytmu**,
- **miażdżyca tętnic obwodowych**,
- **hipercholesterolemia rodzinna** lub inny bardzo nasilony czynnik ryzyka,
- **ciężka dysfunkcja nerek**,
- **choroby reumatyczne i zapalne**,
- **zwapnienia tętnic wieńcowych** we wcześniejszym TK klatki piersiowej.

## Ograniczenia

- Tabela obejmuje wiek **30–80 lat** i kończy się na **45%** – sama nie wskaże wysokiego prawdopodobieństwa.
- Nie jest przeznaczona dla osób z **już rozpoznaną** chorobą wieńcową.
- Duszność wysiłkowa liczy się jako **2 pkt** tylko wtedy, gdy jest **głównym objawem**.
