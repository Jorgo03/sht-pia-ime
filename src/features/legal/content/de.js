// Deutsche Übersetzung der Rechtstexte (owner decision F, 2026-12-03). Die
// albanische Fassung (sq.js) ist maßgeblich; diese Übersetzung folgt en.js
// Satz für Satz, mit demselben Stand. Ändert sich ein Text, alle Sprachen
// gemeinsam ändern. Keine Rechtsberatung.

export { UPDATED } from './en.js'

export const privacy = {
  intro: [
    'Diese Erklärung beschreibt, welche personenbezogenen Daten Shtëpia.ime erhebt, wenn Sie unsere Website und unsere Apps nutzen, warum, an wen sie weitergegeben werden und welche Rechte Sie haben. Wir haben sie so geschrieben, dass sie dem entspricht, was die App tatsächlich tut.',
  ],
  sections: [
    {
      h: '1. Was wir erheben',
      ul: [
        'Konto: Ihre E-Mail-Adresse und Ihr Passwort (bei unserem Anmeldedienst nur als sicherer Hash gespeichert) oder, wenn Sie sich mit Google, Apple oder LinkedIn anmelden, den Namen, die E-Mail-Adresse und das Profilbild, die diese mit uns teilen.',
        'Profil: Ihr Name, Ihre Rolle (Kunde oder Makler), der Name der Agentur, Telefonnummer, Profilfoto und bevorzugte Sprache, soweit Sie sie angeben.',
        'Von Ihnen veröffentlichte Anzeigen: Angaben zur Immobilie, Preis, Adresse und Kartenposition, Fotos, Videolink sowie die Kontakt-Telefonnummer, E-Mail oder WhatsApp-Option, die Sie anzeigen möchten.',
        'Aktivität: Favoriten, gespeicherte Suchen, Gesuche („gesuchtes Zuhause“), Besichtigungsanfragen, Nachrichten mit anderen Nutzern und Anfragen an Makler.',
        'Anzeigenstatistik: Wenn jemand eine Anzeige ansieht oder tippt, um den Anbieter anzurufen, ihm zu schreiben oder per WhatsApp zu kontaktieren, speichern wir dieses Ereignis bei der Anzeige, damit der Anbieter sieht, wie sie läuft.',
        'Standort: nur wenn Sie auf der Karte „in meiner Nähe“ antippen. Ihr Browser oder Telefon teilt Ihre Position, um die Karte zu zentrieren; wir speichern sie nicht.',
        'Auf Ihrem Gerät gespeicherte Daten: Ihre Anmeldesitzung, Design, Sprache, zuletzt angesehene Anzeigen, Anzeigenentwürfe und ob Sie den Cookie-Hinweis geschlossen haben. Wir verwenden keine Werbe- oder Tracking-Cookies.',
        'Fehlerberichte: Wenn die App oder die Website abstürzt, speichern wir, was schiefging (Fehlermeldung, Seite und App-Version). E-Mails, Telefonnummern, Konto-IDs und Tokens werden vor dem Speichern entfernt, und nichts verbindet den Bericht mit Ihnen.',
        'Push-Benachrichtigungen (nur Apps): Wenn Sie Benachrichtigungen erlauben, wird die Benachrichtigungsadresse Ihres Geräts (Push-Token) mit Ihrem Konto gespeichert, damit wir Ihnen Nachrichten-, Besichtigungs- und Anzeigenhinweise senden können. Sie können Benachrichtigungen im Profil oder in den Einstellungen Ihres Telefons ausschalten.',
        'Zahlungen (sobald kostenpflichtige Funktionen starten): Wir speichern, welchen Tarif oder welche Hervorhebung Sie gekauft haben, deren Status und Daten. Kartendaten werden auf der Seite des Zahlungsanbieters eingegeben und erreichen uns nie.',
      ],
    },
    {
      h: '2. Wofür wir sie verwenden',
      ul: [
        'Um den Dienst zu betreiben: Ihr Konto anlegen, Anzeigen veröffentlichen und zeigen, Käufer und Mieter mit Eigentümern und Maklern verbinden sowie Nachrichten und Besichtigungsanfragen zustellen.',
        'Um Anzeigen automatisch in die Sprachen der App zu übersetzen und, wenn Sie es wünschen, beim Schreiben einer Anzeige zu helfen oder eine in eigenen Worten getippte Suche zu verstehen.',
        'Um Anbietern Statistiken zu ihren eigenen Anzeigen zu zeigen.',
        'Um den Dienst sicher zu halten: Betrug, Spam und Missbrauch verhindern und unsere Nutzungsbedingungen durchsetzen.',
        'Um gesetzliche Pflichten zu erfüllen.',
      ],
      p: ['Wir verkaufen Ihre personenbezogenen Daten nicht und nutzen sie nicht für Werbung Dritter.'],
    },
    {
      h: '3. Rechtsgrundlagen',
      p: [
        'Wir verarbeiten Ihre Daten zur Erfüllung unseres Vertrags mit Ihnen (Bereitstellung des Dienstes), aufgrund unserer berechtigten Interessen (Sicherheit und Verbesserung des Dienstes), mit Ihrer Einwilligung, wo wir danach fragen (zum Beispiel Ihr Standort auf der Karte), und zur Erfüllung gesetzlicher Pflichten.',
      ],
    },
    {
      h: '4. Was andere sehen können',
      p: [
        'Anzeigen sind öffentlich: Jeder kann die Angaben, Fotos und den Ort einer Anzeige sowie die Kontaktdaten sehen, die Sie dort anzeigen möchten. Maklerprofile (Name, Agentur, Telefon und Foto) sind öffentlich. Nachrichten sehen nur die Personen im Gespräch.',
      ],
    },
    {
      h: '5. An wen wir sie weitergeben',
      p: ['Wir nutzen die folgenden Dienstleister, die Daten in unserem Auftrag und nur für diese Zwecke verarbeiten:'],
      ul: [
        'Supabase: Datenbank, Anmeldung und Dateispeicher. Die Daten werden in der Europäischen Union gespeichert (Frankfurt, Deutschland).',
        'Vercel: Hosting der Website.',
        'Anthropic: KI-Funktionen. Anzeigentexte werden zur automatischen Übersetzung und zur Hilfe beim Schreiben von Anzeigen dorthin gesendet, und Suchtext, den Sie in eigenen Worten tippen, wird dorthin gesendet, um ihn in Filter umzuwandeln.',
        'MyMemory (Translated): Ersatzübersetzung von Anzeigentexten, wenn die KI-Übersetzung nicht verfügbar ist.',
        'OpenStreetMap: Kartenbilder und Adresssuche, wenn Sie eine Adresse eingeben. Diese Anfragen enthalten Ihre IP-Adresse und den Adresstext.',
        'Google, Apple und LinkedIn: nur wenn Sie sich damit anmelden.',
        'Expo (650 Industries): stellt Push-Benachrichtigungen auf Ihr Telefon zu. Es erhält den Push-Token Ihres Geräts und den Benachrichtigungstext.',
        'Google Maps: auf der Website, wenn eine Karte angezeigt wird. Diese Anfragen enthalten Ihre IP-Adresse und den gezeigten Bereich.',
        'WhatsApp: nur wenn Sie antippen, um einen Anbieter über WhatsApp zu kontaktieren; das Gespräch findet dann in WhatsApp nach dessen eigener Richtlinie statt.',
        'Ein Zahlungsanbieter, sobald kostenpflichtige Funktionen starten, zur Abwicklung von Zahlungen.',
      ],
      p2: [
        'Einige dieser Anbieter befinden sich außerhalb Albaniens und der EU, zum Beispiel in den Vereinigten Staaten. In diesem Fall sind Übermittlungen durch die gesetzlich vorgeschriebenen Garantien geschützt, etwa die Standardvertragsklauseln der Europäischen Kommission. Wir können Daten auch offenlegen, wenn das Gesetz es verlangt.',
      ],
    },
    {
      h: '6. Wie lange wir sie aufbewahren',
      ul: [
        'Konto, Profil, Anzeigen, Favoriten, Suchen und Nachrichten: solange Ihr Konto besteht.',
        'Anzeigenstatistik: bis zu 400 Tage.',
        'Fehlerberichte: bis zu 90 Tage.',
        'Push-Tokens: bis Sie sich auf diesem Gerät abmelden, Benachrichtigungen ausschalten oder das Gerät sie nicht mehr annimmt.',
        'Zahlungsunterlagen: solange es das Steuer- und Buchhaltungsrecht verlangt.',
        'Wenn Sie Ihr Konto löschen, werden die oben genannten Daten gelöscht, außer was wir gesetzlich aufbewahren müssen. Kopien in den Sicherungen unserer Anbieter laufen nach deren normalem Sicherungsplan ab.',
      ],
    },
    {
      h: '7. Ihr Konto löschen',
      p: [
        'Sie können Ihr Konto jederzeit in der App unter Profil → Konto löschen löschen. Dadurch werden Ihr Profil, die Anzeigen, die Ihnen gehören, und deren Fotos, Ihre Favoriten, gespeicherten Suchen, Gesuche, Besichtigungsanfragen und Nachrichten dauerhaft gelöscht.',
      ],
    },
    {
      h: '8. Ihre Rechte',
      p: [
        'Sie haben das Recht, auf Ihre Daten zuzugreifen, sie zu berichtigen, zu löschen, ihre Verarbeitung einzuschränken oder ihr zu widersprechen, sie in einem übertragbaren Format zu erhalten und jede erteilte Einwilligung zu widerrufen. Vieles davon können Sie selbst in der App erledigen. Sie können sich auch beim Kommissar für Information und Datenschutz Albaniens (idp.al) oder bei der Datenschutzbehörde Ihres EU-Landes beschweren.',
      ],
    },
    {
      h: '9. Kinder',
      p: ['Shtëpia.ime richtet sich an Erwachsene. Sie müssen mindestens 18 Jahre alt sein, um ein Konto anzulegen.'],
    },
    {
      h: '10. Sicherheit',
      p: [
        'Daten werden bei der Übertragung verschlüsselt, der Zugriff ist durch rollenbasierte Regeln in der Datenbank beschränkt, und Passwörter werden nie in lesbarer Form gespeichert. Kein System ist vollkommen sicher, verwenden Sie daher bitte ein starkes, einmaliges Passwort.',
      ],
    },
    {
      h: '11. Änderungen dieser Erklärung',
      p: ['Wenn wir diese Erklärung ändern, aktualisieren wir das Datum oben und informieren Sie bei wesentlichen Änderungen in der App.'],
    },
    {
      h: '12. Kontakt',
      contact: true,
    },
  ],
}

export const terms = {
  intro: [
    'Diese Bedingungen regeln Ihre Nutzung der Website und der Apps von Shtëpia.ime. Indem Sie ein Konto anlegen oder den Dienst nutzen, stimmen Sie ihnen zu.',
  ],
  sections: [
    {
      h: '1. Wer wir sind',
      p: ['Shtëpia.ime wird von Jorgji Dhaskali entwickelt und betrieben („wir“, „uns“).'],
    },
    {
      h: '2. Was Shtëpia.ime ist',
      p: [
        'Shtëpia.ime ist ein Marktplatz, auf dem Eigentümer und Immobilienmakler Immobilien zum Kauf oder zur Miete veröffentlichen und Käufer und Mieter sie finden. Wir sind nicht Partei eines Kaufs oder einer Vermietung, wir sind kein Immobilienmakler oder Vermittler, und wir prüfen weder das Eigentum noch den rechtlichen Status einer Immobilie. Bevor Sie etwas zahlen oder unterschreiben, prüfen Sie die Immobilie und ihren Eigentümer selbst, zum Beispiel bei der staatlichen Katasterbehörde (ASHK).',
      ],
    },
    {
      h: '3. Ihr Konto',
      ul: [
        'Sie müssen mindestens 18 Jahre alt sein und korrekte Angaben machen.',
        'Wählen Sie die Maklerrolle nur, wenn Sie als Immobilienmakler oder für eine Agentur arbeiten.',
        'Bewahren Sie Ihr Passwort sicher auf. Sie sind verantwortlich für alles, was unter Ihrem Konto geschieht.',
      ],
    },
    {
      h: '4. Anzeigen',
      p: ['Wenn Sie eine Anzeige veröffentlichen, bestätigen Sie, dass:'],
      ul: [
        'Ihnen die Immobilie gehört oder Sie berechtigt sind, sie zu bewerben;',
        'die Angaben, der Preis, der Ort und die Fotos richtig und aktuell sind, und Sie die Anzeige entfernen, sobald die Immobilie verkauft oder vermietet ist;',
        'Sie die Rechte an jedem hochgeladenen Foto und Video besitzen.',
      ],
      p2: [
        'Nicht erlaubt: gefälschte oder doppelte Anzeigen, irreführende Preise, Immobilien, die Sie nicht bewerben dürfen, diskriminierende Inhalte, personenbezogene Daten anderer und alles Rechtswidrige. Wir können Anzeigen bearbeiten, ausblenden oder entfernen und Konten sperren, die gegen diese Bedingungen verstoßen.',
      ],
    },
    {
      h: '5. Ihre Inhalte',
      p: [
        'Sie bleiben Eigentümer dessen, was Sie hochladen. Sie gewähren uns eine nicht ausschließliche, unentgeltliche Lizenz, es zu speichern, anzuzeigen, in der Größe anzupassen und zu übersetzen, um den Dienst zu betreiben und zu bewerben, solange es auf Shtëpia.ime ist.',
      ],
    },
    {
      h: '6. Automatische Übersetzungen und KI-Hilfe',
      p: [
        'Anzeigen werden automatisch übersetzt, und KI kann Ihnen beim Schreiben einer Anzeige oder beim Verstehen Ihrer Suche helfen. Diese Texte können Fehler enthalten. Der Anbieter bleibt für die Anzeige verantwortlich; der Text in der Originalsprache hat Vorrang.',
      ],
    },
    {
      h: '7. Nachrichten und Kontakt',
      p: ['Nutzen Sie Nachrichten, Anrufe und WhatsApp nur, um über Anzeigen zu sprechen. Kein Spam, keine Belästigung und keine unerwünschte Werbung.'],
    },
    {
      h: '8. Kostenpflichtige Funktionen',
      ul: [
        'Das Veröffentlichen einer Anzeige ist kostenlos.',
        'Wir bieten kostenpflichtige Hervorhebungen für Anzeigen und monatliche Tarife für Agenturen an. Preise, Leistungen und Laufzeit (1, 3, 6 oder 12 Monate) werden vor der Zahlung angezeigt.',
        'Eine Hervorhebung läuft für den gekauften Zeitraum und endet dann; sie verlängert sich nicht.',
        'Ein Agenturtarif verlängert sich am Ende jedes Zeitraums automatisch, bis Sie kündigen. Sie können jederzeit kündigen; der Tarif bleibt bis zum Ende des bereits bezahlten Zeitraums aktiv.',
        'Käufe erfolgen auf unserer Website über unseren Zahlungsanbieter. Erstattungen richten sich nach geltendem Recht.',
      ],
    },
    {
      h: '9. Was Sie nicht tun dürfen',
      p: [
        'Kopieren Sie keine Anzeigen oder Daten von Shtëpia.ime in großem Umfang (Scraping), versuchen Sie nicht, die Sicherheit zu umgehen, den Dienst zu stören, sich als jemand anderes auszugeben oder ihn für rechtswidrige Zwecke zu nutzen.',
      ],
    },
    {
      h: '10. Haftung',
      p: [
        'Anzeigen werden von Nutzern veröffentlicht, und wir garantieren nicht, dass sie richtig, verfügbar oder rechtmäßig sind. Der Dienst wird „wie besehen“ bereitgestellt. Soweit gesetzlich zulässig, haften wir nicht für Schäden aus Anzeigen, aus Geschäften zwischen Nutzern oder aus der Nichtverfügbarkeit des Dienstes. Nichts in diesen Bedingungen schränkt Ihre gesetzlichen Rechte als Verbraucher ein.',
      ],
    },
    {
      h: '11. Beendigung der Nutzung',
      p: ['Sie können Shtëpia.ime jederzeit nicht mehr nutzen und Ihr Konto löschen. Wir können Konten sperren oder schließen, die gegen diese Bedingungen verstoßen.'],
    },
    {
      h: '12. Recht und Streitigkeiten',
      p: ['Diese Bedingungen unterliegen dem Recht der Republik Albanien. Für Streitigkeiten sind die zuständigen Gerichte in Tirana zuständig, unbeschadet des für Sie geltenden Verbraucherschutzes.'],
    },
    {
      h: '13. Änderungen',
      p: ['Wenn wir diese Bedingungen ändern, aktualisieren wir das Datum oben und informieren Sie bei wesentlichen Änderungen in der App. Wenn Sie den Dienst weiter nutzen, akzeptieren Sie die geänderten Bedingungen.'],
    },
    {
      h: '14. Kontakt',
      contact: true,
    },
  ],
}

export const contact = {
  withEmail: 'Fragen zu diesem Dokument oder zu Ihren Daten: ',
  withoutEmail: 'Sie können Ihre Daten in der App unter Profil selbst einsehen, berichtigen und löschen.',
}

export const cookies = {
  intro: [
    'Diese Seite erklärt, was Shtëpia.ime in Ihrem Browser speichert, wenn Sie die Website nutzen. Wir verwenden keine Werbe-, Analyse- oder Tracking-Cookies, daher gibt es nichts abzulehnen.',
  ],
  sections: [
    {
      h: '1. Was wir speichern',
      ul: [
        'Ihre Anmeldesitzung, damit Sie zwischen Besuchen angemeldet bleiben. Unser Anmeldedienst (Supabase) speichert sie im Speicher Ihres Browsers, nicht in einem Cookie.',
        'Ihre Einstellungen: Sprache, helles oder dunkles Design und die Währung, in der Preise angezeigt werden.',
        'Was Sie auf diesem Gerät tun: zuletzt angesehene Anzeigen, zum Vergleich gewählte Immobilien, Anzeigenentwürfe und ob Sie einen Hinweis geschlossen haben.',
      ],
      p2: ['All dies ist unbedingt erforderlich, damit die Website wie von Ihnen gewünscht funktioniert, und braucht daher keine Einwilligung. Nichts davon wird an Werbetreibende weitergegeben.'],
    },
    {
      h: '2. Andere Dienste',
      p: [
        'Karten werden aus OpenStreetMap-Kacheln gezeichnet, und Fotos kommen von unserem Speicheranbieter. Beim Laden wird Ihre IP-Adresse an diese Server gesendet, wie bei jeder Webseite; sie setzen für uns keine Cookies.',
      ],
    },
    {
      h: '3. Wie Sie es entfernen',
      p: [
        'Melden Sie sich ab, um Ihre Sitzung zu beenden. Um alles zu entfernen, löschen Sie die Daten dieser Website in den Einstellungen Ihres Browsers. Die Website funktioniert weiter; Sie müssen sich nur neu anmelden und Ihre Einstellungen neu wählen.',
      ],
    },
    { h: '4. Kontakt', contact: true },
  ],
}

// Der Kaufratgeber ist kein Rechtstext: er bleibt vorerst Englisch.
export { guide } from './pages-en.js'
