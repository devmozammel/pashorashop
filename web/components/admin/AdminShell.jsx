"use client";

import { useState, useEffect } from "react";
import AdminSidebar from "./AdminSidebar";
import AdminTopbar from "./AdminTopbar";

export default function AdminShell({ children, title, description, actions, fullBleed = false }) {
    const [isSidebarOpen, setSidebarOpen] = useState(true);
    const [isMobile, setIsMobile] = useState(false);

    useEffect(() => {
        const handleResize = () => {
            const mobile = window.innerWidth < 1024;
            setIsMobile(mobile);
            if (mobile) setSidebarOpen(false);
            else setSidebarOpen(true);
        };

        // Initial check
        handleResize();

        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    const toggleSidebar = () => setSidebarOpen(!isSidebarOpen);

    return (
        <div className="flex h-screen bg-slate-100/60 text-slate-900 font-sans overflow-hidden">
            {/* Sidebar */}
            <AdminSidebar isOpen={isSidebarOpen} setIsOpen={setSidebarOpen} isMobile={isMobile} />

            {/* Main Content Area */}
            <div className={`flex-1 flex flex-col min-w-0 transition-all duration-300 ${isSidebarOpen && !isMobile ? 'ml-64' : 'ml-0'}`}>
                <AdminTopbar toggleSidebar={toggleSidebar} />

                {fullBleed ? (
                    <main className="flex-1 min-h-0 overflow-hidden bg-white">
                        {children}
                    </main>
                ) : (
                    <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
                        <div className="container mx-auto max-w-7xl">
                            {/* Page Header (if title provided) */}
                            {title && (
                                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
                                    <div>
                                        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                                            {title}
                                        </h1>
                                        {description && (
                                            <p className="text-xs sm:text-sm text-slate-500 mt-1">
                                                {description}
                                            </p>
                                        )}
                                    </div>
                                    {actions && (
                                        <div className="flex items-center gap-2 flex-wrap">
                                            {actions}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Page Content */}
                            {children}
                        </div>
                    </main>
                )}
            </div>

            {/* Overlay for mobile navigation */}
            {isMobile && isSidebarOpen && (
                <div
                    className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-20 transition-opacity"
                    onClick={() => setSidebarOpen(false)}
                />
            )}
        </div>
    );
}
