import Link from "next/link";

const workflow = [
    { title: "Request a card", detail: "Choose a card, add the event and submit your request", href: "/request-form" },
    { title: "Generate a PDF", detail: "Open a request to download its documents", href: "/my-requests" },
    { title: "Track expenses", detail: "Review approved budgets and receipts", href: "/dashboard" },
];

export default function HomePage() {
    return (
        <div className="space-y-8">
            <section className="glass-card grid items-center gap-8 p-6 sm:p-8 xl:grid-cols-[1.4fr_1fr]">
                <div>
                    <h1 className="max-w-xl text-3xl leading-tight sm:text-5xl">Corporate Card Booking System</h1>
                    <p className="mt-4 max-w-md text-base text-gray-600 dark:text-gray-300">Request a company card, track approvals and keep receipts with the request</p>
                    <div className="mt-6 flex flex-wrap gap-3">
                        <Link href="/request-form" className="btn-primary">New request</Link>
                        <Link href="/dashboard" className="btn-secondary">Dashboard</Link>
                    </div>
                </div>
                <div aria-hidden="true" className="hidden aspect-[1.65] max-w-sm flex-col justify-between rounded-2xl bg-brand-900 p-6 text-brand-100 xl:flex">
                    <span className="text-sm font-semibold">IMPACT</span>
                    <div>
                        <div className="mb-4 h-6 w-8 rounded border border-brand-300" />
                        <p className="font-mono text-sm">•••• &nbsp; •••• &nbsp; ••••</p>
                        <p className="mt-2 text-xl text-white">Corporate card</p>
                    </div>
                </div>
            </section>
            <div className="grid gap-3 md:grid-cols-3">
                {workflow.map(({ title, detail, href }) => (
                    <Link key={href} href={href} className="glass-card block p-5 transition-colors hover:border-brand-500">
                        <h2 className="text-base">{title}</h2>
                        <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">{detail}</p>
                    </Link>
                ))}
            </div>
        </div>
    );
}
