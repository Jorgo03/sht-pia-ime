import { useEffect } from 'react'
import { AdvancedMarker, APIProvider, Map, useMap } from '@vis.gl/react-google-maps'
import { useTranslation } from 'react-i18next'
import { GOOGLE_MAP_ID, GOOGLE_MAPS_KEY } from '../lib/features'

const round = (n) => Number(n.toFixed(6))

// Frames a chosen road or city centre without moving the pin (see MapFocus
// in NewListing for why the two stay separate).
function Focus({ focus, zoom }) {
  const map = useMap()
  const lat = focus?.latitude
  const lng = focus?.longitude
  useEffect(() => {
    if (!map || lat == null || lng == null) return
    map.panTo({ lat, lng })
    map.setZoom(zoom)
  }, [map, lat, lng, zoom])
  return null
}

// The listing form's pin picker on Google Maps: click to place, drag to fine-tune.
export default function GooglePinMap({ center, zoom, focus, focusZoom, position, onPick }) {
  const { i18n } = useTranslation()
  return (
    <APIProvider apiKey={GOOGLE_MAPS_KEY} language={i18n.resolvedLanguage}>
      <Map
        mapId={GOOGLE_MAP_ID}
        defaultCenter={{ lat: center[0], lng: center[1] }}
        defaultZoom={zoom}
        gestureHandling="cooperative"
        streetViewControl={false}
        mapTypeControl={false}
        clickableIcons={false}
        onClick={(e) => {
          const ll = e.detail.latLng
          if (ll) onPick({ lat: round(ll.lat), lng: round(ll.lng) })
        }}
        style={{ height: '100%', width: '100%' }}
      >
        <Focus focus={focus} zoom={focusZoom} />
        {position && (
          <AdvancedMarker
            position={{ lat: position[0], lng: position[1] }}
            draggable
            onDragEnd={(e) => {
              if (e.latLng) onPick({ lat: round(e.latLng.lat()), lng: round(e.latLng.lng()) })
            }}
          />
        )}
      </Map>
    </APIProvider>
  )
}
