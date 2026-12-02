"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState, useEffect } from "react";
import { Sidebar } from "./Sidebar";
import { IdleTimer } from "@/components/auth/IdleTimer";
import logo from "../../../public/images/impact-logo.png";

const navbarLinks = [
    { href: "/dashboard", label: "คำขอใช้บัตร" },
    { href: "/my-requests", label: "คำขอของฉัน" },
    { href: "/master-data", label: "ข้อมูลหลัก" },
];

export function AppLayout({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const isPublicPage = ["/login", "/register", "/privacy-policy", "/approval-result"].includes(pathname);
    const isRequestPage = pathname === "/request-form" || pathname.startsWith("/request/");
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const menuButton = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        setSidebarOpen(false);
    }, [pathname]);

    if (isPublicPage) {
        return <main className="min-h-screen">{children}</main>;
    }

    const closeSidebar = () => {
        if (sidebarOpen) menuButton.current?.focus();
        setSidebarOpen(false);
    };

    return (
        <div className="min-h-screen">
            <IdleTimer />
            <Sidebar isOpen={sidebarOpen} onClose={closeSidebar} />

            <header className="relative z-30 flex min-h-14 items-center gap-3 border-b bg-white px-4 dark:border-gray-700 dark:bg-gray-900 sm:px-6 lg:px-8">
                <button
                    ref={menuButton}
                    type="button"
                    onClick={() => setSidebarOpen(true)}
                    aria-label="เปิดเมนู"
                    aria-controls="app-sidebar"
                    aria-expanded={sidebarOpen}
                    className="grid size-10 place-items-center rounded-lg text-gray-700 hover:bg-gray-100 dark:text-gray-100 dark:hover:bg-gray-800"
                >
                    <svg aria-hidden="true" className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                        <path d="M4 6h16M4 12h16M4 18h16" />
                    </svg>
                </button>
                <Link href="/dashboard" className="flex items-center gap-3 text-sm font-semibold">
                    <Image src={logo} alt="IMPACT" sizes="90px" className="h-auto w-20 object-contain dark:rounded-sm dark:bg-white dark:p-1" />
                </Link>
                <nav lang="th" aria-label="เมนูหลัก" className="ml-auto hidden items-center gap-1 sm:flex">
                    {navbarLinks.map(({ href, label }) => {
                        const isCurrentPage = pathname === href;
                        const isActive = isCurrentPage || pathname.startsWith(`${href}/`) || (href === "/dashboard" && isRequestPage);

                        return (
                            <Link
                                key={href}
                                href={href}
                                aria-current={isCurrentPage ? "page" : isActive ? "location" : undefined}
                                className={`rounded-md px-3 py-2 text-sm ${isActive ? "bg-brand-50 font-semibold text-brand-800 dark:bg-gray-800 dark:text-brand-200" : "hover:bg-gray-100 dark:hover:bg-gray-800"}`}
                            >
                                {label}
                            </Link>
                        );
                    })}
                </nav>
            </header>

            <main className="mx-auto min-w-0 max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
                {children}
            </main>
        </div>
    );
}
