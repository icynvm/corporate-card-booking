"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useRef, useState, useEffect } from "react";
import { IMPACT_LOGO_BASE64 } from "@/lib/logo-base64";

const navItems = [
    { label: "Dashboard", href: "/dashboard", roles: ["admin", "user", "manager"], icon: (<svg xmlns="http://www.w3.org/2000/svg" className="size-[18px] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" /><rect x="14" y="14" width="7" height="7" /><rect x="3" y="14" width="7" height="7" /></svg>) },
    {
        label: "Master data",
        roles: ["admin", "manager", "user"],
        icon: (<svg xmlns="http://www.w3.org/2000/svg" className="size-[18px] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M4 7V4h16v3M4 11v-4m16 4v-4M4 11h16m-16 0v10h16V11m-16 4h16" /></svg>),
        subItems: [
            { label: "Projects", href: "/master-data/projects" },
            { label: "Events", href: "/master-data/events" },
            { label: "Account codes", href: "/master-data/accounts" },
            { label: "Credit cards", href: "/master-data/cards" }
        ]
    },
    {
        label: "Requests",
        roles: ["admin", "user", "manager"],
        icon: (<svg xmlns="http://www.w3.org/2000/svg" className="size-[18px] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9" /><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" /></svg>),
        subItems: [
            { label: "New request", href: "/request-form" },
            { label: "My requests", href: "/my-requests" },
        ]
    },
    {
        label: "Audit logs", href: "/audit-logs", roles: ["admin", "manager"], icon: (<svg xmlns="http://www.w3.org/2000/svg" className="size-[18px] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M17.133 12.632v-1.8a5.407 5.407 0 0 0-4.154-5.262.955.955 0 0 0 .021-.106V3.1a1 1 0 0 0-2 0v2.364a.933.933 0 0 0 .021.106 5.406 5.406 0 0 0-4.154 5.262v1.8C6.867 15.018 5 15.614 5 16.807 5 17.4 5 18 5.538 18h12.924C19 18 19 17.4 19 16.807c0-1.193-1.867-1.789-1.867-4.175Zm-13.267-.8a1 1 0 0 1-1-1 9.424 9.424 0 0 1 2.517-6.391A1.001 1.001 0 1 1 6.854 5.8a7.43 7.43 0 0 0-1.988 5.037 1 1 0 0 1-1 .995Zm16.268 0a1 1 0 0 1-1-1A7.431 7.431 0 0 0 17.146 5.8a1 1 0 0 1 1.471-1.354 9.424 9.424 0 0 1 2.517 6.391 1 1 0 0 1-1 .995ZM8.823 19a3.453 3.453 0 0 0 6.354 0H8.823Z" />
        </svg>)
    },
    { label: "Ads manager", href: "/ads-manager", roles: ["admin", "manager"], icon: (<svg xmlns="http://www.w3.org/2000/svg" className="size-[18px] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2" ry="2" /><line x1="8" y1="21" x2="16" y2="21" /><line x1="12" y1="17" x2="12" y2="21" /></svg>) },

    { label: "Email settings", href: "/email-settings", roles: ["admin"], icon: (<svg xmlns="http://www.w3.org/2000/svg" className="size-[18px] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" /><polyline points="22,6 12,13 2,6" /></svg>) },
    { label: "Profile", href: "/profile", roles: ["admin", "user", "manager"], icon: (<svg xmlns="http://www.w3.org/2000/svg" className="size-[18px] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>) },
    { label: "Admin panel", href: "/admin", roles: ["admin"], icon: (<svg xmlns="http://www.w3.org/2000/svg" className="size-[18px] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>) },
];

interface SidebarProps {
    isOpen: boolean;
    onClose: () => void;
    drawerOnly?: boolean;
}

export function Sidebar({ isOpen, onClose, drawerOnly = false }: SidebarProps) {
    const pathname = usePathname();
    const router = useRouter();
    const [userName, setUserName] = useState("Loading...");
    const [userDepartment, setUserDepartment] = useState("");
    const [userRole, setUserRole] = useState("");
    const [expandedItem, setExpandedItem] = useState<string | null>(null);
    const closeButton = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (isOpen) closeButton.current?.focus();
    }, [isOpen]);

    useEffect(() => {
        const getUser = async () => {
            try {
                const res = await fetch("/api/auth/me");
                if (res.ok) {
                    const data = await res.json();
                    if (data.user) {
                        setUserName(data.user.name);
                        setUserDepartment(data.user.department);
                        setUserRole(data.user.role);
                        return;
                    }
                }
                router.push("/login");
            } catch {
                setUserName("Offline");
            }
        };
        getUser();
    }, [router]);

    // Expand items if current path is a sub-item
    useEffect(() => {
        navItems.forEach(item => {
            if (item.subItems?.some(sub => pathname === sub.href)) {
                setExpandedItem(item.label);
            }
        });
    }, [pathname]);

    const handleLogout = async () => {
        await fetch("/api/auth/logout", { method: "POST" });
        router.push("/login");
        router.refresh();
    };

    return (
        <>
            {isOpen && (
                <div
                    className={`fixed inset-0 z-40 bg-gray-950/40 ${drawerOnly ? "" : "lg:hidden"}`}
                    onClick={onClose}
                />
            )}

            <aside id="app-sidebar" onKeyDown={event => { if (isOpen && event.key === "Escape") onClose(); }} className={`fixed inset-y-0 left-0 z-50 flex w-64 max-w-[85vw] flex-col border-r bg-white transition-transform duration-200 dark:border-gray-700 dark:bg-gray-900 ${drawerOnly ? "" : "lg:visible lg:translate-x-0"} ${isOpen ? "visible translate-x-0" : "invisible -translate-x-full"}`}>
                {/* Logo Header */}
                <div className="flex min-h-24 items-center justify-between border-b px-4 dark:border-gray-700">
                    <div className="flex items-center gap-3">
                        <Image src={IMPACT_LOGO_BASE64} alt="IMPACT" width={120} height={40} className="h-7 w-auto object-contain dark:rounded-sm dark:bg-white dark:px-1" />
                        <span className="text-sm font-semibold">Corporate Card Booking</span>
                    </div>
                    <button ref={closeButton} type="button" aria-label={drawerOnly ? "ปิดเมนู" : "Close navigation"} onClick={onClose} className={`rounded-lg p-1 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600 dark:text-gray-300 dark:hover:bg-gray-800 ${drawerOnly ? "" : "lg:hidden"}`}>
                        <svg xmlns="http://www.w3.org/2000/svg" className="size-[18px] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                            <line x1="18" y1="6" x2="6" y2="18"></line>
                            <line x1="6" y1="6" x2="18" y2="18"></line>
                        </svg>
                    </button>
                </div>

                {/* Navigation */}
                <nav aria-label="Main navigation" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
                    {navItems.map((item) => {
                        if (!item.roles.includes(userRole)) return null;

                        const isExpanded = expandedItem === item.label;
                        const hasSubItems = !!item.subItems;
                        const isActive = item.href ? pathname === item.href : item.subItems?.some(s => pathname === s.href);

                        return (
                            <div key={item.label} className="space-y-1">
                                {item.href ? (
                                    <Link
                                        href={item.href}
                                        onClick={onClose}
                                        aria-current={isActive ? "page" : undefined}
                                        className={`flex min-h-9 items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors ${isActive ? "bg-brand-50 font-semibold text-brand-800 dark:bg-gray-800 dark:text-brand-200" : "text-gray-700 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800"}`}
                                    >
                                        {item.icon}
                                        {item.label}
                                    </Link>
                                ) : (
                                    <button
                                        type="button"
                                        aria-expanded={isExpanded}
                                        onClick={() => setExpandedItem(isExpanded ? null : item.label)}
                                        className={`flex min-h-9 w-full items-center justify-between rounded-md px-3 py-2 text-sm transition-colors ${isActive && !isExpanded ? "bg-brand-50 font-semibold text-brand-800 dark:bg-gray-800 dark:text-brand-200" : "text-gray-700 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800"}`}
                                    >
                                        <div className="flex items-center gap-3">
                                            {item.icon}
                                            {item.label}
                                        </div>
                                        <svg
                                            xmlns="http://www.w3.org/2000/svg"
                                            className={`w-4 h-4 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}
                                            viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
                                        >
                                            <polyline points="6 9 12 15 18 9" />
                                        </svg>
                                    </button>
                                )}

                                {hasSubItems && isExpanded && (
                                    <div className="ml-5 space-y-1 border-l pl-3 dark:border-gray-700">
                                        {item.subItems.map((sub) => {
                                            const isSubActive = pathname === sub.href;
                                            return (
                                                <Link
                                                    key={sub.href}
                                                    href={sub.href}
                                                    onClick={onClose}
                                                    aria-current={isSubActive ? "page" : undefined}
                                                    className={`block rounded-md px-3 py-2 text-sm transition-colors ${isSubActive ? "bg-brand-50 font-semibold text-brand-800 dark:bg-gray-800 dark:text-brand-200" : "text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"}`}
                                                >
                                                    {sub.label}
                                                </Link>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </nav>

                {/* User Info & Sign out */}
                <div className="border-t p-4 dark:border-gray-700">
                    <div className="flex items-center gap-3 px-3 py-2 mb-2">
                        <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-gray-100 dark:bg-gray-800">
                            <span className="text-xs font-semibold text-gray-700 dark:text-gray-200">
                                {userName.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2) || "U"}
                            </span>
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-700 dark:text-gray-200 truncate">{userName}</p>
                            <p className="text-xs text-gray-400 dark:text-gray-300 truncate">{userDepartment} &middot; {userRole}</p>
                        </div>
                    </div>
                    <button
                        onClick={handleLogout}
                        className="flex min-h-9 w-full items-center gap-3 rounded-md px-3 py-2 text-sm text-gray-700 transition-colors hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                            <polyline points="16 17 21 12 16 7" />
                            <line x1="21" y1="12" x2="9" y2="12" />
                        </svg>
                        Sign out
                    </button>
                </div>
            </aside>
        </>
    );
}

