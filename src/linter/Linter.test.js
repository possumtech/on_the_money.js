import assert from "node:assert";
import test from "node:test";
import Linter from "./Linter.js";

test("HTML-027: active date directives require a usable attribute value", () => {
	for (const value of ["", " ", "not-a-date", "1792411200000"]) {
		const violations = Linter.check(
			"date.html",
			`<p data-i18n="date" data-i18n-type="date" data-i18n-val="${value}">Date</p>`,
		);
		assert.equal(
			violations.filter(({ ruleId }) => ruleId === "HTML-027").length,
			1,
		);
	}
	assert.equal(
		Linter.check(
			"date.html",
			'<p data-i18n="date" data-i18n-type="date">Date</p>',
		).filter(({ ruleId }) => ruleId === "HTML-027").length,
		1,
	);
	for (const attributes of [
		'data-i18n-val=""',
		'data-i18n-type="date" data-i18n-val="2026-10-16T12:00:00.000Z"',
	]) {
		assert.deepEqual(
			Linter.check("date.html", `<p data-i18n="date" ${attributes}>Date</p>`),
			[],
		);
	}
});

test("Linter.check: non-HTML files return no violations", (_t) => {
	assert.strictEqual(Linter.check("x.js", "el.innerHTML = 'x';").length, 0);
	assert.strictEqual(Linter.check("x.css", "!important;").length, 0);
});

test("Linter.check: ordinary document content requires no state or translation carrier", () => {
	for (const source of [
		"<article><h1>A document</h1><p>Ordinary prose.</p></article>",
		'<pre id="document-body">&lt;script&gt;literal&lt;/script&gt; &amp; entities</pre>',
		"<template><article><pre>Previously rendered content.</pre></article></template>",
		'<h1 data-i18n="title">Document</h1><span data-text="status">Ready</span><pre>Body</pre>',
	]) {
		assert.deepEqual(Linter.check("content.html", source), [], source);
	}
});

test("Linter.check: allows data-i18n with source fallback", (_t) => {
	const code = '<span data-i18n="key">fallback</span>';
	const violations = Linter.check("test.html", code);
	assert.deepStrictEqual(violations, []);
});

test("Linter.check: allows data-text carriers with fallback text", (_t) => {
	const code = '<strong data-text="user">friend</strong>';
	const violations = Linter.check("test.html", code);
	assert.deepStrictEqual(violations, []);
});

test("Linter.check: allows leaf-text elements (option, textarea, title)", (_t) => {
	const code =
		"<select><option>English</option></select><textarea>x</textarea><title>X</title>";
	const violations = Linter.check("test.html", code);
	assert.deepStrictEqual(violations, []);
});

test("Linter.check: HTML-017 catches data-action on non-semantic element without role", (_t) => {
	const code = '<div data-action="x">click</div>';
	const violations = Linter.check("test.html", code);
	const interactive = violations.filter((v) => v.ruleId === "HTML-017");
	assert.strictEqual(interactive.length, 1);
});

test("Linter.check: HTML-017 allows data-action on button", (_t) => {
	const code = '<button data-action="x">click</button>';
	const violations = Linter.check("test.html", code);
	const interactive = violations.filter((v) => v.ruleId === "HTML-017");
	assert.strictEqual(interactive.length, 0);
});

test("Linter.check: HTML-017 allows data-action with role + tabindex", (_t) => {
	const code = '<div data-action="x" role="button" tabindex="0">click</div>';
	const violations = Linter.check("test.html", code);
	const interactive = violations.filter((v) => v.ruleId === "HTML-017");
	assert.strictEqual(interactive.length, 0);
});

test("Linter.check: source-language documents need no dictionary endpoint", (_t) => {
	const code =
		'<!DOCTYPE html><html lang="en"><body><h1 data-i18n="t">Hello</h1></body></html>';
	const violations = Linter.check("test.html", code);
	assert.deepStrictEqual(violations, []);
});

test("Linter.check: HTML-023 rejects an advertised dictionary without a path", () => {
	const code =
		'<!doctype html><html lang="en"><head><meta name="i18n"></head><body><h1 data-i18n="t">Hello</h1></body></html>';
	const violations = Linter.check("test.html", code);
	assert.deepStrictEqual(
		violations.map(({ ruleId }) => ruleId),
		["HTML-023"],
	);
});

test("Linter.check: HTML-023 satisfied when i18n meta present", (_t) => {
	const code =
		'<!DOCTYPE html><html lang="en"><head><meta name="i18n" content="/locales"></head><body><h1 data-i18n="t"></h1></body></html>';
	const violations = Linter.check("test.html", code);
	const missing = violations.filter((v) => v.ruleId === "HTML-023");
	assert.strictEqual(missing.length, 0);
});

test("Linter.check: HTML-024 catches manifest-folder mismatch", (_t) => {
	const code =
		'<!DOCTYPE html><html lang="en"><head><meta name="i18n" content="/locales" data-available="en"></head><body><h1 data-i18n="t"></h1></body></html>';
	const violations = Linter.check("test.html", code, ["en", "fr"]);
	const mismatch = violations.filter((v) => v.ruleId === "HTML-024");
	assert.strictEqual(mismatch.length, 1);
});

test("Linter.check: HTML-024 satisfied when manifest matches folder", (_t) => {
	const code =
		'<!DOCTYPE html><html lang="en"><head><meta name="i18n" content="/locales" data-available="en,fr"></head><body><h1 data-i18n="t"></h1></body></html>';
	const violations = Linter.check("test.html", code, ["en", "fr"]);
	const mismatch = violations.filter((v) => v.ruleId === "HTML-024");
	assert.strictEqual(mismatch.length, 0);
});

test("Linter.check: HTML-023/024 skipped for fragments (no <html>)", (_t) => {
	const code = '<template><span data-i18n="t"></span></template>';
	const violations = Linter.check("test.html", code);
	const cross = violations.filter(
		(v) => v.ruleId === "HTML-023" || v.ruleId === "HTML-024",
	);
	assert.strictEqual(cross.length, 0);
});

test("Linter.crossCheck: HTML-101 catches orphan templates", (_t) => {
	const htmlSources = [
		{
			file: "a.html",
			source:
				'<template id="orphan"></template><template id="used"></template>',
			dicts: [],
		},
	];
	const jsSources = [
		{ file: "a.js", source: 'const el = $.clone("#parent", "#used");' },
	];
	const violations = Linter.crossCheck({ htmlSources, jsSources });
	const orphans = violations.filter((v) => v.ruleId === "HTML-101");
	assert.strictEqual(orphans.length, 1);
	assert.match(orphans[0].message, /orphan/i);
	assert.match(orphans[0].message, /"orphan"/);
});

test("Linter.crossCheck: HTML-101 respects data-otm-dynamic opt-out", (_t) => {
	const htmlSources = [
		{
			file: "a.html",
			source:
				'<template id="dynamic" data-otm-dynamic></template><template id="orphan"></template>',
			dicts: [],
		},
	];
	const violations = Linter.crossCheck({ htmlSources, jsSources: [] });
	const orphans = violations.filter((v) => v.ruleId === "HTML-101");
	assert.strictEqual(orphans.length, 1);
	assert.match(orphans[0].message, /"orphan"/);
});

test("Linter.crossCheck: HTML-101 ignored when both templates are used", (_t) => {
	const htmlSources = [
		{
			file: "a.html",
			source: '<template id="a"></template><template id="b"></template>',
			dicts: [],
		},
	];
	const jsSources = [
		{
			file: "a.js",
			source: '$.clone("#x", "#a"); $.clone("#y", "#b");',
		},
	];
	const violations = Linter.crossCheck({ htmlSources, jsSources });
	const orphans = violations.filter((v) => v.ruleId === "HTML-101");
	assert.strictEqual(orphans.length, 0);
});

test("Linter.crossCheck: HTML-102 catches data-i18n keys missing from locale dicts", (_t) => {
	const htmlSources = [
		{
			file: "a.html",
			source:
				'<span data-i18n="known"></span><span data-i18n="missing"></span>',
			dicts: [
				{ locale: "en", dict: { known: "Hi" } },
				{ locale: "es", dict: { known: "Hola" } },
			],
		},
	];
	const violations = Linter.crossCheck({ htmlSources, jsSources: [] });
	const missing = violations.filter((v) => v.ruleId === "HTML-102");
	assert.strictEqual(missing.length, 1);
	assert.match(missing[0].message, /"missing"/);
});

test("partial dictionaries may fall back to source text, including non-English source", () => {
	const violations = Linter.crossCheck({
		htmlSources: [
			{
				file: "index.html",
				source:
					'<html lang="de"><body><p data-i18n="title">Willkommen</p><p data-i18n="help">Hilfe</p></body></html>',
				dicts: [{ locale: "fr", dict: { title: "Bienvenue" } }],
			},
		],
		jsSources: [],
	});
	assert.deepStrictEqual(violations, []);
});

test("invalid source and dictionary locale declarations are lint errors", () => {
	for (const source of [
		'<html lang="fr_CA"><body><p data-i18n="title">Hello</p></body></html>',
		'<html lang="en"><head><meta name="i18n" content="/locales" data-available="fr_CA"></head><body></body></html>',
		'<html lang="en"><head><meta name="i18n" content="/locales" data-fallback="en_US"></head><body></body></html>',
	]) {
		assert.deepStrictEqual(
			Linter.check("index.html", source).map((v) => v.ruleId),
			["HTML-026"],
		);
	}
});

test("Linter.crossCheck: HTML-103 catches placeholder token mismatch", (_t) => {
	const htmlSources = [
		{
			file: "a.html",
			source:
				'<span data-i18n="greet" data-i18n-name="X" data-i18n-extra="Y"></span>',
			dicts: [{ locale: "en", dict: { greet: "Hello, {name}!" } }],
		},
	];
	const violations = Linter.crossCheck({ htmlSources, jsSources: [] });
	const mismatch = violations.filter((v) => v.ruleId === "HTML-103");
	assert.strictEqual(mismatch.length, 1);
	assert.match(mismatch[0].message, /extra/);
});

test("Linter.crossCheck: HTML-102/103 skipped when dicts empty", (_t) => {
	const htmlSources = [
		{
			file: "a.html",
			source: '<span data-i18n="anykey"></span>',
			dicts: [],
		},
	];
	const violations = Linter.crossCheck({ htmlSources, jsSources: [] });
	assert.strictEqual(violations.length, 0);
});

test("Linter.crossCheck: HTML-104 catches global/scoped data-text key collision", (_t) => {
	const htmlSources = [
		{
			file: "a.html",
			source:
				'<template id="card" data-otm-dynamic><h2 data-text="title"></h2></template>',
			dicts: [],
		},
	];
	const jsSources = [{ file: "a.js", source: 'the("title", "My Site");' }];
	const violations = Linter.crossCheck({ htmlSources, jsSources });
	const collisions = violations.filter((v) => v.ruleId === "HTML-104");
	assert.strictEqual(collisions.length, 1);
	assert.match(collisions[0].message, /"title"/);
	assert.match(collisions[0].message, /a\.js:1/);
});

test("Linter.crossCheck: HTML-104 ignores scoped writes and non-template slots", (_t) => {
	const htmlSources = [
		{
			file: "a.html",
			source:
				'<h1 data-text="title"></h1><template id="card" data-otm-dynamic><h2 data-text="name"></h2></template>',
			dicts: [],
		},
	];
	const jsSources = [
		{ file: "a.js", source: 'the("title", "x"); the(el, "name", "y");' },
	];
	const violations = Linter.crossCheck({ htmlSources, jsSources });
	const collisions = violations.filter((v) => v.ruleId === "HTML-104");
	assert.strictEqual(collisions.length, 0);
});

test("Linter.crossCheck: HTML-104 catches data-bind slot collisions in templates", (_t) => {
	const violations = Linter.crossCheck({
		htmlSources: [
			{
				file: "a.html",
				source:
					'<template id="c" data-otm-dynamic><a data-bind="href:link"></a></template>',
				dicts: [],
			},
		],
		jsSources: [{ file: "a.js", source: 'the("link", "/x");' }],
	});
	const collisions = violations.filter((v) => v.ruleId === "HTML-104");
	assert.strictEqual(collisions.length, 1);
	assert.match(collisions[0].message, /data-bind key "link"/);
});

test("Linter.crossCheck: HTML-104 catches collisions inside SSR [data-otm-scope] subtrees without double-reporting", (_t) => {
	const violations = Linter.crossCheck({
		htmlSources: [
			{
				file: "ssr.html",
				source: `
					<article data-otm-scope>
						<a data-text="name" data-bind="href:url">Workspace</a>
						<section data-otm-scope>
							<a data-otm-scope data-text="name">Self</a>
						</section>
					</article>
					<template id="card" data-otm-dynamic>
						<article data-otm-scope><span data-text="name"></span></article>
					</template>
				`,
				dicts: [],
			},
		],
		jsSources: [
			{ file: "app.js", source: 'the("name", "Global"); the("url", "/");' },
		],
	});
	const collisions = violations.filter((v) => v.ruleId === "HTML-104");
	// 4 distinct colliding bindings: outer data-text="name", outer data-bind="href:url",
	// inner self-scoped data-text="name", and template data-text="name" — each reported once.
	assert.strictEqual(collisions.length, 4);
	assert.match(collisions[0].message, /\[data-otm-scope\] subtree/);
	assert.match(collisions[3].message, /<template>/);
});

test("Linter.crossCheck: HTML-106 counts data-bind consumption", (_t) => {
	const violations = Linter.crossCheck({
		htmlSources: [
			{
				file: "a.html",
				source:
					'<a data-bind="href:profile-url" data-i18n="p">P</a><button type="button" data-bind="hidden:!editable">Edit</button>',
				dicts: [],
			},
		],
		jsSources: [
			{
				file: "a.js",
				source: 'the("profile-url", "/@a"); the("editable", true);',
			},
		],
	});
	assert.strictEqual(
		violations.filter((v) => v.ruleId === "HTML-106").length,
		0,
	);
});

test("Linter.check & crossCheck: HTML-031 and HTML-104 validate negated boolean data-bind (!key)", (_t) => {
	const ok = Linter.check(
		"ok.html",
		'<button type="button" data-bind="hidden:!editable disabled:!ready">Edit</button>',
	);
	assert.strictEqual(ok.filter((v) => v.ruleId === "HTML-031").length, 0);

	const bad = Linter.check(
		"bad.html",
		'<a data-bind="href:!url aria-expanded:!open hidden:!">Bad</a>',
	);
	const html031 = bad.filter((v) => v.ruleId === "HTML-031");
	assert.strictEqual(html031.length, 3);
	assert.match(html031[0].message, /non-boolean attribute "href"/);
	assert.match(html031[1].message, /non-boolean attribute "aria-expanded"/);
	assert.match(html031[2].message, /Malformed negated data-bind "hidden:!"/);

	const collisions = Linter.crossCheck({
		htmlSources: [
			{
				file: "row.html",
				source:
					'<template id="r" data-otm-dynamic><button type="button" data-bind="hidden:!editable">Edit</button></template>',
				dicts: [],
			},
		],
		jsSources: [{ file: "app.js", source: 'the("editable", false);' }],
	}).filter((v) => v.ruleId === "HTML-104");
	assert.strictEqual(collisions.length, 1);
	assert.match(collisions[0].message, /data-bind key "editable"/);
});

test("Linter.crossCheck: HTML-105 catches dead controls and orphan handlers", (_t) => {
	const htmlSources = [
		{
			file: "a.html",
			source: '<button data-action="save" data-i18n="s">Save</button>',
			dicts: [],
		},
	];
	const jsSources = [
		{
			file: "a.js",
			source: `on("main", "click", '[data-action="ghost"]', fn);`,
		},
	];
	const violations = Linter.crossCheck({ htmlSources, jsSources });
	const dead = violations.filter(
		(v) => v.ruleId === "HTML-105" && /dead control/.test(v.message),
	);
	const orphan = violations.filter(
		(v) => v.ruleId === "HTML-105" && /orphan handler/.test(v.message),
	);
	assert.strictEqual(dead.length, 1);
	assert.match(dead[0].message, /"save"/);
	assert.strictEqual(orphan.length, 1);
	assert.match(orphan[0].message, /"ghost"/);
});

test("Linter.crossCheck: HTML-105 satisfied by matching handler; wildcard dispatch waives dead-control check", (_t) => {
	const matched = Linter.crossCheck({
		htmlSources: [
			{
				file: "a.html",
				source: '<button data-action="save" data-i18n="s">Save</button>',
				dicts: [],
			},
		],
		jsSources: [
			{ file: "a.js", source: `on("m", "click", '[data-action="save"]', f);` },
		],
	});
	assert.strictEqual(matched.filter((v) => v.ruleId === "HTML-105").length, 0);

	const wildcard = Linter.crossCheck({
		htmlSources: [
			{
				file: "a.html",
				source: '<button data-action="anything" data-i18n="s">Go</button>',
				dicts: [],
			},
		],
		jsSources: [
			{ file: "a.js", source: `on("m", "click", "[data-action]", f);` },
		],
	});
	assert.strictEqual(wildcard.filter((v) => v.ruleId === "HTML-105").length, 0);
});

test("Linter.crossCheck: HTML-106 warns on unconsumed global keys; CSS consumption satisfies it", (_t) => {
	const jsSources = [{ file: "a.js", source: 'the("theme", "dark");' }];

	const unconsumed = Linter.crossCheck({ htmlSources: [], jsSources });
	const found = unconsumed.filter((v) => v.ruleId === "HTML-106");
	assert.strictEqual(found.length, 1);
	// Error tier since 0.7.2 — no severity field means it counts toward exit.
	assert.strictEqual(found[0].severity, undefined);
	assert.match(found[0].message, /"theme"/);

	const consumed = Linter.crossCheck({
		htmlSources: [],
		jsSources,
		cssSources: [
			{ file: "a.css", source: 'body[data-theme="dark"] { color: red }' },
		],
	});
	assert.strictEqual(consumed.filter((v) => v.ruleId === "HTML-106").length, 0);
});

test("Linter.crossCheck: HTML-106 counts MutationObserver attributeFilter as consumption", (_t) => {
	const violations = Linter.crossCheck({
		htmlSources: [],
		jsSources: [
			{
				file: "a.js",
				source:
					'the("modal", "x"); observer.observe(document.body, { attributeFilter: ["data-modal"] });',
			},
		],
	});
	assert.strictEqual(
		violations.filter((v) => v.ruleId === "HTML-106").length,
		0,
	);
});

test("Linter.crossCheck: HTML-107 flags a reveal span with no state-CSS rule", (_t) => {
	const violations = Linter.crossCheck({
		htmlSources: [
			{
				file: "a.html",
				source: '<small data-error-key="not-found" data-i18n="e">Gone</small>',
				dicts: [],
			},
		],
		jsSources: [],
	});
	const parity = violations.filter((v) => v.ruleId === "HTML-107");
	assert.strictEqual(parity.length, 1);
	assert.match(parity[0].message, /can never show/);
	assert.match(parity[0].message, /\[data-error-key="not-found"\]/);
});

test("Linter.crossCheck: HTML-107 pairs by CSS reference, not name coupling", (_t) => {
	// The state key revealing a span may be named anything — the runtime
	// wiring body[data-form-error=V] → [data-error-key=V] is functional and
	// must lint clean (the #143 false-positive class).
	const violations = Linter.crossCheck({
		htmlSources: [
			{
				file: "a.ejs",
				source: '<small data-error-key="csrf" data-i18n="e">Retry</small>',
				dicts: [],
			},
		],
		jsSources: [],
		cssSources: [
			{
				file: "a.css",
				source:
					'[data-error-key] { display: none; } body[data-form-error="csrf"] [data-error-key="csrf"] { display: inline; }',
			},
		],
	});
	assert.strictEqual(
		violations.filter((v) => v.ruleId === "HTML-107").length,
		0,
	);
});

test("Linter.crossCheck: EJS tags cannot hide reveal spans from HTML-107", (_t) => {
	const violations = Linter.crossCheck({
		htmlSources: [
			{
				file: "a.ejs",
				source:
					'<%# prose mentioning <style> and [data-error-key="fake"] %>\n<span data-form-error-key="error_probe"></span>',
				dicts: [],
			},
		],
		jsSources: [],
		cssSources: [],
	});
	const parity = violations.filter((v) => v.ruleId === "HTML-107");
	assert.strictEqual(parity.length, 1);
	assert.strictEqual(parity[0].line, 2);
	assert.match(parity[0].message, /data-form-error-key="error_probe"/);
});

test("Linter.crossCheck: HTML-107 satisfied when both halves exist", (_t) => {
	const violations = Linter.crossCheck({
		htmlSources: [
			{
				file: "a.html",
				source: '<small data-error-key="not-found" data-i18n="e">Gone</small>',
				dicts: [],
			},
		],
		jsSources: [],
		cssSources: [
			{
				file: "a.css",
				source:
					'body[data-error="not-found"] [data-error-key="not-found"] { display: block }',
			},
		],
	});
	assert.strictEqual(
		violations.filter((v) => v.ruleId === "HTML-107").length,
		0,
	);
});

test("Linter.crossCheck: HTML-107 flags dead CSS wiring when spans exist elsewhere", (_t) => {
	const violations = Linter.crossCheck({
		htmlSources: [
			{
				file: "a.html",
				source: '<small data-error-key="found" data-i18n="e">E</small>',
				dicts: [],
			},
		],
		jsSources: [],
		cssSources: [
			{
				file: "a.css",
				source:
					'body[data-error="found"] [data-error-key="found"] {} [data-error-key="gone"] { display: block }',
			},
		],
	});
	const parity = violations.filter((v) => v.ruleId === "HTML-107");
	assert.strictEqual(parity.length, 1);
	assert.match(parity[0].message, /dead wiring/);
	assert.match(parity[0].message, /"gone"/);
});

test("Linter.crossCheck: HTML-107 css→span direction is silent when the span universe is empty", (_t) => {
	const violations = Linter.crossCheck({
		htmlSources: [],
		jsSources: [],
		cssSources: [
			{
				file: "a.css",
				source: '[data-error-key="gone"] { display: block }',
			},
		],
	});
	assert.strictEqual(
		violations.filter((v) => v.ruleId === "HTML-107").length,
		0,
	);
});

test("Linter.crossCheck: HTML-107 ignores data-i18n-* params and honors data-otm-dynamic", (_t) => {
	const violations = Linter.crossCheck({
		htmlSources: [
			{
				file: "a.html",
				source:
					'<span data-i18n="greet" data-i18n-key="x">Hi</span><small data-error-key="late" data-otm-dynamic data-i18n="l">L</small>',
				dicts: [],
			},
		],
		jsSources: [],
		cssSources: [
			{ file: "a.css", source: '[data-error-key="late"] { display: block }' },
		],
	});
	assert.strictEqual(
		violations.filter((v) => v.ruleId === "HTML-107").length,
		0,
	);
});

test("Linter.crossCheck: HTML-101 recognizes cloneEach and reconcile references", (_t) => {
	const htmlSources = [
		{
			file: "a.html",
			source: '<template id="row"></template><template id="card"></template>',
			dicts: [],
		},
	];
	const jsSources = [
		{
			file: "a.js",
			source:
				'$.cloneEach("#list", "#row", items, fn); $.reconcile("#cards", "#card", items, { key: (x) => x.id });',
		},
	];
	const violations = Linter.crossCheck({ htmlSources, jsSources });
	assert.strictEqual(
		violations.filter((v) => v.ruleId === "HTML-101").length,
		0,
	);
});

test("Linter.check: HTML-025 catches currency type without a currency code", (_t) => {
	const code =
		'<span data-i18n="p" data-i18n-val="9.99" data-i18n-type="currency">x</span>';
	const violations = Linter.check("test.html", code);
	const missing = violations.filter((v) => v.ruleId === "HTML-025");
	assert.strictEqual(missing.length, 1);
	assert.match(missing[0].message, /data-i18n-currency/);
});

test("Linter.check: HTML-025 satisfied by data-i18n-currency; HTML-103 ignores the directive", (_t) => {
	const code =
		'<span data-i18n="p" data-i18n-val="9.99" data-i18n-type="currency" data-i18n-currency="EUR">x</span>';
	assert.strictEqual(
		Linter.check("test.html", code).filter((v) => v.ruleId === "HTML-025")
			.length,
		0,
	);
	const cross = Linter.crossCheck({
		htmlSources: [
			{
				file: "a.html",
				source: code,
				dicts: [{ locale: "en", dict: { p: "Costs {val}" } }],
			},
		],
		jsSources: [],
	});
	assert.strictEqual(cross.filter((v) => v.ruleId === "HTML-103").length, 0);
});

test("Linter.check: HTML-028 requires unique aria-label or aria-labelledby on multiple <nav> landmarks", () => {
	assert.deepStrictEqual(
		Linter.check(
			"single.html",
			"<header><nav><a href='/'>Home</a></nav></header>",
		),
		[],
	);
	assert.deepStrictEqual(
		Linter.check(
			"labeled.html",
			`<header><nav aria-label="Primary"><a href="/">Home</a></nav></header>
			 <aside><h2 id="toc">On this page</h2><nav aria-labelledby="toc"></nav></aside>
			 <template><nav></nav></template>`,
		),
		[],
	);

	const unlabeled = Linter.check(
		"unlabeled.html",
		"<header><nav></nav></header><footer><nav></nav></footer>",
	);
	assert.deepStrictEqual(
		unlabeled.map((v) => v.ruleId),
		["HTML-028", "HTML-028"],
	);

	const dup = Linter.check(
		"dup.html",
		'<header><nav aria-label="Primary"></nav></header><footer><nav aria-label="primary"></nav></footer>',
	);
	assert.deepStrictEqual(
		dup.map((v) => v.ruleId),
		["HTML-028"],
	);
	assert.match(dup[0].message, /Duplicate/);
});

test("Linter.check: HTML-029 requires non-empty href on <link rel=alternate type=text/markdown>", () => {
	assert.deepStrictEqual(
		Linter.check(
			"good.html",
			'<!doctype html><html lang="en"><head><link rel="alternate" type="text/markdown; charset=utf-8" href="/posts/hello.md"></head><body></body></html>',
		),
		[],
	);
	assert.deepStrictEqual(
		Linter.check(
			"rss.html",
			'<!doctype html><html lang="en"><head><link rel="alternate" type="application/rss+xml"></head><body></body></html>',
		),
		[],
	);

	for (const html of [
		'<head><link rel="alternate" type="text/markdown"></head>',
		'<head><link rel="alternate" type="text/markdown" href="  "></head>',
	]) {
		const violations = Linter.check("bad.html", html);
		assert.deepStrictEqual(
			violations.map((v) => v.ruleId),
			["HTML-029"],
		);
	}
});

test("Linter.check: HTML-030 validates WAI-ARIA APG combobox markup wiring", () => {
	assert.deepStrictEqual(
		Linter.check(
			"good-combobox.html",
			`<input role="combobox" aria-controls="models" aria-expanded="false" aria-autocomplete="list">
			 <ul id="models" role="listbox" aria-label="Models" popover="manual"><li role="option">A</li></ul>`,
		),
		[],
	);
	assert.deepStrictEqual(
		Linter.check(
			"dynamic-combobox.html",
			'<input role="combobox" data-otm-dynamic>',
		),
		[],
	);

	// Missing aria-expanded and aria-controls
	const missingBoth = Linter.check("bad.html", '<input role="combobox">');
	assert.deepStrictEqual(
		missingBoth.map((v) => v.ruleId),
		["HTML-030", "HTML-030"],
	);

	// Missing target listbox + invalid aria-autocomplete
	const badTarget = Linter.check(
		"bad.html",
		'<input role="combobox" aria-controls="ghost" aria-expanded="false" aria-autocomplete="fuzzy">',
	);
	assert.deepStrictEqual(
		badTarget.map((v) => v.ruleId),
		["HTML-030", "HTML-030"],
	);

	// Target exists but lacks role="listbox"
	const wrongRole = Linter.check(
		"bad.html",
		'<input role="combobox" aria-controls="box" aria-expanded="false"><ul id="box"></ul>',
	);
	assert.deepStrictEqual(
		wrongRole.map((v) => v.ruleId),
		["HTML-030"],
	);
	assert.match(wrongRole[0].message, /role="listbox"/);

	// Listbox lacks accessible name and uses default auto popover
	const badListbox = Linter.check(
		"bad.html",
		'<input role="combobox" aria-controls="box" aria-expanded="false"><ul id="box" role="listbox" popover></ul>',
	);
	assert.deepStrictEqual(
		badListbox.map((v) => v.ruleId),
		["HTML-030", "HTML-030"],
	);
	assert.match(badListbox[0].message, /accessible name/);
	assert.match(badListbox[1].message, /popover="manual"/);
});

test("Linter.checkLlmsTxt: LLMS-001 validates H1 header and Markdown links while ignoring code blocks", () => {
	const valid = `# Demo Site

> Summary line.

## Docs

- [Guide](README.md): Main docs
- [External](https://example.com/spec.md "Spec")

Inline syntax example: \`[empty]()\`

\`\`\`markdown
[ignored-in-fence]()
\`\`\`
`;
	assert.deepStrictEqual(Linter.checkLlmsTxt("llms.txt", valid), []);

	assert.deepStrictEqual(
		Linter.checkLlmsTxt("llms.txt", "No heading here\n").map((v) => v.ruleId),
		["LLMS-001"],
	);
	assert.deepStrictEqual(
		Linter.checkLlmsTxt("llms.txt", "").map((v) => v.ruleId),
		["LLMS-001"],
	);
	assert.deepStrictEqual(
		Linter.checkLlmsTxt(
			"llms.txt",
			"# Title\n\n- [](README.md)\n- [Broken]()\n- [Unclosed](<bad)\n",
		).map((v) => v.ruleId),
		["LLMS-001", "LLMS-001", "LLMS-001"],
	);
});

test("Linter.isCheckableLocalTarget: checks relative paths always and root-relative only when opted in", () => {
	assert.strictEqual(Linter.isCheckableLocalTarget("./post.md"), true);
	assert.strictEqual(Linter.isCheckableLocalTarget("README.md#api"), true);
	assert.strictEqual(Linter.isCheckableLocalTarget("/posts/hello.md"), false);
	assert.strictEqual(
		Linter.isCheckableLocalTarget("/posts/hello.md", {
			checkRootRelative: true,
		}),
		true,
	);
	assert.strictEqual(
		Linter.isCheckableLocalTarget("https://example.com/doc.md", {
			checkRootRelative: true,
		}),
		false,
	);
	assert.strictEqual(
		Linter.isCheckableLocalTarget("/posts/{{slug}}.md", {
			checkRootRelative: true,
		}),
		false,
	);
	assert.strictEqual(Linter.isCheckableLocalTarget("#section"), false);
});

test("Linter.crossCheck: ignores JS/CSS comments and parses nested expressions inside the({ ... })", () => {
	const violations = Linter.crossCheck({
		htmlSources: [
			{
				file: "index.html",
				source:
					'<span data-text="first"></span><span data-text="second"></span>',
				dicts: [],
			},
		],
		jsSources: [
			{
				file: "app.js",
				source: `
					// the("commented-out", "1");
					/* the("block-commented", "2"); [data-action="fake"] */
					the({
						first: compute({ inner: 1 }, argA, argB),
						second: "ok",
					});
				`,
			},
		],
		cssSources: [
			{
				file: "state.css",
				source: `/* [data-ghost-key="ignored"] { display: block; } */`,
			},
		],
	});
	assert.deepStrictEqual(violations, []);

	// Commented-out CSS must NOT satisfy HTML-106 for a live global write
	const unconsumed = Linter.crossCheck({
		htmlSources: [],
		jsSources: [{ file: "app.js", source: 'the("live-key", "1");' }],
		cssSources: [
			{
				file: "state.css",
				source: '/* [data-live-key="1"] { color: red; } */',
			},
		],
	});
	assert.deepStrictEqual(
		unconsumed.map((v) => v.ruleId),
		["HTML-106"],
	);
});
