import React, { useState, useEffect } from 'react';
import { useAlerts } from '../context/AlertContext';

// Icons
const FogIconBig = ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 14h16" />
        <path d="M4 10h16" />
        <path d="M4 6h16" />
        <path d="M4 18h16" />
    </svg>
);

const EyeIcon = ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
        <circle cx="12" cy="12" r="3" />
    </svg>
);

const ChartIcon = ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="18" y1="20" x2="18" y2="10" />
        <line x1="12" y1="20" x2="12" y2="4" />
        <line x1="6" y1="20" x2="6" y2="14" />
    </svg>
);

const WarningIcon = ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
        <line x1="12" y1="9" x2="12" y2="13" />
        <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
);

const RefreshIcon = ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="23 4 23 10 17 10" />
        <polyline points="1 20 1 14 7 14" />
        <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
    </svg>
);

const SparklesIcon = ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
    </svg>
);

const HistoryIcon = ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="12 8 12 12 14 14" />
        <path d="M3.05 11a9 9 0 1 1 .5 4m-.5 5v-5h5" />
    </svg>
);

const TrashIcon = ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="3 6 5 6 21 6" />
        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
        <line x1="10" y1="11" x2="10" y2="17" />
        <line x1="14" y1="11" x2="14" y2="17" />
    </svg>
);

const FogginessSection = () => {
    const { fogData, clearFogAlert } = useAlerts();
    const [fogHistory, setFogHistory] = useState([]);

    useEffect(() => {
        if (fogData && fogData.level !== 'Clear') {
            setFogHistory(prev => {
                // Prevent duplicate entries for the same timestamp if the generator is fast
                if (prev.length > 0 && prev[0].timestamp === fogData.timestamp) return prev;
                return [{ ...fogData, id: Date.now() }, ...prev].slice(0, 50);
            });
        }
    }, [fogData?.timestamp]);

    const getFogColor = (level) => {
        switch (level) {
            case 'Dense Fog': return 'from-red-500 to-red-600';
            case 'Fog': return 'from-orange-500 to-orange-600';
            case 'Mist': return 'from-yellow-500 to-yellow-600';
            default: return 'from-green-500 to-green-600';
        }
    };

    const handleClearEntry = (id) => {
        setFogHistory(prev => {
            const updated = prev.filter(item => item.id !== id);

            // If we cleared the most recent entry, update the current fog status
            if (prev[0]?.id === id) {
                if (updated.length > 0) {
                    clearFogAlert(updated[0]);
                } else {
                    clearFogAlert();
                }
            }
            return updated;
        });
    };

    const getVisibilityStatus = (visibility) => {
        if (visibility < 100) return { text: 'DANGER', color: 'text-red-500' };
        if (visibility < 300) return { text: 'POOR', color: 'text-orange-500' };
        if (visibility < 500) return { text: 'LOW', color: 'text-yellow-500' };
        if (visibility < 800) return { text: 'FAIR', color: 'text-sky-500' };
        return { text: 'GOOD', color: 'text-green-500' };
    };

    const visStatus = getVisibilityStatus(fogData?.visibility || 1000);

    return (
        <div className="flex flex-col lg:grid lg:grid-cols-2 gap-4 sm:gap-6 animate-slide-up h-full overflow-hidden">
            {/* Current Fog Status */}
            <div className="glass-panel-premium p-4 sm:p-5 flex flex-col lg:h-full">
                <div className="flex items-center justify-between mb-4 sm:mb-6">
                    <h3 className="text-2xl sm:text-4xl font-bold text-slate-800 dark:text-white flex items-center gap-3 sm:gap-4 font-display">
                        <FogIconBig className="w-12 h-12 sm:w-16 sm:h-16 text-sky-500" />
                        <span>FOG STATUS</span>
                    </h3>
                </div>

                {/* Fog Density Meter */}
                <div className="mb-8 sm:mb-10">
                    <div className="flex justify-between items-center mb-3 px-1">
                        <span className="text-sm sm:text-base font-bold text-slate-500 dark:text-zinc-400 tracking-wider">DENSITY LEVEL</span>
                        <span className="font-bold text-slate-800 dark:text-white text-xl sm:text-3xl">{fogData?.density || 0}%</span>
                    </div>
                    <div className="fog-meter h-5 sm:h-7">
                        <div
                            className={`fog-meter-fill bg-sky-500`}
                            style={{ width: `${fogData?.density || 0}%` }}
                        />
                    </div>
                    <div className="flex justify-between text-xs sm:text-sm text-slate-400 dark:text-zinc-500 mt-3 font-medium">
                        <span>CLEAR</span>
                        <span>DENSE</span>
                    </div>
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-2 gap-4 sm:gap-6 overflow-y-auto lg:overflow-visible">
                    <div className="stat-card items-center text-center p-4 sm:p-6">
                        <EyeIcon className="w-8 h-8 sm:w-10 sm:h-10 text-sky-500 mb-2" />
                        <span className="stat-label text-xs sm:text-sm">VISIBILITY</span>
                        <span className="stat-value text-2xl sm:text-4xl text-slate-800 dark:text-white">
                            {fogData?.visibility || 1000}<span className="text-base sm:text-xl font-normal text-slate-500 ml-1">m</span>
                        </span>
                    </div>
                    <div className="stat-card items-center text-center p-4 sm:p-6">
                        <ChartIcon className="w-8 h-8 sm:w-10 sm:h-10 text-sky-500 mb-2" />
                        <span className="stat-label text-xs sm:text-sm">STATUS</span>
                        <span className={`stat-value text-2xl sm:text-4xl ${visStatus.color}`}>
                            {visStatus.text}
                        </span>
                    </div>
                    <div className="stat-card items-center text-center p-4 sm:p-6">
                        <WarningIcon className="w-8 h-8 sm:w-10 sm:h-10 text-sky-500 mb-2" />
                        <span className="stat-label text-xs sm:text-sm">ALERT</span>
                        <span className={`stat-value text-2xl sm:text-4xl ${fogData?.level === 'Dense Fog' ? 'text-red-500' :
                            fogData?.level === 'Fog' ? 'text-orange-500' :
                                fogData?.level === 'Mist' ? 'text-yellow-500' : 'text-green-500'
                            }`}>
                            {fogData?.level === 'Dense Fog' ? 'HIGH' :
                                fogData?.level === 'Fog' ? 'MED' :
                                    fogData?.level === 'Mist' ? 'LOW' : 'NONE'}
                        </span>
                    </div>
                    <div className="stat-card items-center text-center p-4 sm:p-6">
                        <RefreshIcon className="w-8 h-8 sm:w-10 sm:h-10 text-sky-500 mb-2" />
                        <span className="stat-label text-xs sm:text-sm">UPDATE</span>
                        <span className="stat-value text-xl sm:text-3xl text-slate-600 dark:text-zinc-300">
                            {fogData?.timestamp ? new Date(fogData.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--:--'}
                        </span>
                    </div>
                </div>
            </div>

            {/* Fog History */}
            <div className="glass-panel-premium p-4 sm:p-5 flex flex-col flex-1 lg:h-full min-h-0 overflow-hidden">
                <div className="flex justify-between items-center mb-5 sm:mb-8">
                    <h3 className="text-2xl sm:text-3xl font-bold text-slate-800 dark:text-white flex items-center gap-3 font-display">
                        <HistoryIcon className="w-8 h-8 text-sky-500" />
                        <span>HISTORY LOG</span>
                    </h3>
                    <button
                        onClick={() => {
                            setFogHistory([]);
                            clearFogAlert();
                        }}
                        className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs sm:text-sm font-bold text-slate-600 dark:text-zinc-300 rounded-lg transition-all uppercase tracking-widest border border-sky-100 dark:border-sky-900/30"
                    >
                        CLEAR LOGS
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto custom-scrollbar pr-1 min-h-0">
                    {fogHistory.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-center py-12">
                            <SparklesIcon className="w-12 h-12 text-slate-200 dark:text-slate-800 mb-4" />
                            <p className="text-slate-400 dark:text-zinc-600 font-medium">No fog events recorded</p>
                        </div>
                    ) : (
                        <div className="space-y-2">
                            {fogHistory.map((fog) => (
                                <div
                                    key={fog.id}
                                    className="flex items-center justify-between p-5 sm:p-6 rounded-2xl border border-sky-100 dark:border-sky-500/10 bg-slate-50/50 dark:bg-slate-900/50 hover:border-sky-300 transition-colors shadow-sm"
                                >
                                    <div className="flex items-center gap-5 sm:gap-6">
                                        <div className={`w-4 h-4 rounded-full bg-gradient-to-r ${getFogColor(fog.level)}`} />
                                        <div>
                                            <p className="font-bold text-lg sm:text-xl text-slate-800 dark:text-white">{fog.level}</p>
                                            <p className="text-sm sm:text-base text-slate-500">{fog.density}% • {fog.visibility}m</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        <span className="text-sm sm:text-base font-medium text-slate-400">
                                            {new Date(fog.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        </span>
                                        <button
                                            onClick={() => handleClearEntry(fog.id)}
                                            className="p-2 text-slate-400 hover:text-red-500 transition-colors"
                                            title="Clear notification"
                                        >
                                            <TrashIcon className="w-5 h-5" />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default FogginessSection;
