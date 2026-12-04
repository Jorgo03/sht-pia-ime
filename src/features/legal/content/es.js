// Traducción al español de los textos legales (owner decision F, 2026-12-03).
// La versión en albanés (sq.js) prevalece; esta traducción sigue en.js frase
// por frase, con la misma fecha. Si cambia un texto, se cambian todos los
// idiomas a la vez. No es asesoramiento jurídico.

export { UPDATED } from './en.js'

export const privacy = {
  intro: [
    'Esta política explica qué datos personales recoge Shtëpia.ime cuando usas nuestro sitio web y nuestras apps, por qué, con quién se comparten y qué derechos tienes. La hemos escrito para que coincida con lo que la app hace realmente.',
  ],
  sections: [
    {
      h: '1. Qué recogemos',
      ul: [
        'Cuenta: tu correo electrónico y tu contraseña (guardada por nuestro proveedor de acceso solo como hash seguro) o, si inicias sesión con Google, Apple o LinkedIn, el nombre, el correo y la foto de perfil que nos comparten.',
        'Perfil: tu nombre, rol (cliente o agente), nombre de la agencia, teléfono, foto de perfil e idioma preferido, en la medida en que los facilites.',
        'Anuncios que publicas: datos del inmueble, precio, dirección y ubicación en el mapa, fotos, enlace de vídeo, y el teléfono, el correo o la opción de WhatsApp que elijas mostrar.',
        'Actividad: favoritos, búsquedas guardadas, solicitudes de "vivienda buscada", solicitudes de visita, mensajes con otros usuarios y consultas enviadas a agentes.',
        'Estadísticas de anuncios: cuando alguien ve un anuncio o pulsa para llamar, escribir o contactar por WhatsApp a quien lo publicó, registramos ese hecho en el anuncio para que quien lo publicó vea cómo funciona.',
        'Ubicación: solo si pulsas el botón "cerca de mí" en el mapa. Tu navegador o teléfono comparte tu posición para centrar el mapa; no la guardamos.',
        'Datos guardados en tu dispositivo: tu sesión, el tema, el idioma, los anuncios vistos recientemente, los borradores de anuncios y si cerraste el aviso de cookies. No usamos cookies publicitarias ni de seguimiento.',
        'Informes de errores: cuando la app o el sitio falla, registramos qué salió mal (el mensaje de error, la página y la versión de la app). Correos, teléfonos, identificadores de cuenta y tokens se eliminan antes de guardarlo, y nada vincula el informe contigo.',
        'Notificaciones push (solo apps): si permites las notificaciones, la dirección de notificación de tu dispositivo (push token) se guarda con tu cuenta para enviarte avisos de mensajes, visitas y anuncios. Puedes desactivarlas en Perfil o en los ajustes del teléfono.',
        'Pagos (cuando lleguen las funciones de pago): registramos qué plan o promoción compraste, su estado y fechas. Los datos de la tarjeta se introducen en la página del proveedor de pagos y nunca nos llegan.',
      ],
    },
    {
      h: '2. Cómo los usamos',
      ul: [
        'Para prestar el servicio: crear tu cuenta, publicar y mostrar anuncios, poner en contacto a compradores e inquilinos con propietarios y agentes, y entregar mensajes y solicitudes de visita.',
        'Para traducir automáticamente los anuncios a los idiomas de la app y, si lo pides, ayudarte a redactar un anuncio o entender una búsqueda escrita con tus propias palabras.',
        'Para mostrar a quien publica las estadísticas de sus propios anuncios.',
        'Para mantener el servicio seguro: prevenir fraude, spam y abusos, y hacer cumplir nuestros Términos.',
        'Para cumplir obligaciones legales.',
      ],
      p: ['No vendemos tus datos personales ni los usamos para publicidad de terceros.'],
    },
    {
      h: '3. Bases legales',
      p: [
        'Tratamos tus datos para cumplir nuestro contrato contigo (prestar el servicio), por nuestros intereses legítimos (mantener el servicio seguro y mejorarlo), con tu consentimiento cuando lo pedimos (por ejemplo tu ubicación en el mapa) y para cumplir la ley.',
      ],
    },
    {
      h: '4. Qué pueden ver otras personas',
      p: [
        'Los anuncios son públicos: cualquiera puede ver los datos, fotos y ubicación de un anuncio y los datos de contacto que elegiste mostrar. Los perfiles de agentes (nombre, agencia, teléfono y foto) son públicos. Los mensajes solo los ven las personas de la conversación.',
      ],
    },
    {
      h: '5. Con quién los compartimos',
      p: ['Usamos los siguientes proveedores, que tratan datos en nuestro nombre y solo para estos fines:'],
      ul: [
        'Supabase: base de datos, inicio de sesión y almacenamiento de archivos. Los datos se guardan en la Unión Europea (Fráncfort, Alemania).',
        'Vercel: alojamiento del sitio web.',
        'Anthropic: funciones de IA. El texto de los anuncios se le envía para la traducción automática y la ayuda de redacción, y el texto de búsqueda que escribes con tus palabras se le envía para convertirlo en filtros.',
        'MyMemory (Translated): traducción de respaldo del texto de los anuncios cuando la traducción por IA no está disponible.',
        'OpenStreetMap: imágenes del mapa y búsqueda de direcciones cuando escribes una. Estas peticiones incluyen tu dirección IP y el texto de la dirección.',
        'Google, Apple y LinkedIn: solo si eliges iniciar sesión con ellos.',
        'Expo (650 Industries): entrega las notificaciones push en tu teléfono. Recibe el push token de tu dispositivo y el texto de la notificación.',
        'Google Maps: en el sitio web, cuando muestra un mapa. Estas peticiones incluyen tu dirección IP y la zona mostrada.',
        'WhatsApp: solo cuando pulsas para contactar por WhatsApp con quien publicó un anuncio; la conversación sigue en WhatsApp con su propia política.',
        'Un proveedor de pagos, cuando lleguen las funciones de pago, para procesar los pagos.',
      ],
      p2: [
        'Algunos de estos proveedores están fuera de Albania y de la UE, por ejemplo en Estados Unidos. En ese caso, las transferencias están protegidas por las garantías que exige la ley, como las cláusulas contractuales tipo de la Comisión Europea. También podemos revelar datos cuando la ley lo exija.',
      ],
    },
    {
      h: '6. Cuánto tiempo los conservamos',
      ul: [
        'Cuenta, perfil, anuncios, favoritos, búsquedas y mensajes: mientras exista tu cuenta.',
        'Estadísticas de anuncios: hasta 400 días.',
        'Informes de errores: hasta 90 días.',
        'Push tokens: hasta que cierres sesión en ese dispositivo, desactives las notificaciones o el dispositivo deje de aceptarlas.',
        'Registros de pago: el tiempo que exija la normativa fiscal y contable.',
        'Cuando eliminas tu cuenta, los datos anteriores se borran, salvo lo que debamos conservar por ley. Las copias en las copias de seguridad de nuestros proveedores caducan según su calendario habitual.',
      ],
    },
    {
      h: '7. Eliminar tu cuenta',
      p: [
        'Puedes eliminar tu cuenta en cualquier momento en la app, en Perfil → Eliminar cuenta. Esto borra para siempre tu perfil, los anuncios de los que eres titular y sus fotos, tus favoritos, búsquedas guardadas, solicitudes de vivienda buscada, solicitudes de visita y mensajes.',
      ],
    },
    {
      h: '8. Tus derechos',
      p: [
        'Tienes derecho a acceder a tus datos, rectificarlos, suprimirlos, limitar u oponerte a su tratamiento, recibirlos en un formato portable y retirar cualquier consentimiento dado. Gran parte puedes hacerlo tú mismo en la app. También puedes reclamar ante el Comisionado de Información y Protección de Datos de Albania (idp.al) o ante la autoridad de protección de datos de tu país de la UE.',
      ],
    },
    {
      h: '9. Menores',
      p: ['Shtëpia.ime está pensada para adultos. Debes tener al menos 18 años para crear una cuenta.'],
    },
    {
      h: '10. Seguridad',
      p: [
        'Los datos se cifran en tránsito, el acceso está limitado por reglas basadas en roles en la base de datos y las contraseñas nunca se guardan de forma legible. Ningún sistema es totalmente seguro, así que usa una contraseña fuerte y única.',
      ],
    },
    {
      h: '11. Cambios en esta política',
      p: ['Si cambiamos esta política, actualizaremos la fecha de arriba y, si los cambios son importantes, te lo diremos en la app.'],
    },
    {
      h: '12. Contacto',
      contact: true,
    },
  ],
}

export const terms = {
  intro: [
    'Estos términos regulan el uso del sitio web y las apps de Shtëpia.ime. Al crear una cuenta o usar el servicio, los aceptas.',
  ],
  sections: [
    {
      h: '1. Quiénes somos',
      p: ['Shtëpia.ime está desarrollada y gestionada por Jorgji Dhaskali ("nosotros").'],
    },
    {
      h: '2. Qué es Shtëpia.ime',
      p: [
        'Shtëpia.ime es un mercado donde propietarios y agentes inmobiliarios publican inmuebles en venta o alquiler, y compradores e inquilinos los encuentran. No somos parte de ninguna venta ni alquiler, no somos agente ni intermediario inmobiliario y no verificamos la propiedad ni la situación legal de ningún inmueble. Antes de pagar o firmar nada, verifica tú mismo el inmueble y a su propietario, por ejemplo en la Agencia Estatal del Catastro (ASHK).',
      ],
    },
    {
      h: '3. Tu cuenta',
      ul: [
        'Debes tener al menos 18 años y dar información correcta.',
        'Elige el rol de agente solo si trabajas como agente inmobiliario o para una agencia.',
        'Guarda bien tu contraseña. Eres responsable de lo que ocurra con tu cuenta.',
      ],
    },
    {
      h: '4. Anuncios',
      p: ['Si publicas un anuncio, confirmas que:'],
      ul: [
        'eres el propietario del inmueble o estás autorizado a anunciarlo;',
        'los datos, el precio, la ubicación y las fotos son correctos y actuales, y retirarás el anuncio cuando se venda o alquile;',
        'tienes los derechos de cada foto y vídeo que subes.',
      ],
      p2: [
        'No está permitido: anuncios falsos o duplicados, precios engañosos, inmuebles que no estás autorizado a anunciar, contenido discriminatorio, datos personales de otras personas y cualquier cosa ilegal. Podemos editar, ocultar o retirar anuncios y suspender cuentas que incumplan estos términos.',
      ],
    },
    {
      h: '5. Tu contenido',
      p: [
        'Sigues siendo titular de lo que subes. Nos concedes una licencia no exclusiva y gratuita para alojarlo, mostrarlo, redimensionarlo y traducirlo con el fin de prestar y promocionar el servicio, mientras esté en Shtëpia.ime.',
      ],
    },
    {
      h: '6. Traducciones automáticas y ayuda de IA',
      p: [
        'Los anuncios se traducen automáticamente y la IA puede ayudarte a redactar un anuncio o a entender tu búsqueda. Estos textos pueden contener errores. Quien publica sigue siendo responsable del anuncio; prevalece el texto en el idioma original.',
      ],
    },
    {
      h: '7. Mensajes y contacto',
      p: ['Usa los mensajes, las llamadas y WhatsApp solo para hablar de anuncios. Nada de spam, acoso ni publicidad no solicitada.'],
    },
    {
      h: '8. Funciones de pago',
      ul: [
        'Publicar un anuncio es gratis.',
        'Ofrecemos promociones de pago de anuncios y planes mensuales para agencias. Los precios, lo que incluye cada uno y el periodo (1, 3, 6 o 12 meses) se muestran antes de pagar.',
        'Una promoción dura el periodo comprado y después termina; no se renueva.',
        'Un plan de agencia se renueva automáticamente al final de cada periodo hasta que lo canceles. Puedes cancelarlo en cualquier momento; el plan sigue activo hasta el final del periodo ya pagado.',
        'Las compras se hacen en nuestro sitio web a través de nuestro proveedor de pagos. Los reembolsos se rigen por la ley aplicable.',
      ],
    },
    {
      h: '9. Lo que no puedes hacer',
      p: [
        'No copies anuncios ni datos de Shtëpia.ime de forma masiva (scraping), no intentes eludir su seguridad, interferir en el servicio, suplantar a otra persona ni usarlo con fines ilícitos.',
      ],
    },
    {
      h: '10. Responsabilidad',
      p: [
        'Los anuncios los publican los usuarios y no garantizamos que sean correctos, estén disponibles o sean lícitos. El servicio se presta "tal cual". En la medida en que la ley lo permita, no respondemos de pérdidas derivadas de los anuncios, de los tratos entre usuarios o de la falta de disponibilidad del servicio. Nada en estos términos limita los derechos que tienes como consumidor por ley.',
      ],
    },
    {
      h: '11. Fin del uso',
      p: ['Puedes dejar de usar Shtëpia.ime y eliminar tu cuenta en cualquier momento. Podemos suspender o cerrar cuentas que incumplan estos términos.'],
    },
    {
      h: '12. Ley y controversias',
      p: ['Estos términos se rigen por la ley de la República de Albania. Las controversias corresponden a los tribunales competentes de Tirana, sin perjuicio de la protección al consumidor que te sea aplicable.'],
    },
    {
      h: '13. Cambios',
      p: ['Si cambiamos estos términos, actualizaremos la fecha de arriba y, si los cambios son importantes, te lo diremos en la app. Seguir usando el servicio significa aceptar los términos actualizados.'],
    },
    {
      h: '14. Contacto',
      contact: true,
    },
  ],
}

export const contact = {
  withEmail: 'Preguntas sobre este documento o sobre tus datos: ',
  withoutEmail: 'Puedes ver, corregir y eliminar tus datos tú mismo en la app, en Perfil.',
}

export const cookies = {
  intro: [
    'Esta página explica qué guarda Shtëpia.ime en tu navegador cuando usas el sitio web. No usamos cookies publicitarias, de analítica ni de seguimiento, así que no hay nada que rechazar.',
  ],
  sections: [
    {
      h: '1. Qué guardamos',
      ul: [
        'Tu sesión, para que sigas conectado entre visitas. Nuestro proveedor de acceso (Supabase) la guarda en el almacenamiento de tu navegador, no en una cookie.',
        'Tus ajustes: idioma, tema claro u oscuro y la moneda en que se muestran los precios.',
        'Lo que haces en este dispositivo: anuncios vistos recientemente, viviendas elegidas para comparar, borradores de anuncios y si cerraste un aviso.',
      ],
      p2: ['Todo esto es estrictamente necesario para que el sitio funcione como pediste, así que no requiere consentimiento. Nada se comparte con anunciantes.'],
    },
    {
      h: '2. Otros servicios',
      p: [
        'Los mapas se dibujan con teselas de OpenStreetMap y las fotos vienen de nuestro proveedor de almacenamiento. Al cargarlas se envía tu dirección IP a esos servidores, como en cualquier página web; no ponen cookies por nosotros.',
      ],
    },
    {
      h: '3. Cómo borrarlo',
      p: [
        'Cierra sesión para terminar tu sesión. Para borrarlo todo, elimina los datos de este sitio en los ajustes del navegador. El sitio seguirá funcionando; solo tendrás que volver a iniciar sesión y elegir de nuevo tus ajustes.',
      ],
    },
    { h: '4. Contacto', contact: true },
  ],
}

// La guía de compra no es un texto legal: de momento sigue en inglés.
export { guide } from './pages-en.js'
