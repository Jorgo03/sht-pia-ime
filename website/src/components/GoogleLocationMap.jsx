import { AdvancedMarker, APIProvider, Map } from '@vis.gl/react-google-maps'
import { useTranslation } from 'react-i18next'
import { GOOGLE_MAP_ID, GOOGLE_MAPS_KEY } from '../lib/features'

// LocationMap on Google Maps: the listing's place, same frame and props.
export default function GoogleLocationMap({ lat, lng, label }) {
  const { i18n } = useTranslation()
  return (
    <div className="map" role="region" aria-label={label}>
      <APIProvider apiKey={GOOGLE_MAPS_KEY} language={i18n.resolvedLanguage}>
        <Map
          mapId={GOOGLE_MAP_ID}
          defaultCenter={{ lat, lng }}
          defaultZoom={15}
          gestureHandling="cooperative"
          streetViewControl={false}
          mapTypeControl={false}
          style={{ height: '100%', width: '100%' }}
        >
          <AdvancedMarker position={{ lat, lng }} title={label} />
        </Map>
      </APIProvider>
    </div>
  )
}
