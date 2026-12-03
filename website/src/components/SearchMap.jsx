import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents, ZoomControl } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import markerIcon from 'leaflet/dist/images/marker-icon.png'
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png'
import markerShadow from 'leaflet/dist/images/marker-shadow.png'
import { useTranslation } from 'react-i18next'
import { ALBANIA_BOUNDS, FIT_MAX_ZOOM, initialView, spreadOverlapping } from '@/src/features/properties/lib/mapView.js'
import { getMapProperties } from '../lib/api'
import { usePrice } from '../features/currency'
import { titleOf } from '../lib/format'
import PropertyCard from './PropertyCard'
import { ErrorState } from './States'

const icon = L.icon({ iconUrl: markerIcon, iconRetinaUrl: markerIcon2x, shadowUrl: markerShadow, iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34] })

function boundsOf(map) {
  const b = map.getBounds()
  const r = (n) => Math.round(n * 1e4) / 1e4
  return { minLat: r(b.getSouth()), maxLat: r(b.getNorth()), minLng: r(b.getWest()), maxLng: r(b.getEast()) }
}

// Once the first results arrive, frames them (or Albania when there are
// none); from then on the visible area drives the query.
function FitOnce({ homes, ready, onFitted }) {
  const map = useMap()
  const done = useRef(false)
  useEffect(() => {
    if (done.current || !ready) return
    done.current = true
    const view = initialView(homes)
    if (view.kind === 'point') map.setView(view.center, view.zoom)
    else map.fitBounds(view.bounds, { padding: [40, 40], maxZoom: FIT_MAX_ZOOM })
    onFitted(boundsOf(map))
  }, [map, homes, ready, onFitted])
  return null
}

// The page scrolls over the map; the wheel zooms only after a click on the
// map, until the pointer leaves it. The + and − buttons always work.
function WheelAfterClick({ onBounds }) {
  const map = useMapEvents({
    click: () => map.scrollWheelZoom.enable(),
    mouseout: () => map.scrollWheelZoom.disable(),
    moveend: () => onBounds(boundsOf(map)),
  })
  return null
}

// The app's map view (app/(tabs)/explore, map mode) for the web: the homes
// with a position inside the visible area, listed beside the map in the
// order chosen above it (newest, price up, price down).
export default function SearchMap({ filters }) {
  const { t, i18n } = useTranslation()
  const price = usePrice()
  const [bounds, setBounds] = useState(null)
  const f = useMemo(() => ({ ...filters, bounds }), [filters, bounds])
  const q = useQuery({ queryKey: ['map', f], queryFn: () => getMapProperties(f), placeholderData: (prev) => prev })
  const homes = q.data ?? []
  const markers = useMemo(() => spreadOverlapping(q.data ?? []), [q.data])

  return (
    <div className="search-map">
      <div className="search-map-canvas">
        <MapContainer bounds={ALBANIA_BOUNDS} scrollWheelZoom={false} zoomControl={false} style={{ height: '100%', width: '100%' }}>
          <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          <ZoomControl key={i18n.resolvedLanguage} position="topleft" zoomInTitle={t('map.zoomIn')} zoomOutTitle={t('map.zoomOut')} />
          <FitOnce homes={homes} ready={q.isSuccess && bounds === null} onFitted={setBounds} />
          <WheelAfterClick onBounds={setBounds} />
          {markers.map((p) => (
            <Marker key={p.id} position={[p.markerLat, p.markerLng]} icon={icon} alt={titleOf(p, i18n.resolvedLanguage)}>
              <Popup>
                <Link to={`/property/${p.id}`}>{titleOf(p, i18n.resolvedLanguage)}</Link>
                <br />
                <strong>{price(p.price, p.currency)}</strong>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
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
