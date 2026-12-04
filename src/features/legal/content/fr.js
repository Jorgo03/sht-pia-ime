// Traduction française des textes juridiques (owner decision F, 2026-12-03).
// La version albanaise (sq.js) fait foi ; cette traduction suit en.js phrase
// par phrase, à la même date. Si un texte change, toutes les langues changent
// ensemble. Ceci n'est pas un conseil juridique.

export { UPDATED } from './en.js'

export const privacy = {
  intro: [
    'Cette politique explique quelles données personnelles Shtëpia.ime collecte lorsque vous utilisez notre site et nos applications, pourquoi, avec qui elles sont partagées et quels sont vos droits. Nous l’avons rédigée pour qu’elle corresponde à ce que fait réellement l’application.',
  ],
  sections: [
    {
      h: '1. Ce que nous collectons',
      ul: [
        'Compte : votre adresse e-mail et votre mot de passe (conservé par notre service de connexion uniquement sous forme de hachage sécurisé) ou, si vous vous connectez avec Google, Apple ou LinkedIn, le nom, l’e-mail et la photo de profil qu’ils nous transmettent.',
        'Profil : votre nom, votre rôle (client ou agent), le nom de l’agence, votre numéro de téléphone, votre photo de profil et votre langue préférée, dans la mesure où vous les fournissez.',
        'Annonces que vous publiez : détails du bien, prix, adresse et position sur la carte, photos, lien vidéo, ainsi que le téléphone, l’e-mail ou l’option WhatsApp que vous choisissez d’afficher.',
        'Activité : favoris, recherches enregistrées, demandes de « logement recherché », demandes de visite, messages avec d’autres utilisateurs et demandes envoyées aux agents.',
        'Statistiques des annonces : lorsque quelqu’un consulte une annonce ou touche pour appeler, écrire ou contacter son auteur sur WhatsApp, nous enregistrons cet événement sur l’annonce pour que son auteur voie ses résultats.',
        'Localisation : uniquement si vous touchez le bouton « près de moi » sur la carte. Votre navigateur ou téléphone partage votre position pour centrer la carte ; nous ne la conservons pas.',
        'Données conservées sur votre appareil : votre session de connexion, le thème, la langue, les annonces consultées récemment, les brouillons d’annonces et si vous avez fermé l’avis sur les cookies. Nous n’utilisons aucun cookie publicitaire ou de suivi.',
        'Rapports d’erreur : lorsque l’application ou le site plante, nous enregistrons ce qui s’est mal passé (message d’erreur, page et version de l’application). Les e-mails, numéros de téléphone, identifiants de compte et jetons sont supprimés avant l’enregistrement, et rien ne relie le rapport à vous.',
        'Notifications push (applications uniquement) : si vous autorisez les notifications, l’adresse de notification de votre appareil (jeton push) est conservée avec votre compte afin de vous envoyer des alertes de messages, de visites et d’annonces. Vous pouvez les désactiver dans Profil ou dans les réglages de votre téléphone.',
        'Paiements (quand les fonctions payantes seront lancées) : nous enregistrons le forfait ou la promotion achetés, leur statut et leurs dates. Les données de carte sont saisies sur la page du prestataire de paiement et ne nous parviennent jamais.',
      ],
    },
    {
      h: '2. Comment nous les utilisons',
      ul: [
        'Pour faire fonctionner le service : créer votre compte, publier et afficher les annonces, mettre en relation acheteurs et locataires avec propriétaires et agents, et transmettre les messages et demandes de visite.',
        'Pour traduire automatiquement les annonces dans les langues de l’application et, si vous le demandez, vous aider à rédiger une annonce ou comprendre une recherche écrite avec vos propres mots.',
        'Pour montrer aux auteurs les statistiques de leurs propres annonces.',
        'Pour garder le service sûr : prévenir la fraude, le spam et les abus, et faire respecter nos Conditions.',
        'Pour respecter nos obligations légales.',
      ],
      p: ['Nous ne vendons pas vos données personnelles et ne les utilisons pas pour la publicité de tiers.'],
    },
    {
      h: '3. Bases juridiques',
      p: [
        'Nous traitons vos données pour exécuter notre contrat avec vous (fournir le service), pour nos intérêts légitimes (sécuriser et améliorer le service), avec votre consentement lorsque nous le demandons (par exemple votre position sur la carte) et pour respecter la loi.',
      ],
    },
    {
      h: '4. Ce que les autres peuvent voir',
      p: [
        'Les annonces sont publiques : chacun peut voir les détails, les photos, l’emplacement d’une annonce et les coordonnées que vous avez choisi d’y afficher. Les profils d’agents (nom, agence, téléphone et photo) sont publics. Les messages ne sont visibles que par les personnes de la conversation.',
      ],
    },
    {
      h: '5. Avec qui nous les partageons',
      p: ['Nous faisons appel aux prestataires suivants, qui traitent des données pour notre compte et uniquement à ces fins :'],
      ul: [
        'Supabase : base de données, connexion et stockage de fichiers. Les données sont stockées dans l’Union européenne (Francfort, Allemagne).',
        'Vercel : hébergement du site.',
        'Anthropic : fonctions d’IA. Le texte des annonces lui est envoyé pour la traduction automatique et l’aide à la rédaction, et le texte de recherche que vous tapez avec vos mots lui est envoyé pour le transformer en filtres.',
        'MyMemory (Translated) : traduction de secours du texte des annonces quand la traduction par IA est indisponible.',
        'OpenStreetMap : images de carte et recherche d’adresse lorsque vous en saisissez une. Ces requêtes contiennent votre adresse IP et le texte de l’adresse.',
        'Google, Apple et LinkedIn : uniquement si vous choisissez de vous connecter avec eux.',
        'Expo (650 Industries) : envoie les notifications push sur votre téléphone. Il reçoit le jeton push de votre appareil et le texte de la notification.',
        'Google Maps : sur le site, lorsqu’une carte est affichée. Ces requêtes contiennent votre adresse IP et la zone affichée.',
        'WhatsApp : uniquement lorsque vous touchez pour contacter l’auteur d’une annonce sur WhatsApp ; la conversation se poursuit alors dans WhatsApp selon sa propre politique.',
        'Un prestataire de paiement, quand les fonctions payantes seront lancées, pour traiter les paiements.',
      ],
      p2: [
        'Certains de ces prestataires sont situés hors d’Albanie et de l’UE, par exemple aux États-Unis. Dans ce cas, les transferts sont protégés par les garanties exigées par la loi, comme les clauses contractuelles types de la Commission européenne. Nous pouvons aussi communiquer des données lorsque la loi l’exige.',
      ],
    },
    {
      h: '6. Combien de temps nous les conservons',
      ul: [
        'Compte, profil, annonces, favoris, recherches et messages : tant que votre compte existe.',
        'Statistiques des annonces : jusqu’à 400 jours.',
        'Rapports d’erreur : jusqu’à 90 jours.',
        'Jetons push : jusqu’à votre déconnexion sur cet appareil, la désactivation des notifications ou le refus de l’appareil de les recevoir.',
        'Données de paiement : aussi longtemps que l’exige le droit fiscal et comptable.',
        'Lorsque vous supprimez votre compte, les données ci-dessus sont effacées, sauf ce que la loi nous oblige à conserver. Les copies dans les sauvegardes de nos prestataires expirent selon leur calendrier habituel.',
      ],
    },
    {
      h: '7. Supprimer votre compte',
      p: [
        'Vous pouvez supprimer votre compte à tout moment dans l’application, dans Profil → Supprimer le compte. Cela supprime définitivement votre profil, les annonces dont vous êtes propriétaire et leurs photos, vos favoris, recherches enregistrées, demandes de logement recherché, demandes de visite et messages.',
      ],
    },
    {
      h: '8. Vos droits',
      p: [
        'Vous avez le droit d’accéder à vos données, de les rectifier, de les effacer, d’en limiter le traitement ou de vous y opposer, de les recevoir dans un format portable et de retirer tout consentement donné. Vous pouvez faire une grande partie de cela vous-même dans l’application. Vous pouvez aussi déposer une plainte auprès du Commissaire à l’information et à la protection des données d’Albanie (idp.al) ou de l’autorité de protection des données de votre pays de l’UE.',
      ],
    },
    {
      h: '9. Enfants',
      p: ['Shtëpia.ime s’adresse aux adultes. Vous devez avoir au moins 18 ans pour créer un compte.'],
    },
    {
      h: '10. Sécurité',
      p: [
        'Les données sont chiffrées en transit, leur accès est limité par des règles fondées sur les rôles dans la base de données, et les mots de passe ne sont jamais conservés sous une forme lisible. Aucun système n’est parfaitement sûr ; utilisez donc un mot de passe fort et unique.',
      ],
    },
    {
      h: '11. Modifications de cette politique',
      p: ['Si nous modifions cette politique, nous mettrons à jour la date en haut et, pour les changements importants, nous vous en informerons dans l’application.'],
    },
    {
      h: '12. Contact',
      contact: true,
    },
  ],
}

export const terms = {
  intro: [
    'Ces conditions régissent votre utilisation du site et des applications de Shtëpia.ime. En créant un compte ou en utilisant le service, vous les acceptez.',
  ],
  sections: [
    {
      h: '1. Qui nous sommes',
      p: ['Shtëpia.ime est conçue et exploitée par Jorgji Dhaskali (« nous »).'],
    },
    {
      h: '2. Ce qu’est Shtëpia.ime',
      p: [
        'Shtëpia.ime est une place de marché où propriétaires et agents immobiliers publient des biens à vendre ou à louer, et où acheteurs et locataires les trouvent. Nous ne sommes partie à aucune vente ni location, nous ne sommes ni agent ni intermédiaire immobilier, et nous ne vérifions ni la propriété ni la situation juridique des biens. Avant de payer ou de signer quoi que ce soit, vérifiez vous-même le bien et son propriétaire, par exemple auprès de l’Agence nationale du cadastre (ASHK).',
      ],
    },
    {
      h: '3. Votre compte',
      ul: [
        'Vous devez avoir au moins 18 ans et fournir des informations exactes.',
        'Choisissez le rôle d’agent seulement si vous travaillez comme agent immobilier ou pour une agence.',
        'Gardez votre mot de passe en sécurité. Vous êtes responsable de ce qui se passe sur votre compte.',
      ],
    },
    {
      h: '4. Annonces',
      p: ['Si vous publiez une annonce, vous confirmez que :'],
      ul: [
        'vous êtes propriétaire du bien ou autorisé à en faire la publicité ;',
        'les détails, le prix, l’emplacement et les photos sont exacts et à jour, et vous retirerez l’annonce une fois le bien vendu ou loué ;',
        'vous détenez les droits sur chaque photo et vidéo que vous mettez en ligne.',
      ],
      p2: [
        'Sont interdits : les annonces fausses ou en double, les prix trompeurs, les biens que vous n’êtes pas autorisé à proposer, les contenus discriminatoires, les données personnelles d’autrui et tout ce qui est illégal. Nous pouvons modifier, masquer ou retirer des annonces et suspendre les comptes qui enfreignent ces conditions.',
      ],
    },
    {
      h: '5. Votre contenu',
      p: [
        'Vous restez propriétaire de ce que vous mettez en ligne. Vous nous accordez une licence non exclusive et gratuite pour l’héberger, l’afficher, le redimensionner et le traduire afin d’exploiter et de promouvoir le service, tant qu’il est sur Shtëpia.ime.',
      ],
    },
    {
      h: '6. Traductions automatiques et aide de l’IA',
      p: [
        'Les annonces sont traduites automatiquement, et l’IA peut vous aider à rédiger une annonce ou à comprendre votre recherche. Ces textes peuvent contenir des erreurs. L’auteur reste responsable de l’annonce ; le texte dans la langue d’origine prévaut.',
      ],
    },
    {
      h: '7. Messages et contact',
      p: ['Utilisez les messages, les appels et WhatsApp uniquement pour parler des annonces. Pas de spam, de harcèlement ni de publicité non sollicitée.'],
    },
    {
      h: '8. Fonctions payantes',
      ul: [
        'La publication d’une annonce est gratuite.',
        'Nous proposons des promotions payantes d’annonces et des forfaits mensuels pour les agences. Les prix, le contenu et la durée (1, 3, 6 ou 12 mois) sont indiqués avant le paiement.',
        'Une promotion dure la période achetée puis prend fin ; elle n’est pas renouvelée.',
        'Un forfait agence se renouvelle automatiquement à la fin de chaque période jusqu’à ce que vous le résiliez. Vous pouvez résilier à tout moment ; le forfait reste actif jusqu’à la fin de la période déjà payée.',
        'Les achats se font sur notre site via notre prestataire de paiement. Les remboursements suivent la loi applicable.',
      ],
    },
    {
      h: '9. Ce que vous ne pouvez pas faire',
      p: [
        'Ne copiez pas en masse les annonces ou les données de Shtëpia.ime (scraping), n’essayez pas de contourner sa sécurité, de perturber le service, d’usurper l’identité d’autrui ni de l’utiliser à des fins illicites.',
      ],
    },
    {
      h: '10. Responsabilité',
      p: [
        'Les annonces sont publiées par les utilisateurs, et nous ne garantissons pas qu’elles soient exactes, disponibles ou licites. Le service est fourni « en l’état ». Dans la mesure permise par la loi, nous ne sommes pas responsables des pertes liées aux annonces, aux échanges entre utilisateurs ou à l’indisponibilité du service. Rien dans ces conditions ne limite les droits que la loi vous accorde en tant que consommateur.',
      ],
    },
    {
      h: '11. Fin de l’utilisation',
      p: ['Vous pouvez cesser d’utiliser Shtëpia.ime et supprimer votre compte à tout moment. Nous pouvons suspendre ou fermer les comptes qui enfreignent ces conditions.'],
    },
    {
      h: '12. Droit applicable et litiges',
      p: ['Ces conditions sont régies par le droit de la République d’Albanie. Les litiges relèvent des tribunaux compétents de Tirana, sans préjudice de la protection des consommateurs qui vous est applicable.'],
    },
    {
      h: '13. Modifications',
      p: ['Si nous modifions ces conditions, nous mettrons à jour la date en haut et, pour les changements importants, nous vous en informerons dans l’application. Continuer à utiliser le service vaut acceptation des conditions mises à jour.'],
    },
    {
      h: '14. Contact',
      contact: true,
    },
  ],
}

export const contact = {
  withEmail: 'Questions sur ce document ou sur vos données : ',
  withoutEmail: 'Vous pouvez consulter, corriger et supprimer vos données vous-même dans l’application, dans Profil.',
}

export const cookies = {
  intro: [
    'Cette page explique ce que Shtëpia.ime enregistre dans votre navigateur lorsque vous utilisez le site. Nous n’utilisons aucun cookie publicitaire, d’analyse ou de suivi ; il n’y a donc rien à refuser.',
  ],
  sections: [
    {
      h: '1. Ce que nous enregistrons',
      ul: [
        'Votre session de connexion, pour que vous restiez connecté d’une visite à l’autre. Notre service de connexion (Supabase) la conserve dans le stockage de votre navigateur, pas dans un cookie.',
        'Vos réglages : langue, thème clair ou sombre et la devise dans laquelle les prix sont affichés.',
        'Ce que vous faites sur cet appareil : annonces consultées récemment, biens choisis pour comparaison, brouillons d’annonces et si vous avez fermé un avis.',
      ],
      p2: ['Tout cela est strictement nécessaire au fonctionnement du site tel que vous l’avez demandé ; aucun consentement n’est donc requis. Rien n’est partagé avec des annonceurs.'],
    },
    {
      h: '2. Autres services',
      p: [
        'Les cartes sont dessinées à partir de tuiles OpenStreetMap et les photos proviennent de notre prestataire de stockage. Leur chargement envoie votre adresse IP à ces serveurs, comme pour toute page web ; ils ne déposent pas de cookies pour nous.',
      ],
    },
    {
      h: '3. Comment le supprimer',
      p: [
        'Déconnectez-vous pour mettre fin à votre session. Pour tout supprimer, effacez les données de ce site dans les réglages de votre navigateur. Le site continue de fonctionner ; il vous faudra seulement vous reconnecter et choisir à nouveau vos réglages.',
      ],
    },
    { h: '4. Contact', contact: true },
  ],
}

// Le guide d’achat n’est pas un texte juridique : il reste en anglais pour l’instant.
export { guide } from './pages-en.js'
