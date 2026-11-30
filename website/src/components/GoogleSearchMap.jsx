import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { AdvancedMarker, APIProvider, InfoWindow, Map } from '@vis.gl/react-google-maps'
import { useTranslation } from 'react-i18next'
import { getMapProperties } from '../lib/api'
import { usePrice } from '../features/currency'
import { titleOf } from '../lib/format'
import { GOOGLE_MAP_ID, GOOGLE_MAPS_KEY } from '../lib/features'
import PropertyCard from './PropertyCard'
import { ErrorState } from './States'

const ALBANIA = { lat: 41.15, lng: 20.0 }

function boundsOf(map) {
  const b = map.getBounds()
  if (!b) return null
  const r = (n) => Math.round(n * 1e4) / 1e4
  const sw = b.getSouthWest()
  const ne = b.getNorthEast()
  return { minLat: r(sw.lat()), maxLat: r(ne.lat()), minLng: r(sw.lng()), maxLng: r(ne.lng()) }
}

// SearchMap on Google Maps: the homes inside the visible area, listed beside
// the map. Same query and list as the OpenStreetMap version.
export default function GoogleSearchMap({ filters }) {
  const { t, i18n } = useTranslation()
  const price = usePrice()
  const [bounds, setBounds] = useState(null)
  const [open, setOpen] = useState(null)
  const f = useMemo(() => ({ ...filters, bounds }), [filters, bounds])
  const q = useQuery({ queryKey: ['map', f], queryFn: () => getMapProperties(f), enabled: bounds !== null, placeholderData: (prev) => prev })
  const homes = q.data ?? []
  const lang = i18n.resolvedLanguage

  return (
    <div className="search-map">
      <div className="search-map-canvas">
        <APIProvider apiKey={GOOGLE_MAPS_KEY} language={lang}>
          <Map
            mapId={GOOGLE_MAP_ID}
            defaultCenter={ALBANIA}
            defaultZoom={7}
            gestureHandling="greedy"
            streetViewControl={false}
            mapTypeControl={false}
            onIdle={(e) => {
              const next = boundsOf(e.map)
              if (next) setBounds(next)
            }}
            onClick={() => setOpen(null)}
            style={{ height: '100%', width: '100%' }}
          >
            {homes.map((p) => (
              <AdvancedMarker key={p.id} position={{ lat: p.latitude, lng: p.longitude }} title={titleOf(p, lang)} onClick={() => setOpen(p)} />
            ))}
            {open && (
              <InfoWindow position={{ lat: open.latitude, lng: open.longitude }} pixelOffset={[0, -36]} onCloseClick={() => setOpen(null)}>
                <Link to={`/property/${open.id}`}>{titleOf(open, lang)}</Link>
                <br />
                <strong>{price(open.price, open.currency)}</strong>
              </InfoWindow>
            )}
          </Map>
        </APIProvider>
      </div>
      <div className="search-map-list">
        <p className="muted small" aria-live="polite">{q.data ? <><strong>{homes.length}</strong> {t('search.homesInView', { count: homes.length })}</> : t('common.loading')}</p>
        {q.isError ? (
          <ErrorState onRetry={() => q.refetch()} />
        ) : (
          <div className="grid grid-2">
            {homes.slice(0, 24).map((p) => <PropertyCard key={p.id} property={p} />)}
          </div>
        )}
      </div>
    </div>
  )
}
