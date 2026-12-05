---
title: Szablon wywiadu (kafelki)
draft: true
---

Wywiad robisz tym samym blokiem co badanie fizykalne: ```` ```badanie ````. Wklej do notatki **standard** (część 1), a pod nim — w tym samym bloku — dopisz grupy dla konkretnej choroby (część 2). Wszystko skleja się w jeden tekst do skopiowania.

## Nowość: grupa zbiorcza

`grupa: Nazwa [wiele] | Zdanie z {}.` — zaznaczone kafelki łączą się po przecinku w jedno zdanie, a `{}` to miejsce na listę. W kafelku liczy się tekst po `|`.

Przykład: zaznaczasz „gorączce” i „utracie masy ciała” → *Zaprzecza: gorączce, utracie masy ciała.*

## Zasady (te same co w badaniu fizykalnym)

- Etykiety kafelków muszą być **unikalne w całym bloku** (zestawy szukają kafelków po etykiecie), bez przecinków i znaków `| = ; { }`.
- `{}` w zdaniu kafelka to pole do wpisania; tekst w nawiasie to podpowiedź, np. `{5}`.
- Grupa bez `[wiele]`: wybierasz jeden kafelek. Z `[wiele]`: kilka.
- `zestaw: Nazwa | etykieta1, etykieta2, etykieta3=wartość` zaznacza wiele kafelków jednym kliknięciem; nadpisuje tylko te grupy, których dotyczy.

## Część 1 — standard wywiadu (wklej zawsze)

Dostosuj kafelki do siebie. To jest punkt wyjścia.

````text
```badanie
tytul: Wywiad
zestaw: Bez obciążeń | nie przyjmuje leków, bez alergii, nie pali, rodzina nieobciążona
grupa: Czas trwania
- od dni | Dolegliwości trwają od {} dni.
- od tygodni | Dolegliwości trwają od {} tygodni.
- od miesięcy | Dolegliwości trwają od {} miesięcy.
grupa: Przebieg
- narasta | Dolegliwości narastają.
- bez zmian | Dolegliwości o stałym nasileniu.
- ustępują | Dolegliwości ustępują.
grupa: Zaprzecza [wiele] | Zaprzecza: {}.
- gorączce | gorączce
- utracie masy ciała | utracie masy ciała
- nocnym potom | nocnym potom
grupa: Choroby przewlekłe [wiele] | Choroby przewlekłe: {}.
- nadciśnienie | nadciśnienie tętnicze
- cukrzyca | cukrzyca
- niedoczynność tarczycy | niedoczynność tarczycy
- astma lub POChP | astma lub POChP
- choroba wieńcowa | choroba wieńcowa
- inne | {}
grupa: Leki
- nie przyjmuje leków | Nie przyjmuje leków na stałe.
- przyjmuje leki | Leki przyjmowane na stałe: {}.
grupa: Alergie
- bez alergii | Alergie zaprzecza.
- uczulenie | Uczulenie na {}.
grupa: Używki
- nie pali | Nie pali tytoniu, alkohol okazjonalnie.
- pali | Pali tytoń ({} papierosów dziennie).
grupa: Wywiad rodzinny
- rodzina nieobciążona | Wywiad rodzinny nieobciążony.
- rodzina obciążona | Wywiad rodzinny obciążony: {}.
```
````

## Część 2 — dodatek dla choroby (przykład: zaparcia)

Dopisz te grupy **w tym samym bloku**, pod standardem (przed zamykającym ```). Etykiety nie mogą się powtarzać ze standardem, więc „utracie masy ciała” z części 1 tu już nie dawaj.

````text
zestaw: Zaparcia typowe | co 2–3 dni, twarde stolce, wysiłek
grupa: Częstość wypróżnień
- codziennie | Wypróżnienia codziennie.
- co 2–3 dni | Wypróżnienia co 2–3 dni.
- rzadziej | Wypróżnienia rzadziej niż 3 razy w tygodniu.
grupa: Konsystencja stolca
- twarde stolce | Stolce twarde, grudkowate (typ 1–2 wg skali Bristolskiej).
- stolce prawidłowe | Stolce uformowane.
grupa: Objawy towarzyszące [wiele] | Objawy towarzyszące: {}.
- wysiłek | wysiłek przy wypróżnianiu
- niepełne wypróżnienie | uczucie niepełnego wypróżnienia
- przeszkoda w odbycie | uczucie przeszkody w odbycie
- wzdęcia | wzdęcia
- ból brzucha | ból brzucha
grupa: Zaprzecza objawom alarmowym [wiele] | Zaprzecza objawom alarmowym: {}.
- krew w stolcu | krwi w stolcu
- niedokrwistość | niedokrwistości
- nagła zmiana rytmu | nagłej zmianie rytmu wypróżnień
- objawy niedrożności | objawom niedrożności
- RJG w rodzinie | raka jelita grubego w rodzinie
````

## Gotowy prompt do tworzenia wywiadu dla nowej choroby

````text
Na podstawie mojej notatki poniżej dopisz grupy wywiadu dla tej choroby w składni bloku ```badanie (wersja z grupami zbiorczymi: "grupa: Nazwa [wiele] | Zdanie z {}."). Zwróć same linie do wklejenia pod moim standardowym wywiadem, bez ```badanie i bez tytułu.
Zasady: etykiety kafelków unikalne, bez przecinków i znaków | = ; { }, niepowtarzające etykiet standardu (gorączce, utracie masy ciała, nocnym potom, nadciśnienie, cukrzyca itd.). Treść bierz tylko z mojej notatki (objawy, czynniki ryzyka, objawy alarmowe); niczego nie dodawaj od siebie. Objawy towarzyszące i zaprzeczane objawy alarmowe zrób jako grupy zbiorcze, a cechy typu "jeden z kilku" (częstość, charakter, nasilenie) jako zwykłe grupy z wyborem jednego kafelka. Dodaj 1 zestaw "typowy" z najczęstszym obrazem.
NOTATKA:
[tu wklej notatkę]
````
