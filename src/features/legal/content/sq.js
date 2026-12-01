// Tekstet ligjore në shqip: versioni që mbizotëron. Përmbajtja përputhet me
// en.js pikë për pikë; kur ndryshon njëri, ndrysho edhe tjetrin.
// Nuk është këshillë ligjore; kërkoni rishikimin e një juristi.

export { UPDATED } from './en.js'

export const privacy = {
  intro: [
    'Kjo politikë shpjegon cilat të dhëna personale mbledh Shtëpia.ime kur përdorni faqen tonë të internetit dhe aplikacionet mobile, pse i mbledhim, me kë i ndajmë dhe cilat të drejta keni. E kemi shkruar që të përputhet me atë që aplikacioni bën realisht.',
  ],
  sections: [
    {
      h: '1. Çfarë mbledhim',
      ul: [
        'Llogaria: adresa juaj e email-it dhe fjalëkalimi (i ruajtur nga ofruesi ynë i hyrjes vetëm në formë të koduar e të sigurt), ose, nëse hyni me Google, Apple ose LinkedIn, emri, email-i dhe fotoja e profilit që ata ndajnë me ne.',
        'Profili: emri, roli (klient ose agjent), emri i agjencisë, numri i telefonit, fotoja e profilit dhe gjuha e preferuar, për aq sa i jepni.',
        'Shpalljet që publikoni: të dhënat e pronës, çmimi, adresa dhe vendndodhja në hartë, fotot, linku i videos, si dhe telefoni, email-i ose WhatsApp-i që zgjidhni të shfaqen.',
        'Aktiviteti: të preferuarat, kërkimet e ruajtura, kërkesat "kërkoj shtëpi", kërkesat për vizitë, mesazhet me përdoruesit e tjerë dhe pyetjet e dërguara agjentëve.',
        'Statistikat e shpalljeve: kur dikush shikon një shpallje ose prek për të telefonuar, për t\'i shkruar ose për t\'i dërguar WhatsApp shpallësit, e regjistrojmë këtë ngjarje te shpallja, që shpallësi të shohë si po ecën.',
        'Vendndodhja: vetëm nëse prekni butonin "pranë meje" në hartë. Shfletuesi ose telefoni ndan pozicionin tuaj për të qendërzuar hartën; ne nuk e ruajmë.',
        'Të dhëna që mbeten në pajisjen tuaj: seanca e hyrjes, tema, gjuha, shpalljet e para së fundmi, draftet e shpalljeve dhe nëse e keni mbyllur njoftimin për cookies. Nuk përdorim cookies për reklama ose gjurmim.',
        'Raportet e gabimeve: kur aplikacioni ose faqja e internetit ndeshet me një gabim, regjistrojmë çfarë shkoi keq (mesazhin e gabimit, faqen dhe versionin e aplikacionit). Email-et, numrat e telefonit, identifikuesit e llogarive dhe kodet e hyrjes hiqen para se të ruhet, dhe asgjë nuk e lidh raportin me ju.',
        'Njoftimet push (vetëm në aplikacionet e telefonit): nëse i lejoni njoftimet, adresa e njoftimeve e pajisjes suaj (push token) ruhet me llogarinë tuaj që t\'ju dërgojmë njoftime për mesazhe, vizita dhe shpallje. Mund t\'i çaktivizoni njoftimet te Profili ose te cilësimet e telefonit.',
        'Pagesat (kur të hapen shërbimet me pagesë): regjistrojmë cilin plan ose promovim keni blerë, gjendjen dhe datat e tij. Të dhënat e kartës futen në faqen e ofruesit të pagesave dhe nuk vijnë kurrë te ne.',
      ],
    },
    {
      h: '2. Si i përdorim',
      ul: [
        'Për të ofruar shërbimin: krijimin e llogarisë, publikimin dhe shfaqjen e shpalljeve, lidhjen e blerësve dhe qiramarrësve me pronarët dhe agjentët, dhe dërgimin e mesazheve e kërkesave për vizitë.',
        'Për të përkthyer automatikisht shpalljet në gjuhët e aplikacionit dhe, kur e kërkoni ju, për t\'ju ndihmuar të shkruani një shpallje ose për të kuptuar një kërkim të shkruar me fjalë të thjeshta.',
        'Për t\'u treguar shpallësve statistikat e shpalljeve të tyre.',
        'Për ta mbajtur shërbimin të sigurt: parandalimin e mashtrimit, spam-it dhe abuzimit, dhe zbatimin e Kushteve tona.',
        'Për të përmbushur detyrimet ligjore.',
      ],
      p: ['Ne nuk i shesim të dhënat tuaja personale dhe nuk i përdorim për reklama të palëve të treta.'],
    },
    {
      h: '3. Bazat ligjore',
      p: [
        'I përpunojmë të dhënat tuaja për të zbatuar kontratën me ju (ofrimin e shërbimit), për interesat tona të ligjshme (sigurinë dhe përmirësimin e shërbimit), me pëlqimin tuaj kur jua kërkojmë (për shembull vendndodhjen në hartë), dhe për të respektuar ligjin.',
      ],
    },
    {
      h: '4. Çfarë shohin të tjerët',
      p: [
        'Shpalljet janë publike: kushdo mund të shohë të dhënat, fotot, vendndodhjen dhe kontaktet që keni zgjedhur të shfaqen në to. Profilet e agjentëve (emri, agjencia, telefoni dhe fotoja) janë publike. Mesazhet i shohin vetëm personat që marrin pjesë në bisedë.',
      ],
    },
    {
      h: '5. Me kë i ndajmë',
      p: ['Përdorim ofruesit e mëposhtëm të shërbimeve, që i përpunojnë të dhënat në emrin tonë dhe vetëm për këto qëllime:'],
      ul: [
        'Supabase: baza e të dhënave, hyrja në llogari dhe ruajtja e skedarëve. Të dhënat ruhen në Bashkimin Evropian (Frankfurt, Gjermani).',
        'Vercel: pritja (hosting) e faqes së internetit.',
        'Anthropic: funksionet me inteligjencë artificiale. Teksti i shpalljeve i dërgohet për përkthim automatik dhe për ndihmë në shkrimin e shpalljes, dhe teksti i kërkimit që shkruani me fjalë të thjeshta i dërgohet për ta kthyer në filtra.',
        'MyMemory (Translated): përkthim rezervë i tekstit të shpalljeve kur përkthimi me AI nuk është i disponueshëm.',
        'OpenStreetMap: imazhet e hartës dhe kërkimi i adresave kur shkruani një adresë. Këto kërkesa përfshijnë adresën tuaj IP dhe tekstin e adresës.',
        'Google, Apple dhe LinkedIn: vetëm nëse zgjidhni të hyni me ta.',
        'Expo (650 Industries): dërgon njoftimet push në telefonin tuaj. Merr adresën e njoftimeve të pajisjes (push token) dhe tekstin e njoftimit.',
        'Google Maps: në faqen e internetit, kur shfaq një hartë. Këto kërkesa përfshijnë adresën tuaj IP dhe zonën e shfaqur.',
        'WhatsApp: vetëm kur prekni për të kontaktuar një shpallës në WhatsApp; biseda zhvillohet më pas në WhatsApp, sipas politikës së tij.',
        'Një ofrues pagesash, kur të hapen shërbimet me pagesë, për të përpunuar pagesat.',
      ],
      p2: [
        'Disa nga këta ofrues ndodhen jashtë Shqipërisë dhe BE-së, për shembull në Shtetet e Bashkuara. Në këto raste, transferimet mbrohen me garancitë që kërkon ligji, si klauzolat standarde kontraktuale të Komisionit Evropian. Mund t\'i zbulojmë të dhënat edhe kur e kërkon ligji.',
      ],
    },
    {
      h: '6. Sa kohë i ruajmë',
      ul: [
        'Llogaria, profili, shpalljet, të preferuarat, kërkimet dhe mesazhet: për aq kohë sa ekziston llogaria juaj.',
        'Statistikat e shpalljeve: deri në 400 ditë.',
        'Raportet e gabimeve: deri në 90 ditë.',
        'Adresat e njoftimeve push: derisa të dilni nga llogaria në atë pajisje, të çaktivizoni njoftimet ose pajisja të mos i pranojë më.',
        'Të dhënat e pagesave: për aq kohë sa e kërkon legjislacioni tatimor dhe kontabël.',
        'Kur fshini llogarinë, të dhënat e mësipërme fshihen, përveç atyre që duhet t\'i ruajmë me ligj. Kopjet në rezervat (backup) e ofruesve skadojnë sipas afatit të tyre të zakonshëm.',
      ],
    },
    {
      h: '7. Fshirja e llogarisë',
      p: [
        'Mund ta fshini llogarinë në çdo kohë në aplikacion, te Profili → Fshi llogarinë. Kjo fshin përgjithmonë profilin tuaj, shpalljet që zotëroni dhe fotot e tyre, të preferuarat, kërkimet e ruajtura, kërkesat "kërkoj shtëpi", kërkesat për vizitë dhe mesazhet.',
      ],
    },
    {
      h: '8. Të drejtat tuaja',
      p: [
        'Keni të drejtë të aksesoni të dhënat tuaja, t\'i korrigjoni, t\'i fshini, të kufizoni ose të kundërshtoni përpunimin e tyre, t\'i merrni në një format të transferueshëm dhe të tërhiqni çdo pëlqim që keni dhënë. Shumë prej tyre mund t\'i bëni vetë në aplikacion. Mund të ankoheni edhe te Komisioneri për të Drejtën e Informimit dhe Mbrojtjen e të Dhënave Personale (idp.al), ose tek autoriteti i mbrojtjes së të dhënave i vendit tuaj në BE.',
      ],
    },
    {
      h: '9. Fëmijët',
      p: ['Shtëpia.ime është menduar për të rriturit. Duhet të jeni të paktën 18 vjeç për të krijuar llogari.'],
    },
    {
      h: '10. Siguria',
      p: [
        'Të dhënat kodohen gjatë transmetimit, aksesi në to kufizohet me rregulla sipas rolit në bazën e të dhënave, dhe fjalëkalimet nuk ruhen kurrë në formë të lexueshme. Asnjë sistem nuk është plotësisht i sigurt, prandaj përdorni një fjalëkalim të fortë dhe unik.',
      ],
    },
    {
      h: '11. Ndryshimet e kësaj politike',
      p: ['Nëse e ndryshojmë këtë politikë, do të përditësojmë datën në krye dhe, për ndryshimet e rëndësishme, do t\'jua njoftojmë në aplikacion.'],
    },
    {
      h: '12. Kontakti',
      contact: true,
    },
  ],
}

export const terms = {
  intro: [
    'Këto kushte rregullojnë përdorimin e faqes së internetit dhe të aplikacioneve mobile të Shtëpia.ime. Duke krijuar llogari ose duke përdorur shërbimin, i pranoni ato.',
  ],
  sections: [
    {
      h: '1. Kush jemi',
      p: ['Shtëpia.ime është krijuar dhe operohet nga Jorgji Dhaskali ("ne").'],
    },
    {
      h: '2. Çfarë është Shtëpia.ime',
      p: [
        'Shtëpia.ime është një treg ku pronarët dhe agjentët imobiliarë publikojnë prona për shitje ose me qira, dhe ku blerësit e qiramarrësit i gjejnë. Ne nuk jemi palë në asnjë shitje ose qiradhënie, nuk jemi agjent ose ndërmjetës imobiliar dhe nuk verifikojmë pronësinë ose statusin ligjor të asnjë prone. Para se të paguani ose të nënshkruani diçka, verifikojeni vetë pronën dhe pronarin, për shembull pranë Agjencisë Shtetërore të Kadastrës (ASHK).',
      ],
    },
    {
      h: '3. Llogaria juaj',
      ul: [
        'Duhet të jeni të paktën 18 vjeç dhe të jepni të dhëna të sakta.',
        'Zgjidhni rolin e agjentit vetëm nëse punoni si agjent imobiliar ose për një agjenci.',
        'Ruajeni fjalëkalimin. Jeni përgjegjës për atë që ndodh në llogarinë tuaj.',
      ],
    },
    {
      h: '4. Shpalljet',
      p: ['Kur publikoni një shpallje, konfirmoni se:'],
      ul: [
        'jeni pronar i pronës ose jeni i autorizuar ta reklamoni;',
        'të dhënat, çmimi, vendndodhja dhe fotot janë të sakta dhe të përditësuara, dhe do ta hiqni shpalljen sapo prona të shitet ose të jepet me qira;',
        'keni të drejtat për çdo foto dhe video që ngarkoni.',
      ],
      p2: [
        'Nuk lejohen: shpallje të rreme ose të dyfishta, çmime mashtruese, prona që nuk jeni të autorizuar t\'i reklamoni, përmbajtje diskriminuese, të dhëna personale të të tjerëve dhe çdo gjë e paligjshme. Mund të ndryshojmë, fshehim ose heqim shpallje dhe të pezullojmë llogari që i shkelin këto kushte.',
      ],
    },
    {
      h: '5. Përmbajtja juaj',
      p: [
        'Përmbajtja që ngarkoni mbetet e juaja. Na jepni një licencë jo-ekskluzive dhe pa pagesë për ta ruajtur, shfaqur, përshtatur në madhësi dhe përkthyer, me qëllim ofrimin dhe promovimin e shërbimit, për aq kohë sa ajo ndodhet në Shtëpia.ime.',
      ],
    },
    {
      h: '6. Përkthimet automatike dhe ndihma me AI',
      p: [
        'Shpalljet përkthehen automatikisht, dhe AI mund t\'ju ndihmojë të shkruani një shpallje ose të kuptojë kërkimin tuaj. Këto tekste mund të kenë gabime. Shpallësi mbetet përgjegjës për shpalljen; teksti në gjuhën origjinale mbizotëron.',
      ],
    },
    {
      h: '7. Mesazhet dhe kontakti',
      p: ['Përdorni mesazhet, telefonatat dhe WhatsApp-in vetëm për të diskutuar shpalljet. Pa spam, ngacmim ose reklama të pakërkuara.'],
    },
    {
      h: '8. Shërbimet me pagesë',
      ul: [
        'Publikimi i një shpalljeje është falas.',
        'Ofrojmë promovim me pagesë të shpalljeve dhe plane mujore për agjencitë. Çmimet, çfarë përfshin secili dhe periudha (1, 3, 6 ose 12 muaj) shfaqen para se të paguani.',
        'Një promovim zgjat për periudhën e blerë dhe pastaj përfundon; nuk rinovohet.',
        'Një plan agjencie rinovohet automatikisht në fund të çdo periudhe derisa ta anuloni. Mund ta anuloni në çdo kohë; plani mbetet aktiv deri në fund të periudhës së paguar.',
        'Blerjet bëhen në faqen tonë të internetit, përmes ofruesit tonë të pagesave. Rimbursimet bëhen sipas ligjit në fuqi.',
      ],
    },
    {
      h: '9. Çfarë nuk lejohet',
      p: [
        'Mos kopjoni në masë shpallje ose të dhëna nga Shtëpia.ime (scraping), mos u përpiqni të anashkaloni sigurinë e tij, mos e pengoni funksionimin e tij, mos u paraqitni si dikush tjetër dhe mos e përdorni për qëllime të paligjshme.',
      ],
    },
    {
      h: '10. Përgjegjësia',
      p: [
        'Shpalljet publikohen nga përdoruesit dhe ne nuk garantojmë që janë të sakta, të disponueshme ose të ligjshme. Shërbimi ofrohet "siç është". Për aq sa e lejon ligji, ne nuk mbajmë përgjegjësi për humbje që vijnë nga shpalljet, nga marrëdhëniet mes përdoruesve ose nga mosfunksionimi i shërbimit. Asgjë në këto kushte nuk kufizon të drejtat që keni si konsumator sipas ligjit.',
      ],
    },
    {
      h: '11. Përfundimi i përdorimit',
      p: ['Mund të ndaloni përdorimin e Shtëpia.ime dhe ta fshini llogarinë në çdo kohë. Mund të pezullojmë ose mbyllim llogari që i shkelin këto kushte.'],
    },
    {
      h: '12. Ligji dhe mosmarrëveshjet',
      p: ['Këto kushte rregullohen nga ligji i Republikës së Shqipërisë. Mosmarrëveshjet zgjidhen nga gjykatat kompetente të Tiranës, pa cenuar mbrojtjen e konsumatorit që ju takon.'],
    },
    {
      h: '13. Ndryshimet',
      p: ['Nëse i ndryshojmë këto kushte, do të përditësojmë datën në krye dhe, për ndryshimet e rëndësishme, do t\'jua njoftojmë në aplikacion. Vazhdimi i përdorimit të shërbimit do të thotë se i pranoni kushtet e përditësuara.'],
    },
    {
      h: '14. Kontakti',
      contact: true,
    },
  ],
}

export const contact = {
  withEmail: 'Për pyetje rreth këtij dokumenti ose të dhënave tuaja: ',
  withoutEmail: 'Të dhënat tuaja mund t\'i shihni, korrigjoni dhe fshini vetë në aplikacion, te Profili.',
}

export { cookies, guide } from './pages-sq.js'
