import React from 'react';

// Icons
const AlertCircleIcon = ({ className, color }) => (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" stroke="none">
        <circle cx="12" cy="12" r="10" className={color} />
    </svg>
);

const FogIcon = ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 14h16" />
        <path d="M4 10h16" />
        <path d="M4 6h16" />
        <path d="M4 18h16" />
    </svg>
);

const MessageIcon = ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
);

const MapPinIcon = ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
        <circle cx="12" cy="10" r="3" />
    </svg>
);

const ArrowRightIcon = ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="5" y1="12" x2="19" y2="12" />
        <polyline points="12 5 19 12 12 19" />
    </svg>
);

const AlertCard = ({ alert, userLocation }) => {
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

    const getImpactStyles = (level) => {
        switch (level) {
            case 'Critical':
                return { card: 'alert-card-critical', badge: 'badge-danger', color: 'text-red-600' };
            case 'High':
                return { card: 'alert-card-high', badge: 'badge-warning', color: 'text-orange-500' };
            case 'Medium':
                return { card: 'alert-card-medium', badge: 'badge-warning', color: 'text-yellow-500' };
            default:
                return { card: 'alert-card-low', badge: 'badge-info', color: 'text-sky-500' };
        }
    };

    const styles = getImpactStyles(alert.impactLevel);
    const alertLat = alert.location?.coordinates?.[1] || alert.latitude;
    const alertLng = alert.location?.coordinates?.[0] || alert.longitude;

    const distance = userLocation && alertLat && alertLng
        ? calculateDistance(userLocation.lat, userLocation.lng, alertLat, alertLng)
        : null;

    const mapsUrl = `https://www.google.com/maps?q=${alertLat},${alertLng}`;

    return (
        <div className={`alert-card ${styles.card} relative z-10`}>
            {/* Header */}
            <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3 sm:gap-5">
                    <AlertCircleIcon className={`w-8 h-8 sm:w-10 sm:h-10 ${styles.color}`} color={styles.color} />
                    <div>
                        <span className={`badge text-xs sm:text-base px-3 py-1 ${styles.badge}`}>
                            {alert.impactLevel || 'UNKNOWN'}
                        </span>
                        {distance !== null && (
                            <p className="text-sm sm:text-lg font-black text-slate-800 dark:text-white mt-1.5 font-display flex items-center gap-2">
                                <span className="text-sky-500">DISTANCE:</span>
                                {distance < 1 ? `${(distance * 1000).toFixed(0)}m` : `${distance.toFixed(2)} km`}
                            </p>
                        )}
                    </div>
                </div>
                <span className="text-sm sm:text-base font-bold text-slate-500 dark:text-zinc-400 font-display">
                    {alert.timestamp ? new Date(alert.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'NOW'}
                </span>
            </div>

            {/* Coordinates */}
            <div className="grid grid-cols-2 gap-3 sm:gap-5 mb-5 text-sm sm:text-base">
                <div className="flex flex-col items-center p-4 sm:p-5 rounded-2xl bg-sky-50 dark:bg-sky-500/10 border border-sky-100 dark:border-sky-500/20 shadow-sm">
                    <span className="text-xs sm:text-sm font-black text-sky-600 dark:text-sky-400 font-display mb-1.5 tracking-tighter">LATITUDE</span>
                    <span className="text-lg sm:text-2xl font-mono font-black text-sky-700 dark:text-sky-300">
                        {alertLat?.toFixed(4) || 'N/A'}
                    </span>
                </div>
                <div className="flex flex-col items-center p-4 sm:p-5 rounded-2xl bg-sky-50 dark:bg-sky-500/10 border border-sky-100 dark:border-sky-500/20 shadow-sm">
                    <span className="text-xs sm:text-sm font-black text-sky-600 dark:text-sky-400 font-display mb-1.5 tracking-tighter">LONGITUDE</span>
                    <span className="text-lg sm:text-2xl font-mono font-black text-sky-700 dark:text-sky-300">
                        {alertLng?.toFixed(4) || 'N/A'}
                    </span>
                </div>
            </div>

            {/* Info Row */}
            <div className="flex flex-wrap items-center gap-3 sm:gap-4 mb-5">
                {alert.fogDensity && (
                    <div className="flex items-center gap-2 bg-white/70 dark:bg-black/40 border border-blue-200 dark:border-blue-900/40 px-3 py-1.5 rounded-full shadow-sm">
                        <FogIcon className="w-4 h-4 sm:w-5 sm:h-5 text-sky-500" />
                        <span className="text-sm sm:text-base font-bold text-slate-700 dark:text-zinc-200">{alert.fogDensity}% Fog</span>
                    </div>
                )}
                {alert.message && (
                    <div className="flex items-center gap-2 bg-white/70 dark:bg-black/40 border border-blue-200 dark:border-blue-900/40 px-3 py-1.5 rounded-full shadow-sm">
                        <MessageIcon className="w-4 h-4 sm:w-5 sm:h-5 text-sky-500" />
                        <span className="text-sm sm:text-base font-bold text-slate-700 dark:text-zinc-200">{alert.message}</span>
                    </div>
                )}
            </div>

            {/* Action */}
            <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-3 sm:gap-4 text-sm sm:text-lg font-black bg-sky-500 text-white hover:bg-sky-600 font-display px-6 py-3 rounded-xl shadow-lg transition-all transform hover:scale-[1.02]"
            >
                <MapPinIcon className="w-5 h-5 sm:w-6 sm:h-6" />
                <span>OPEN IN GOOGLE MAPS</span>
                <ArrowRightIcon className="w-5 h-5 sm:w-6 sm:h-6" />
            </a>
        </div>
    );
};

export default AlertCard;
