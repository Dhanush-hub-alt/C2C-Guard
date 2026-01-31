import React, { useState } from 'react';
import { useAlerts } from '../context/AlertContext';
import { useTheme } from '../context/ThemeContext';
import MapComponent from '../components/MapComponent';
import AlertCard from '../components/AlertCard';
import FogginessSection from '../components/FogginessSection';
import NotificationPopup from '../components/NotificationPopup';
// SVG Icons as components
const AlertIcon = ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
        <line x1="12" y1="9" x2="12" y2="13" />
        <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
);

const LocationIcon = ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
        <circle cx="12" cy="10" r="3" />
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

const Dashboard = () => {
    const { alerts, clearAlerts, userLocation, fogData, notifications, dismissNotification, dismissAllNotifications } = useAlerts();
    const { isDark, toggleTheme } = useTheme();
    const [activeTab, setActiveTab] = useState('alerts');

    const tabs = [
        { id: 'alerts', label: 'Alerts', icon: AlertIcon, count: alerts.length },
        { id: 'location', label: 'Location', icon: LocationIcon },
        { id: 'fogginess', label: 'Fogginess', icon: FogIcon }
    ];

    return (
        <div className="h-screen max-h-screen bg-animated relative flex flex-col overflow-hidden">
            {/* Main Content */}
            <div className="flex-1 relative z-10 p-3 sm:p-4 md:p-6 lg:p-8 flex flex-col overflow-hidden">
                {/* Notification Popup */}
                <NotificationPopup
                    notifications={notifications}
                    onDismiss={dismissNotification}
                    onDismissAll={dismissAllNotifications}
                />

                {/* Premium Header */}
                <header className="glass-panel-premium p-3 sm:p-4 md:p-6 mb-3 sm:mb-4 md:mb-6 flex items-center justify-center relative">
                    <div className="text-center">
                        <h1 className="text-2xl xs:text-3xl sm:text-4xl md:text-5xl font-bold tracking-tighter font-title text-sky-600 dark:text-sky-400 leading-tight">
                            C2C GUARD
                        </h1>
                        <p className="text-[9px] xs:text-[10px] sm:text-xs md:text-sm text-zinc-500 dark:text-zinc-400 font-bold tracking-[0.2em] sm:tracking-[0.3em] uppercase font-display opacity-90 -mt-1">
                            Accident Alert System
                        </p>
                    </div>

                    {/* Theme Toggle Button - Positioned to the right */}
                    <div className="absolute right-2 xs:right-3 sm:right-6 md:right-8">
                        <button
                            onClick={toggleTheme}
                            className="theme-toggle-btn w-10 h-10 xs:w-12 xs:h-12 sm:w-14 sm:h-14 flex items-center justify-center shadow-lg transition-transform hover:scale-110 active:scale-95 touch-manipulation"
                            aria-label="Toggle theme"
                        >
                            <span className="text-lg xs:text-xl sm:text-2xl">
                                {isDark ? '☀️' : '🌙'}
                            </span>
                        </button>
                    </div>
                </header>

                {/* Navigation Tabs */}
                <div className="glass-panel-premium p-1 xs:p-1.5 sm:p-2 mb-3 sm:mb-4 md:mb-6">
                    <div className="flex gap-1 xs:gap-1.5 sm:gap-2">
                        {tabs.map((tab) => {
                            const IconComponent = tab.icon;
                            return (
                                <button
                                    key={tab.id}
                                    onClick={() => setActiveTab(tab.id)}
                                    className={`tab-button-premium flex items-center gap-1.5 xs:gap-2 sm:gap-3 flex-1 justify-center py-3 xs:py-3.5 sm:py-4 md:py-5 px-2 xs:px-3 sm:px-5 md:px-8 touch-manipulation ${activeTab === tab.id ? 'active' : ''}`}
                                >
                                    <IconComponent className="w-6 h-6 xs:w-7 xs:h-7 sm:w-8 sm:h-8" />
                                    <span className="hidden xs:inline text-xs sm:text-sm md:text-lg font-bold">{tab.label}</span>
                                    {tab.count !== undefined && tab.count > 0 && (
                                        <span className={`
                                            min-w-[20px] xs:min-w-[24px] sm:min-w-[32px] h-5 xs:h-6 sm:h-8 px-1.5 xs:px-2 sm:px-3 rounded-full text-[10px] xs:text-xs sm:text-sm font-black flex items-center justify-center font-display
                                            ${activeTab === tab.id
                                                ? 'bg-white/20 text-white'
                                                : 'bg-gradient-to-r from-red-500 to-red-700 text-white'
                                            }
                                        `}>
                                            {tab.count}
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Main Content Area */}
                <div className="flex-1 overflow-hidden min-h-0">
                    {/* Alerts Tab */}
                    {activeTab === 'alerts' && (
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-4 md:gap-6 h-full">
                            {/* Alerts List */}
                            <div className="lg:col-span-1 glass-panel-premium p-3 xs:p-4 sm:p-5 flex flex-col h-full overflow-hidden">
                                <div className="flex justify-between items-center mb-3 xs:mb-4 pb-2 xs:pb-3 border-b border-red-200 dark:border-red-900/30">
                                    <h2 className="text-lg xs:text-xl sm:text-2xl md:text-3xl font-bold text-slate-800 dark:text-white flex items-center gap-2 xs:gap-3 sm:gap-4 font-display">
                                        <AlertIcon className="w-6 h-6 xs:w-7 xs:h-7 sm:w-8 sm:h-8 md:w-10 md:h-10" />
                                        <span className="text-sm xs:text-base sm:text-lg md:text-xl lg:text-2xl">LIVE ALERTS</span>
                                    </h2>
                                    <button onClick={clearAlerts} className="clear-btn font-black text-xs xs:text-sm px-2 xs:px-3 sm:px-4 py-1.5 xs:py-2 bg-slate-100 dark:bg-slate-800 rounded-lg touch-manipulation active:scale-95 transition-transform">
                                        CLEAR
                                    </button>
                                </div>

                                <div className="flex-1 overflow-y-auto custom-scrollbar pr-2">
                                    {alerts.length === 0 ? (
                                        <div className="text-center py-8 sm:py-12">
                                            <div className="w-20 h-20 sm:w-24 sm:h-24 mx-auto mb-4 sm:mb-6 bg-gradient-to-br from-green-100 to-emerald-100 dark:from-green-500/20 dark:to-emerald-600/20 rounded-full flex items-center justify-center border border-green-300 dark:border-green-500/30">
                                                <svg className="w-10 h-10 sm:w-12 sm:h-12 text-green-600 dark:text-green-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                                                    <path d="M9 12l2 2 4-4" />
                                                </svg>
                                            </div>
                                            <p className="text-lg sm:text-xl font-bold text-slate-700 dark:text-zinc-300 font-display">
                                                ALL CLEAR
                                            </p>
                                            <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-500 mt-2">
                                                Monitoring for incidents...
                                            </p>
                                            <div className="mt-4 sm:mt-6 flex justify-center gap-2">
                                                <span className="w-2 h-2 bg-red-500 rounded-full"></span>
                                                <span className="w-2 h-2 bg-red-500 rounded-full"></span>
                                                <span className="w-2 h-2 bg-red-500 rounded-full"></span>
                                            </div>
                                        </div>
                                    ) : (
                                        alerts.map((alert, idx) => (
                                            <AlertCard
                                                key={alert._id || idx}
                                                alert={alert}
                                                userLocation={userLocation}
                                            />
                                        ))
                                    )}
                                </div>

                                {/* Stats Footer */}
                                <div className="mt-3 xs:mt-4 pt-2 xs:pt-3 border-t border-sky-200 dark:border-sky-900/30">
                                    <div className="grid grid-cols-2 gap-2 xs:gap-2.5 sm:gap-3">
                                        <div className="stat-card">
                                            <span className="stat-label text-[10px] xs:text-xs">INCIDENTS</span>
                                            <span className={`stat-value text-xl xs:text-2xl sm:text-3xl ${alerts.length > 0 ? 'text-sky-600 dark:text-sky-500' : 'text-green-600 dark:text-green-500'}`}>
                                                {alerts.length}
                                            </span>
                                        </div>
                                        <div className="stat-card">
                                            <span className="stat-label text-[10px] xs:text-xs">RADIUS</span>
                                            <span className="stat-value text-xl xs:text-2xl sm:text-3xl text-sky-600 dark:text-sky-400">1 KM</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Map Section */}
                            <div className="lg:col-span-2 glass-panel-premium p-2 xs:p-2.5 sm:p-3 relative h-full flex flex-col overflow-hidden">
                                <div className="flex-1 w-full rounded-lg xs:rounded-xl sm:rounded-2xl overflow-hidden border border-sky-200 dark:border-sky-900/30 min-h-[280px] xs:min-h-[320px] sm:min-h-[350px] md:min-h-[400px]">
                                    <MapComponent />
                                </div>

                            </div>
                        </div>
                    )}

                    {/* Location Tab */}
                    {activeTab === 'location' && (
                        <div className="glass-panel-premium p-2 sm:p-3 relative h-full flex flex-col overflow-hidden">
                            <div className="flex-1 w-full rounded-xl sm:rounded-2xl overflow-hidden border border-sky-200 dark:border-sky-900/30">
                                <MapComponent />
                            </div>






                        </div>
                    )}

                    {/* Fogginess Tab */}
                    {activeTab === 'fogginess' && (
                        <div className="h-full overflow-hidden">
                            <FogginessSection />
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
