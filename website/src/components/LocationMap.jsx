import { MapContainer, Marker, TileLayer, ZoomControl } from 'react-leaflet'
import { useTranslation } from 'react-i18next'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import markerIcon from 'leaflet/dist/images/marker-icon.png'
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png'
import markerShadow from 'leaflet/dist/images/marker-shadow.png'

// The listing's place on an OpenStreetMap map, like the app's location preview.
const icon = L.icon({ iconUrl: markerIcon, iconRetinaUrl: markerIcon2x, shadowUrl: markerShadow, iconSize: [25, 41], iconAnchor: [12, 41] })

export default function LocationMap({ lat, lng, label }) {
  const { t, i18n } = useTranslation()
  return (
    <div className="map" role="region" aria-label={label}>
      <MapContainer center={[lat, lng]} zoom={15} scrollWheelZoom={false} zoomControl={false} style={{ height: '100%', width: '100%' }}>
        <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        {/* Leaflet names its zoom buttons in English; these follow the site language. */}
        <ZoomControl key={i18n.resolvedLanguage} position="topleft" zoomInTitle={t('map.zoomIn')} zoomOutTitle={t('map.zoomOut')} />
        <Marker position={[lat, lng]} icon={icon} alt={label} />
      </MapContainer>
    </div>
  )
}
