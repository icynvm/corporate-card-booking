"use client";

import Link from "next/link";

const managementOptions = [
    {
        title: "Events",
        description: "Manage event IDs and their default account codes",
        href: "/master-data/events",
        icon: (
            <svg xmlns="http://www.w3.org/2000/svg" className="size-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
                <line x1="12" y1="22.08" x2="12" y2="12" />
            </svg>
        )
    },
    {
        title: "Account codes",
        description: "Manage account codes used in card requests",
        href: "/master-data/accounts",
        icon: (
            <svg xmlns="http://www.w3.org/2000/svg" className="size-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="1" x2="12" y2="23" />
                <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
            </svg>
        )
    },
    {
        title: "Credit cards",
        description: "Manage the cards available for requests",
        href: "/master-data/cards",
        icon: (
            <svg xmlns="http://www.w3.org/2000/svg" className="size-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
                <line x1="1" y1="10" x2="23" y2="10" />
            </svg>
        )
    }
];

export default function MasterDataOverviewPage() {
    return (
        <div className="max-w-4xl space-y-6">
            <div>
                <h1 className="text-3xl font-semibold text-gray-800 dark:text-gray-100 mb-2">
                    Master data
                </h1>
                <p className="text-gray-500 dark:text-gray-300">
                    Manage the events, account codes and cards used in requests
                </p>
            </div>

            <ul className="glass-card divide-y dark:divide-gray-700">
                {managementOptions.map(({ title, description, href, icon }) => (
                    <li key={href}>
                        <Link href={href} className="grid grid-cols-[20px_1fr_16px] items-center gap-4 rounded-lg p-4 transition-colors hover:bg-gray-50 dark:hover:bg-gray-800 sm:p-5">
                            <span className="text-gray-600 dark:text-gray-300" aria-hidden="true">{icon}</span>
                            <span>
                                <span className="block font-semibold">{title}</span>
                                <span className="mt-1 block text-sm text-gray-600 dark:text-gray-300">{description}</span>
                            </span>
                            <svg aria-hidden="true" className="size-4 text-gray-600 dark:text-gray-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M5 12h14m-7-7 7 7-7 7" />
                            </svg>
                        </Link>
                    </li>
                ))}
            </ul>
        </div>
    );
}
