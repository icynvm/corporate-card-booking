"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { KPICard } from "@/components/ui/KPICard";
import { GlassCard } from "@/components/ui/GlassCard";

interface Campaign {
    id: string;
    name: string;
    status: string;
    objective: string;
    daily_budget?: string;
    lifetime_budget?: string;
}

export default function AdsManagerPage() {
    const [campaigns, setCampaigns] = useState<Campaign[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [dateRange, setDateRange] = useState({
        since: new Date(new Date().setDate(new Date().getDate() - 30)).toISOString().split('T')[0],
        until: new Date().toISOString().split('T')[0]
    });

    useEffect(() => {
        fetchCampaigns();
    }, [dateRange]);

    const fetchCampaigns = async () => {
        try {
            setLoading(true);
            const res = await fetch(`/api/facebook/campaigns?since=${dateRange.since}&until=${dateRange.until}`);
            const data = await res.json();
            
            if (!res.ok) {
                if (data.error === "Facebook not connected") {
                    setError("FB_NOT_CONNECTED");
                } else {
                    setError(data.error);
                }
            } else {
                setCampaigns(data);
                setError(null);
            }
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleToggleStatus = async (campaignId: string, currentStatus: string) => {
        const newStatus = currentStatus === "ACTIVE" ? "PAUSED" : "ACTIVE";
        try {
            const res = await fetch("/api/facebook/campaigns", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ campaignId, status: newStatus }),
            });
            if (res.ok) {
                fetchCampaigns();
            }
        } catch (err) {
            console.error("Failed to toggle status", err);
        }
    };

    if (loading) return <div className="p-8 text-center text-gray-400">Loading your campaigns...</div>;

    if (error === "FB_NOT_CONNECTED") {
        return (
            <div className="space-y-6">
                <h1 className="text-3xl">Ads manager</h1>
                <GlassCard className="max-w-lg space-y-4">
                    <h2 className="text-lg">Connect Facebook to view campaigns</h2>
                    <p className="text-sm text-gray-600 dark:text-gray-300">You can connect your ad account from your profile</p>
                    <Link href="/profile" className="btn-primary inline-block">Go to profile</Link>
                </GlassCard>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-semibold text-gray-800 dark:text-gray-100 mb-1">
                        Ads manager
                    </h1>
                    <p className="text-sm text-gray-500 dark:text-gray-300">View Facebook campaigns, budgets and status</p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center bg-white dark:bg-white/5 border border-gray-100 dark:border-white/5 rounded-xl px-3 py-1.5 shadow-sm">
                        <input 
                            type="date" 
                            aria-label="Start date"
                            value={dateRange.since}
                            onChange={(e) => setDateRange(prev => ({ ...prev, since: e.target.value }))}
                            className="bg-transparent border-none text-xs text-gray-600 dark:text-gray-300 focus:ring-0"
                        />
                        <span className="text-gray-300 px-2">—</span>
                        <input 
                            type="date" 
                            aria-label="End date"
                            value={dateRange.until}
                            onChange={(e) => setDateRange(prev => ({ ...prev, until: e.target.value }))}
                            className="bg-transparent border-none text-xs text-gray-600 dark:text-gray-300 focus:ring-0"
                        />
                    </div>
                    <button onClick={fetchCampaigns} className="btn-secondary flex items-center gap-2">
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>
                        Refresh
                    </button>
                </div>
            </div>

            <div className="grid max-w-2xl grid-cols-2 gap-3">
                <KPICard title="Active campaigns" value={campaigns.filter(c => c.status === "ACTIVE").length.toLocaleString()} emphasis />
                <KPICard title="Total campaigns" value={campaigns.length.toLocaleString()} />
            </div>

            <GlassCard className="overflow-hidden !p-0">
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="bg-gray-50/50 dark:bg-white/5 border-b border-gray-100 dark:border-white/5">
                                <th className="px-6 py-4 text-xs font-semibold text-gray-500">Campaign name</th>
                                <th className="px-6 py-4 text-xs font-semibold text-gray-500">Status</th>
                                <th className="px-6 py-4 text-xs font-semibold text-gray-500">Objective</th>
                                <th className="px-6 py-4 text-xs font-semibold text-gray-500">Budget</th>
                                <th className="px-6 py-4 text-xs font-semibold text-gray-500 text-right">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-white/5">
                            {campaigns.map((campaign) => (
                                <tr key={campaign.id} className="hover:bg-gray-50/50 dark:hover:bg-white/5 transition-colors">
                                    <td className="px-6 py-4">
                                        <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">{campaign.name}</p>
                                        <p className="text-xs font-mono text-gray-400 dark:text-gray-300">{campaign.id}</p>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className={campaign.status === "ACTIVE" ? "status-approved" : "status-completed"}>
                                            {campaign.status.charAt(0) + campaign.status.slice(1).toLowerCase()}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-sm text-gray-500">
                                        {campaign.objective}
                                    </td>
                                    <td className="px-6 py-4">
                                        <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                            {campaign.daily_budget ? `${(parseInt(campaign.daily_budget) / 100).toLocaleString()} / day` : campaign.lifetime_budget ? `${(parseInt(campaign.lifetime_budget) / 100).toLocaleString()} total` : "N/A"}
                                        </p>
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        <button 
                                            onClick={() => handleToggleStatus(campaign.id, campaign.status)}
                                            className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${campaign.status === "ACTIVE" ? "bg-red-50 text-red-600 hover:bg-red-100" : "bg-emerald-50 text-emerald-600 hover:bg-emerald-100"}`}
                                        >
                                            {campaign.status === "ACTIVE" ? "Pause" : "Resume"}
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </GlassCard>
        </div>
    );
}
