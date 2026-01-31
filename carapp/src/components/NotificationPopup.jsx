import React, { useState, useEffect } from 'react';

// Icons
const AlertIcon = ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
        <line x1="12" y1="9" x2="12" y2="13" />
        <line x1="12" y1="17" x2="12.01" y2="17" />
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

const InfoIcon = ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="16" x2="12" y2="12" />
        <line x1="12" y1="8" x2="12.01" y2="8" />
    </svg>
);

const LocationIcon = ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
        <circle cx="12" cy="10" r="3" />
    </svg>
);

const NotificationPopup = ({ notifications, onDismiss, onDismissAll }) => {
    return (
        <div className="fixed top-4 right-4 z-50 space-y-3 max-w-md">
            {notifications.map((notification) => (
                <NotificationItem
                    key={notification.id}
                    notification={notification}
                    onDismiss={onDismiss}
                />
            ))}

            {notifications.length > 1 && (
                <button
                    onClick={onDismissAll}
                    className="w-full py-2 text-sm text-slate-500 hover:text-white hover:bg-slate-700/50 rounded-xl"
                >
                    Dismiss All ({notifications.length})
                </button>
            )}
        </div>
    );
};

const NotificationItem = ({ notification, onDismiss }) => {
    useEffect(() => {
        // Auto-dismiss after 8 seconds
        const timer = setTimeout(() => {
            onDismiss(notification.id);
        }, 8000);

        return () => clearTimeout(timer);
    }, []);

    const getNotificationStyles = () => {
        switch (notification.type) {
            case 'accident':
                return {
                    bg: 'bg-white/95 dark:bg-slate-900/95',
                    border: 'border-l-4 border-red-500',
                    Icon: AlertIcon,
                    iconColor: 'text-red-500',
                    title: 'Accident Alert!'
                };
            case 'fog':
                return {
                    bg: 'bg-white/95 dark:bg-slate-900/95',
                    border: 'border-l-4 border-slate-500',
                    Icon: FogIcon,
                    iconColor: 'text-slate-500',
                    title: 'Fog Warning!'
                };
            default:
                return {
                    bg: 'bg-white/95 dark:bg-slate-900/95',
                    border: 'border-l-4 border-blue-500',
                    Icon: InfoIcon,
                    iconColor: 'text-blue-500',
                    title: 'Notification'
                };
        }
    };

    const styles = getNotificationStyles();
    const Icon = styles.Icon;

    return (
        <div
            className={`
                ${styles.bg} ${styles.border}
                p-4 rounded-2xl 
                backdrop-blur-xl
                shadow-2xl shadow-black/20
            `}
        >
            <div className="flex items-start gap-3">
                <span className={`text-2xl flex-shrink-0 ${styles.iconColor}`}>
                    <Icon className="w-8 h-8" />
                </span>
                <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                        <h4 className="font-bold text-slate-800 dark:text-white text-sm">
                            {styles.title}
                        </h4>
                        <button
                            onClick={() => onDismiss(notification.id)}
                            className="text-slate-400 hover:text-slate-600 dark:hover:text-white"
                        >
                            ✕
                        </button>
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 line-clamp-2">
                        {notification.message}
                    </p>
                    {notification.details && (
                        <div className="mt-2 flex flex-wrap gap-2">
                            {notification.details.impactLevel && (
                                <span className={`text-xs px-2 py-0.5 rounded-full ${notification.details.impactLevel === 'Critical' ? 'bg-red-500/20 text-red-500' :
                                    notification.details.impactLevel === 'High' ? 'bg-orange-500/20 text-orange-500' :
                                        'bg-yellow-500/20 text-yellow-500'
                                    }`}>
                                    {notification.details.impactLevel}
                                </span>
                            )}
                            {notification.details.distance && (
                                <span className="text-xs px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-500 flex items-center gap-1">
                                    <LocationIcon className="w-3 h-3" />
                                    {notification.details.distance}
                                </span>
                            )}
                        </div>
                    )}
                    <p className="text-xs text-slate-400 mt-2">
                        {new Date(notification.timestamp).toLocaleTimeString()}
                    </p>
                </div>
            </div>
        </div>
    );
};

export default NotificationPopup;
