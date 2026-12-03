import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'

// The photo credits as a page of the site (item 11), in place of the raw
// /images/CREDITS.md the footer used to open. The CC BY / BY-SA licences ask
// for each author and licence to be named; this list says the same as
// website/public/images/CREDITS.md (keep the two in step). Place names and
// authors' names stay as they are in every language.
const COMMONS = 'https://commons.wikimedia.org/wiki/File:'
const LICENCES = {
  'CC BY-SA 4.0': 'https://creativecommons.org/licenses/by-sa/4.0/',
  'CC BY-SA 3.0': 'https://creativecommons.org/licenses/by-sa/3.0/',
  'CC BY 2.0': 'https://creativecommons.org/licenses/by/2.0/',
  CC0: 'https://creativecommons.org/publicdomain/zero/1.0/',
}
const PHOTOS = [
  { file: 'cities/tirane.webp', place: 'Tiranë — Sheshi Skënderbej', title: 'Tirana - Skanderbeg Square (Sheshi Skënderbej) - by Pudelek.jpg', author: 'Pudelek', licence: 'CC BY-SA 4.0' },
  { file: 'cities/durres.webp', place: 'Durrës — Amfiteatri', title: 'Amphitheatre of Durrës (by Pudelek).JPG', author: 'Pudelek', licence: 'CC BY-SA 4.0' },
  { file: 'cities/vlore.webp', place: 'Vlorë — Monumenti i Pavarësisë', title: 'The monument of Independence in Vlorë (Vlora).jpg', author: 'Constantine H.', licence: 'CC BY 2.0' },
  { file: 'cities/sarande.webp', place: 'Sarandë — Shëtitorja', title: 'Saranda Promenade Beach.jpg', author: 'BBB2021', licence: 'CC BY-SA 4.0' },
  { file: 'cities/shkoder.webp', place: 'Shkodër — Kalaja e Rozafës', title: 'River Buna (Bojana) and Rozafa castle near Shkoder.JPG', author: 'Avi1111 dr. avishai teicher', licence: 'CC BY-SA 4.0' },
  { file: 'cities/korce.webp', place: 'Korçë — Katedralja Ngjallja e Krishtit', title: 'Katedralja “Ngjallja e Krishtit”, Korçë.jpg', author: 'joepwijsbek', licence: 'CC0' },
  { file: 'cities/elbasan.webp', place: 'Elbasan — Kalaja', title: 'Elbasan, Albania, Castle 2013 01.jpg', author: 'Pasztilla aka Attila Terbócs', licence: 'CC BY-SA 4.0' },
  { file: 'cities/fier.webp', place: 'Fier — Apolonia', title: 'Appolonia Albania.jpg', author: 'Inkey', licence: 'CC BY-SA 3.0' },
]

export default function Credits() {
  const { t } = useTranslation()
  useEffect(() => {
    document.title = `${t('site.footer.photoCredits')} | ${t('common.appName')}`
  }, [t])
  return (
    <div className="page container section-tight credits">
      <h1 className="page-title">{t('site.footer.photoCredits')}</h1>
      <p className="page-subtitle">{t('credits.lead')}</p>
      <div className="credits-scroll">
        <table className="credits-table">
          <thead>
            <tr>
              <th scope="col">{t('credits.photo')}</th>
              <th scope="col">{t('credits.place')}</th>
              <th scope="col">{t('credits.author')}</th>
              <th scope="col">{t('credits.licence')}</th>
            </tr>
          </thead>
          <tbody>
            {PHOTOS.map((p) => (
              <tr key={p.file}>
                <td><img src={`/images/${p.file}`} alt="" width="96" height="72" loading="lazy" decoding="async" /></td>
                <td>
                  <a href={`${COMMONS}${encodeURIComponent(p.title.replace(/ /g, '_'))}`} target="_blank" rel="noopener noreferrer">{p.place}</a>
                </td>
                <td>{p.author}</td>
                <td><a href={LICENCES[p.licence]} target="_blank" rel="noopener noreferrer">{p.licence}</a></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h2>{t('credits.heroTitle')}</h2>
      <p>{t('credits.heroBody')}</p>
      <p className="muted small">{t('credits.changes')}</p>
    </div>
  )
}
