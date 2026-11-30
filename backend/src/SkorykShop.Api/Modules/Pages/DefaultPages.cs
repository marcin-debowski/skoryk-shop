namespace SkorykShop.Api.Modules.Pages;

/// <summary>
/// Strony tworzone przy pierwszym starcie, gdy jeszcze ich nie ma w bazie.
/// Treści w nawiasach kwadratowych trzeba uzupełnić (TODO: treści prawne z prawnikiem).
/// Istniejących stron nie nadpisujemy.
/// </summary>
public static class DefaultPages
{
    public static readonly IReadOnlyList<(string Slug, string Title, string Content)> All =
    [
        ("regulamin", "Regulamin", """
            ## Postanowienia ogólne

            [Treść]

            ## Składanie zamówień

            [Treść]

            ## Płatności

            Płatności obsługuje ZEN. [Treść]

            ## Dostawa

            Dostawa wyłącznie przez Pocztę Polską. [Treść]

            ## Reklamacje i zwroty

            [Treść]
            """),
        ("polityka-prywatnosci", "Polityka prywatności", """
            ## Administrator danych

            [Treść]

            ## Cele i podstawy przetwarzania

            [Treść]

            ## Odbiorcy danych

            ZEN (płatności), Poczta Polska (dostawa). [Treść]

            ## Pliki cookies

            [Treść]
            """),
        ("dostawa-i-platnosci", "Dostawa i płatności", """
            ## Metody dostawy

            Kurier Poczty Polskiej, odbiór w punkcie, paczka pocztowa. Koszty: [CENA] zł.

            ## Czas wysyłki

            Zamówienia wysyłamy w ciągu [CZAS WYSYŁKI].

            ## Płatności

            Płatność online przez ZEN. Po złożeniu zamówienia przejdziesz do płatności w ZEN.
            """),
        ("zwroty-i-reklamacje", "Zwroty i reklamacje", """
            ## Prawo odstąpienia od umowy

            Masz 14 dni od otrzymania przesyłki na odstąpienie od umowy bez podania przyczyny. [Treść, wzór formularza]

            ## Jak zwrócić produkt

            [Treść]

            ## Zwrot pieniędzy

            Zwrot środków realizujemy przez ZEN w ciągu [TERMIN]. [Treść]

            ## Reklamacje

            [Treść]
            """),
        ("kontakt", "Kontakt", """
            ## Napisz do nas

            Odpowiadamy w dni robocze w ciągu [CZAS ODPOWIEDZI].

            - **E-mail:** [ADRES E-MAIL]
            - **Telefon:** [TELEFON]
            - **Dane firmy:** [NAZWA FIRMY, ADRES, NIP, REGON]
            """),
    ];
}
