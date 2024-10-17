/** @type {import('tailwindcss').Config} */
const plugin = require("tailwindcss/plugin");
const defaultFontFamily = require("tailwindcss/defaultTheme").fontFamily;
const generateThemeCSS = require("./styles/dynamic-variables");

module.exports = {
    darkMode: "class",
    content: [
        "./pages/**/*.{js,ts,jsx,tsx,md,mdx}",
        "./pages/*.{js,ts,jsx,tsx,md,mdx}",
        "./components/**/*.{js,ts,jsx,tsx,md,mdx}",
        "./lib/**/*.{js,ts,jsx,tsx,md,mdx}",
    ],
    theme: {
        extend: {
            fontFamily: {
                handwriting: ["Caveat", ...defaultFontFamily.sans],
            },
            dropShadow: {
                border: "0px 0px 1px var(--border-indicator)",
            },
            colors: {
                primary: {
                    50: "var(--primary-50)",
                    100: "var(--primary-100)",
                    200: "var(--primary-200)",
                    300: "var(--primary-300)",
                    400: "var(--primary-400)",
                    500: "var(--primary-500)",
                    600: "var(--primary-600)",
                    700: "var(--primary-700)",
                    800: "var(--primary-800)",
                    900: "var(--primary-900)",
                },
            },
        },
    },
    plugins: [plugin(generateThemeCSS), require("tailwindcss-hyphens")],
};
