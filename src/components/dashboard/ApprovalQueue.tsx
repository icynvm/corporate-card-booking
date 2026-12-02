import Link from "next/link";
import type { RequestRecord } from "@/lib/types";
import { RequestStatus } from "@/types/enums";

export const QUEUE_STATUS_LABELS: Record<RequestStatus, string> = {
    [RequestStatus.DRAFT]: "ฉบับร่าง",
    [RequestStatus.PENDING_APPROVAL]: "รออนุมัติ",
    [RequestStatus.APPROVED]: "อนุมัติแล้ว",
    [RequestStatus.ACTIVE]: "กำลังใช้งาน",
    [RequestStatus.COMPLETED]: "เสร็จสิ้น",
    [RequestStatus.REJECTED]: "ไม่อนุมัติ",
    [RequestStatus.CANCELLED]: "ยกเลิก",
};

const columns = [
    { label: "รออนุมัติ", statuses: [RequestStatus.PENDING_APPROVAL], accent: "border-amber-600 dark:border-amber-400" },
    { label: "อนุมัติแล้ว", statuses: [RequestStatus.APPROVED, RequestStatus.ACTIVE], accent: "border-emerald-600 dark:border-emerald-400" },
    { label: "เสร็จสิ้น", statuses: [RequestStatus.COMPLETED], accent: "border-gray-300 dark:border-gray-700" },
];

const baht = new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" });

function QueueCard({ request }: { request: RequestRecord }) {
    const receiptCount = request.receipts?.length ?? 0;
    const hasReceiptStep = [RequestStatus.APPROVED, RequestStatus.ACTIVE, RequestStatus.COMPLETED].includes(request.status);

    return (
        <Link
            href={`/request/${request.id}`}
            className="glass-card grid gap-2 p-4 transition-colors hover:border-brand-500 dark:hover:border-brand-300"
        >
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <span className="break-all font-mono text-xs text-brand-700 dark:text-brand-200">{request.req_id}</span>
                <span className="whitespace-nowrap text-sm font-semibold">{baht.format(request.amount)}</span>
            </div>
            <div className="min-w-0">
                <h3 className="break-words text-base">{request.project_name || request.event_id || "คำขอใช้บัตร"}</h3>
                {request.objective && <p className="line-clamp-2 break-words text-sm text-gray-600 dark:text-gray-300">{request.objective}</p>}
            </div>
            <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-gray-600 dark:text-gray-300">
                <span>{QUEUE_STATUS_LABELS[request.status] || request.status}</span>
                {hasReceiptStep && <span>{receiptCount ? `มีใบเสร็จ ${receiptCount} ฉบับ` : "ยังไม่มีใบเสร็จ"}</span>}
            </div>
        </Link>
    );
}

export function ApprovalQueue({ requests }: { requests: RequestRecord[] }) {
    const otherRequests = requests.filter(request => !columns.some(column => column.statuses.includes(request.status)));

    if (!requests.length) {
        return <p className="glass-card p-6 text-center text-sm text-gray-600 dark:text-gray-300">ไม่พบคำขอตามตัวกรองนี้</p>;
    }

    return (
        <div className="space-y-6">
            <div className="grid gap-5 md:grid-cols-3">
                {columns.map(column => {
                    const entries = requests.filter(request => column.statuses.includes(request.status));
                    return (
                        <section key={column.label} aria-label={column.label} className={`min-w-0 border-t-2 pt-3 ${column.accent}`}>
                            <h2 className="mb-3 flex items-center justify-between gap-2 text-base">
                                {column.label}
                                <span className="text-xs font-normal text-gray-500 dark:text-gray-300">{entries.length} คำขอ</span>
                            </h2>
                            <div className="space-y-3">
                                {entries.map(request => <QueueCard key={request.id} request={request} />)}
                                {!entries.length && <p className="text-sm text-gray-500 dark:text-gray-300">ไม่มีคำขอในขั้นนี้</p>}
                            </div>
                        </section>
                    );
                })}
            </div>
            {!!otherRequests.length && (
                <section aria-label="สถานะอื่น" className="border-t pt-4 dark:border-gray-700">
                    <h2 className="mb-3 text-base">สถานะอื่น <span className="ml-2 text-xs font-normal text-gray-500 dark:text-gray-300">{otherRequests.length} คำขอ</span></h2>
                    <div className="grid gap-3 md:grid-cols-3">
                        {otherRequests.map(request => <QueueCard key={request.id} request={request} />)}
                    </div>
                </section>
            )}
        </div>
    );
}
