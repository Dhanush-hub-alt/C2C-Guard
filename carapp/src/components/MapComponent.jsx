import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Circle, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useTheme } from '../context/ThemeContext';
import { useAlerts } from '../context/AlertContext';

// Fix for default marker icons in Leaflet with React
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Network Status Component
const NetworkStatus = () => {
    const [isOnline, setIsOnline] = useState(navigator.onLine);

    useEffect(() => {
        const handleOnline = () => setIsOnline(true);
        const handleOffline = () => setIsOnline(false);

        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);

        return () => {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
        };
    }, []);

    if (isOnline) return null;

    return (
        <div style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            zIndex: 2000,
            backgroundColor: 'rgba(239, 68, 68, 0.9)', // Red warning
            color: 'white',
            padding: '12px 24px',
            borderRadius: '8px',
            fontWeight: 'bold',
            boxShadow: '0 4px 6px rgba(0,0,0,0.2)',
            textAlign: 'center',
            pointerEvents: 'none'
        }}>
            ⚠️ No Internet Connection<br />
            <span style={{ fontSize: '0.8em', fontWeight: 'normal' }}>Map tiles cannot load</span>
        </div>
    );
};

// Controls Component (Fullscreen)
const MapControls = ({ containerRef, center }) => {
    const map = useMap();
    const [isFullscreen, setIsFullscreen] = useState(false);

    // Initial Center only once
    useEffect(() => {
        if (center) {
            map.setView([center.lat, center.lng], 15);
        }
    }, []); // Empty dependency array = run only on mount

    const toggleFullscreen = () => {
        if (!containerRef.current) return;
        if (!document.fullscreenElement) {
            if (containerRef.current.requestFullscreen) containerRef.current.requestFullscreen();
            else if (containerRef.current.webkitRequestFullscreen) containerRef.current.webkitRequestFullscreen();
        } else {
            if (document.exitFullscreen) document.exitFullscreen();
            else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
        }
    };

    useEffect(() => {
        const handleChange = () => setIsFullscreen(!!document.fullscreenElement);
        document.addEventListener('fullscreenchange', handleChange);
        return () => document.removeEventListener('fullscreenchange', handleChange);
    }, []);

    return (
        <div style={{
            position: 'absolute',
            top: '10px',
            right: '10px', // Right side for standard controls
            zIndex: 1000,
            display: 'flex',
            flexDirection: 'column',
            gap: '8px'
        }}>
            {/* Fullscreen Button */}
            <button
                onClick={toggleFullscreen}
                title="Toggle Fullscreen"
                style={{
                    backgroundColor: 'white',
                    border: '2px solid rgba(0,0,0,0.2)',
                    borderRadius: '4px',
                    width: '34px',
                    height: '34px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    boxShadow: '0 1px 5px rgba(0,0,0,0.65)'
                }}
            >
                {isFullscreen ? (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#333" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3" />
                    </svg>
                ) : (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#333" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
                    </svg>
                )}
            </button>
        </div>
    );
};

const MapComponent = () => {
    const { alerts, userLocation } = useAlerts(); // Removed isDark to force consistent high-performance theme
    const [selectedAlert, setSelectedAlert] = useState(null);
    const mapContainerRef = useRef(null);

    // Default center if no user location
    const center = userLocation || { lat: 12.9716, lng: 77.5946 };

    // Standard OpenStreetMap - Best reliability
    const tileUrl = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
    const attribution = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

    const calculateDistance = (lat1, lon1, lat2, lon2) => {
        const R = 6371;
        const dLat = (lat2 - lat1) * Math.PI / 180;
        const dLon = (lon2 - lon1) * Math.PI / 180;
        const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    };

    // Custom Icons
    const userLocationIcon = L.divIcon({
        className: 'user-location-marker',
        html: `<div style="width: 24px; height: 24px; background: #0ea5e9; border: 2px solid white; border-radius: 50%; box-shadow: 0 0 10px rgba(14, 165, 233, 0.5);"></div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
    });

    const createAccidentIcon = (isCritical) => L.divIcon({
        className: 'accident-marker',
        html: `<div style="width: ${isCritical ? '28px' : '20px'}; height: ${isCritical ? '28px' : '20px'}; background: ${isCritical ? '#ef4444' : '#f97316'}; border: 2px solid white; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; font-size: 12px; font-weight: bold; box-shadow: 0 0 15px ${isCritical ? 'rgba(239, 68, 68, 0.6)' : 'rgba(249, 115, 22, 0.6)'};">⚠️</div>`,
        iconSize: [isCritical ? 28 : 20, isCritical ? 28 : 20],
        iconAnchor: [isCritical ? 14 : 10, isCritical ? 14 : 10],
    });

    return (
        <div
            ref={mapContainerRef}
            style={{
                width: '100%',
                height: '100%',
                minHeight: '280px',
                borderRadius: '12px',
                overflow: 'hidden',
                backgroundColor: '#e5e7eb',
                position: 'relative',
                zIndex: 1
            }}
        >
            <NetworkStatus />
            <MapContainer
                center={[center.lat, center.lng]}
                zoom={14}
                style={{ width: '100%', height: '100%', background: 'transparent' }}
                zoomControl={false} // Custom controls
                scrollWheelZoom={true}
                doubleClickZoom={true}
            >
                {/* Custom Controls inside MapContainer to access 'map' context */}
                <MapControls containerRef={mapContainerRef} center={userLocation} />

                <TileLayer
                    url={tileUrl}
                    attribution={attribution}
                    // CRITICAL PERFORMANCE SETTINGS:
                    maxNativeZoom={19}
                    maxZoom={28}
                    keepBuffer={30}         // Aggressively load tiles around view
                    updateWhenIdle={false}  // Load tiles *during* pan, do not wait for idle
                    updateWhenZooming={false} // Scale existing tiles during zoom animation
                    eventHandlers={{
                        tileerror: (e) => {
                            console.warn("Tile load failed:", e);
                        }
                    }}
                />

                {/* Markers */}
                {userLocation && (
                    <>
                        <Marker position={[userLocation.lat, userLocation.lng]} icon={userLocationIcon}>
                            <Popup>Your Location</Popup>
                        </Marker>
                        <Circle center={[userLocation.lat, userLocation.lng]} radius={30} pathOptions={{ fillColor: '#0ea5e9', fillOpacity: 0.1, color: '#0ea5e9', opacity: 0.3, weight: 1 }} />
                    </>
                )}

                {alerts.map((alert, idx) => {
                    const lat = alert.location?.coordinates?.[1] || alert.latitude;
                    const lng = alert.location?.coordinates?.[0] || alert.longitude;
                    if (!lat || !lng) return null;
                    const isCritical = alert.impactLevel === 'Critical' || alert.impactLevel === 'High';
                    return (
                        <React.Fragment key={alert._id || idx}>
                            <Marker position={[lat, lng]} icon={createAccidentIcon(isCritical)}>
                                <Popup>
                                    <div className="p-1 min-w-[150px]">
                                        <h4 className="font-bold text-red-600 text-sm mb-1">⚠️ {alert.impactLevel} Accident</h4>
                                        <div className="space-y-1 text-xs">
                                            {alert.fogDensity && <p><strong>Fog:</strong> {alert.fogDensity}</p>}
                                            {userLocation && <p><strong>Distance:</strong> {calculateDistance(userLocation.lat, userLocation.lng, lat, lng).toFixed(2)} km</p>}
                                            {alert.message && <p className="text-gray-600 italic mt-1">{alert.message}</p>}
                                        </div>
                                    </div>
                                </Popup>
                            </Marker>
                            <Circle center={[lat, lng]} radius={1000} pathOptions={{ fillColor: isCritical ? '#ef4444' : '#f97316', fillOpacity: 0.1, color: isCritical ? '#ef4444' : '#f97316', opacity: 0.5, weight: 2, dashArray: '10, 5' }} />
                        </React.Fragment>
                    );
                })}
            </MapContainer>
        </div>
    );
};

export default MapComponent;
