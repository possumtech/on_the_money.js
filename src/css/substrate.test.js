import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import stylelint from "stylelint";
import config from "../stylelint/config.js";

const cssDir = fileURLToPath(new URL(".", import.meta.url));
const schemesDir = path.join(cssDir, "schemes");

const ACCENT_SCHEMES = [
	"amber",
	"azure",
	"cyan",
	"green",
	"pink",
	"purple",
	"red",
	"zinc",
];

const PALETTE_SCHEMES = [
	"catppuccin",
	"everforest",
	"flexoki",
	"gruvbox",
	"kanagawa",
	"nord",
	"rose-pine",
	"tokyo-night",
];

const EXPECTED_SCHEMES = [...ACCENT_SCHEMES, ...PALETTE_SCHEMES].sort();

const IRREDUCIBLE_PALETTE_TOKENS = [
	"--otm-primary",
	"--otm-primary-background",
	"--otm-primary-inverse",
	"--otm-background-color",
	"--otm-color",
	"--otm-heading-color",
	"--otm-muted-color",
	"--otm-muted-border-color",
	"--otm-card-background-color",
	"--otm-card-sectioning-background-color",
	"--otm-code-background-color",
	"--otm-mark-background-color",
	"--otm-mark-color",
	"--otm-ins-color",
	"--otm-del-color",
	"--otm-danger-inverse",
	"--otm-invalid-color",
	"--otm-valid-color",
	"--otm-form-element-background-color",
	"--otm-form-element-active-background-color",
	"--otm-form-element-border-color",
	"--otm-form-element-color",
	"--otm-switch-background-color",
];

const DERIVED_TOKENS = [
	"--otm-primary-hover",
	"--otm-primary-hover-background",
	"--otm-primary-underline",
	"--otm-focus-ring-color",
	"--otm-text-selection-color",
	"--otm-table-row-stripped-background-color",
	"--otm-modal-overlay-background-color",
	"--otm-secondary",
	"--otm-secondary-background",
	"--otm-secondary-border",
	"--otm-secondary-hover-background",
	"--otm-secondary-hover-border",
	"--otm-danger",
	"--otm-danger-background",
	"--otm-danger-hover-background",
	"--otm-danger-border",
];

const parseLightDarkTokens = (css) => {
	const light = {};
	const dark = {};
	for (const match of css.matchAll(
		/(--otm-[a-z0-9-]+)\s*:\s*light-dark\(\s*(#[0-9a-fA-F]{3,6})\s*,\s*(#[0-9a-fA-F]{3,6})\s*\)\s*;/g,
	)) {
		light[match[1]] = match[2];
		dark[match[1]] = match[3];
	}
	return { light, dark };
};

const luminance = (hex) => {
	const raw = hex.slice(1);
	const full = raw.length === 3 ? [...raw].map((c) => c + c).join("") : raw;
	const [r, g, b] = [0, 2, 4].map((i) => {
		const c = Number.parseInt(full.slice(i, i + 2), 16) / 255;
		return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
	});
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrastRatio = (a, b) => {
	const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
	return (hi + 0.05) / (lo + 0.05);
};

const assertWcagAA = (label, tokens) => {
	const pairs = [
		["body on background", "--otm-color", "--otm-background-color"],
		["body on card", "--otm-color", "--otm-card-background-color"],
		[
			"body on card section",
			"--otm-color",
			"--otm-card-sectioning-background-color",
		],
		["body on code", "--otm-color", "--otm-code-background-color"],
		["heading on background", "--otm-heading-color", "--otm-background-color"],
		["heading on card", "--otm-heading-color", "--otm-card-background-color"],
		[
			"heading on card section",
			"--otm-heading-color",
			"--otm-card-sectioning-background-color",
		],
		["muted on background", "--otm-muted-color", "--otm-background-color"],
		["muted on card", "--otm-muted-color", "--otm-card-background-color"],
		[
			"muted on card section",
			"--otm-muted-color",
			"--otm-card-sectioning-background-color",
		],
		["link on background", "--otm-primary", "--otm-background-color"],
		["link on card", "--otm-primary", "--otm-card-background-color"],
		[
			"link on card section",
			"--otm-primary",
			"--otm-card-sectioning-background-color",
		],
		["primary button", "--otm-primary-inverse", "--otm-primary-background"],
		[
			"form text on control",
			"--otm-form-element-color",
			"--otm-form-element-background-color",
		],
		[
			"form text on active control",
			"--otm-form-element-color",
			"--otm-form-element-active-background-color",
		],
		[
			"secondary button",
			"--otm-form-element-color",
			"--otm-code-background-color",
		],
		["mark text", "--otm-mark-color", "--otm-mark-background-color"],
		["ins on background", "--otm-ins-color", "--otm-background-color"],
		["ins on card", "--otm-ins-color", "--otm-card-background-color"],
		["del on background", "--otm-del-color", "--otm-background-color"],
		["del on card", "--otm-del-color", "--otm-card-background-color"],
		["danger button", "--otm-danger-inverse", "--otm-del-color"],
		["valid on background", "--otm-valid-color", "--otm-background-color"],
		["valid on card", "--otm-valid-color", "--otm-card-background-color"],
		["invalid on background", "--otm-invalid-color", "--otm-background-color"],
		["invalid on card", "--otm-invalid-color", "--otm-card-background-color"],
	];
	for (const [desc, fgKey, bgKey] of pairs) {
		const fg = tokens[fgKey];
		const bg = tokens[bgKey];
		assert.ok(
			fg && bg,
			`${label}: missing token for ${desc} (${fgKey}/${bgKey})`,
		);
		const ratio = contrastRatio(fg, bg);
		assert.ok(
			ratio >= 4.5,
			`${label}: ${desc} (${fg} on ${bg}) contrast ${ratio.toFixed(2)}:1 < 4.5:1 WCAG AA`,
		);
	}
	assertNonText(label, tokens);
};

// WCAG 1.4.11: component boundaries and state indicators need >= 3:1.
// The focus ring is --otm-focus-ring-color, derived from --otm-primary.
const assertNonText = (label, tokens) => {
	const surfaces = [
		"--otm-background-color",
		"--otm-card-background-color",
		"--otm-card-sectioning-background-color",
	];
	const pairs = [
		...[
			...surfaces,
			"--otm-form-element-background-color",
			"--otm-form-element-active-background-color",
		].map((bg) => ["input boundary", "--otm-form-element-border-color", bg]),
		...surfaces.map((bg) => [
			"switch track",
			"--otm-switch-background-color",
			bg,
		]),
		[
			"unchecked switch thumb",
			"--otm-background-color",
			"--otm-switch-background-color",
		],
		...surfaces.map((bg) => ["focus ring", "--otm-primary", bg]),
		...surfaces.map((bg) => ["invalid focus ring", "--otm-invalid-color", bg]),
	];
	for (const [desc, fgKey, bgKey] of pairs) {
		const ratio = contrastRatio(tokens[fgKey], tokens[bgKey]);
		assert.ok(
			ratio >= 3,
			`${label}: ${desc} (${tokens[fgKey]} vs ${tokens[bgKey]} ${bgKey}) contrast ${ratio.toFixed(2)}:1 < 3:1 WCAG 1.4.11`,
		);
	}
};

test("on_the_money/css ships schema, index, 8 neutral accent schemes, and 8 dual-polarity palette schemes", async () => {
	const entries = (await fs.readdir(schemesDir))
		.filter((name) => name.endsWith(".css"))
		.map((name) => name.slice(0, -4))
		.sort();
	assert.deepEqual(entries, EXPECTED_SCHEMES);

	const indexCss = await fs.readFile(path.join(cssDir, "index.css"), "utf8");
	assert.match(indexCss, /@import\s+url\("\.\/schema\.css"\)/);
	assert.match(indexCss, /@import\s+url\("\.\/schemes\/azure\.css"\)/);

	const schemaCss = await fs.readFile(path.join(cssDir, "schema.css"), "utf8");
	assert.match(
		schemaCss,
		/@layer\s+schema,\s*scheme,\s*structure,\s*style,\s*state;/,
	);
	assert.match(schemaCss, /@layer\s+schema\s*\{/);
	assert.match(schemaCss, /\[aria-invalid="true"\]/);
	assert.match(schemaCss, /\[aria-busy="true"\]/);
	assert.match(schemaCss, /\[data-theme="dark"\]/);
	assert.match(schemaCss, /light-dark\(/);
	assert.match(schemaCss, /color-mix\(in oklch,/);
	assert.doesNotMatch(schemaCss, /prefers-color-scheme/);
	assert.doesNotMatch(schemaCss, /\[aria-hidden="true"\]/);
	assert.match(schemaCss, /button\[type="button"\]/);
	assert.match(schemaCss, /button\[type="reset"\]/);
	assert.match(schemaCss, /form > footer\s*\{/);
	assert.match(schemaCss, /figure:has\(> table\)\s*\{/);
	assert.match(schemaCss, /--otm-table-cell-spacing-inline:\s*clamp\(/);
	assert.match(schemaCss, /2cqi/);
	// Unconditional anywhere-wrapping collapses table column min-content widths.
	assert.doesNotMatch(schemaCss, /overflow-wrap:\s*anywhere/);
	// #33: opaque focus rings, forced colors, honest state styling, measure.
	assert.match(schemaCss, /:focus-visible\s*\{\s*outline:/);
	assert.doesNotMatch(schemaCss, /outline:\s*none/);
	assert.doesNotMatch(
		schemaCss,
		/box-shadow:\s*0 0 0 var\(--otm-outline-width\)/,
	);
	assert.match(schemaCss, /@media \(forced-colors: active\)/);
	assert.doesNotMatch(schemaCss, /\[aria-invalid="false"\]/);
	assert.doesNotMatch(schemaCss, /pointer-events:\s*none/);
	assert.match(schemaCss, /--otm-measure:\s*70ch/);
	assert.match(
		schemaCss,
		/:where\(h1,\s*h2,\s*h3,\s*h4,\s*h5,\s*h6,\s*p,\s*blockquote,\s*figcaption\)/,
	);
	assert.match(
		schemaCss,
		/select:not\(\[multiple\],\s*\[size\]:not\(\[size="1"\]\)\)/,
	);
	assert.match(schemaCss, /html:has\(dialog:modal\)/);
	assert.match(
		schemaCss,
		/@layer\s+state\s*\{\s*\[hidden\]:not\(\[hidden="until-found"\]\)\s*\{\s*display:\s*none;/,
	);
	assert.match(schemaCss, /--otm-secondary-background:/);
	assert.match(schemaCss, /--otm-danger-background:/);
	assert.match(schemaCss, /--otm-danger-inverse:/);
	assert.doesNotMatch(schemaCss, /\[data-tone\b/);
	assert.doesNotMatch(schemaCss, /\[data-size\b/);

	const base = parseLightDarkTokens(schemaCss);
	assertWcagAA("schema (light)", base.light);
	assertWcagAA("schema (dark)", base.dark);

	for (const name of EXPECTED_SCHEMES) {
		const schemeCss = await fs.readFile(
			path.join(schemesDir, `${name}.css`),
			"utf8",
		);
		assert.match(
			schemeCss,
			/@layer\s+schema,\s*scheme,\s*structure,\s*style,\s*state;/,
		);
		assert.match(schemeCss, /@layer\s+scheme\s*\{/);
		assert.match(schemeCss, /light-dark\(/);
		assert.doesNotMatch(schemeCss, /prefers-color-scheme/);
		// Built-in schemes must stay dual-polarity so the("theme", ...) never hits split-brain color-scheme.
		assert.doesNotMatch(schemeCss, /\bcolor-scheme\s*:/);
		for (const derived of DERIVED_TOKENS) {
			assert.doesNotMatch(
				schemeCss,
				new RegExp(`${derived}\\s*:`),
				`${name}.css must not duplicate derived token ${derived}`,
			);
		}

		const parsed = parseLightDarkTokens(schemeCss);
		if (PALETTE_SCHEMES.includes(name)) {
			assert.deepEqual(
				Object.keys(parsed.light).sort(),
				[...IRREDUCIBLE_PALETTE_TOKENS].sort(),
				`${name}.css must declare exactly the canonical irreducible token set`,
			);
		} else {
			assert.deepEqual(Object.keys(parsed.light).sort(), [
				"--otm-primary",
				"--otm-primary-background",
				"--otm-primary-inverse",
			]);
		}

		assertWcagAA(`${name} (light)`, { ...base.light, ...parsed.light });
		assertWcagAA(`${name} (dark)`, { ...base.dark, ...parsed.dark });
	}
});

test("every shipped CSS file passes OTM stylelint (zero classes, zero !important)", async () => {
	const files = [
		path.join(cssDir, "index.css"),
		path.join(cssDir, "schema.css"),
		...EXPECTED_SCHEMES.map((name) => path.join(schemesDir, `${name}.css`)),
	];
	const result = await stylelint.lint({
		files,
		config,
	});
	assert.equal(result.errored, false);
	for (const r of result.results) {
		assert.deepEqual(r.warnings, [], `Unexpected warnings in ${r.source}`);
	}
});
