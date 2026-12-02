"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState, useEffect } from "react";
import { Sidebar } from "./Sidebar";
import { IdleTimer } from "@/components/auth/IdleTimer";
import logo from "../../../public/images/impact-logo.png";

export function AppLayout({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const isPublicPage = ["/login", "/register", "/privacy-policy", "/approval-result"].includes(pathname);
    const isDashboard = pathname === "/dashboard";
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
        <div className={`min-h-screen ${isDashboard ? "" : "lg:pl-64"}`}>
            <IdleTimer />
            <Sidebar isOpen={sidebarOpen} onClose={closeSidebar} drawerOnly={isDashboard} />

            <header className={`z-30 flex min-h-14 items-center gap-3 border-b bg-white px-4 dark:border-gray-700 dark:bg-gray-900 ${isDashboard ? "relative sm:px-6 lg:px-8" : "sticky top-0 lg:hidden"}`}>
                <button
                    ref={menuButton}
                    type="button"
                    onClick={() => setSidebarOpen(true)}
                    aria-label={isDashboard ? "เปิดเมนู" : "Open navigation"}
                    aria-controls="app-sidebar"
                    aria-expanded={sidebarOpen}
                    className="grid size-10 place-items-center rounded-lg text-gray-700 hover:bg-gray-100 dark:text-gray-100 dark:hover:bg-gray-800"
                >
                    <svg aria-hidden="true" className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                        <path d="M4 6h16M4 12h16M4 18h16" />
                    </svg>
                </button>
                {isDashboard ? (
                    <>
                        <Link href="/dashboard" className="flex items-center gap-3 text-sm font-semibold">
                            <Image src={logo} alt="IMPACT" sizes="90px" className="h-auto w-20 object-contain dark:rounded-sm dark:bg-white dark:p-1" />
                            <span className="border-l pl-3 dark:border-gray-700">Corporate Card</span>
                        </Link>
                        <nav lang="th" aria-label="เมนูหลัก" className="ml-auto hidden items-center gap-1 sm:flex">
                            <Link href="/dashboard" aria-current="page" className="rounded-md bg-brand-50 px-3 py-2 text-sm font-semibold text-brand-800 dark:bg-gray-800 dark:text-brand-200">คำขอใช้บัตร</Link>
                            <Link href="/my-requests" className="rounded-md px-3 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-800">คำขอของฉัน</Link>
                            <Link href="/master-data" className="rounded-md px-3 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-800">ข้อมูลหลัก</Link>
                        </nav>
                    </>
                ) : <span className="text-sm font-semibold">Corporate Card Booking</span>}
            </header>

            <main className="mx-auto min-w-0 max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
                {children}
            </main>
        </div>
    );
}
