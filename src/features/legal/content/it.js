// Traduzione italiana dei testi legali (owner decision F, 2026-12-03). La
// versione albanese (sq.js) prevale; questa traduzione segue en.js frase per
// frase, con la stessa data. Se un testo cambia, si cambiano tutte le lingue
// insieme. Non è consulenza legale.

export { UPDATED } from './en.js'

export const privacy = {
  intro: [
    'Questa informativa spiega quali dati personali raccoglie Shtëpia.ime quando usi il nostro sito e le nostre app, perché, con chi li condividiamo e quali diritti hai. L’abbiamo scritta in modo che corrisponda a ciò che l’app fa davvero.',
  ],
  sections: [
    {
      h: '1. Cosa raccogliamo',
      ul: [
        'Account: il tuo indirizzo email e la password (conservata dal nostro servizio di accesso solo come hash sicuro) oppure, se accedi con Google, Apple o LinkedIn, il nome, l’email e la foto profilo che ci condividono.',
        'Profilo: nome, ruolo (cliente o agente), nome dell’agenzia, numero di telefono, foto profilo e lingua preferita, nella misura in cui li fornisci.',
        'Annunci che pubblichi: dettagli dell’immobile, prezzo, indirizzo e posizione sulla mappa, foto, link al video e il telefono, l’email o l’opzione WhatsApp che scegli di mostrare.',
        'Attività: preferiti, ricerche salvate, richieste di "casa cercata", richieste di visita, messaggi con altri utenti e richieste inviate agli agenti.',
        'Statistiche degli annunci: quando qualcuno guarda un annuncio o tocca per chiamare, scrivere o contattare via WhatsApp chi lo ha pubblicato, registriamo l’evento sull’annuncio perché chi lo ha pubblicato veda come va.',
        'Posizione: solo se tocchi il pulsante "vicino a me" sulla mappa. Il browser o il telefono condivide la tua posizione per centrare la mappa; non la conserviamo.',
        'Dati conservati sul tuo dispositivo: la sessione di accesso, il tema, la lingua, gli annunci visti di recente, le bozze di annunci e se hai chiuso l’avviso sui cookie. Non usiamo cookie pubblicitari o di tracciamento.',
        'Segnalazioni di errore: quando l’app o il sito si blocca, registriamo cosa è andato storto (messaggio di errore, pagina e versione dell’app). Email, numeri di telefono, ID account e token vengono rimossi prima del salvataggio e nulla collega la segnalazione a te.',
        'Notifiche push (solo app): se consenti le notifiche, l’indirizzo di notifica del dispositivo (push token) viene conservato con il tuo account per inviarti avvisi su messaggi, visite e annunci. Puoi disattivare le notifiche nel Profilo o nelle impostazioni del telefono.',
        'Pagamenti (quando partiranno le funzioni a pagamento): registriamo quale piano o promozione hai acquistato, il suo stato e le date. I dati della carta si inseriscono nella pagina del fornitore di pagamento e non arrivano mai a noi.',
      ],
    },
    {
      h: '2. Come li usiamo',
      ul: [
        'Per far funzionare il servizio: creare il tuo account, pubblicare e mostrare annunci, mettere in contatto acquirenti e inquilini con proprietari e agenti, e recapitare messaggi e richieste di visita.',
        'Per tradurre automaticamente gli annunci nelle lingue dell’app e, se lo chiedi, aiutarti a scrivere un annuncio o capire una ricerca scritta con parole tue.',
        'Per mostrare a chi pubblica le statistiche dei propri annunci.',
        'Per mantenere il servizio sicuro: prevenire frodi, spam e abusi e far rispettare i nostri Termini.',
        'Per adempiere agli obblighi di legge.',
      ],
      p: ['Non vendiamo i tuoi dati personali e non li usiamo per pubblicità di terzi.'],
    },
    {
      h: '3. Basi giuridiche',
      p: [
        'Trattiamo i tuoi dati per eseguire il contratto con te (fornire il servizio), per i nostri legittimi interessi (mantenere il servizio sicuro e migliorarlo), con il tuo consenso quando lo chiediamo (per esempio la tua posizione sulla mappa) e per rispettare la legge.',
      ],
    },
    {
      h: '4. Cosa possono vedere gli altri',
      p: [
        'Gli annunci sono pubblici: chiunque può vedere i dettagli, le foto, la posizione di un annuncio e i contatti che hai scelto di mostrare. I profili degli agenti (nome, agenzia, telefono e foto) sono pubblici. I messaggi sono visibili solo alle persone nella conversazione.',
      ],
    },
    {
      h: '5. Con chi li condividiamo',
      p: ['Usiamo i seguenti fornitori di servizi, che trattano i dati per nostro conto e solo per questi scopi:'],
      ul: [
        'Supabase: database, accesso e archiviazione dei file. I dati sono conservati nell’Unione europea (Francoforte, Germania).',
        'Vercel: hosting del sito.',
        'Anthropic: funzioni di IA. Il testo degli annunci viene inviato per la traduzione automatica e per l’aiuto nella scrittura, e il testo di ricerca che scrivi con parole tue viene inviato per trasformarlo in filtri.',
        'MyMemory (Translated): traduzione di riserva del testo degli annunci quando la traduzione IA non è disponibile.',
        'OpenStreetMap: immagini della mappa e ricerca degli indirizzi quando ne scrivi uno. Queste richieste includono il tuo indirizzo IP e il testo dell’indirizzo.',
        'Google, Apple e LinkedIn: solo se scegli di accedere con loro.',
        'Expo (650 Industries): recapita le notifiche push al telefono. Riceve il push token del dispositivo e il testo della notifica.',
        'Google Maps: sul sito, quando mostra una mappa. Queste richieste includono il tuo indirizzo IP e la zona mostrata.',
        'WhatsApp: solo quando tocchi per contattare chi ha pubblicato un annuncio su WhatsApp; la conversazione avviene poi in WhatsApp secondo la sua informativa.',
        'Un fornitore di pagamento, quando partiranno le funzioni a pagamento, per elaborare i pagamenti.',
      ],
      p2: [
        'Alcuni di questi fornitori si trovano fuori dall’Albania e dall’UE, per esempio negli Stati Uniti. In tal caso i trasferimenti sono protetti dalle garanzie richieste dalla legge, come le clausole contrattuali tipo della Commissione europea. Possiamo inoltre comunicare dati quando la legge lo impone.',
      ],
    },
    {
      h: '6. Per quanto tempo li conserviamo',
      ul: [
        'Account, profilo, annunci, preferiti, ricerche e messaggi: finché esiste il tuo account.',
        'Statistiche degli annunci: fino a 400 giorni.',
        'Segnalazioni di errore: fino a 90 giorni.',
        'Push token: finché non esci da quel dispositivo, disattivi le notifiche o il dispositivo smette di accettarle.',
        'Registrazioni dei pagamenti: per il tempo richiesto dalla normativa fiscale e contabile.',
        'Quando elimini il tuo account, i dati sopra indicati vengono cancellati, salvo quanto dobbiamo conservare per legge. Le copie nei backup dei nostri fornitori scadono secondo il loro normale calendario di backup.',
      ],
    },
    {
      h: '7. Eliminare il tuo account',
      p: [
        'Puoi eliminare il tuo account in qualsiasi momento nell’app da Profilo → Elimina account. Questo elimina in modo permanente il tuo profilo, gli annunci di tua proprietà e le loro foto, i preferiti, le ricerche salvate, le richieste di casa cercata, le richieste di visita e i messaggi.',
      ],
    },
    {
      h: '8. I tuoi diritti',
      p: [
        'Hai il diritto di accedere ai tuoi dati, rettificarli, cancellarli, limitarne o opporti al trattamento, riceverli in un formato portabile e revocare qualsiasi consenso dato. Molto di questo puoi farlo da solo nell’app. Puoi anche presentare reclamo al Commissario per l’informazione e la protezione dei dati dell’Albania (idp.al) o all’autorità di protezione dei dati del tuo paese UE.',
      ],
    },
    {
      h: '9. Minori',
      p: ['Shtëpia.ime è destinata agli adulti. Devi avere almeno 18 anni per creare un account.'],
    },
    {
      h: '10. Sicurezza',
      p: [
        'I dati sono cifrati durante la trasmissione, l’accesso è limitato da regole basate sui ruoli nel database e le password non sono mai conservate in forma leggibile. Nessun sistema è perfettamente sicuro, quindi usa una password robusta e unica.',
      ],
    },
    {
      h: '11. Modifiche a questa informativa',
      p: ['Se modifichiamo questa informativa, aggiorneremo la data in alto e, per le modifiche importanti, te lo diremo nell’app.'],
    },
    {
      h: '12. Contatti',
      contact: true,
    },
  ],
}

export const terms = {
  intro: [
    'Questi termini regolano l’uso del sito e delle app di Shtëpia.ime. Creando un account o usando il servizio, li accetti.',
  ],
  sections: [
    {
      h: '1. Chi siamo',
      p: ['Shtëpia.ime è sviluppata e gestita da Jorgji Dhaskali ("noi").'],
    },
    {
      h: '2. Che cos’è Shtëpia.ime',
      p: [
        'Shtëpia.ime è un marketplace dove proprietari e agenti immobiliari pubblicano immobili in vendita o in affitto, e acquirenti e inquilini li trovano. Non siamo parte di alcuna vendita o locazione, non siamo agenti né intermediari immobiliari e non verifichiamo la proprietà né lo stato giuridico di alcun immobile. Prima di pagare o firmare qualcosa, verifica tu stesso l’immobile e il suo proprietario, per esempio presso l’Agenzia statale del catasto (ASHK).',
      ],
    },
    {
      h: '3. Il tuo account',
      ul: [
        'Devi avere almeno 18 anni e fornire informazioni corrette.',
        'Scegli il ruolo di agente solo se lavori come agente immobiliare o per un’agenzia.',
        'Custodisci la tua password. Sei responsabile di ciò che accade con il tuo account.',
      ],
    },
    {
      h: '4. Annunci',
      p: ['Se pubblichi un annuncio, confermi che:'],
      ul: [
        'sei proprietario dell’immobile o sei autorizzato a pubblicizzarlo;',
        'i dettagli, il prezzo, la posizione e le foto sono corretti e aggiornati, e rimuoverai l’annuncio quando sarà venduto o affittato;',
        'hai i diritti su ogni foto e video che carichi.',
      ],
      p2: [
        'Non è consentito: annunci falsi o duplicati, prezzi ingannevoli, immobili che non sei autorizzato a pubblicizzare, contenuti discriminatori, dati personali di altri e qualsiasi cosa illegale. Possiamo modificare, nascondere o rimuovere annunci e sospendere gli account che violano questi termini.',
      ],
    },
    {
      h: '5. I tuoi contenuti',
      p: [
        'Resti proprietario di ciò che carichi. Ci concedi una licenza non esclusiva e gratuita per ospitarlo, mostrarlo, ridimensionarlo e tradurlo al fine di gestire e promuovere il servizio, finché è su Shtëpia.ime.',
      ],
    },
    {
      h: '6. Traduzioni automatiche e aiuto dell’IA',
      p: [
        'Gli annunci sono tradotti automaticamente e l’IA può aiutarti a scrivere un annuncio o a capire la tua ricerca. Questi testi possono contenere errori. Chi pubblica resta responsabile dell’annuncio; prevale il testo nella lingua originale.',
      ],
    },
    {
      h: '7. Messaggi e contatti',
      p: ['Usa messaggi, chiamate e WhatsApp solo per parlare degli annunci. Niente spam, molestie o pubblicità non richiesta.'],
    },
    {
      h: '8. Funzioni a pagamento',
      ul: [
        'Pubblicare un annuncio è gratuito.',
        'Offriamo promozioni a pagamento degli annunci e piani mensili per le agenzie. Prezzi, contenuto e durata (1, 3, 6 o 12 mesi) sono mostrati prima del pagamento.',
        'Una promozione dura per il periodo acquistato e poi termina; non si rinnova.',
        'Un piano agenzia si rinnova automaticamente alla fine di ogni periodo finché non lo disdici. Puoi disdire in qualsiasi momento; il piano resta attivo fino alla fine del periodo già pagato.',
        'Gli acquisti si fanno sul nostro sito tramite il nostro fornitore di pagamento. I rimborsi seguono la legge applicabile.',
      ],
    },
    {
      h: '9. Cosa non puoi fare',
      p: [
        'Non copiare annunci o dati da Shtëpia.ime in massa (scraping), non tentare di aggirarne la sicurezza, interferire con il servizio, spacciarti per qualcun altro o usarlo per scopi illeciti.',
      ],
    },
    {
      h: '10. Responsabilità',
      p: [
        'Gli annunci sono pubblicati dagli utenti e non garantiamo che siano corretti, disponibili o leciti. Il servizio è fornito "così com’è". Nei limiti consentiti dalla legge, non siamo responsabili per perdite derivanti dagli annunci, dai rapporti tra utenti o dall’indisponibilità del servizio. Nulla in questi termini limita i diritti che hai come consumatore per legge.',
      ],
    },
    {
      h: '11. Fine dell’uso',
      p: ['Puoi smettere di usare Shtëpia.ime ed eliminare il tuo account in qualsiasi momento. Possiamo sospendere o chiudere gli account che violano questi termini.'],
    },
    {
      h: '12. Legge e controversie',
      p: ['Questi termini sono regolati dalla legge della Repubblica d’Albania. Le controversie spettano ai tribunali competenti di Tirana, fatta salva ogni tutela del consumatore a te applicabile.'],
    },
    {
      h: '13. Modifiche',
      p: ['Se modifichiamo questi termini, aggiorneremo la data in alto e, per le modifiche importanti, te lo diremo nell’app. Continuare a usare il servizio significa accettare i termini aggiornati.'],
    },
    {
      h: '14. Contatti',
      contact: true,
    },
  ],
}

export const contact = {
  withEmail: 'Domande su questo documento o sui tuoi dati: ',
  withoutEmail: 'Puoi vedere, correggere ed eliminare i tuoi dati da solo nell’app, nel Profilo.',
}

export const cookies = {
  intro: [
    'Questa pagina spiega cosa memorizza Shtëpia.ime nel tuo browser quando usi il sito. Non usiamo cookie pubblicitari, di analisi o di tracciamento, quindi non c’è nulla da rifiutare.',
  ],
  sections: [
    {
      h: '1. Cosa memorizziamo',
      ul: [
        'La tua sessione di accesso, così resti connesso tra una visita e l’altra. Il nostro servizio di accesso (Supabase) la tiene nella memoria del browser, non in un cookie.',
        'Le tue impostazioni: lingua, tema chiaro o scuro e la valuta in cui sono mostrati i prezzi.',
        'Ciò che fai su questo dispositivo: annunci visti di recente, case scelte per il confronto, bozze di annunci e se hai chiuso un avviso.',
      ],
      p2: ['Tutto questo è strettamente necessario perché il sito funzioni come hai chiesto, quindi non richiede consenso. Nulla viene condiviso con inserzionisti.'],
    },
    {
      h: '2. Altri servizi',
      p: [
        'Le mappe sono disegnate con le tessere di OpenStreetMap e le foto arrivano dal nostro fornitore di archiviazione. Caricarle invia il tuo indirizzo IP a quei server, come per qualsiasi pagina web; non impostano cookie per noi.',
      ],
    },
    {
      h: '3. Come rimuoverlo',
      p: [
        'Esci per chiudere la sessione. Per rimuovere tutto, cancella i dati di questo sito nelle impostazioni del browser. Il sito continua a funzionare; dovrai solo accedere di nuovo e scegliere di nuovo le impostazioni.',
      ],
    },
    { h: '4. Contatti', contact: true },
  ],
}

// La guida all’acquisto non è un testo legale: per ora resta in inglese.
export { guide } from './pages-en.js'
