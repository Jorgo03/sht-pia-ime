// Polskie tłumaczenie tekstów prawnych (owner decision F, 2026-12-03).
// Rozstrzyga wersja albańska (sq.js); to tłumaczenie idzie za en.js zdanie po
// zdaniu, z tą samą datą. Gdy zmienia się tekst, zmienia się wszystkie języki
// naraz. To nie jest porada prawna.

export { UPDATED } from './en.js'

export const privacy = {
  intro: [
    'Ta polityka wyjaśnia, jakie dane osobowe zbiera Shtëpia.ime, gdy korzystasz z naszej strony i aplikacji, w jakim celu, komu je udostępniamy i jakie masz prawa. Napisaliśmy ją tak, by odpowiadała temu, co aplikacja naprawdę robi.',
  ],
  sections: [
    {
      h: '1. Co zbieramy',
      ul: [
        'Konto: Twój adres e-mail i hasło (przechowywane przez naszego dostawcę logowania wyłącznie jako bezpieczny skrót) albo, jeśli logujesz się przez Google, Apple lub LinkedIn, imię i nazwisko, e-mail i zdjęcie profilowe, które nam udostępniają.',
        'Profil: imię i nazwisko, rola (klient lub agent), nazwa agencji, numer telefonu, zdjęcie profilowe i preferowany język, w zakresie, w jakim je podasz.',
        'Publikowane ogłoszenia: dane nieruchomości, cena, adres i położenie na mapie, zdjęcia, link do filmu oraz telefon, e-mail lub opcja WhatsApp, które zdecydujesz się pokazać.',
        'Aktywność: ulubione, zapisane wyszukiwania, zgłoszenia „poszukiwanego domu”, prośby o oglądanie, wiadomości z innymi użytkownikami i zapytania do agentów.',
        'Statystyki ogłoszeń: gdy ktoś ogląda ogłoszenie lub dotyka, by zadzwonić, napisać lub skontaktować się przez WhatsApp z ogłoszeniodawcą, zapisujemy to zdarzenie przy ogłoszeniu, by ogłoszeniodawca widział jego wyniki.',
        'Lokalizacja: tylko jeśli dotkniesz przycisku „w pobliżu” na mapie. Przeglądarka lub telefon udostępnia Twoją pozycję, by wyśrodkować mapę; nie przechowujemy jej.',
        'Dane na Twoim urządzeniu: sesja logowania, motyw, język, ostatnio oglądane ogłoszenia, wersje robocze ogłoszeń oraz to, czy zamknięto informację o cookies. Nie używamy reklamowych ani śledzących plików cookie.',
        'Raporty błędów: gdy aplikacja lub strona ulegnie awarii, zapisujemy, co poszło nie tak (komunikat błędu, stronę i wersję aplikacji). Adresy e-mail, numery telefonów, identyfikatory kont i tokeny są usuwane przed zapisem i nic nie łączy raportu z Tobą.',
        'Powiadomienia push (tylko aplikacje): jeśli zezwolisz na powiadomienia, adres powiadomień Twojego urządzenia (push token) jest przechowywany z kontem, abyśmy mogli wysyłać powiadomienia o wiadomościach, oglądaniach i ogłoszeniach. Możesz je wyłączyć w Profilu lub w ustawieniach telefonu.',
        'Płatności (gdy ruszą płatne funkcje): zapisujemy, jaki plan lub promocję kupiłeś, jej status i daty. Dane karty wpisuje się na stronie operatora płatności i nigdy do nas nie trafiają.',
      ],
    },
    {
      h: '2. Jak je wykorzystujemy',
      ul: [
        'Do świadczenia usługi: tworzenia konta, publikowania i wyświetlania ogłoszeń, łączenia kupujących i najemców z właścicielami i agentami oraz dostarczania wiadomości i próśb o oglądanie.',
        'Do automatycznego tłumaczenia ogłoszeń na języki aplikacji oraz, na Twoją prośbę, pomocy w napisaniu ogłoszenia lub zrozumieniu wyszukiwania wpisanego własnymi słowami.',
        'Do pokazywania ogłoszeniodawcom statystyk ich własnych ogłoszeń.',
        'Do dbania o bezpieczeństwo usługi: zapobiegania oszustwom, spamowi i nadużyciom oraz egzekwowania naszego Regulaminu.',
        'Do wypełniania obowiązków prawnych.',
      ],
      p: ['Nie sprzedajemy Twoich danych osobowych i nie wykorzystujemy ich do reklam podmiotów trzecich.'],
    },
    {
      h: '3. Podstawy prawne',
      p: [
        'Przetwarzamy Twoje dane w celu wykonania umowy z Tobą (świadczenia usługi), w naszym prawnie uzasadnionym interesie (bezpieczeństwo i ulepszanie usługi), za Twoją zgodą tam, gdzie o nią prosimy (na przykład Twoja lokalizacja na mapie), oraz w celu przestrzegania prawa.',
      ],
    },
    {
      h: '4. Co widzą inni',
      p: [
        'Ogłoszenia są publiczne: każdy może zobaczyć dane, zdjęcia, położenie ogłoszenia i dane kontaktowe, które zdecydowałeś się pokazać. Profile agentów (imię i nazwisko, agencja, telefon i zdjęcie) są publiczne. Wiadomości widzą tylko osoby uczestniczące w rozmowie.',
      ],
    },
    {
      h: '5. Komu je udostępniamy',
      p: ['Korzystamy z następujących dostawców, którzy przetwarzają dane w naszym imieniu i wyłącznie w tych celach:'],
      ul: [
        'Supabase: baza danych, logowanie i przechowywanie plików. Dane są przechowywane w Unii Europejskiej (Frankfurt, Niemcy).',
        'Vercel: hosting strony.',
        'Anthropic: funkcje AI. Tekst ogłoszeń jest do niego wysyłany w celu automatycznego tłumaczenia i pomocy w pisaniu, a tekst wyszukiwania wpisany własnymi słowami jest wysyłany, by zamienić go na filtry.',
        'MyMemory (Translated): zapasowe tłumaczenie tekstu ogłoszeń, gdy tłumaczenie AI jest niedostępne.',
        'OpenStreetMap: obrazy map i wyszukiwanie adresów, gdy wpisujesz adres. Te zapytania zawierają Twój adres IP i tekst adresu.',
        'Google, Apple i LinkedIn: tylko jeśli zdecydujesz się zalogować za ich pomocą.',
        'Expo (650 Industries): dostarcza powiadomienia push na telefon. Otrzymuje push token urządzenia i treść powiadomienia.',
        'Google Maps: na stronie, gdy wyświetla mapę. Te zapytania zawierają Twój adres IP i pokazany obszar.',
        'WhatsApp: tylko gdy dotkniesz, by skontaktować się z ogłoszeniodawcą przez WhatsApp; rozmowa toczy się wtedy w WhatsApp zgodnie z jego zasadami.',
        'Operator płatności, gdy ruszą płatne funkcje, do obsługi płatności.',
      ],
      p2: [
        'Niektórzy z tych dostawców znajdują się poza Albanią i UE, na przykład w Stanach Zjednoczonych. W takim przypadku przekazywanie danych jest chronione zabezpieczeniami wymaganymi przez prawo, takimi jak standardowe klauzule umowne Komisji Europejskiej. Możemy też ujawnić dane, gdy wymaga tego prawo.',
      ],
    },
    {
      h: '6. Jak długo je przechowujemy',
      ul: [
        'Konto, profil, ogłoszenia, ulubione, wyszukiwania i wiadomości: dopóki istnieje Twoje konto.',
        'Statystyki ogłoszeń: do 400 dni.',
        'Raporty błędów: do 90 dni.',
        'Push tokeny: do wylogowania na danym urządzeniu, wyłączenia powiadomień lub gdy urządzenie przestanie je przyjmować.',
        'Dokumentacja płatności: tak długo, jak wymagają przepisy podatkowe i rachunkowe.',
        'Po usunięciu konta powyższe dane są kasowane, z wyjątkiem tych, które musimy zachować z mocy prawa. Kopie w kopiach zapasowych naszych dostawców wygasają zgodnie z ich zwykłym harmonogramem.',
      ],
    },
    {
      h: '7. Usunięcie konta',
      p: [
        'Możesz w każdej chwili usunąć konto w aplikacji w Profil → Usuń konto. Spowoduje to trwałe usunięcie Twojego profilu, należących do Ciebie ogłoszeń i ich zdjęć, ulubionych, zapisanych wyszukiwań, zgłoszeń poszukiwanego domu, próśb o oglądanie i wiadomości.',
      ],
    },
    {
      h: '8. Twoje prawa',
      p: [
        'Masz prawo dostępu do swoich danych, ich sprostowania, usunięcia, ograniczenia przetwarzania lub sprzeciwu wobec niego, otrzymania ich w przenośnym formacie oraz wycofania każdej udzielonej zgody. Wiele z tego zrobisz sam w aplikacji. Możesz też złożyć skargę do Komisarza ds. Informacji i Ochrony Danych Albanii (idp.al) lub do organu ochrony danych w swoim kraju UE.',
      ],
    },
    {
      h: '9. Dzieci',
      p: ['Shtëpia.ime jest przeznaczona dla dorosłych. Aby założyć konto, musisz mieć co najmniej 18 lat.'],
    },
    {
      h: '10. Bezpieczeństwo',
      p: [
        'Dane są szyfrowane podczas przesyłania, dostęp do nich ograniczają reguły oparte na rolach w bazie danych, a hasła nigdy nie są przechowywane w czytelnej postaci. Żaden system nie jest w pełni bezpieczny, dlatego używaj silnego, unikalnego hasła.',
      ],
    },
    {
      h: '11. Zmiany tej polityki',
      p: ['Jeśli zmienimy tę politykę, zaktualizujemy datę na górze, a o istotnych zmianach poinformujemy w aplikacji.'],
    },
    {
      h: '12. Kontakt',
      contact: true,
    },
  ],
}

export const terms = {
  intro: [
    'Niniejszy regulamin określa zasady korzystania ze strony i aplikacji Shtëpia.ime. Zakładając konto lub korzystając z usługi, akceptujesz go.',
  ],
  sections: [
    {
      h: '1. Kim jesteśmy',
      p: ['Shtëpia.ime jest tworzona i prowadzona przez Jorgjiego Dhaskaliego („my”).'],
    },
    {
      h: '2. Czym jest Shtëpia.ime',
      p: [
        'Shtëpia.ime to serwis, w którym właściciele i agenci nieruchomości publikują nieruchomości na sprzedaż lub wynajem, a kupujący i najemcy je znajdują. Nie jesteśmy stroną żadnej sprzedaży ani najmu, nie jesteśmy agentem ani pośrednikiem nieruchomości i nie weryfikujemy własności ani stanu prawnego żadnej nieruchomości. Zanim cokolwiek zapłacisz lub podpiszesz, sprawdź nieruchomość i jej właściciela samodzielnie, na przykład w Państwowej Agencji Katastralnej (ASHK).',
      ],
    },
    {
      h: '3. Twoje konto',
      ul: [
        'Musisz mieć co najmniej 18 lat i podawać prawdziwe informacje.',
        'Wybierz rolę agenta tylko wtedy, gdy pracujesz jako agent nieruchomości lub dla agencji.',
        'Chroń swoje hasło. Odpowiadasz za to, co dzieje się na Twoim koncie.',
      ],
    },
    {
      h: '4. Ogłoszenia',
      p: ['Publikując ogłoszenie, potwierdzasz, że:'],
      ul: [
        'jesteś właścicielem nieruchomości lub masz upoważnienie do jej reklamowania;',
        'dane, cena, położenie i zdjęcia są prawdziwe i aktualne, a ogłoszenie usuniesz po sprzedaży lub wynajęciu;',
        'masz prawa do każdego przesłanego zdjęcia i filmu.',
      ],
      p2: [
        'Niedozwolone są: fałszywe lub zduplikowane ogłoszenia, wprowadzające w błąd ceny, nieruchomości, których nie wolno Ci reklamować, treści dyskryminujące, dane osobowe innych osób i wszystko, co nielegalne. Możemy edytować, ukrywać lub usuwać ogłoszenia i zawieszać konta naruszające ten regulamin.',
      ],
    },
    {
      h: '5. Twoje treści',
      p: [
        'Pozostajesz właścicielem tego, co przesyłasz. Udzielasz nam niewyłącznej, nieodpłatnej licencji na przechowywanie, wyświetlanie, zmianę rozmiaru i tłumaczenie tych treści w celu prowadzenia i promowania usługi, dopóki są w Shtëpia.ime.',
      ],
    },
    {
      h: '6. Automatyczne tłumaczenia i pomoc AI',
      p: [
        'Ogłoszenia są tłumaczone automatycznie, a AI może pomóc napisać ogłoszenie lub zrozumieć wyszukiwanie. Te teksty mogą zawierać błędy. Ogłoszeniodawca pozostaje odpowiedzialny za ogłoszenie; rozstrzyga tekst w języku oryginału.',
      ],
    },
    {
      h: '7. Wiadomości i kontakt',
      p: ['Używaj wiadomości, połączeń i WhatsApp tylko do rozmów o ogłoszeniach. Bez spamu, nękania i niezamówionych reklam.'],
    },
    {
      h: '8. Płatne funkcje',
      ul: [
        'Publikacja ogłoszenia jest bezpłatna.',
        'Oferujemy płatne promowanie ogłoszeń i miesięczne plany dla agencji. Ceny, zakres i okres (1, 3, 6 lub 12 miesięcy) są pokazywane przed zapłatą.',
        'Promocja trwa przez kupiony okres, a potem się kończy; nie odnawia się.',
        'Plan agencji odnawia się automatycznie na koniec każdego okresu, dopóki go nie anulujesz. Możesz anulować w każdej chwili; plan pozostaje aktywny do końca opłaconego okresu.',
        'Zakupy odbywają się na naszej stronie za pośrednictwem operatora płatności. Zwroty podlegają obowiązującemu prawu.',
      ],
    },
    {
      h: '9. Czego nie wolno robić',
      p: [
        'Nie kopiuj masowo ogłoszeń ani danych z Shtëpia.ime (scraping), nie próbuj obchodzić zabezpieczeń, zakłócać działania usługi, podszywać się pod innych ani używać jej w celach niezgodnych z prawem.',
      ],
    },
    {
      h: '10. Odpowiedzialność',
      p: [
        'Ogłoszenia publikują użytkownicy i nie gwarantujemy, że są prawdziwe, dostępne lub zgodne z prawem. Usługa jest świadczona „w stanie, w jakim jest”. W zakresie dozwolonym przez prawo nie odpowiadamy za straty wynikające z ogłoszeń, z transakcji między użytkownikami ani z niedostępności usługi. Nic w tym regulaminie nie ogranicza Twoich ustawowych praw konsumenta.',
      ],
    },
    {
      h: '11. Zakończenie korzystania',
      p: ['Możesz w każdej chwili przestać korzystać z Shtëpia.ime i usunąć konto. Możemy zawiesić lub zamknąć konta naruszające ten regulamin.'],
    },
    {
      h: '12. Prawo i spory',
      p: ['Regulamin podlega prawu Republiki Albanii. Spory rozstrzygają właściwe sądy w Tiranie, bez uszczerbku dla przysługującej Ci ochrony konsumenta.'],
    },
    {
      h: '13. Zmiany',
      p: ['Jeśli zmienimy ten regulamin, zaktualizujemy datę na górze, a o istotnych zmianach poinformujemy w aplikacji. Dalsze korzystanie z usługi oznacza akceptację zmienionego regulaminu.'],
    },
    {
      h: '14. Kontakt',
      contact: true,
    },
  ],
}

export const contact = {
  withEmail: 'Pytania dotyczące tego dokumentu lub Twoich danych: ',
  withoutEmail: 'Swoje dane możesz sam przeglądać, poprawiać i usuwać w aplikacji, w Profilu.',
}

export const cookies = {
  intro: [
    'Ta strona wyjaśnia, co Shtëpia.ime zapisuje w Twojej przeglądarce, gdy korzystasz ze strony. Nie używamy reklamowych, analitycznych ani śledzących plików cookie, więc nie ma z czego rezygnować.',
  ],
  sections: [
    {
      h: '1. Co zapisujemy',
      ul: [
        'Twoją sesję logowania, abyś pozostał zalogowany między wizytami. Nasz dostawca logowania (Supabase) trzyma ją w pamięci przeglądarki, a nie w pliku cookie.',
        'Twoje ustawienia: język, jasny lub ciemny motyw i walutę, w której pokazywane są ceny.',
        'To, co robisz na tym urządzeniu: ostatnio oglądane ogłoszenia, domy wybrane do porównania, wersje robocze ogłoszeń oraz to, czy zamknąłeś komunikat.',
      ],
      p2: ['Wszystko to jest niezbędne, by strona działała tak, jak chcesz, więc nie wymaga zgody. Nic z tego nie jest udostępniane reklamodawcom.'],
    },
    {
      h: '2. Inne usługi',
      p: [
        'Mapy są rysowane z kafelków OpenStreetMap, a zdjęcia pochodzą od naszego dostawcy przechowywania. Ich wczytanie wysyła Twój adres IP do tych serwerów, jak w przypadku każdej strony internetowej; nie ustawiają one dla nas plików cookie.',
      ],
    },
    {
      h: '3. Jak to usunąć',
      p: [
        'Wyloguj się, by zakończyć sesję. Aby usunąć wszystko, wyczyść dane tej strony w ustawieniach przeglądarki. Strona będzie nadal działać; trzeba będzie tylko znów się zalogować i ponownie wybrać ustawienia.',
      ],
    },
    { h: '4. Kontakt', contact: true },
  ],
}

// Poradnik zakupu nie jest tekstem prawnym: na razie pozostaje po angielsku.
export { guide } from './pages-en.js'
