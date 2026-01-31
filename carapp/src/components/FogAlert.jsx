import React from 'react';
import { useAlerts } from '../context/AlertContext';

const FogAlert = () => {
    const { fogData, clearFogAlert } = useAlerts();

    if (!fogData || fogData.level === 'Clear' || fogData.level === 'Mist') return null;

    const isHighAlert = fogData.level === 'Dense Fog';

    return (
        <div className={`
            fixed top-20 right-4 z-50 
            ${isHighAlert ? 'animate-shake' : 'animate-float'}
        `}>
            <div className={`
                p-5 rounded-2xl shadow-2xl max-w-sm
                bg-white/95 dark:bg-slate-900/95
                backdrop-blur-xl
                border-l-4
                ${isHighAlert
                    ? 'border-red-500 shadow-red-500/20'
                    : 'border-orange-500 shadow-orange-500/20'
                }
            `}>
                <div className="flex items-start gap-4">
                    <span className={`text-4xl ${isHighAlert ? 'animate-pulse' : ''}`}>
                        🌫️
                    </span>
                    <div className="flex-1">
                        <h4 className={`font-bold text-lg ${isHighAlert ? 'text-red-500' : 'text-orange-500'
                            }`}>
                            {fogData.level} Warning
                        </h4>
                        <div className="mt-2 space-y-1 text-sm">
                            <p className="text-slate-600 dark:text-slate-300">
                                <span className="text-slate-500">Density:</span>{' '}
                                <span className="font-semibold">{fogData.density}%</span>
                            </p>
                            <p className="text-slate-600 dark:text-slate-300">
                                <span className="text-slate-500">Visibility:</span>{' '}
                                <span className="font-semibold">{fogData.visibility}m</span>
                            </p>
                        </div>
                        {isHighAlert && (
                            <p className="mt-2 text-xs text-red-400">
                                ⚠️ Drive with extreme caution!
                            </p>
                        )}
                    </div>
                    <button
                        onClick={clearFogAlert}
                        className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"
                    >
                        <span className="text-slate-400 hover:text-slate-600 dark:hover:text-white">✕</span>
                    </button>
                </div>
            </div>
        </div>
    );
};

export default FogAlert;
