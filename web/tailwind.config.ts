import type { Config } from "tailwindcss";

const config: Config = {
    content: [
        "./app/**/*.{js,ts,jsx,tsx,mdx}",
    ],
    theme: {
        extend: {
            colors: {
                primary: {
                    DEFAULT: "#006d5b", // EduBees Green
                    dark: "#004d40",
                    light: "#4db6ac",
                },
                secondary: {
                    DEFAULT: "#d4af37", // Gold
                },
                dark: {
                    900: "#121212",
                    800: "#1e1e1e",
                    700: "#2d2d2d",
                }
            },
            fontFamily: {
                sans: ['var(--font-inter)', 'sans-serif'],
                arabic: ['var(--font-ibm-plex-arabic)', 'sans-serif'],
            },
        },
    },
    plugins: [],
};
export default config;
