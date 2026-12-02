interface KPICardProps {
    title: string;
    value: string;
    emphasis?: boolean;
}

export function KPICard({ title, value, emphasis = false }: KPICardProps) {
    return (
        <div className={`rounded-xl border p-4 sm:p-5 ${emphasis ? "border-brand-700 bg-brand-800 text-white" : "glass-card"}`}>
            <p className={`text-sm ${emphasis ? "text-brand-100" : "text-gray-600 dark:text-gray-300"}`}>{title}</p>
            <p className="mt-2 break-words text-xl font-semibold sm:text-2xl">{value}</p>
        </div>
    );
}
