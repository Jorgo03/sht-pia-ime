import { useTranslation } from 'react-i18next'
import { CITIES } from '@/src/features/properties/data/locations.js'
import { HIGHLIGHT_CITIES } from '@/src/features/properties/lib/discovery.js'
import { cityName } from '../lib/format'
import Select from './Select'

/**
 * The site's city chooser: the market's main cities first, then every other
 * city alphabetically, with a search that ignores accents. The value is the
 * canonical city name stored in properties.city, so a search, a saved search
 * and a wanted home all match the same spelling ("Tiranë", never "Tirane").
 * `anyLabel` adds a first "anywhere" choice with the value "".
 */
export default function CityPicker({ value, onChange, anyLabel, id, className, 'aria-label': ariaLabel }) {
  const { t, i18n } = useTranslation()
  const lang = i18n.resolvedLanguage
  const popular = HIGHLIGHT_CITIES.filter((name) => CITIES.some((c) => c.city === name))
  const others = CITIES.filter((c) => !popular.includes(c.city)).sort((a, b) => cityName(a.city, lang).localeCompare(cityName(b.city, lang), lang))
  return (
    <Select
      id={id}
      className={className}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      searchable
      searchLabel={t('web.search.findCity')}
      noMatch={t('web.search.noCity')}
      aria-label={ariaLabel}
    >
      {anyLabel != null && <option value="">{anyLabel}</option>}
      <optgroup label={t('web.search.popularCities')}>
        {popular.map((name) => (
          <option key={name} value={name}>{cityName(name, lang)}</option>
        ))}
      </optgroup>
      <optgroup label={t('web.search.otherCities')}>
        {others.map((c) => (
          <option key={c.id} value={c.city}>{cityName(c.city, lang)}</option>
        ))}
      </optgroup>
    </Select>
  )
}
