import type { Config } from "tailwindcss";

const config: Config = {
    content: [
        "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
        "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    ],
    theme: {
        extend: {
            colors: {
                gray: {
                    50: "#f6f7f5",
                    100: "#eef0ed",
                    200: "#dfe3df",
                    300: "#cbd1cb",
                    400: "#69716a",
                    500: "#5e665f",
                    600: "#505851",
                    700: "#414942",
                    800: "#2c342e",
                    900: "#202822",
                    950: "#151b17",
                },
                brand: {
                    50: "#edf3fa",
                    100: "#dce9f7",
                    200: "#bfd6ee",
                    300: "#96bbdf",
                    400: "#6d9dcc",
                    500: "#4c7fb6",
                    600: "#34689e",
                    700: "#285787",
                    800: "#1d4570",
                    900: "#173758",
                },
            },
            fontFamily: {
                sans: ["var(--font-sarabun)", "Tahoma", "system-ui", "sans-serif"],
            },
        },
    },
};
export default config;
