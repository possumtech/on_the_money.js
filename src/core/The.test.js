import assert from "node:assert";
import test from "node:test";
import { setupDOM } from "../test/index.js";
import { the } from "./index.js";
import The from "./The.js";

test("the(key): reads global state from body", (_t) => {
	const { document } = setupDOM();
	document.body.setAttribute("data-theme", "dark");
	assert.strictEqual(The.the("theme"), "dark");
});

test("the(key): rejects non-kebab-case state keys at runtime", async (_t) => {
	const { document } = setupDOM('<div id="el"></div>');
	const el = document.querySelector("#el");
	for (const bad of [
		"chapterHasNav",
		"chapter_has_nav",
		"Theme",
		"-leading",
		"trailing-",
		"double--dash",
		"",
		"1digit",
	]) {
		assert.throws(() => The.the(bad, "true"), /canonical kebab-case/);
		assert.throws(() => The.the(bad), /canonical kebab-case/);
		assert.throws(() => The.the(el, bad, "true"), /canonical kebab-case/);
		assert.throws(() => The.the({ [bad]: "true" }), /canonical kebab-case/);
	}
	await assert.rejects(
		() => The.boot({ persistKeys: ["myTheme"] }),
		/canonical kebab-case/,
	);
	assert.throws(() => The.the("slot", "toolbar"), /reserved for static/);
	assert.throws(() => The.the(el, { slot: "actions" }), /reserved for static/);
	await assert.rejects(
		() => The.boot({ persistKeys: ["slot"] }),
		/reserved for static/,
	);
});

test("the(key): canonical single-word and kebab-case keys pass through", (_t) => {
	const { document } = setupDOM();
	The.the("theme", "dark");
	The.the("chapter-has-nav", "true");
	assert.strictEqual(document.body.getAttribute("data-theme"), "dark");
	assert.strictEqual(
		document.body.getAttribute("data-chapter-has-nav"),
		"true",
	);
	assert.strictEqual(The.the("chapter-has-nav"), "true");
});

test("the(key): ARIA shortcut keys map cleanly on elements", (_t) => {
	const { document } = setupDOM('<button id="b"></button>');
	const el = document.querySelector("#b");
	The.the(el, "expanded", true);
	assert.strictEqual(el.getAttribute("aria-expanded"), "true");
});

test("the.match: extracts named segments", (_t) => {
	setupDOM();
	const out = The.match(
		"/@:user/:work/:chapter",
		"/@alice/great-work/chapter-1",
	);
	assert.deepStrictEqual(out, {
		user: "alice",
		work: "great-work",
		chapter: "chapter-1",
	});
});

test("the.match: returns null when pattern doesn't match", (_t) => {
	setupDOM();
	assert.strictEqual(The.match("/@:user/:work", "/no-at-sign/here"), null);
});

test("the.match: decodes URI-encoded segments", (_t) => {
	setupDOM();
	const out = The.match("/@:user", "/@alice%20bob");
	assert.strictEqual(out.user, "alice bob");
});

test("the.match: single segment", (_t) => {
	setupDOM();
	const out = The.match("/:slug", "/about");
	assert.deepStrictEqual(out, { slug: "about" });
});

test("the.match: trailing slash mismatch returns null", (_t) => {
	setupDOM();
	assert.strictEqual(The.match("/:slug", "/about/"), null);
});

test("the(el, key): reads scoped state from element", (_t) => {
	const { document } = setupDOM('<div id="el" aria-selected="true"></div>');
	const el = document.querySelector("#el");
	assert.strictEqual(The.the(el, "selected"), "true");
});

test("the(key): aria-named keys are data-* at global scope", (_t) => {
	const { document } = setupDOM();
	The.the("hidden", true);
	assert.strictEqual(document.body.getAttribute("data-hidden"), "true");
	assert.strictEqual(document.body.getAttribute("aria-hidden"), null);
	assert.strictEqual(The.the("hidden"), "true");
});

test("the(key, null): deletes the attribute and clears [data-text] mirrors", (_t) => {
	const { document } = setupDOM('<span data-text="modal">old</span>');
	The.the("modal", "session-expired");
	assert.strictEqual(
		document.body.getAttribute("data-modal"),
		"session-expired",
	);
	The.the("modal", null);
	assert.strictEqual(document.body.getAttribute("data-modal"), null);
	assert.strictEqual(document.querySelector("span").textContent, "");
});

test("the(key, null): removes the persisted localStorage entry", (_t) => {
	setupDOM();
	The.persistKeys = new Set(["theme"]);
	The.the("theme", "dark");
	assert.strictEqual(localStorage.getItem("otm:theme"), "dark");
	The.the("theme", null);
	assert.strictEqual(localStorage.getItem("otm:theme"), null);
	The.persistKeys = new Set();
});

test("the(el, {k:v}): projects into descendant data-bind attributes", (_t) => {
	const { document } = setupDOM(
		'<article id="card"><a data-text="name" data-bind="href:profile-url">@x</a></article>',
	);
	const card = document.querySelector("#card");
	The.the(card, { name: "@alice", "profile-url": "/@alice" });
	const a = document.querySelector("a");
	assert.strictEqual(a.textContent, "@alice");
	assert.strictEqual(a.getAttribute("href"), "/@alice");
});

test("the(key, val): global writes project into data-bind document-wide", (_t) => {
	const { document } = setupDOM(
		'<a data-bind="href:docs-url" data-i18n="docs">Docs</a>',
	);
	The.the("docs-url", "/docs/v2");
	assert.strictEqual(
		document.querySelector("a").getAttribute("href"),
		"/docs/v2",
	);
});

test("data-bind: multiple pairs on one element; null removes only the bound attr", (_t) => {
	const { document } = setupDOM(
		'<time id="t" data-bind="datetime:at title:at-label"></time>',
	);
	const el = document.querySelector("#t");
	The.the({ at: "2026-07-19", "at-label": "July" });
	assert.strictEqual(el.getAttribute("datetime"), "2026-07-19");
	assert.strictEqual(el.getAttribute("title"), "July");
	The.the("at", null);
	assert.strictEqual(el.getAttribute("datetime"), null);
	assert.strictEqual(el.getAttribute("title"), "July");
});

test("data-bind: substring keys do not false-apply", (_t) => {
	const { document } = setupDOM('<a id="a" data-bind="href:subtitle"></a>');
	The.the("title", "X");
	assert.strictEqual(document.querySelector("#a").getAttribute("href"), null);
});

test("data-bind: self-element binding applies on scoped writes", (_t) => {
	const { document } = setupDOM('<a id="a" data-bind="href:link"></a>');
	const a = document.querySelector("#a");
	The.the(a, "link", "/x");
	assert.strictEqual(a.getAttribute("href"), "/x");
});

test("data-bind: HTML5 boolean attributes project by presence/absence and sync live properties", (_t) => {
	const { document } = setupDOM(`
		<div id="scope">
			<fieldset id="fs" data-bind="disabled:busy"></fieldset>
			<section id="panel" data-bind="hidden:collapsed inert:locked"></section>
			<input id="cb" type="checkbox" data-bind="checked:done">
			<select><option id="opt" data-bind="selected:picked">One</option></select>
		</div>
	`);
	const scope = document.querySelector("#scope");
	const fs = document.querySelector("#fs");
	const panel = document.querySelector("#panel");
	const cb = document.querySelector("#cb");
	const opt = document.querySelector("#opt");

	// Dirty checkedness before state projection
	cb.checked = true;
	The.the(scope, {
		busy: true,
		collapsed: true,
		locked: "",
		done: false,
		picked: true,
	});
	assert.strictEqual(fs.getAttribute("disabled"), "");
	assert.strictEqual(panel.getAttribute("hidden"), "");
	assert.strictEqual(panel.getAttribute("inert"), "");
	assert.strictEqual(cb.getAttribute("checked"), null);
	assert.strictEqual(cb.checked, false);
	assert.strictEqual(opt.getAttribute("selected"), "");
	assert.strictEqual(opt.selected, true);

	The.the(scope, {
		busy: false,
		collapsed: "until-found",
		locked: null,
		done: true,
		picked: false,
	});
	assert.strictEqual(fs.getAttribute("disabled"), null);
	assert.strictEqual(panel.getAttribute("hidden"), "until-found");
	assert.strictEqual(panel.getAttribute("inert"), null);
	assert.strictEqual(cb.getAttribute("checked"), "");
	assert.strictEqual(cb.checked, true);
	assert.strictEqual(opt.getAttribute("selected"), null);
	assert.strictEqual(opt.selected, false);

	The.the(scope, "collapsed", false);
	assert.strictEqual(panel.getAttribute("hidden"), null);
});

test("data-bind: !key negation toggles HTML boolean attributes and rejects non-boolean targets", (_t) => {
	const { document } = setupDOM(`
		<div id="row">
			<button id="edit" type="button" data-bind="hidden:!editable disabled:!can-submit">Edit</button>
			<span id="guard" data-bind="hidden:!not-editable"></span>
		</div>
	`);
	const row = document.querySelector("#row");
	const edit = document.querySelector("#edit");
	const guard = document.querySelector("#guard");

	The.the(row, { editable: false, "can-submit": null });
	assert.strictEqual(edit.getAttribute("hidden"), "");
	assert.strictEqual(edit.getAttribute("disabled"), "");
	assert.strictEqual(guard.getAttribute("hidden"), null);

	The.the(row, { editable: true, "can-submit": true });
	assert.strictEqual(edit.getAttribute("hidden"), null);
	assert.strictEqual(edit.getAttribute("disabled"), null);

	const { document: badDoc } = setupDOM(
		'<a id="bad" data-bind="href:!url">Bad</a>',
	);
	assert.throws(
		() => The.the(badDoc.querySelector("#bad"), "url", "/docs"),
		/only valid for HTML boolean attributes/,
	);
});

test("the(el, key, null): deletes the scoped attribute", (_t) => {
	const { document } = setupDOM('<div id="el"></div>');
	const el = document.querySelector("#el");
	The.the(el, "active", "yes");
	The.the(el, "active", null);
	assert.strictEqual(el.getAttribute("data-active"), null);
});

test("the({k: null}): batch write deletes null-valued keys", (_t) => {
	const { document } = setupDOM();
	The.the({ a: "1", b: "2" });
	The.the({ a: null, b: "3" });
	assert.strictEqual(document.body.getAttribute("data-a"), null);
	assert.strictEqual(document.body.getAttribute("data-b"), "3");
});

test("the(key, val): writes body attr; persists only if key in persistKeys", (_t) => {
	const { document } = setupDOM();
	The.persistKeys = new Set(["theme"]);
	The.the("theme", "dark");
	The.the("modal", "open");
	assert.strictEqual(document.body.getAttribute("data-theme"), "dark");
	assert.strictEqual(document.body.getAttribute("data-modal"), "open");
	assert.strictEqual(localStorage.getItem("otm:theme"), "dark");
	assert.strictEqual(localStorage.getItem("otm:modal"), null);
	The.persistKeys = new Set();
});

test("the({k:v}): batch global write; persistence follows persistKeys", (_t) => {
	const { document } = setupDOM();
	The.persistKeys = new Set(["theme"]);
	The.the({ theme: "light", layout: "grid" });
	assert.strictEqual(document.body.getAttribute("data-theme"), "light");
	assert.strictEqual(localStorage.getItem("otm:theme"), "light");
	assert.strictEqual(document.body.getAttribute("data-layout"), "grid");
	assert.strictEqual(localStorage.getItem("otm:layout"), null);
	The.persistKeys = new Set();
});

test("the(key, val): syncs [data-text] descendants of body", (_t) => {
	const { document } = setupDOM('<h1 data-text="user"></h1>');
	The.the("user", "Alice");
	assert.strictEqual(document.querySelector("h1").textContent, "Alice");
});

test("the(el, {k:v}): batch-sets scoped state with 4-key ARIA mapping (hidden writes data-hidden)", (_t) => {
	const { document } = setupDOM('<div id="el"></div>');
	const el = document.querySelector("#el");
	The.the(el, { selected: "true", hidden: "true", disabled: true });
	assert.strictEqual(el.getAttribute("aria-selected"), "true");
	assert.strictEqual(el.getAttribute("aria-disabled"), "true");
	assert.strictEqual(el.getAttribute("data-hidden"), "true");
	assert.strictEqual(el.getAttribute("aria-hidden"), null);
});

test("the(el, key): ARIA mapping covers the closed widget-state set", (_t) => {
	const { document } = setupDOM('<button id="b"></button>');
	const el = document.querySelector("#b");
	The.the(el, { expanded: true, selected: false });
	assert.strictEqual(el.getAttribute("aria-expanded"), "true");
	assert.strictEqual(el.getAttribute("aria-selected"), "false");
});

test("the(el, key): non-mapped keys write data-*, not aria-*", (_t) => {
	const { document } = setupDOM('<input id="el">');
	const el = document.querySelector("#el");
	The.the(el, "invalid", "true");
	assert.strictEqual(el.getAttribute("data-invalid"), "true");
	assert.strictEqual(el.getAttribute("aria-invalid"), null);
});

test("the(key, val): global slot hydration walks head too (title etc.)", (_t) => {
	const dom = setupDOM('<title data-text="title">old</title>');
	The.the("title", "new title");
	assert.strictEqual(
		dom.document.querySelector("title").textContent,
		"new title",
	);
});

test("the(el, key, val): does NOT touch localStorage", (_t) => {
	const { document } = setupDOM('<div id="el"></div>');
	const el = document.querySelector("#el");
	The.the(el, "active", "yes");
	assert.strictEqual(el.getAttribute("data-active"), "yes");
	assert.strictEqual(localStorage.getItem("otm:active"), null);
});

test("the(): set returns the affected element", (_t) => {
	const { document } = setupDOM('<div id="el"></div>');
	assert.strictEqual(The.the("theme", "dark"), document.body);
	const el = document.querySelector("#el");
	assert.strictEqual(The.the(el, "active", "yes"), el);
	assert.strictEqual(The.the({ a: "1", b: "2" }), document.body);
	assert.strictEqual(The.the(el, { a: "1" }), el);
});

test("the(string, undefined): throws per fail-hard", (_t) => {
	setupDOM();
	assert.throws(() => The.the("theme", undefined), /val is required for set/);
});

test("the(): no args throws", (_t) => {
	setupDOM();
	assert.throws(() => The.the(), /missing args/);
});

test("the(form): no longer polymorphic — routes to global path and throws", (_t) => {
	const { document } = setupDOM(
		'<form id="f"><input name="x" value="1"></form>',
	);
	const form = document.querySelector("#f");
	assert.throws(() => The.the(form), /unrecognized call shape/);
});

test("the.form(formEl): extracts named controls into nested object", (_t) => {
	const { document } = setupDOM(`
		<form id="f">
			<input name="task" value="buy milk">
			<input name="user[name]" value="alice">
			<input name="tags[]" value="a">
			<input name="tags[]" value="b">
		</form>
	`);
	const form = document.querySelector("#f");
	const out = The.form(form);
	assert.strictEqual(out.task, "buy milk");
	assert.deepStrictEqual(out.user, { name: "alice" });
	assert.deepStrictEqual(out.tags, ["a", "b"]);
});

test("the.form(formEl): single [] entry still yields an array", (_t) => {
	const { document } = setupDOM(`
		<form id="f">
			<input name="tags[]" value="solo">
		</form>
	`);
	const out = The.form(document.querySelector("#f"));
	assert.deepStrictEqual(out.tags, ["solo"]);
});

test("the.form(formEl): multi-select yields every selected value", (_t) => {
	const { document } = setupDOM(`
		<form id="f">
			<select name="colors[]" multiple>
				<option value="red" selected>Red</option>
				<option value="green">Green</option>
				<option value="blue" selected>Blue</option>
			</select>
		</form>
	`);
	const out = The.form(document.querySelector("#f"));
	assert.deepStrictEqual(out.colors, ["red", "blue"]);
});

test("the.form(formEl): skips file inputs", (_t) => {
	const { document } = setupDOM(`
		<form id="f">
			<input type="file" name="upload" value="fake.pdf">
			<input name="keep" value="yes">
		</form>
	`);
	const out = The.form(document.querySelector("#f"));
	assert.deepStrictEqual(out, { keep: "yes" });
});

test("the.form(formEl): rejects prototype-polluting field paths", (_t) => {
	for (const name of [
		"__proto__[polluted]",
		"user[__proto__][polluted]",
		"user[prototype][polluted]",
		"user[constructor][prototype][polluted]",
	]) {
		const { document } = setupDOM(
			`<form><input name="${name}" value="yes"></form>`,
		);
		assert.throws(
			() => The.form(document.querySelector("form")),
			(error) =>
				error instanceof TypeError &&
				error.message.includes("unsafe field name") &&
				error.message.includes(name),
		);
		assert.strictEqual(Object.prototype.polluted, undefined);
	}
});

test("the.form(formEl): skips disabled, unchecked, and submit controls", (_t) => {
	const { document } = setupDOM(`
		<form id="f">
			<input name="active" value="yes">
			<input name="skip" value="no" disabled>
			<input type="checkbox" name="agreed" value="1" checked>
			<input type="checkbox" name="optional" value="1">
			<input type="submit" name="submit" value="go">
		</form>
	`);
	const form = document.querySelector("#f");
	const out = The.form(form);
	assert.deepStrictEqual(out, { active: "yes", agreed: "1" });
});

test("the.boot(): rehydrates persisted localStorage state to body", async (_t) => {
	const { document } = setupDOM('<h1 data-text="theme"></h1>');
	localStorage.setItem("otm:theme", "blue");
	await The.boot({ persistKeys: ["theme"] });
	assert.strictEqual(document.body.getAttribute("data-theme"), "blue");
	assert.strictEqual(document.querySelector("h1").textContent, "blue");
	The.persistKeys = new Set();
});

test("the.boot(): does NOT rehydrate keys absent from persistKeys", async (_t) => {
	const { document } = setupDOM();
	localStorage.setItem("otm:modal", "stale");
	await The.boot({ persistKeys: ["theme"] });
	assert.strictEqual(document.body.getAttribute("data-modal"), null);
	The.persistKeys = new Set();
});

test("the.boot(): fetches dictionary when <meta name=i18n> is present", async (_t) => {
	setupDOM('<meta name="i18n" content="/locales" data-available="en">');
	globalThis.fetch = async (url) => {
		if (url.includes("en.json"))
			return { ok: true, json: async () => ({ fetched: "success" }) };
		return { ok: false, status: 404 };
	};
	The.dictionary = {};
	await The.boot();
	assert.strictEqual(The.dictionary.fetched, "success");
});

test("the.boot({ dictionary }): uses inline dictionary, skips fetch", async (_t) => {
	setupDOM();
	let fetched = false;
	globalThis.fetch = async () => {
		fetched = true;
		return { ok: true, json: async () => ({}) };
	};
	The.dictionary = {};
	await The.boot({ dictionary: { greeting: "hi" } });
	assert.strictEqual(fetched, false);
	assert.strictEqual(The.dictionary.greeting, "hi");
});

test("the.boot({ dictionary }): an explicit source dictionary translates without fetching", async (_t) => {
	const dom = setupDOM('<h1 data-i18n="app_title">Source text</h1>');
	dom.document.documentElement.setAttribute("lang", "en");
	let fetched = false;
	globalThis.fetch = async () => {
		fetched = true;
		return { ok: true, json: async () => ({}) };
	};
	The.dictionary = {};
	await The.boot({ dictionary: { app_title: "On The Money" } });
	assert.strictEqual(The.dictionary.app_title, "On The Money");
	assert.strictEqual(fetched, false);
	assert.strictEqual(
		dom.document.querySelector("h1").textContent,
		"On The Money",
	);
});

test("the.boot(): failed dictionary fetch warns and falls back to data-fallback file", async (t) => {
	setupDOM(
		'<meta name="i18n" content="/locales" data-available="es,en" data-fallback="en">',
	);
	The.prefix = "otm:";
	localStorage.setItem("otm:lang", "es");
	The.persistKeys = new Set(["lang"]);
	t.after(() => {
		The.persistKeys = new Set();
	});
	const warn = t.mock.method(console, "warn", () => {});
	const urls = [];
	globalThis.fetch = async (url) => {
		urls.push(url);
		if (url.includes("es.json")) return { ok: false, status: 404 };
		return { ok: true, json: async () => ({ fetched: "fallback" }) };
	};
	The.dictionary = {};
	await The.boot();
	assert.deepStrictEqual(urls, ["/locales/es.json", "/locales/en.json"]);
	assert.strictEqual(The.dictionary.fetched, "fallback");
	assert.strictEqual(warn.mock.calls.length, 1);
});

test("the.boot({ locales }): overrides meta-tag path", async (_t) => {
	setupDOM();
	let requestedUrl = "";
	globalThis.fetch = async (url) => {
		requestedUrl = url;
		return { ok: true, json: async () => ({ from: "override" }) };
	};
	await The.boot({ locales: "/i18n" });
	assert.match(requestedUrl, /^\/i18n\//);
	assert.strictEqual(The.dictionary.from, "override");
});

test("the.flat: flattens nested objects with default kebab separator and composes directly with the()", (_t) => {
	const { document } = setupDOM('<article id="card"></article>');
	const out = The.flat({
		user: { name: "Alice", email: "a@b" },
		tags: ["x", "y"],
	});
	assert.deepStrictEqual(out, {
		"user-name": "Alice",
		"user-email": "a@b",
		"tags-0": "x",
		"tags-1": "y",
	});
	const card = document.querySelector("#card");
	The.the(card, out);
	assert.strictEqual(card.getAttribute("data-user-name"), "Alice");
	assert.strictEqual(card.getAttribute("data-tags-1"), "y");
});

test("the.flat: respects a custom separator", (_t) => {
	const out = The.flat({ a: { b: 1 } }, ".");
	assert.deepStrictEqual(out, { "a.b": 1 });
});

test("the.flat: throws on non-object input", (_t) => {
	assert.throws(() => The.flat("nope"), /must be an object/);
	assert.throws(() => The.flat(null), /must be an object/);
});

test('the(el, k, boolean): coerces to "true"/"false"', (_t) => {
	const { document } = setupDOM('<div id="el"></div>');
	const el = document.querySelector("#el");
	The.the(el, "checked", true);
	assert.strictEqual(el.getAttribute("aria-checked"), "true");
	The.the(el, "checked", false);
	assert.strictEqual(el.getAttribute("aria-checked"), "false");
});

test("the(el, k, finite number): coerces to its string representation", (_t) => {
	const { document } = setupDOM('<div id="el"></div>');
	const el = document.querySelector("#el");
	The.the(el, "count", 42.5);
	assert.strictEqual(el.getAttribute("data-count"), "42.5");
});

test("the(el, k, val): rejects non-state values at runtime", (_t) => {
	const { document } = setupDOM('<div id="el"></div>');
	const el = document.querySelector("#el");
	for (const value of [
		{},
		[],
		() => {},
		Symbol("x"),
		1n,
		Number.NaN,
		Number.POSITIVE_INFINITY,
		Number.NEGATIVE_INFINITY,
	]) {
		assert.throws(
			() => The.the(el, "invalid", value),
			(error) =>
				error instanceof TypeError &&
				error.message.includes(
					"state value must be a string, finite number, boolean, or null",
				),
		);
		assert.strictEqual(el.hasAttribute("data-invalid"), false);
	}
});

test("the(el, k, boolean): syncs [data-text] with coerced string", (_t) => {
	const { document } = setupDOM(
		'<div id="el"><span data-text="active"></span></div>',
	);
	const el = document.querySelector("#el");
	The.the(el, "active", true);
	assert.strictEqual(el.querySelector("span").textContent, "true");
});

test("the.dictionary: live accessor proxies to The.dictionary", (_t) => {
	setupDOM();
	the.dictionary = { greeting: "hi" };
	assert.strictEqual(The.dictionary.greeting, "hi");
	The.dictionary = { greeting: "bye" };
	assert.strictEqual(the.dictionary.greeting, "bye");
});

test("the.locale: live accessor proxies to The.locale", (_t) => {
	setupDOM();
	the.locale = "fr-FR";
	assert.strictEqual(The.locale, "fr-FR");
	The.locale = "es-ES";
	assert.strictEqual(the.locale, "es-ES");
});

test("the.boot({ namespace }): rewrites localStorage prefix", async (_t) => {
	setupDOM();
	await The.boot({ namespace: "myapp", persistKeys: ["theme"] });
	The.the("theme", "dark");
	assert.strictEqual(localStorage.getItem("myapp:theme"), "dark");
	assert.strictEqual(localStorage.getItem("otm:theme"), null);
	The.prefix = "otm:";
	The.persistKeys = new Set();
});

test("the.boot({ signal }): aborts the fetch", async (_t) => {
	setupDOM('<meta name="i18n" content="/locales" data-available="en">');
	const controller = new AbortController();
	globalThis.fetch = async (_url, opts) => {
		opts?.signal?.throwIfAborted?.();
		throw new DOMException("aborted", "AbortError");
	};
	controller.abort();
	await assert.rejects(The.boot({ signal: controller.signal }));
});

test("the.boot({ defaultLocale }): never guesses an unadvertised source dictionary", async (_t) => {
	setupDOM('<meta name="i18n" content="/locales" data-available="fr">');
	let fetched = false;
	globalThis.fetch = async () => {
		fetched = true;
		return { ok: true, json: async () => ({}) };
	};
	The.dictionary = {};
	The.locale = "en-US";
	await The.boot({ defaultLocale: "en" });
	assert.strictEqual(fetched, false);
});

test("the.boot({ defaultLocale }): unsupported stored locale uses an advertised source dictionary", async (_t) => {
	setupDOM('<meta name="i18n" content="/locales" data-available="en">');
	localStorage.setItem("otm:lang", "es-ES");
	let fetched = false;
	globalThis.fetch = async () => {
		fetched = true;
		return { ok: true, json: async () => ({ ok: "Source message" }) };
	};
	The.dictionary = {};
	// "lang" needs to persist for boot to read it back from localStorage
	await The.boot({ defaultLocale: "en", persistKeys: ["lang"] });
	assert.strictEqual(fetched, true);
	assert.strictEqual(The._t("ok"), "Source message");
	assert.strictEqual(The.locale, "en");
	The.persistKeys = new Set();
});

test("the.boot({ locale }): explicit locale outranks query and storage", async (_t) => {
	const { document } = setupDOM("", { url: "http://localhost/?lang=es" });
	document.documentElement.setAttribute("lang", "en");
	localStorage.setItem("otm:lang", "de");
	let fetched = false;
	globalThis.fetch = async () => {
		fetched = true;
		return { ok: true, json: async () => ({}) };
	};

	await The.boot({ locale: "en-US" });

	assert.strictEqual(The.locale, "en-US");
	assert.strictEqual(fetched, false);
});

test("the.boot({ locale }): explicit locale selects the dictionary target", async (_t) => {
	setupDOM('<meta name="i18n" content="/locales" data-available="en,fr">', {
		url: "http://localhost/?lang=es",
	});
	localStorage.setItem("otm:lang", "de");
	const urls = [];
	globalThis.fetch = async (url) => {
		urls.push(url);
		return { ok: true, json: async () => ({ greeting: "Bonjour" }) };
	};

	await The.boot({ locale: "fr-CA", defaultLocale: "en" });

	assert.strictEqual(The.locale, "fr-CA");
	assert.deepStrictEqual(urls, ["/locales/fr.json", "/locales/en.json"]);
});

test("the.boot(): <html lang> outranks navigator.language in resolution chain", async (_t) => {
	const { document } = setupDOM();
	document.documentElement.setAttribute("lang", "es");
	Object.defineProperty(globalThis, "navigator", {
		value: { language: "en-US" },
		configurable: true,
		writable: true,
	});
	await The.boot();
	assert.strictEqual(The.locale, "es");
});

test("the.boot(): empty <html lang> falls through to navigator.language", async (_t) => {
	setupDOM();
	// document.documentElement.lang is "" by default in setupDOM
	Object.defineProperty(globalThis, "navigator", {
		value: { language: "de-DE" },
		configurable: true,
		writable: true,
	});
	await The.boot();
	assert.strictEqual(The.locale, "de-DE");
});

test("the.boot(): auto-detects <html lang> as default locale", async (_t) => {
	const { document } = setupDOM(
		'<meta name="i18n" content="/locales" data-available="fr">',
	);
	document.documentElement.setAttribute("lang", "en");
	let fetched = false;
	globalThis.fetch = async () => {
		fetched = true;
		return { ok: true, json: async () => ({}) };
	};
	The.locale = "en-US";
	await The.boot();
	assert.strictEqual(fetched, false);
});

test("the.boot(): no skip when <html lang> is missing and defaultLocale not passed", async (_t) => {
	setupDOM('<meta name="i18n" content="/locales" data-available="en">');
	let fetched = false;
	globalThis.fetch = async () => {
		fetched = true;
		return { ok: true, json: async () => ({}) };
	};
	The.locale = "en-US";
	await The.boot();
	assert.strictEqual(fetched, true);
});

test("the.boot({ defaultLocale }): still replays persisted state on i18n skip", async (_t) => {
	const { document } = setupDOM('<h1 data-text="theme"></h1>');
	document.documentElement.setAttribute("lang", "en");
	localStorage.setItem("otm:theme", "blue");
	The.locale = "en-US";
	await The.boot({ defaultLocale: "en", persistKeys: ["theme"] });
	assert.strictEqual(document.body.getAttribute("data-theme"), "blue");
	The.persistKeys = new Set();
});

test("the.boot({ persistKeys }): only listed keys persist", async (_t) => {
	const { document } = setupDOM();
	await The.boot({ persistKeys: ["theme"] });
	The.the("theme", "dark");
	The.the("modal", "open");
	assert.strictEqual(document.body.getAttribute("data-theme"), "dark");
	assert.strictEqual(document.body.getAttribute("data-modal"), "open");
	assert.strictEqual(localStorage.getItem("otm:theme"), "dark");
	assert.strictEqual(localStorage.getItem("otm:modal"), null);
	The.persistKeys = new Set();
});

test("the.boot({ persistKeys }): batch form respects allow-list", async (_t) => {
	setupDOM();
	await The.boot({ persistKeys: ["theme"] });
	The.the({ modal: "open", theme: "light" });
	assert.strictEqual(localStorage.getItem("otm:modal"), null);
	assert.strictEqual(localStorage.getItem("otm:theme"), "light");
	The.persistKeys = new Set();
});

test("the.boot({ persistKeys }): replay skips keys absent from allow-list", async (_t) => {
	const { document } = setupDOM();
	localStorage.setItem("otm:modal", "stale");
	localStorage.setItem("otm:theme", "dark");
	await The.boot({ persistKeys: ["theme"] });
	assert.strictEqual(document.body.getAttribute("data-modal"), null);
	assert.strictEqual(document.body.getAttribute("data-theme"), "dark");
	The.persistKeys = new Set();
});

for (const locale of [undefined, "en"]) {
	test(`the.boot: no persistence avoids a denied storage getter (locale=${locale})`, async (t) => {
		const { document } = setupDOM('<output data-text="status">Ready</output>');
		document.documentElement.lang = "en";
		const descriptor = Object.getOwnPropertyDescriptor(
			globalThis,
			"localStorage",
		);
		t.after(() =>
			Object.defineProperty(globalThis, "localStorage", descriptor),
		);
		Object.defineProperty(globalThis, "localStorage", {
			configurable: true,
			get() {
				throw new DOMException("Storage disabled", "SecurityError");
			},
		});
		await the.boot({ locale, persistKeys: [] });
		the("status", "Running");
		assert.strictEqual(the.locale, "en");
		assert.strictEqual(document.querySelector("output").textContent, "Running");
	});
}

test("the.boot: stored language requires opt-in in the selected namespace", async (t) => {
	const { document } = setupDOM();
	document.documentElement.lang = "en";
	localStorage.setItem("dashboard:lang", "es");
	t.after(() => {
		The.prefix = "otm:";
		The.persistKeys = new Set();
	});
	await the.boot({ namespace: "dashboard", persistKeys: [] });
	assert.strictEqual(the.locale, "en");
	await the.boot({ persistKeys: ["lang"] });
	assert.strictEqual(the.locale, "en");
	assert.strictEqual(localStorage.getItem("dashboard:lang"), "es");
});

test("the.boot: persistence reads only opted-in keys without enumerating storage", async (t) => {
	const { document } = setupDOM('<output data-text="theme">light</output>');
	document.documentElement.lang = "en";
	localStorage.setItem("otm:theme", "dark");
	const reads = t.mock.method(localStorage, "getItem");
	Object.defineProperty(localStorage, "length", {
		get() {
			throw new Error("Unrelated storage must not be enumerated");
		},
	});
	t.after(() => {
		The.persistKeys = new Set();
	});
	await the.boot({ persistKeys: ["theme"] });
	assert.deepStrictEqual(
		reads.mock.calls.map(({ arguments: args }) => args),
		[["otm:theme"]],
	);
	assert.strictEqual(document.querySelector("output").textContent, "dark");
});

test("the.boot: opted-in storage failures preserve the original error", async (t) => {
	setupDOM();
	const failure = new DOMException("Storage disabled", "SecurityError");
	t.mock.method(localStorage, "getItem", () => {
		throw failure;
	});
	t.after(() => {
		The.persistKeys = new Set();
	});
	await assert.rejects(
		the.boot({ locale: "en", persistKeys: ["theme"] }),
		(error) => error === failure,
	);
});

for (const [method, value] of [
	["setItem", "dark"],
	["removeItem", null],
]) {
	test(`persisted state preserves ${method} failures after DOM projection`, async (t) => {
		const { document } = setupDOM('<output data-text="theme">light</output>');
		await the.boot({ locale: "en", persistKeys: ["theme"] });
		const failure = new DOMException("Storage unavailable", "SecurityError");
		t.mock.method(localStorage, method, () => {
			throw failure;
		});
		t.after(() => {
			The.persistKeys = new Set();
		});
		assert.throws(
			() => the("theme", value),
			(error) => error === failure,
		);
		assert.strictEqual(
			document.querySelector("output").textContent,
			value ?? "",
		);
	});
}

test("import: index.js has no top-level boot or ready assignment", async (_t) => {
	const { readFile } = await import("node:fs/promises");
	const src = await readFile(new URL("./index.js", import.meta.url), "utf8");
	assert.doesNotMatch(
		src,
		/^\s*the\.boot\(/m,
		"the.boot() must not be called at module top level",
	);
	assert.doesNotMatch(
		src,
		/^\s*The\.boot\(/m,
		"The.boot() must not be called at module top level",
	);
	assert.doesNotMatch(
		src,
		/^\s*the\.ready\s*=/m,
		"the.ready must not be assigned at module top level",
	);
});
