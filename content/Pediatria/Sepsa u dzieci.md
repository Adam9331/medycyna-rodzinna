---
publish: true
created: 2026-12-12T11:02:43.676Z
modified: 2026-12-12T11:05:18.644Z
published: 2026-12-12T11:05:18.644Z
---

> [!summary] W pigułce
>
> - Sepsa to **główna przyczyna zachorowalności i śmiertelności u dzieci**; u noworodków często współistnieje z **zapaleniem opon mózgowo-rdzeniowych**.
> - **Tachykardia** – czuły, ale niespecyficzny objaw wstrząsu; **niedociśnienie to objaw późny**.
> - Podejrzewaj sepsę **mimo prawidłowego ciśnienia**: zaburzenia świadomości, zimne lub „ciepłe” kończyny, **nawrót kapilarny >2–3 s**, słabe tętno, **skąpomocz**.
> - Leczenie: **natychmiastowy antybiotyk** + płyny + transport do szpitala – **nie opóźniaj** diagnostyką.
> - Obecna definicja: **kryteria Phoenix (2024)** – narzędzie szpitalne, nie przesiewowe.

> [!note] Phoenix to nie narzędzie przesiewowe Skala wymaga gazometrii, mleczanów i badań krzepnięcia – służy do **rozpoznania w szpitalu**. W POZ i SOR sepsę rozpoznajemy klinicznie, na podstawie objawów alarmowych.

### Algorytm postępowania przy podejrzeniu sepsy

```mermaid
flowchart TD
    A["Podejrzenie sepsy u dziecka<br/>oceń kryteria ryzyka"] --> H["🔴 Ryzyko WYSOKIE<br/>≥1 kryterium"]
    A --> M["🟠 Ryzyko POŚREDNIE"]
    A --> L["🟢 Ryzyko NISKIE"]

    H --> SOR["🚑 PILNIE SOR z zapleczem OIT"]

    M --> Q1{"Obniżona odporność?"}
    Q1 -- TAK --> SOR
    Q1 -- NIE --> Q2{"Czy można rozpoznać<br/>i leczyć poza szpitalem?"}
    Q2 -- NIE --> SOR
    Q2 -- TAK --> D["Leczenie zgodnie z rozpoznaniem<br/>+ kiedy i gdzie wrócić przy pogorszeniu"]

    L --> E["Edukacja rodzica:<br/>objawy alarmowe do obserwacji<br/>+ gdzie szukać pomocy"]

    classDef red fill:#f8d7da,stroke:#c0392b,color:#7b1d1d
    classDef orange fill:#fde7d1,stroke:#d68910,color:#7e5109
    classDef green fill:#d4efdf,stroke:#1e8449,color:#145a32
    class H,SOR red
    class M,Q1,Q2,D orange
    class L,E green
```

| Ryzyko           | Przykładowe kryteria                                                                                                                                                                                                                                                                                       |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 🔴 **Wysokie**   | brak reakcji na bodźce, wygląda na ciężko chore, nie budzi się / nie utrzymuje czuwania, słaby lub ciągły płacz · **SpO₂ <90%** · stękanie, bezdechy · **wybroczyny / plamica** · skóra marmurkowa, szara lub sinica · **wiek <3 mies. i temp. ≥38°C** · znacznie przyspieszone tętno lub oddech dla wieku |
| 🟠 **Pośrednie** | obniżona aktywność, nietypowe zachowanie, **niepokój rodziców** · **SpO₂ <92%**, poruszanie skrzydełkami nosa · **nawrót kapilarny ≥3 s** · zmniejszona ilość moczu · ból nóg, zimne kończyny · **wiek 3–6 mies. i temp. ≥39°C** · świeży uraz lub zabieg · obniżona odporność                             |
| 🟢 **Niskie**    | brak kryteriów wysokiego i pośredniego ryzyka, prawidłowe zachowanie i kolor skóry                                                                                                                                                                                                                         |

![[attachments/Pasted image 20261212120439.png]]

## Rola lekarza POZ

> [!danger] Podejrzenie sepsy → natychmiast do szpitala (karetka)
>
> - **Wybroczyny lub plamica** + gorączka → podejrzenie **choroby meningokokowej**.
> - Zaburzenia świadomości, **wydłużony nawrót kapilarny**, zimne i marmurkowe kończyny.
> - **Tachykardia i tachypnoe** nieadekwatne do gorączki.
> - Niemowlę <3 mies. z gorączką lub hipotermią.
> - Skąpomocz, cechy odwodnienia, „toksyczny wygląd”.

> [!note] **Uwaga:** wbrew dawnemu przekonaniu, że w pierwszych dobach życia podwyższenie temperatury ciała jest fizjologiczne – każde podwyższenie temperatury ciała u noworodka wymaga diagnostyki!

## Objawy

Najczęściej obserwowanymi objawami są:

- Gorączka → 1 objaw
  gorączka >38,5˚C ze słabą reakcją na leki przeciwgorączkowe lub rzadko hipotermia <36˚C, ochłodzenie dystalnych części kończyn wskutek hipoperfuzji.
- U dzieci z zaburzeniami odporności i **przedwcześnie** **urodzonych** niemowląt obserwuje się **hipotermię** lub **gorączkę**)
- **Tachykardia**
  - **Tachykardia utrzymująca się ≥30 min** (mimo obniżenia gorączki i uspokojenia dziecka).
- **Bradykardia** – szczególnie u **niemowląt**, objaw groźny.
- **Nawrót kapilarny >3 s**
- **Tachypnoe**.
- **Bezdechy** – zatrzymanie oddechu na **≥20 s**, często z **bradykardią** (zwłaszcza noworodki i niemowlęta).
  Do innych objawów zalicza się:

> • spadek **aktywności**;
> • bladość lub **szarość** skóry;
> Przedłużony **czas** **powrotu** włośniczkowego;
> • **odmowę** przyjmowania pokarmu lub ssania.

- U 10-**50**% chorych stwierdza się **wysypkę** krwotoczną

## Parametry zależne od wieku

| Wiek     | Oddechy /min (≥) | HR /min (≥) | Saturacja (%)        | Temperatura     |
| -------- | ---------------- | ----------- | -------------------- | --------------- |
| < 1 r.ż. | 60               | 160         | <90 (wysokie ryzyko) | ≥38°C (do 3 mż) |
| 1–2 lata | 50               | 150         | <90 / <92            | ≥39°C (3–6 mż)  |
| 3–4 lata | 40               | 140         | <90 / <92            | —               |
| 5 lat    | 29               | 130         | <90 / <92            | —               |
| 6–7 lat  | 27               | 120         | <90 / <92            | —               |
| 8–11 lat | 25               | 115         | <90 / <92            | —               |
| Dorośli  | 25               | 130 (sepsa) | <92 / <88 (POCHP)    | <36°C           |

### Parametry niezależne od wieku

| Parametr                    | Kryterium                                      |
| --------------------------- | ---------------------------------------------- |
| Saturacja                   | <90% (ciężkie), <92% (pośrednie), <88% (POCHP) |
| HR (sepsa)                  | ↓ <60/min lub ↑ (tachykardia wg wieku)         |
| Ciśnienie tętnicze          | ≤90 mmHg lub spadek ≥40 mmHg                   |
| Temperatura                 | <36°C (każdy wiek)                             |
| Czas powrotu włośniczkowego | ≥3 sekundy                                     |

## Czynniki ryzyka

- **Wiek <1 miesiąca** (noworodki), wcześniactwo.
- **Urazy, oparzenia, rany**.
- **Choroby przewlekłe i wyniszczające**, tetraplegia, mózgowe porażenie dziecięce.
- **Wady serca**, zapalenie płuc.
- **Zespół krótkiego jelita**.
- **Immunosupresja** (leczenie onkologiczne, steroidy, asplenia).
- **Zabiegi operacyjne**, **cewniki naczyniowe** i inne ciała obce.
- **Wady układu moczowego** z nawracającymi zakażeniami.

### Wstrząs mimo prawidłowego ciśnienia

- **Zmieniony stan psychiczny**.
- **Zimne kończyny** (wstrząs „zimny”) lub **ciepłe kończyny z szybkim nawrotem** (wstrząs „ciepły”).
- **Nawrót kapilarny >2–3 s**.
- **Słabe tętno** obwodowe.
- **Skąpomocz**: <0,5 ml/kg/h (u niemowląt <1 ml/kg/h).

### Inne

- **Toksyczny wygląd**, cechy **odwodnienia**, dreszcze.
- **Drgawki**, trzeszczenia nad płucami, **hipoksemia**.
- Zmiany skórne: rumień, wybroczyny, guzki, **zapalenie tkanki łącznej**, ropnie, **martwicze zapalenie powięzi**.

### Objawy dysfunkcji narządowej

- Zapalenia **płuc**, **opon** mózgowo-rdzeniowych,
- Skóry, układu **moczowego** lub **stawów**.
  Jeśli choroba nie zostanie opanowana w początkowym etapie, pojawiają się zaburzenia czynności narządów: układu oddechowego ostra niewydolność oddechowa (**ARDS**)], układu krążenia (**hipotensja**),wstrząs), nerek - **AKI**,**DIC**,**małopłytkowość**,kwasica **mleczanowa**

> [!warning]
> u dzieci **obniżenie** **ciśnienia** tętniczego stanowi **późny** objaw

## Etiologia

- **Bakterie** – najczęściej.
- **Wirusy** – kliniczne trudne do odróżnienia od sepsy bakteryjnej:
  - grypa, paragrypa, **adenowirusy**, **RSV**, enterowirusy,
  - **HSV** – u **noworodków i małych niemowląt** zakażenie opryszczkowe może być **nie do odróżnienia od sepsy bakteryjnej** → empirycznie acyklowir,
  - u dzieci z obniżoną odpornością: **EBV**, adenowirusy,
  - rzadko: gorączki krwotoczne (Ebola, Marburg, Lassa) – wywiad podróżniczy.
- **SARS-CoV-2** – u większości dzieci przebieg **bezobjawowy lub łagodny**, rzadko ciężkie zakażenie lub **MIS-C**.

## Postępowane

założyć 2 **dojścia** **dożylne** i jak najszybciej podać **bolus** **20** ml/kg m.c. krystaloidów (np. 0,9% NaCl) w ciągu 5-10 min;

- w przypadku podejrzenia **sepsy** meningokokowej niezwłocznie podać antybiotyk (cefalosporynę III generacji: **ceftriakson** 100 mg/kg m.c. lub **cefotaksym** 100 mg/kg m.c.), najpóźniej w ciągu 1. „złotej” godziny.

```lek
nazwa: Ceftriaxonum 1 g proszek do sporządzania roztworu
substancja: ceftriakson
substancja_en: ceftriaxone
dawkowanie: **podejrzenie sepsy meningokokowej: 100 mg/kg mc. jednorazowo**, maks. 4 g, **niezwłocznie – najpóźniej w ciągu 1. „złotej” godziny**; nie opóźniaj transportu
typ: Rp
droga: Dożylnie powoli (2–4 min) lub domięśniowo
kalkulator: true
tryb: mg/kg/dawke
dawka_domyslna: 100
podania_na_dobe: 1
stezenie_mg: 100
stezenie_ml: 1
maks_dawka_jednorazowa_mg: 4000
zaokraglenie_ml: 0.1
informacje: Najważniejsze przy podaniu
- **Kalkulator zakłada roztwór i.v. 100 mg/ml**: 1 g proszku + 10 ml wody do wstrzykiwań
- **Domięśniowo** (gdy brak dostępu i.v.): 1 g rozpuścić w 3,5 ml 1% lidokainy, wstrzyknąć głęboko w mięsień; >1 g podzielić na 2 miejsca – **lidokainy nie podawać dożylnie**
- **Nie czekać na posiew ani wyniki** – antybiotyk i transport do szpitala (SOR z zapleczem OIT)
- **Noworodki**: nie stosować przy hiperbilirubinemii i jednocześnie z płynami zawierającymi wapń (wytrącanie) → u noworodków preferuj **cefotaksym**
- **Przeciwwskazany** przy ciężkiej reakcji nadwrażliwości (anafilaksja) na beta-laktamy
- Odnotuj **godzinę podania, dawkę i drogę** i przekaż zespołowi ratownictwa
- Zgłoś podejrzenie **inwazyjnej choroby meningokokowej** do sanepidu; profilaktyka u osób z bliskiego kontaktu
```

### sepsa u dzieci kategorie ryzyka na co patrzeć

?
![[attachments/IMG_20250306_141618.jpg]]

#### Inne objawy z wywiadu

- **bezdech**,**postękiwanie**,słabe **piskiwe** dziecko,ciągły **płacz**
- poruszanie skrzydełkami nosa
- zmniejszona **diureza** lub brak
- skóra → **NIE** blędnąca **wysypka** przy ucisku/sinica
- u dorosłych wywiad - uraz/zabieg chiururgiczny/leczenie **inwazyjne** w ciągu ostatnich **6** **tygodnii**
- **zimne** **stopy**/**dłonie**
- **objawy** zakażenia miejscowego (**obrzęk**/**wydzielina** w miejscu rany)

---

## Badania dodatkowe

- **Morfologia**: **leukocytoza z przesunięciem w lewo** (młode formy granulocytów), ale możliwa też **leukopenia** (zły rokowniczo); **małopłytkowość**.
- **Prokalcytonina** i **CRP** ↑.
- **Bilirubina** ↑, **fibrynogen** ↓ (DIC), **kreatynina** ↑ (uszkodzenie nerek).
- **Gazometria**:
  - **zasadowica oddechowa** – przy tachypnoe (wcześnie),
  - **kwasica metaboliczna** z ↑ **mleczanów** – hipoperfuzja (później).
- **Glikemia** – **hipoglikemia** (szczególnie niemowlęta).
- **RTG klatki piersiowej** – **zacienienia w płucach** bez cech niewydolności lewokomorowej (zapalenie płuc, ARDS).
- **Posiewy**: krew, mocz, płyn mózgowo-rdzeniowy (jeśli stan pozwala) – **przed antybiotykiem, jeśli nie opóźnia leczenia**.

## Profilaktyka

- **Szczepienia**: przeciw **meningokokom** (MenB, MenACWY), **pneumokokom**, _Haemophilus influenzae_ typu b, grypie.
- **Badania przesiewowe** – np. w kierunku **paciorkowców grupy B (GBS)** u kobiet w ciąży (sepsa noworodkowa).
- **Profilaktyka zakażeń**: pielęgnacja **ran** i **cewników naczyniowych**, higiena rąk, wczesne leczenie **zakażeń miejscowych**.
- **Chemioprofilaktyka** u osób z bliskiego kontaktu z chorym na inwazyjną chorobę meningokokowa
  -> [[Meningokoki profilaktyka]]

## Diagnostyka różnicowa

- **Metaboliczne**: **hipoglikemia**, **wrodzone wady metabolizmu**, **wrodzony przerost nadnerczy** (przełom nadnerczowy z utratą soli), zatrucie wodne, encefalopatia bilirubinowa.
- **Termiczne**: hipertermia i hipotermia środowiskowa, **udar cieplny** (starsze dzieci, młodzież).
- **Kardiologiczne**: **wady serca** (przewodozależne – noworodki!), zaburzenia rytmu – najczęściej **częstoskurcz nadkomorowy**, **zapalenie mięśnia sercowego**.
- **Brzuszne**: **wgłobienie**, **zwężenie odźwiernika**, **martwicze zapalenie jelit**.
- **Neurologiczne**: stan padaczkowy.
- **Zatrucia**, **zespół serotoninowy**.
- **Zespół Kawasakiego**, **HLH / zespół aktywacji makrofagów**.
- **Zespół odstawienia baklofenu**.
- **Przemoc wobec dziecka** (urazy nieprzypadkowe).

### Zespół Kawasakiego

- **Gorączka ≥5 dni** + **≥4 z 5 objawów**:
  1. **obustronne przekrwienie spojówek** (bez wydzieliny),
  2. **zmiany w jamie ustnej**: przekrwione, popękane wargi, **język truskawkowy**, przekrwienie gardła,
  3. **zmiany na kończynach**: rumień i obrzęk dłoni i stóp, później **złuszczanie wokół paznokci**,
  4. **wysypka** wielopostaciowa,
  5. **powiększenie węzłów chłonnych szyjnych** (zwykle jednostronne, ≥1,5 cm).
- Ryzyko **tętniaków tętnic wieńcowych** → pilnie do szpitala (IVIG, kwas acetylosalicylowy).

### HLH i zespół aktywacji makrofagów (MAS)

- **Limfohistiocytoza hemofagocytarna (HLH)** – nadmierna **aktywacja limfocytów T i makrofagów** (burza cytokinowa):
  - **pierwotna (rodzinna)** – zwykle **niemowlęta do ok. 18. miesiąca życia**,
  - **wtórna** – wyzwalana głównie przez **zakażenia wirusowe** (EBV), a także bakteryjne, grzybicze, nowotwory.
- **MAS** – wtórna HLH w chorobach reumatycznych, najczęściej w **układowej postaci młodzieńczego idiopatycznego zapalenia stawów**.
- Objawy: **gorączka**, **powiększenie wątroby i śledziony**, wysypka, objawy neurologiczne, DIC.
- Laboratoryjnie: **bardzo wysoka ferrytyna**, **cytopenie**, **wysoka LDH**, nieprawidłowe próby wątrobowe, hipertriglicerydemia, **niski fibrynogen**.
- **Podobieństwo do sepsy**: gorączka, zajęcie wątroby, DIC. **Wskazówka**: skrajnie wysoka ferrytyna, spadek OB przy wysokim CRP, cytopenie.

### Zespół serotoninowy

- Po lekach serotoninergicznych (SSRI, tramadol, leki przeciwmigrenowe, substancje psychoaktywne).
- **Hiperrefleksja**, **klonus**, obustronny **objaw Babińskiego**, **mioklonie**, sztywność mięśni, **drżenia**, hipertermia, pobudzenie.

### Zespół odstawienia baklofenu

- Dzieci z **mózgowym porażeniem dziecięcym** z **pompą baklofenową** (dokanałową) – awaria lub nagłe przerwanie podawania.
- **Hipertermia**, **nasilona spastyczność i sztywność**, **drgawki**, **świąd**, zaburzenia świadomości – może imitować sepsę.

### ?

### ?

### ?

### ?

### ?

### ?

### ?

### ?

### ?

### ?

### ?

### ?

### ?

### ?

### ?

### ?

### ?

### ?
