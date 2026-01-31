/**
 * ThingSpeak Service - Fetches GPS coordinates and accident data from ThingSpeak channel
 * Channel ID: 3242881
 * Field 1: Latitude
 * Field 2: Longitude
 * Field 3: Acc (Accident indicator - 1 means accident detected)
 */

const THINGSPEAK_CONFIG = {
    channelId: '3242881',
    readApiKey: 'UJBRW38TDZDSWHBU',
    baseUrl: 'https://api.thingspeak.com'
};

// Track processed accidents to avoid duplicates
const processedAccidents = new Set();

/**
 * Fetch the latest accident data from ThingSpeak
 * Only returns data if Field 3 (Acc) is 1
 * @returns {Promise<{latitude: number, longitude: number, timestamp: string, entryId: number}|null>}
 */
export const fetchLatestAccidentLocation = async () => {
    try {
        const url = `${THINGSPEAK_CONFIG.baseUrl}/channels/${THINGSPEAK_CONFIG.channelId}/feeds/last.json?api_key=${THINGSPEAK_CONFIG.readApiKey}`;
        
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error(`ThingSpeak API error: ${response.status}`);
        }
        
        const data = await response.json();
        
        // Check if Acc field (field3) is 1 (accident detected)
        const accValue = parseFloat(data.field3);
        if (accValue !== 1) {
            return null; // No accident detected
        }
        
        // Extract latitude and longitude from field1 and field2
        const latitude = parseFloat(data.field1);
        const longitude = parseFloat(data.field2);
        
        // Validate coordinates
        if (isNaN(latitude) || isNaN(longitude)) {
            console.warn('Invalid coordinates from ThingSpeak:', data);
            return null;
        }
        
        // Check if this accident was already processed
        const accidentId = `${data.entry_id}-${data.created_at}`;
        if (processedAccidents.has(accidentId)) {
            return null; // Already processed
        }
        
        // Mark as processed
        processedAccidents.add(accidentId);
        
        return {
            latitude,
            longitude,
            timestamp: data.created_at,
            entryId: data.entry_id,
            accValue
        };
    } catch (error) {
        console.error('Error fetching ThingSpeak data:', error);
        return null;
    }
};

/**
 * Fetch recent accident locations from ThingSpeak where Acc (field3) = 1
 * @param {number} results - Number of results to fetch (max 8000)
 * @returns {Promise<Array<{latitude: number, longitude: number, timestamp: string, entryId: number}>>}
 */
export const fetchRecentAccidentLocations = async (results = 100) => {
    try {
        const url = `${THINGSPEAK_CONFIG.baseUrl}/channels/${THINGSPEAK_CONFIG.channelId}/feeds.json?api_key=${THINGSPEAK_CONFIG.readApiKey}&results=${results}`;
        
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error(`ThingSpeak API error: ${response.status}`);
        }
        
        const data = await response.json();
        
        // Filter feeds where field3 (Acc) = 1 and map valid coordinates
        const locations = data.feeds
            .filter(feed => parseFloat(feed.field3) === 1) // Only accidents
            .map(feed => {
                const accidentId = `${feed.entry_id}-${feed.created_at}`;
                processedAccidents.add(accidentId); // Mark as processed
                
                return {
                    latitude: parseFloat(feed.field1),
                    longitude: parseFloat(feed.field2),
                    timestamp: feed.created_at,
                    entryId: feed.entry_id,
                    accValue: parseFloat(feed.field3)
                };
            })
            .filter(loc => !isNaN(loc.latitude) && !isNaN(loc.longitude));
        
        return locations;
    } catch (error) {
        console.error('Error fetching ThingSpeak data:', error);
        return [];
    }
};

/**
 * Subscribe to ThingSpeak channel for real-time updates
 * Uses polling mechanism (ThingSpeak doesn't have websockets)
 * @param {Function} callback - Callback function to handle new data
 * @param {number} interval - Polling interval in milliseconds (default: 15000ms = 15s)
 * @returns {Function} - Cleanup function to stop polling
 */
export const subscribeToAccidentUpdates = (callback, interval = 15000) => {
    let lastEntryId = 0;
    let isActive = true;
    
    const poll = async () => {
        if (!isActive) return;
        
        try {
            const location = await fetchLatestAccidentLocation();
            
            if (location && location.entryId > lastEntryId) {
                lastEntryId = location.entryId;
                callback(location);
            }
        } catch (error) {
            console.error('Polling error:', error);
        }
        
        if (isActive) {
            setTimeout(poll, interval);
        }
    };
    
    // Start polling
    poll();
    
    // Return cleanup function
    return () => {
        isActive = false;
    };
};

/**
 * Convert ThingSpeak location to accident alert format
 * @param {Object} location - ThingSpeak location data
 * @returns {Object} - Formatted accident alert
 */
export const convertToAccidentAlert = (location) => {
    return {
        _id: `thingspeak-${location.entryId}`,
        latitude: location.latitude,
        longitude: location.longitude,
        location: {
            type: 'Point',
            coordinates: [location.longitude, location.latitude]
        },
        impactLevel: 'Critical', // IoT device accident detection
        fogDensity: 'Unknown',
        message: 'Accident detected from IoT device',
        timestamp: location.timestamp,
        source: 'thingspeak',
        entryId: location.entryId
    };
};

export default {
    fetchLatestAccidentLocation,
    fetchRecentAccidentLocations,
    subscribeToAccidentUpdates,
    convertToAccidentAlert
};
