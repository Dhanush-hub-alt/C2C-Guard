import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import io from 'socket.io-client';
import { generateFogData } from '../services/fogService';
import { 
    subscribeToAccidentUpdates, 
    convertToAccidentAlert,
    fetchRecentAccidentLocations 
} from '../services/thingSpeakService';

const AlertContext = createContext();

export const useAlerts = () => useContext(AlertContext);

// Calculate distance between two points in km
const calculateDistanceKm = (lat1, lng1, lat2, lng2) => {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
};

export const AlertProvider = ({ children }) => {
    const [alerts, setAlerts] = useState([]);
    const [fogData, setFogData] = useState({ density: 0, level: 'Clear', visibility: 1000 });
    const [socket, setSocket] = useState(null);
    const [userLocation, setUserLocation] = useState(null);
    const [notifications, setNotifications] = useState([]);
    const processedAlertIdsRef = React.useRef(new Set());
    const audioContextRef = React.useRef(null);
    const userInteractedRef = React.useRef(false);

    // Track user interaction for audio
    useEffect(() => {
        const handleInteraction = () => {
            userInteractedRef.current = true;
            document.removeEventListener('click', handleInteraction);
            document.removeEventListener('keydown', handleInteraction);
        };
        document.addEventListener('click', handleInteraction);
        document.addEventListener('keydown', handleInteraction);
        return () => {
            document.removeEventListener('click', handleInteraction);
            document.removeEventListener('keydown', handleInteraction);
        };
    }, []);

    // Play sound effect
    const playSound = useCallback((type) => {
        // Only play sound after user interaction
        if (!userInteractedRef.current) return;
        
        try {
            // Reuse or create audio context
            if (!audioContextRef.current) {
                audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
            }
            
            const audioContext = audioContextRef.current;
            
            // Resume context if suspended
            if (audioContext.state === 'suspended') {
                audioContext.resume();
            }
            
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();

            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);

            if (type === 'alert') {
                // Urgent alert sound - higher pitch, multiple beeps
                oscillator.frequency.value = 880;
                oscillator.type = 'square';
                gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
            } else if (type === 'warning') {
                // Fog warning - single clean beep
                oscillator.frequency.value = 554.37; // C#5
                oscillator.type = 'sine';
                gainNode.gain.setValueAtTime(0.2, audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
                oscillator.start(audioContext.currentTime);
                oscillator.stop(audioContext.currentTime + 0.3);
                return; // Early return to avoid default timing
            } else {
                // Standard beep
                oscillator.frequency.value = 660;
                oscillator.type = 'sine';
                gainNode.gain.setValueAtTime(0.2, audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
            }

            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.5);
        } catch (e) {
            // Silently fail - don't log to avoid console spam
        }
    }, []);

    // Add notification
    const addNotification = useCallback((type, message, details = {}) => {
        const notification = {
            id: Date.now() + Math.random(),
            type,
            message,
            details,
            timestamp: new Date()
        };
        setNotifications(prev => [notification, ...prev.slice(0, 4)]); // Keep max 5
    }, []);

    // Dismiss notification
    const dismissNotification = useCallback((id) => {
        setNotifications(prev => prev.filter(n => n.id !== id));
    }, []);

    // Dismiss all notifications
    const dismissAllNotifications = useCallback(() => {
        setNotifications([]);
    }, []);

    // Check if user is within broadcast radius and initiate chain broadcast
    const handleNewAlert = useCallback((alert) => {
        const alertId = alert._id || `${alert.latitude}-${alert.longitude}-${alert.timestamp}`;

        // Prevent duplicate processing
        if (processedAlertIdsRef.current.has(alertId)) return;

        processedAlertIdsRef.current.add(alertId);
        setAlerts(prev => {
            // Prevent duplicate alerts
            const exists = prev.some(a => a._id === alert._id);
            if (exists) return prev;
            return [alert, ...prev];
        });

        // Play sound for high/critical impacts
        if (alert.impactLevel === 'High' || alert.impactLevel === 'Critical') {
            playSound('alert');
        } else {
            playSound('beep');
        }

        // Calculate distance and add notification
        let distance = null;
        if (userLocation && alert.location?.coordinates) {
            const distKm = calculateDistanceKm(
                userLocation.lat,
                userLocation.lng,
                alert.location.coordinates[1],
                alert.location.coordinates[0]
            );
            distance = distKm < 1 ? `${(distKm * 1000).toFixed(0)}m` : `${distKm.toFixed(2)}km`;
        }

        addNotification('accident', alert.message || 'Accident detected nearby!', {
            impactLevel: alert.impactLevel,
            distance: distance
        });

        // Request browser notification permission and show
        if (Notification.permission === 'granted') {
            new Notification('🚨 Accident Alert!', {
                body: `${alert.impactLevel} impact - ${distance ? distance + ' away' : 'Location detected'}`,
                icon: '/favicon.ico',
                tag: alertId,
            });
        } else if (Notification.permission !== 'denied') {
            Notification.requestPermission();
        }

        // Chain broadcasting: if within 1km, rebroadcast to others
        if (socket && userLocation && alert.location?.coordinates) {
            const distKm = calculateDistanceKm(
                userLocation.lat,
                userLocation.lng,
                alert.location.coordinates[1],
                alert.location.coordinates[0]
            );

            // If within 1km and not already a rebroadcast from self
            if (distKm <= 1 && !alert.rebroadcastedBy?.includes(socket.id)) {
                // Add hop count for chain tracking
                const rebroadcastData = {
                    ...alert,
                    hopCount: (alert.hopCount || 0) + 1,
                    rebroadcastedBy: [...(alert.rebroadcastedBy || []), socket.id]
                };

                // Only rebroadcast if hop count is reasonable (prevent infinite loops)
                if (rebroadcastData.hopCount <= 10) {
                    setTimeout(() => {
                        socket.emit('rebroadcast-alert', rebroadcastData);
                    }, 100 + Math.random() * 500); // Small delay to prevent flooding
                }
            }
        }
    }, []);

    // Initialize Socket and Location
    useEffect(() => {
        let connectionAttempts = 0;
        const newSocket = io('http://localhost:5000', {
            reconnection: true,
            reconnectionDelay: 1000,
            reconnectionDelayMax: 5000,
            reconnectionAttempts: 5,
            transports: ['polling', 'websocket']
        });
        setSocket(newSocket);

        newSocket.on('connect', () => {
            console.log('✅ Connected to socket server');
            connectionAttempts = 0;
        });

        newSocket.on('connect_error', (error) => {
            connectionAttempts++;
            // Only log after multiple attempts to avoid spam during initial connection
            if (connectionAttempts > 2) {
                console.warn('⚠️ Socket connection issue (attempt ' + connectionAttempts + ')');
            }
        });

        newSocket.on('disconnect', (reason) => {
            console.log('🔌 Socket disconnected:', reason);
        });

        newSocket.on('new-alert', handleNewAlert);

        // Request notification permission
        if ('Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission();
        }

        // Geolocation watcher
        let watchId;
        if (navigator.geolocation) {
            watchId = navigator.geolocation.watchPosition(
                (position) => {
                    setUserLocation({
                        lat: position.coords.latitude,
                        lng: position.coords.longitude
                    });
                },
                (error) => console.error('Location error:', error),
                { enableHighAccuracy: true, maximumAge: 10000, timeout: 5000 }
            );
        }

        return () => {
            newSocket.close();
            if (watchId) navigator.geolocation.clearWatch(watchId);
        };
    }, []);

    // Fog Generator (Randomized Timing)
    useEffect(() => {
        let timeoutId;

        const triggerFog = () => {
            const newFog = generateFogData();
            setFogData(newFog);

            // Alert for fog levels
            if (newFog.level !== 'Clear') {
                playSound('warning');
                addNotification('fog', `${newFog.level} detected! Visibility: ${newFog.visibility}m`, {
                    density: newFog.density
                });

                // Browser notification for fog
                if (Notification.permission === 'granted') {
                    new Notification(`🌫️ ${newFog.level} Warning!`, {
                        body: `Visibility reduced to ${newFog.visibility}m. Drive with caution.`,
                        icon: '/favicon.ico',
                    });
                }
            }

            // Schedule next one randomly between 30s and 90s (averages to ~1 min)
            const nextDelay = 30000 + Math.random() * 60000;
            timeoutId = setTimeout(triggerFog, nextDelay);
        };

        // Trigger first one after a small initial delay
        timeoutId = setTimeout(triggerFog, 2000);

        return () => clearTimeout(timeoutId);
    }, [playSound, addNotification]);

    // Accident Simulation Interval (Restored)
    useEffect(() => {
        const interval = setInterval(() => {
            // Only generate if user location is available
            if (!userLocation) return;

            // Generate a random accident within ~1km
            const randomLatOffset = (Math.random() - 0.5) * 0.015;
            const randomLngOffset = (Math.random() - 0.5) * 0.015;

            const impactLevels = ['Low', 'Medium', 'High', 'Critical'];
            const messages = [
                'Minor collision detected',
                'Vehicle stopped on lane',
                'Road obstruction ahead',
                'Multiple vehicle accident'
            ];

            const simulatedAlert = {
                _id: `sim-${Date.now()}`,
                location: {
                    type: 'Point',
                    coordinates: [userLocation.lng + randomLngOffset, userLocation.lat + randomLatOffset]
                },
                impactLevel: impactLevels[Math.floor(Math.random() * impactLevels.length)],
                message: messages[Math.floor(Math.random() * messages.length)],
                fogDensity: Math.floor(Math.random() * 100),
                timestamp: new Date().toISOString()
            };

            handleNewAlert(simulatedAlert);
        }, 120000); // 2 minutes

        return () => clearInterval(interval);
    }, [userLocation, handleNewAlert]);

    // ThingSpeak Integration - Enabled with Field 3 (Acc) logic
    useEffect(() => {
        console.log('🔗 Initializing ThingSpeak integration...');
        
        // Fetch recent accident locations on mount (where Acc = 1)
        const loadInitialData = async () => {
            try {
                const recentLocations = await fetchRecentAccidentLocations(50);
                if (recentLocations.length > 0) {
                    console.log(`📍 Found ${recentLocations.length} recent accidents from ThingSpeak (Acc=1)`);
                    recentLocations.forEach(location => {
                        const alert = convertToAccidentAlert(location);
                        handleNewAlert(alert);
                    });
                }
            } catch (error) {
                console.error('❌ Failed to load initial ThingSpeak data:', error);
            }
        };

        loadInitialData();

        // Subscribe to real-time updates (checking for Acc = 1)
        const unsubscribe = subscribeToAccidentUpdates((location) => {
            console.log('🚨 IoT Accident:', `Lat: ${location.latitude}, Lng: ${location.longitude}`);
            const alert = convertToAccidentAlert(location);
            handleNewAlert(alert);
        }, 10000); // Poll every 10 seconds

        return () => {
            unsubscribe();
        };
    }, [handleNewAlert]);

    const clearAlerts = () => {
        setAlerts([]);
        processedAlertIdsRef.current.clear();
    };

    const clearFogAlert = useCallback((newFogData = null) => {
        if (newFogData) {
            setFogData(newFogData);
        } else {
            setFogData({ density: 0, level: 'Clear', visibility: 1000 });
        }
    }, []);

    const reportAccident = async (data) => {
        // This would typically call the REST API
        // For now, socket is sufficient for demo
        if (socket) {
            socket.emit('report-accident', data);
        }
    };

    return (
        <AlertContext.Provider value={{
            alerts,
            fogData,
            userLocation,
            notifications,
            clearAlerts,
            clearFogAlert,
            reportAccident,
            dismissNotification,
            dismissAllNotifications,
            addNotification
        }}>
            {children}
        </AlertContext.Provider>
    );
};
