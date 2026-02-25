import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GoogleMap, useJsApiLoader, Marker, Circle, InfoWindow } from '@react-google-maps/api';
import { useTheme } from '../context/ThemeContext';
import { useAlerts } from '../context/AlertContext';

// Google Maps API Key
const GOOGLE_MAPS_API_KEY = 'AIzaSyDVhhoomD9f4Ze2150cLRM4sGUEtaTnQTQ';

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
            backgroundColor: 'rgba(239, 68, 68, 0.9)',
            color: 'white',
            padding: '12px 24px',
            borderRadius: '8px',
            fontWeight: 'bold',
            boxShadow: '0 4px 6px rgba(0,0,0,0.2)',
            textAlign: 'center',
            pointerEvents: 'none'
        }}>
            ⚠️ No Internet Connection<br />
            <span style={{ fontSize: '0.8em', fontWeight: 'normal' }}>Map cannot load</span>
        </div>
    );
};

const MapComponent = () => {
    const { alerts, userLocation } = useAlerts();
    const [selectedMarker, setSelectedMarker] = useState(null);
    const [map, setMap] = useState(null);
    const mapContainerRef = useRef(null);
    const [isFullscreen, setIsFullscreen] = useState(false);

    // Load Google Maps
    const { isLoaded, loadError } = useJsApiLoader({
        id: 'google-map-script',
        googleMapsApiKey: GOOGLE_MAPS_API_KEY
    });

    // Default center if no user location
    const center = userLocation || { lat: 12.9716, lng: 77.5946 };

    // Map container style
    const containerStyle = {
        width: '100%',
        height: '100%',
        minHeight: '280px',
        borderRadius: '12px',
        position: 'relative'
    };

    // Map options - Enable all standard Google Maps controls
    const mapOptions = {
        disableDefaultUI: false,
        zoomControl: true,
        mapTypeControl: true,
        scaleControl: true,
        streetViewControl: true,
        rotateControl: true,
        fullscreenControl: true,
        gestureHandling: 'greedy',
        clickableIcons: true,
        keyboardShortcuts: true,
        draggable: true,
        scrollwheel: true,
        disableDoubleClickZoom: false
    };

    // Center map on user location when it changes
    useEffect(() => {
        if (map && userLocation) {
            map.panTo(userLocation);
        }
    }, [map, userLocation]);

    const onLoad = useCallback((map) => {
        setMap(map);
        console.log('Google Maps loaded successfully');
        console.log('Map instance:', map);
        console.log('Is draggable:', map.get('draggable'));
    }, []);

    const onUnmount = useCallback(() => {
        setMap(null);
    }, []);

    // Calculate distance between two points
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

    // Fullscreen toggle
    const toggleFullscreen = () => {
        if (!mapContainerRef.current) return;
        if (!document.fullscreenElement) {
            if (mapContainerRef.current.requestFullscreen) {
                mapContainerRef.current.requestFullscreen();
            } else if (mapContainerRef.current.webkitRequestFullscreen) {
                mapContainerRef.current.webkitRequestFullscreen();
            }
        } else {
            if (document.exitFullscreen) {
                document.exitFullscreen();
            } else if (document.webkitExitFullscreen) {
                document.webkitExitFullscreen();
            }
        }
    };

    useEffect(() => {
        const handleChange = () => setIsFullscreen(!!document.fullscreenElement);
        document.addEventListener('fullscreenchange', handleChange);
        return () => document.removeEventListener('fullscreenchange', handleChange);
    }, []);

    // Create custom marker icon URL with improved design
    const createMarkerIcon = (color, size, isPulsing = false) => {
        const svg = `
            <svg width="${size}" height="${size * 1.4}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 34">
                <defs>
                    <filter id="shadow" x="-50%" y="-50%" width="200%" height="200%">
                        <feGaussianBlur in="SourceAlpha" stdDeviation="2"/>
                        <feOffset dx="0" dy="2" result="offsetblur"/>
                        <feComponentTransfer>
                            <feFuncA type="linear" slope="0.3"/>
                        </feComponentTransfer>
                        <feMerge>
                            <feMergeNode/>
                            <feMergeNode in="SourceGraphic"/>
                        </feMerge>
                    </filter>
                </defs>
                <!-- Pin body -->
                <path d="M12 2C7.6 2 4 5.6 4 10c0 6 8 14 8 14s8-8 8-14c0-4.4-3.6-8-8-8z" 
                    fill="${color}" 
                    stroke="white" 
                    stroke-width="2"
                    filter="url(#shadow)"
                    ${isPulsing ? 'opacity="0.9"' : ''}
                />
                <!-- Inner circle -->
                <circle cx="12" cy="10" r="4" 
                    fill="white" 
                    opacity="0.9"
                />
                <!-- Warning icon -->
                <text x="12" y="13" 
                    font-size="8" 
                    font-weight="bold"
                    text-anchor="middle" 
                    fill="${color}">!</text>
            </svg>
        `;
        return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
    };

    // Create user location icon (only when Google Maps is loaded)
    const getUserIcon = () => {
        if (!isLoaded || !window.google || !window.google.maps) return null;
        
        return {
            url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
                <svg width="24" height="24" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="12" cy="12" r="10" fill="#0ea5e9" stroke="white" stroke-width="2"/>
                </svg>
            `),
            scaledSize: new window.google.maps.Size(24, 24),
            anchor: new window.google.maps.Point(12, 12)
        };
    };

    if (loadError) {
        return (
            <div style={{
                width: '100%',
                height: '100%',
                minHeight: '280px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: '#fee2e2',
                borderRadius: '12px',
                padding: '20px',
                textAlign: 'center'
            }}>
                <div>
                    <p style={{ color: '#dc2626', fontWeight: 'bold', fontSize: '18px' }}>❌ Map Load Error</p>
                    <p style={{ color: '#991b1b', fontSize: '14px', marginTop: '8px' }}>
                        Failed to load Google Maps. Please check your API key.
                    </p>
                </div>
            </div>
        );
    }

    if (!isLoaded) {
        return (
            <div style={{
                width: '100%',
                height: '100%',
                minHeight: '280px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: '#e5e7eb',
                borderRadius: '12px'
            }}>
                <div style={{ textAlign: 'center' }}>
                    <div style={{
                        width: '40px',
                        height: '40px',
                        border: '4px solid #0ea5e9',
                        borderTopColor: 'transparent',
                        borderRadius: '50%',
                        animation: 'spin 1s linear infinite',
                        margin: '0 auto 12px'
                    }}></div>
                    <p style={{ color: '#6b7280', fontWeight: '500' }}>Loading Map...</p>
                </div>
            </div>
        );
    }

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
                position: 'relative'
            }}
        >
            <NetworkStatus />
            
            {/* Fullscreen Button */}
            <button
                onClick={toggleFullscreen}
                title="Toggle Fullscreen"
                style={{
                    position: 'absolute',
                    top: '10px',
                    right: '10px',
                    zIndex: 10,
                    backgroundColor: 'white',
                    border: '2px solid rgba(0,0,0,0.2)',
                    borderRadius: '4px',
                    width: '40px',
                    height: '40px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    boxShadow: '0 1px 5px rgba(0,0,0,0.65)',
                    pointerEvents: 'auto'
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

            <GoogleMap
                mapContainerStyle={containerStyle}
                center={center}
                zoom={14}
                onUnmount={onUnmount}
                options={mapOptions}
                clickableIcons={true}
            >
                {/* User Location Marker */}
                {userLocation && isLoaded && window.google && window.google.maps && (
                    <>
                        <Marker
                            position={userLocation}
                            icon={getUserIcon()}
                            title="Your Location"
                            onClick={() => setSelectedMarker({ type: 'user', data: userLocation })}
                        />
                        <Circle
                            center={userLocation}
                            radius={30}
                            options={{
                                fillColor: '#0ea5e9',
                                fillOpacity: 0.1,
                                strokeColor: '#0ea5e9',
                                strokeOpacity: 0.3,
                                strokeWeight: 1
                            }}
                        />
                    </>
                )}

                {/* Accident Markers - Including ThingSpeak */}
                {alerts.map((alert, idx) => {
                        const lat = alert.location?.coordinates?.[1] || alert.latitude;
                        const lng = alert.location?.coordinates?.[0] || alert.longitude;
                        if (!lat || !lng) return null;
                        
                        const isCritical = alert.impactLevel === 'Critical' || alert.impactLevel === 'High';
                        const isThingSpeak = alert.source === 'thingspeak';
                        // IoT device accidents are red, others are orange/red based on severity
                        const markerColor = isThingSpeak ? '#dc2626' : (isCritical ? '#ef4444' : '#f97316');
                        const markerSize = isThingSpeak ? 40 : (isCritical ? 35 : 28);
                        
                        const position = { lat, lng };

                        return (
                            <React.Fragment key={alert._id || idx}>
                                {isLoaded && window.google && (
                                    <Marker
                                        position={position}
                                        icon={{
                                            url: createMarkerIcon(markerColor, markerSize, isThingSpeak),
                                            scaledSize: new window.google.maps.Size(markerSize, markerSize * 1.4),
                                            anchor: new window.google.maps.Point(markerSize / 2, markerSize * 1.4)
                                        }}
                                        onClick={() => setSelectedMarker({ type: 'accident', data: alert, position })}
                                        animation={isThingSpeak ? window.google.maps.Animation.BOUNCE : null}
                                        zIndex={isThingSpeak ? 1000 : 100}
                                    />
                                )}
                            </React.Fragment>
                    );
                })}

                {/* InfoWindow for selected marker */}
                {selectedMarker && (
                    <InfoWindow
                        position={selectedMarker.type === 'user' ? selectedMarker.data : selectedMarker.position}
                        onCloseClick={() => setSelectedMarker(null)}
                    >
                        <div style={{ padding: '4px', minWidth: '150px' }}>
                            {selectedMarker.type === 'user' ? (
                                <div>
                                    <h4 style={{ fontWeight: 'bold', color: '#0ea5e9', fontSize: '14px', marginBottom: '4px' }}>
                                        📍 Your Location
                                    </h4>
                                    <p style={{ fontSize: '12px', color: '#6b7280' }}>
                                        Lat: {selectedMarker.data.lat.toFixed(6)}<br />
                                        Lng: {selectedMarker.data.lng.toFixed(6)}
                                    </p>
                                </div>
                            ) : (
                                <div>
                                    <h4 style={{ fontWeight: 'bold', color: '#dc2626', fontSize: '14px', marginBottom: '4px' }}>
                                        ⚠️ {selectedMarker.data.impactLevel} Accident
                                        {selectedMarker.data.source === 'thingspeak' && (
                                            <span style={{
                                                marginLeft: '4px',
                                                fontSize: '10px',
                                                backgroundColor: '#dc2626',
                                                color: 'white',
                                                padding: '2px 4px',
                                                borderRadius: '3px'
                                            }}>GPS</span>
                                        )}
                                    </h4>
                                    <div style={{ fontSize: '12px', lineHeight: '1.5' }}>
                                        {selectedMarker.data.fogDensity && (
                                            <p><strong>Fog:</strong> {selectedMarker.data.fogDensity}</p>
                                        )}
                                        {userLocation && (
                                            <p>
                                                <strong>Distance:</strong>{' '}
                                                {calculateDistance(
                                                    userLocation.lat,
                                                    userLocation.lng,
                                                    selectedMarker.position.lat,
                                                    selectedMarker.position.lng
                                                ).toFixed(2)} km
                                            </p>
                                        )}
                                        {selectedMarker.data.message && (
                                            <p style={{ color: '#6b7280', fontStyle: 'italic', marginTop: '4px' }}>
                                                {selectedMarker.data.message}
                                            </p>
                                        )}
                                        {selectedMarker.data.source === 'thingspeak' && (
                                            <p style={{ color: '#9ca3af', fontSize: '10px', marginTop: '4px' }}>
                                                Source: ThingSpeak GPS Tracking
                                            </p>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    </InfoWindow>
                )}
            </GoogleMap>
        </div>
    );
};

export default MapComponent;
