"use client";

import Link from "next/link";
import { useState, useEffect, useMemo } from "react";
import { ApprovalQueue, QUEUE_STATUS_LABELS } from "@/components/dashboard/ApprovalQueue";
import { KPICard } from "@/components/ui/KPICard";
import { RequestsTable } from "@/components/dashboard/RequestsTable";
import { ReceiptUploadModal } from "@/components/dashboard/ReceiptUploadModal";
import { SignedUploadModal } from "@/components/dashboard/SignedUploadModal";
import type { RequestRecord } from "@/lib/types";
import { ToastContainer, AlertSeverity } from "@/components/ui/MuiAlert";

const formatBaht = new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" }).format;

export default function DashboardPage() {
    const [requests, setRequests] = useState<RequestRecord[]>([]);
    const [filterStatus, setFilterStatus] = useState("");
    const [filterBilling, setFilterBilling] = useState("");
    const [filterProject, setFilterProject] = useState("");
    const [filterStartDate, setFilterStartDate] = useState("");
    const [filterEndDate, setFilterEndDate] = useState("");
    const [receiptModalOpen, setReceiptModalOpen] = useState(false);
    const [signedModalOpen, setSignedModalOpen] = useState(false);
    const [selectedRequest, setSelectedRequest] = useState<RequestRecord | null>(null);
    const [loading, setLoading] = useState(true);
    const [loadFailed, setLoadFailed] = useState(false);
    const [showTable, setShowTable] = useState(false);
    const [userRole, setUserRole] = useState<string>("");

    const [toasts, setToasts] = useState<{ id: string; message: string; severity: AlertSeverity }[]>([]);
    const addToast = (message: string, severity: AlertSeverity = "info") => {
        const id = Math.random().toString(36).substring(2, 9);
        setToasts((prev) => [...prev, { id, message, severity }]);
        setTimeout(() => removeToast(id), 5000);
    };

    const removeToast = (id: string) => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
    };

    const fetchUser = async () => {
        try {
            const res = await fetch("/api/auth/me");
            if (res.ok) {
                const data = await res.json();
                setUserRole(data.user?.role || "");
            }
        } catch {}
    };

    const fetchRequests = async () => {
        setLoadFailed(false);
        try {
            const res = await fetch("/api/requests");
            if (!res.ok) throw new Error("Could not load requests");
            const data = await res.json();
            setRequests(data);
        } catch {
            setLoadFailed(true);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchRequests();
        fetchUser();
    }, []);

    // Filtered data
    const filteredData = useMemo(() => {
        return requests.filter((r) => {
            if (filterStatus && r.status !== filterStatus) return false;
            if (filterBilling && r.billing_type !== filterBilling) return false;
            if (filterProject && r.project_name !== filterProject) return false;
            
            if (filterStartDate) {
                const start = new Date(filterStartDate);
                start.setHours(0, 0, 0, 0);
                const reqDate = new Date(r.created_at);
                if (reqDate < start) return false;
            }
            if (filterEndDate) {
                const end = new Date(filterEndDate);
                end.setHours(23, 59, 59, 999);
                const reqDate = new Date(r.created_at);
                if (reqDate > end) return false;
            }

            return true;
        });
    }, [requests, filterStatus, filterBilling, filterProject, filterStartDate, filterEndDate]);

    // KPI calculations
    const kpis = useMemo(() => {
        const approvedBudget = requests
            .filter((r) => r.status === "APPROVED" || r.status === "COMPLETED")
            .reduce((sum, r) => sum + r.amount, 0);
        const pendingCount = requests.filter((r) => r.status === "PENDING_APPROVAL" || r.status === "DRAFT").length;
        const recurringBudget = requests
            .filter((r) => (r.billing_type === "MONTHLY" || r.billing_type === "YEARLY_MONTHLY") && (r.status === "APPROVED" || r.status === "COMPLETED"))
            .reduce((sum, r) => sum + r.amount, 0);
        const approvedCount = requests.filter((r) => r.status === "APPROVED").length;

        return { approvedBudget, pendingCount, recurringBudget, approvedCount };
    }, [requests]);

    // Unique projects for filter
    const projects = useMemo(() => {
        const names = new Set<string>();
        requests.forEach((r) => {
            if (r.project_name) names.add(r.project_name);
        });
        return Array.from(names);
    }, [requests]);

    const handleUploadReceipt = (request: RequestRecord) => {
        setSelectedRequest(request);
        setReceiptModalOpen(true);
    };

    const handleUploadSigned = (request: RequestRecord) => {
        setSelectedRequest(request);
        setSignedModalOpen(true);
    };

    return (
        <div lang="th" className="relative space-y-6">
            <ToastContainer toasts={toasts} removeToast={removeToast} />

            <header className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h1 className="text-3xl">คิวคำขอใช้บัตร</h1>
                    <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">ดูว่างานอยู่ขั้นตอนไหนและรายการใดยังต้องติดตาม</p>
                </div>
                <Link href="/request-form" className="btn-primary inline-flex items-center gap-2">
                    <svg aria-hidden="true" className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
                    สร้างคำขอ
                </Link>
            </header>

            <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3 dark:border-gray-700">
                <div role="group" aria-label="มุมมองคำขอ" className="flex gap-1">
                    <button type="button" aria-pressed={!showTable} onClick={() => setShowTable(false)} className="rounded-md px-3 py-2 text-sm font-medium hover:bg-gray-100 aria-pressed:bg-brand-50 aria-pressed:text-brand-800 dark:hover:bg-gray-800 dark:aria-pressed:bg-gray-800 dark:aria-pressed:text-brand-200">คิวอนุมัติ</button>
                    <button type="button" aria-pressed={showTable} onClick={() => setShowTable(true)} className="rounded-md px-3 py-2 text-sm font-medium hover:bg-gray-100 aria-pressed:bg-brand-50 aria-pressed:text-brand-800 dark:hover:bg-gray-800 dark:aria-pressed:bg-gray-800 dark:aria-pressed:text-brand-200">ตารางคำขอ</button>
                </div>
                {!loading && !loadFailed && <span aria-live="polite" className="text-sm text-gray-600 dark:text-gray-300">{filteredData.length} คำขอ</span>}
            </div>

            {showTable && !loading && !loadFailed && (
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    <KPICard title="วงเงินอนุมัติ" value={formatBaht(kpis.approvedBudget)} emphasis />
                    <KPICard title="ฉบับร่างและรออนุมัติ" value={kpis.pendingCount.toLocaleString()} />
                    <KPICard title="วงเงินรายการประจำ" value={formatBaht(kpis.recurringBudget)} />
                    <KPICard title="คำขออนุมัติแล้ว" value={kpis.approvedCount.toLocaleString()} />
                </div>
            )}

            <details className="glass-card p-4">
                <summary className="cursor-pointer text-sm font-semibold">
                    ตัวกรอง{(filterStatus || filterBilling || filterProject || filterStartDate || filterEndDate) && " · กำลังใช้ตัวกรอง"}
                </summary>
                <div className="mt-3 flex flex-wrap items-center gap-3">

                    <select
                        aria-label="โครงการ"
                        value={filterProject}
                        onChange={(e) => setFilterProject(e.target.value)}
                        className="select-field w-auto min-w-[180px]"
                    >
                        <option value="">ทุกโครงการ</option>
                        {projects.map((name) => (
                            <option key={name} value={name}>{name}</option>
                        ))}
                    </select>

                    <select
                        aria-label="สถานะ"
                        value={filterStatus}
                        onChange={(e) => setFilterStatus(e.target.value)}
                        className="select-field w-auto min-w-[150px]"
                    >
                        <option value="">ทุกสถานะ</option>
                        {Object.entries(QUEUE_STATUS_LABELS).map(([key, label]) => (
                            <option key={key} value={key}>{label}</option>
                        ))}
                    </select>

                    <select
                        aria-label="รูปแบบการเรียกเก็บ"
                        value={filterBilling}
                        onChange={(e) => setFilterBilling(e.target.value)}
                        className="select-field w-auto min-w-[150px]"
                    >
                        <option value="">ทุกรูปแบบการเรียกเก็บ</option>
                        <option value="ONE_TIME">ครั้งเดียว</option>
                        <option value="MONTHLY">รายเดือน</option>
                        <option value="YEARLY">รายปี</option>
                        <option value="YEARLY_MONTHLY">รายปี (ชำระรายเดือน)</option>
                    </select>

                    <div className="flex max-w-full flex-wrap items-center gap-2 rounded-lg border px-2 py-1 dark:border-gray-700">
                        <span className="text-xs text-gray-600 dark:text-gray-300">วันที่สร้าง</span>
                        <input
                            type="date"
                            aria-label="วันที่สร้างตั้งแต่"
                            value={filterStartDate}
                            onChange={(e) => setFilterStartDate(e.target.value)}
                            className="bg-transparent text-xs font-medium text-gray-600 dark:text-gray-300 border-none focus:ring-0 px-2 py-1"
                        />
                        <span className="text-xs text-gray-600 dark:text-gray-300">ถึง</span>
                        <input
                            type="date"
                            aria-label="วันที่สร้างถึง"
                            value={filterEndDate}
                            onChange={(e) => setFilterEndDate(e.target.value)}
                            className="bg-transparent text-xs font-medium text-gray-600 dark:text-gray-300 border-none focus:ring-0 px-2 py-1"
                        />
                    </div>

                    {(filterStatus || filterBilling || filterProject || filterStartDate || filterEndDate) && (
                        <button
                            type="button"
                            onClick={() => {
                                setFilterStatus("");
                                setFilterBilling("");
                                setFilterProject("");
                                setFilterStartDate("");
                                setFilterEndDate("");
                            }}
                            className="text-xs text-brand-500 hover:text-brand-700 font-medium transition-colors"
                        >
                            ล้างตัวกรอง
                        </button>
                    )}
                </div>
            </details>

            {/* Requests Table */}
            {loading ? (
                <div className="glass-card p-12 text-center">
                    <svg className="animate-spin w-8 h-8 text-brand-500 mx-auto mb-3" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    <p role="status" className="text-sm text-gray-600 dark:text-gray-300">กำลังโหลดคำขอ…</p>
                </div>
            ) : loadFailed ? (
                <div className="glass-card space-y-3 p-6 text-center">
                    <p role="alert" className="text-sm">โหลดคำขอไม่สำเร็จ</p>
                    <button type="button" className="btn-secondary" onClick={() => { setLoading(true); fetchRequests(); }}>ลองอีกครั้ง</button>
                </div>
            ) : showTable ? (
                <RequestsTable data={filteredData} onUploadReceipt={handleUploadReceipt} onUploadSigned={handleUploadSigned} userRole={userRole} />
            ) : (
                <ApprovalQueue requests={filteredData} />
            )}

            {/* Receipt Upload Modal */}
            <ReceiptUploadModal
                isOpen={receiptModalOpen}
                onClose={() => {
                    setReceiptModalOpen(false);
                    setSelectedRequest(null);
                    fetchRequests(); // Refresh on close
                }}
                request={selectedRequest}
            />

            {/* Signed Upload Modal */}
            <SignedUploadModal
                isOpen={signedModalOpen}
                onClose={() => {
                    setSignedModalOpen(false);
                    setSelectedRequest(null);
                }}
                request={selectedRequest}
                onSuccess={() => {
                    fetchRequests(); // Refresh data on success
                    addToast("อัปโหลดเอกสารลงนามแล้ว", "success");
                }}
            />
        </div>
    );
}

