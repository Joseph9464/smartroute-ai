import 'leaflet/dist/leaflet.css';
import { Fragment } from 'react';
import { useEffect, useState } from 'react';
import { MapContainer, Marker, Polyline, Popup, useMap } from 'react-leaflet';
import { divIcon, latLngBounds } from 'leaflet';
import type { VehicleRoute } from '../workspace';

const colors = ['#006960', '#1d55b2', '#7543a4', '#a8432c', '#966000', '#6f4a37'];

function FitRoutes({ routes }: { routes: VehicleRoute[] }) {
  const map = useMap();
  useEffect(() => {
    const bounds = latLngBounds(routes.flatMap(route =>
      route.route.map(({ latitude, longitude }): [number, number] => [latitude, longitude])));
    function fit() {
      if (bounds.isValid()) map.fitBounds(bounds, { padding: [30, 30], maxZoom: 15, animate: false });
    }
    fit();
    const observer = new ResizeObserver(() => { map.invalidateSize({ pan: false }); fit(); });
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [map, routes]);
  return null;
}

function stopIcon(color: string, depot: boolean) {
  return divIcon({
    className: 'route-marker',
    html: `<span class="${depot ? 'depot-marker' : ''}" style="background:${color}"></span>`,
    iconSize: [18, 18],
  });
}

export function RouteMap({ routes }: { routes: VehicleRoute[] }) {
  const [active, setActive] = useState<number | null>(null);
  const depot = routes[0].route[0];
  return (
    <>
      <MapContainer center={[depot.latitude, depot.longitude]} zoom={12} scrollWheelZoom={false}
        attributionControl={false} zoomAnimation={false} fadeAnimation={false} className="route-map">
        <FitRoutes routes={routes} />
        <Marker position={[depot.latitude, depot.longitude]} icon={stopIcon('#15273b', true)} alt="Depot" title="Depot">
          <Popup>Depot · start and end of all routes</Popup>
        </Marker>
        {routes.map(({ vehicle_id, route }, index) => {
          if (active !== null && active !== vehicle_id) return null;
          const color = colors[index % colors.length];
          return (
            <Fragment key={vehicle_id}>
              <Polyline positions={route.map(point => [point.latitude, point.longitude])}
                pathOptions={{ color, weight: 4, opacity: 0.85 }}
                eventHandlers={{ click: () => setActive(vehicle_id) }} />
              {route.slice(1, -1).map((point, index) => (
                <Marker key={point.customer_id} position={[point.latitude, point.longitude]}
                  icon={stopIcon(color, false)} alt={`Customer ${point.customer_id}`} title={`Customer ${point.customer_id}`}>
                  <Popup>
                    <strong>Customer {point.customer_id}</strong><br />
                    Vehicle {vehicle_id + 1} · Stop {index + 1}<br />
                    Demand: {point.demand} units<br />
                    Estimated arrival: {point.arrival_time.toFixed(1)} min
                  </Popup>
                </Marker>
              ))}
            </Fragment>
          );
        })}
      </MapContainer>
      <div className="map-filters" role="group" aria-label="Filter routes">
        <button type="button" aria-pressed={active === null} onClick={() => setActive(null)}>All vehicles</button>
        {routes.map((route, index) => (
          <button type="button" key={route.vehicle_id} aria-pressed={active === route.vehicle_id}
            onClick={() => setActive(active === route.vehicle_id ? null : route.vehicle_id)}>
            <span style={{ backgroundColor: colors[index % colors.length] }} />Vehicle {route.vehicle_id + 1}
          </button>
        ))}
      </div>
      <details className="stop-list">
        <summary>Route stop sequences</summary>
        {routes.filter(route => active === null || active === route.vehicle_id).map(route => (
          <p key={route.vehicle_id}><strong>Vehicle {route.vehicle_id + 1}</strong> · {route.route.map(point => point.customer_id || 'Depot').join(' → ')}</p>
        ))}
      </details>
    </>
  );
}
