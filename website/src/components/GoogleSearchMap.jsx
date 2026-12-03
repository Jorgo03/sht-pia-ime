import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { AdvancedMarker, APIProvider, InfoWindow, Map, useMap } from '@vis.gl/react-google-maps'
import { useTranslation } from 'react-i18next'
import { ALBANIA_BOUNDS, FIT_MAX_ZOOM, initialView, spreadOverlapping } from '@/src/features/properties/lib/mapView.js'
import { getMapProperties } from '../lib/api'
import { usePrice } from '../features/currency'
import { titleOf } from '../lib/format'
import { GOOGLE_MAP_ID, GOOGLE_MAPS_KEY } from '../lib/features'
import PropertyCard from './PropertyCard'
import { ErrorState } from './States'

const toLiteral = ([[s, w], [n, e]]) => ({ south: s, west: w, north: n, east: e })

function boundsOf(map) {
  const b = map.getBounds()
  if (!b) return null
  const r = (n) => Math.round(n * 1e4) / 1e4
  const sw = b.getSouthWest()
  const ne = b.getNorthEast()
  return { minLat: r(sw.lat()), maxLat: r(ne.lat()), minLng: r(sw.lng()), maxLng: r(ne.lng()) }
}

// Frames the first results (or Albania when there are none), once.
function FitOnce({ homes, ready }) {
  const map = useMap()
  const done = useRef(false)
  useEffect(() => {
    if (done.current || !ready || !map) return
    done.current = true
    const view = initialView(homes)
    if (view.kind === 'point') {
      map.setCenter({ lat: view.center[0], lng: view.center[1] })
      map.setZoom(view.zoom)
    } else {
      map.fitBounds(toLiteral(view.bounds), 40)
      const once = map.addListener('idle', () => {
        if ((map.getZoom() ?? 0) > FIT_MAX_ZOOM) map.setZoom(FIT_MAX_ZOOM)
        once.remove()
      })
    }
  }, [map, homes, ready])
  return null
}

// SearchMap on Google Maps: the homes inside the visible area, listed beside
// the map in the chosen order. Same query and list as the OpenStreetMap version.
export default function GoogleSearchMap({ filters }) {
  const { t, i18n } = useTranslation()
  const price = usePrice()
  const [bounds, setBounds] = useState(null)
  const [open, setOpen] = useState(null)
  const fitted = useRef(false)
  const f = useMemo(() => ({ ...filters, bounds }), [filters, bounds])
  const q = useQuery({ queryKey: ['map', f], queryFn: () => getMapProperties(f), placeholderData: (prev) => prev })
  const homes = q.data ?? []
  const markers = useMemo(() => spreadOverlapping(q.data ?? []), [q.data])
  const lang = i18n.resolvedLanguage

  return (
    <div className="search-map">
      <div className="search-map-canvas">
        <APIProvider apiKey={GOOGLE_MAPS_KEY} language={lang}>
          <Map
            mapId={GOOGLE_MAP_ID}
            defaultBounds={toLiteral(ALBANIA_BOUNDS)}
            // The page scrolls over the map; Ctrl/⌘ + wheel or two fingers zoom it.
            gestureHandling="cooperative"
            streetViewControl={false}
            mapTypeControl={false}
            onIdle={(e) => {
              // The first idle is the default view, before the results are framed.
              if (!fitted.current) {
                if (q.isSuccess) fitted.current = true
                return
              }
              const next = boundsOf(e.map)
              if (next) setBounds(next)
            }}
            onClick={() => setOpen(null)}
            style={{ height: '100%', width: '100%' }}
          >
            <FitOnce homes={homes} ready={q.isSuccess && bounds === null} />
            {markers.map((p) => (
              <AdvancedMarker key={p.id} position={{ lat: p.markerLat, lng: p.markerLng }} title={titleOf(p, lang)} onClick={() => setOpen(p)} />
            ))}
            {open && (
              <InfoWindow position={{ lat: open.markerLat, lng: open.markerLng }} pixelOffset={[0, -36]} onCloseClick={() => setOpen(null)}>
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
