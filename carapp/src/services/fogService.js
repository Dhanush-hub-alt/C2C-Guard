export const generateFogData = () => {
    // Fog density: 0 to 100
    // Visibility: in meters (low density = high visibility)

    const density = Math.floor(Math.random() * 101); // 0-100
    let level = 'Clear';
    if (density > 5) level = 'Mist';
    if (density > 60) level = 'Fog';
    if (density > 85) level = 'Dense Fog';

    // Inverse relationship roughly
    const visibility = Math.max(50, 1000 - (density * 10));

    return {
        density,
        level,
        visibility,
        timestamp: new Date()
    };
};
