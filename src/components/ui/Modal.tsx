import * as React from "react";

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    children: React.ReactNode;
    maxWidth?: string;
}

export function Modal({ isOpen, onClose, title, children, maxWidth = "max-w-lg" }: ModalProps) {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-gray-950/40"
                onClick={onClose}
            />
            {/* Content */}
            <div role="dialog" aria-modal="true" aria-label={title} className={`relative glass-card p-0 w-full ${maxWidth} mx-4 shadow-lg overflow-hidden max-h-[90vh] flex flex-col`}>
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b dark:border-gray-700 sm:px-6">
                    <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100">{title}</h3>
                    <button
                        type="button"
                        aria-label="Close dialog"
                        onClick={onClose}
                        className="w-8 h-8 rounded-lg hover:bg-gray-100 dark:bg-gray-800/80 flex items-center justify-center transition-colors"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-gray-500 dark:text-gray-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <line x1="18" y1="6" x2="6" y2="18" />
                            <line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                    </button>
                </div>
                {/* Body */}
                <div className="p-4 sm:p-6 overflow-y-auto min-h-0 relative z-10">
                    {children}
                </div>
            </div>
        </div>
    );
}

