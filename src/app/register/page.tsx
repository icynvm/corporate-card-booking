"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

export default function RegisterPage() {
    const [submitted, setSubmitted] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleRegister = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const fields = new FormData(event.currentTarget);
        setError("");
        setLoading(true);

        try {
            const response = await fetch("/api/auth/register", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name: fields.get("name"),
                    email: fields.get("email"),
                    password: fields.get("password"),
                    department: fields.get("department"),
                }),
            });
            if (response.status === 409) {
                setError("มีบัญชีที่ใช้อีเมลนี้แล้ว หากเพิ่งสมัคร ให้รอผู้ดูแลระบบอนุมัติ");
                return;
            }
            if (!response.ok) throw new Error("Registration failed");
            setSubmitted(true);
        } catch {
            setError("ส่งคำขอสมัครบัญชีไม่สำเร็จ กรุณาตรวจข้อมูลแล้วลองอีกครั้ง");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div lang="th" className="grid min-h-dvh place-items-center px-4 py-8">
            <section aria-labelledby="register-heading" className="glass-card w-full max-w-[400px] p-6 sm:p-8">
                <p className="mb-4 text-sm font-semibold text-brand-700 dark:text-brand-200">Corporate Card</p>
                <h1 id="register-heading" className="text-2xl">{submitted ? "ส่งคำขอสมัครแล้ว" : "สมัครบัญชี"}</h1>

                {submitted ? (
                    <div className="mt-3 space-y-5">
                        <p role="status" className="text-sm text-gray-600 dark:text-gray-300">
                            บัญชีของคุณกำลังรอผู้ดูแลระบบอนุมัติ เมื่อได้รับอนุมัติแล้วให้เข้าสู่ระบบด้วยอีเมลและรหัสผ่านที่สมัครไว้
                        </p>
                        <Link href="/login" className="btn-primary block w-full">กลับไปหน้าเข้าสู่ระบบ</Link>
                    </div>
                ) : (
                    <>
                        <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">ผู้ดูแลระบบจะตรวจและอนุมัติบัญชีก่อนเริ่มใช้งาน</p>
                        <form onSubmit={handleRegister} className="mt-5 space-y-4">
                            {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
                            <div>
                                <label className="label-text" htmlFor="register-name">ชื่อและนามสกุล</label>
                                <input className="input-field" id="register-name" name="name" autoComplete="name" required />
                            </div>
                            <div>
                                <label className="label-text" htmlFor="register-email">อีเมลที่ทำงาน</label>
                                <input className="input-field" id="register-email" name="email" type="email" autoComplete="email" required />
                            </div>
                            <div>
                                <label className="label-text" htmlFor="register-password">รหัสผ่าน</label>
                                <input className="input-field" id="register-password" name="password" type="password" autoComplete="new-password" aria-describedby="register-password-hint" minLength={6} required />
                                <p id="register-password-hint" className="mt-1 text-xs text-gray-600 dark:text-gray-300">อย่างน้อย 6 ตัวอักษร</p>
                            </div>
                            <div>
                                <label className="label-text" htmlFor="register-department">ทีม</label>
                                <input className="input-field" id="register-department" name="department" required />
                            </div>
                            <button type="submit" disabled={loading} className="btn-primary w-full">{loading ? "กำลังส่งคำขอ…" : "ส่งคำขอสมัครบัญชี"}</button>
                        </form>
                        <div className="mt-5 border-t pt-4 text-sm dark:border-gray-700">
                            <Link href="/login" className="font-medium text-brand-700 hover:underline dark:text-brand-200">กลับไปหน้าเข้าสู่ระบบ</Link>
                        </div>
                    </>
                )}
            </section>
        </div>
    );
}
