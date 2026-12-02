"use client";

import Image from "next/image";
import Link from "next/link";
import logo from "../../../public/images/impact-logo.png";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
    const router = useRouter();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            const res = await fetch("/api/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, password }),
            });
            if (!res.ok) {
                const messages: Record<number, string> = {
                    400: "กรุณากรอกอีเมลและรหัสผ่าน",
                    401: "อีเมลหรือรหัสผ่านไม่ถูกต้อง",
                    403: "กรุณายืนยันอีเมลด้วยรหัส OTP ที่ส่งไปก่อนเข้าสู่ระบบ",
                    404: "อีเมลหรือรหัสผ่านไม่ถูกต้อง",
                };
                throw new Error(messages[res.status] || "เข้าสู่ระบบไม่สำเร็จ กรุณาลองอีกครั้ง");
            }

            router.push("/dashboard");
            router.refresh();
        } catch (err) {
            setError(err instanceof Error && err.message ? err.message : "เข้าสู่ระบบไม่สำเร็จ กรุณาลองอีกครั้ง");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div lang="th" className="grid min-h-dvh place-items-center px-4 py-8">
            <section className="glass-card w-full max-w-[400px] p-6 sm:p-8" aria-labelledby="sign-in-heading">
                <div className="mb-6 flex items-center gap-3">
                    <Image src={logo} alt="IMPACT" sizes="120px" priority className="h-auto w-24 object-contain dark:rounded-sm dark:bg-white dark:p-1" />
                    <span className="border-l pl-3 text-sm font-semibold text-gray-700 dark:border-gray-700 dark:text-gray-200">Corporate Card</span>
                </div>
                <h1 id="sign-in-heading" className="text-2xl">เข้าสู่ระบบ</h1>
                <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">ใช้บัญชีที่ลงทะเบียนไว้เพื่อจัดการคำขอใช้บัตร</p>
                <form onSubmit={handleLogin} className="mt-5 space-y-4">
                    {error && (
                        <div role="alert" className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-xl text-sm">{error}</div>
                    )}

                    <div>
                        <label htmlFor="login-email" className="label-text">อีเมลที่ทำงาน</label>
                        <input
                            id="login-email"
                            type="email"
                            autoComplete="username"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="input-field"
                            placeholder="name@example.com"
                            required
                        />
                    </div>

                    <div>
                        <label htmlFor="login-password" className="label-text">รหัสผ่าน</label>
                        <div className="relative">
                            <input
                                id="login-password"
                                type={showPassword ? "text" : "password"}
                                autoComplete="current-password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="input-field pr-16"
                                required
                            />
                            <button
                                type="button"
                                aria-controls="login-password"
                                aria-pressed={showPassword}
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute inset-y-0 right-0 rounded-r-lg px-3 text-xs font-semibold text-brand-700 hover:underline dark:text-brand-200"
                            >
                                {showPassword ? "ซ่อน" : "แสดง"}
                            </button>
                        </div>
                    </div>

                    <button type="submit" disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2 disabled:opacity-50">
                        {loading ? "กำลังเข้าสู่ระบบ…" : "เข้าสู่ระบบ"}
                    </button>
                </form>

                <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2 border-t pt-4 text-sm dark:border-gray-700">
                    <Link href="/register" className="font-medium text-brand-700 hover:underline dark:text-brand-200">สมัครบัญชี</Link>
                    <Link href="/privacy-policy" className="text-gray-600 hover:underline dark:text-gray-300">นโยบายความเป็นส่วนตัว</Link>
                </div>
            </section>
        </div>
    );
}
