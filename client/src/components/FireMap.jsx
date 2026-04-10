import { format } from 'date-fns';
import L from 'leaflet';
import { Circle, MapContainer, Marker, Popup, TileLayer } from 'react-leaflet';
import MarkerClusterGroup from 'react-leaflet-cluster';

const colorForIntensity = (intensity) => {
  if (intensity >= 360) return '#b91c1c';
  if (intensity >= 330) return '#ea580c';
  if (intensity >= 300) return '#f59e0b';
  return '#22c55e';
};

const markerIcon = (intensity) =>
  L.divIcon({
    className: 'fire-marker',
    html: `<span style="background:${colorForIntensity(intensity)}"></span>`,
    iconSize: [14, 14],
  });

const heatStyle = (intensity) => {
  const value = intensity ?? 0;
  return {
    radius: Math.min(20000, Math.max(5000, value * 45)),
    fillOpacity: Math.min(0.4, Math.max(0.1, value / 1000)),
    color: colorForIntensity(value),
    fillColor: colorForIntensity(value),
    weight: 0,
  };
};

export default function FireMap({ fires, showHeatLayer }) {
  return (
    <MapContainer center={[37.8, -96]} zoom={4} minZoom={2} className="map">
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <MarkerClusterGroup chunkedLoading>
        {fires.map((fire) => (
          <Marker
            key={fire.id}
            position={[fire.lat, fire.lng]}
            icon={markerIcon(fire.intensity ?? 0)}
          >
            <Popup>
              <div className="popup">
                <h4>{fire.region}</h4>
                <p>
                  <strong>Country:</strong> {fire.country}
                </p>
                <p>
                  <strong>Intensity:</strong> {fire.intensity ?? 'N/A'}
                </p>
                <p>
                  <strong>Observed:</strong> {format(new Date(fire.observedAt), 'PPpp')}
                </p>
                <p>
                  <strong>Source:</strong> {fire.source}
                </p>
              </div>
            </Popup>
          </Marker>
        ))}
      </MarkerClusterGroup>
      {showHeatLayer &&
        fires.map((fire) => (
          <Circle
            key={`heat-${fire.id}`}
            center={[fire.lat, fire.lng]}
            pathOptions={heatStyle(fire.intensity)}
          />
        ))}
    </MapContainer>
  );
}
