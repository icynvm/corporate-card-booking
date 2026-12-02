import type { Metadata } from "next";
import localFont from "next/font/local";
import logo from "../../public/images/impact-logo.png";
import "./globals.css";
import { AppLayout } from "@/components/layout/AppLayout";

const sarabun = localFont({
    src: [
        { path: "../../public/fonts/Sarabun-Regular.ttf", weight: "400" },
        { path: "../../public/fonts/Sarabun-Bold.ttf", weight: "600 900" },
    ],
    variable: "--font-sarabun",
    display: "swap",
});

export const metadata: Metadata = {
    title: "Corporate Card Booking System | IMPACT",
    description: "Corporate credit card request and expense tracking system",
    icons: { icon: logo.src },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en">
            <body className={sarabun.variable}>
                <AppLayout>{children}</AppLayout>
            </body>
        </html>
    );
}
