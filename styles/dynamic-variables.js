const colors = require("tailwindcss/colors");
const fs = require("fs");
const path = require("path");

const THEMES = require("./supported-colors");
const THEME_CSS_PATH = path.resolve(__dirname, "theme.css");

const primary = (shade) => `var(--primary-${shade})`;

/**
 * The dynamic variables functionality is used
 * to allow for Tailwind classes that
 */
const DYNAMIC_VARIABLES = {
    "bg-section": {
        DEFAULT: primary(900),
        yellow: primary(400),
        teal: "#004349",
        slate: primary(800),
    },
    "text-section": {
        DEFAULT: primary(50),
        yellow: primary(900),
    },
    "text-section-alt": {
        DEFAULT: primary(300),
        yellow: primary(700),
    },
    "filter-section-bg": {
        DEFAULT: "hue-rotate(302deg) grayscale(0.7) blur(30px)",
        yellow: "hue-rotate(138deg) brightness(5) saturate(0.8) blur(30px)",
        teal: "hue-rotate(273deg) blur(30px)",
        blue: "hue-rotate(302deg) blur(30px)",
        violet: "blur(30px)",
        red: "hue-rotate(80deg) blur(30px)",
        indigo: "hue-rotate(349deg) blur(20px)",
		rose: "hue-rotate(59deg) blur(20px)",
    },
    /*  */
    "bg-button-default": {
        DEFAULT: primary(700),
        blue: primary(600),
        red: primary(600),
        slate: primary(600),
    },
    "text-button-default": {
        DEFAULT: primary(100),
    },
    "bg-button-inverted": {
        DEFAULT: primary(300),
        yellow: primary(200),
    },
    "text-button-inverted": {
        DEFAULT: primary(900),
        yellow: primary(800),
    },
    "bg-tag-default": {
        DEFAULT: primary(600),
    },
    "text-tag-default": {
        DEFAULT: primary(50),
    },
    "bg-tag-inverted": {
        DEFAULT: primary(200),
    },
    "text-tag-inverted": {
        DEFAULT: primary(900),
    },
    "text-content-link": {
        DEFAULT: primary(600),
        yellow: primary(700),
        blue: primary(900),
    },
    "text-content-link-hover": {
        DEFAULT: primary(700),
        yellow: primary(600),
        blue: primary(800),
    },
    "bg-code-block-marker": {
        DEFAULT: colorWithOpacity(colors.slate["200"], 0.5),
        yellow: colorWithOpacity(colors.yellow["100"], 0.4),
        teal: colorWithOpacity(colors.teal["100"], 0.4),
        blue: colorWithOpacity(colors.blue["100"], 0.5),
        violet: colorWithOpacity(colors.violet["100"], 0.6),
        red: colorWithOpacity(colors.red["100"], 0.4),
    },
    "bg-code-block-marker-border": {
        DEFAULT: primary(400),
        blue: primary(300),
        teal: primary(300),
        yellow: primary(300),
    },
    "border-indicator": {
        DEFAULT: primary(400),
        yellow: primary(700),
    },
};

function getPropertyName(className) {
    const type = className.split("-")[0];

    switch (type) {
        case "bg":
            return "background-color";
        case "text":
            return "color";
        case "border":
            return "border-color";
        case "filter":
            return "filter";
    }

    return null;
}

function colorWithOpacity(hex, opacity) {
    const m = hex.match(/^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i);
    return `rgba(${parseInt(m[1], 16)}, ${parseInt(m[2], 16)}, ${parseInt(
        m[3],
        16,
    )}, ${opacity})`;
}

module.exports = function generateThemeCSS({ addComponents }) {
    let css = [];

    // Generate theme classes that update the dynamic variables
    for (const colorName of THEMES) {
        const color = colors[colorName];

        const variableCSS = [];

        for (const variableName of Object.keys(DYNAMIC_VARIABLES)) {
            const variableValue =
                DYNAMIC_VARIABLES[variableName][colorName] ??
                DYNAMIC_VARIABLES[variableName]["DEFAULT"];

            variableCSS.push(`	--${variableName}: ${variableValue};\n`);
        }

        css.push(`
.theme-${colorName} {
	--primary-50: ${color["50"]};
	--primary-100: ${color["100"]};
	--primary-200: ${color["200"]};
	--primary-300: ${color["300"]};
	--primary-400: ${color["400"]};
	--primary-500: ${color["500"]};
	--primary-600: ${color["600"]};
	--primary-700: ${color["700"]};
	--primary-800: ${color["800"]};
	--primary-900: ${color["900"]};

${variableCSS.join("")}
}`);
    }

    fs.writeFileSync(THEME_CSS_PATH, css.join("\n"), "utf8");

    let components = {};

    // Generate actual utility classes, that reference the dynamic variables
    for (const variableName of Object.keys(DYNAMIC_VARIABLES)) {
        const propertyName = getPropertyName(variableName);

        if (propertyName) {
            components[`.${variableName}`] = {
                [propertyName]: `var(--${variableName})`,
            };
        }
    }

    addComponents(components);
};
