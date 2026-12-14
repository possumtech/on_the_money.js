import assert from "node:assert";
import test from "node:test";
import { RuleTester } from "eslint";
import pkg from "../../package.json" with { type: "json" };
import plugin from "./plugin.js";

const tester = new RuleTester({
	languageOptions: { ecmaVersion: "latest", sourceType: "module" },
});

test("prefer-on", () => {
	tester.run("prefer-on", plugin.rules["prefer-on"], {
		valid: [
			{ code: 'on(document.body, "click", ".btn", fn);' },
			{ code: 'on.emit(el, "x", {});' },
			{ code: 'on.target(window, "resize", fn);' },
			{ code: 'on.target(window, "pagehide", fn, { signal });' },
			{
				code: 'import otm from "on_the_money"; otm.on.target(window, "online", fn);',
			},
			{ code: 'import { on } from "node:events"; on(emitter, "data");' },
			{ code: "function on() {} on();" },
			{
				code: 'import { on as listen } from "on_the_money"; listen(body, "click", "button", fn);',
			},
		],
		invalid: [
			{
				code: 'on("#form", "submit", () => {});',
				errors: [{ messageId: "onSignature" }],
			},
			{
				code: 'import { on as listen } from "on_the_money"; listen("#form", "submit", () => {});',
				errors: [{ messageId: "onSignature" }],
			},
			{
				code: 'import { on } from "../../src/core/index.js"; on("#form", "submit", () => {});',
				errors: [{ messageId: "onSignature" }],
			},
			{
				code: 'import otm from "on_the_money"; otm.on("#form", "submit", () => {});',
				errors: [{ messageId: "onSignature" }],
			},
			{
				code: 'import { on } from "on_the_money"; on.target(window, "resize");',
				errors: [{ messageId: "onTargetSignature" }],
			},
			{
				code: 'import { on } from "on_the_money"; on.target(document.body, "click", fn);',
				errors: [{ messageId: "onTargetDom" }],
			},
			{
				code: 'el.addEventListener("click", fn);',
				errors: [{ messageId: "useOn" }],
			},
			{
				code: 'window.addEventListener("popstate", fn);',
				errors: [{ messageId: "useOn" }],
			},
		],
	});
});

test("flat-state", () => {
	tester.run("flat-state", plugin.rules["flat-state"], {
		valid: [
			{ code: 'the("theme", "dark");' },
			{ code: 'the(el, "active", "true");' },
			{ code: 'the({ a: "1", b: "2" });' },
			{ code: 'the(el, { a: "1", b: "2" });' },
		],
		invalid: [
			{
				code: 'the("user", { name: "x" });',
				errors: [{ messageId: "notFlat" }],
			},
			{
				code: 'the("tags", ["a", "b"]);',
				errors: [{ messageId: "notFlat" }],
			},
			{
				code: 'the(el, "data", { x: 1 });',
				errors: [{ messageId: "notFlat" }],
			},
			{
				code: 'the({ user: { name: "x" } });',
				errors: [{ messageId: "notFlat" }],
			},
		],
	});
});

test("kebab-state-keys", () => {
	tester.run("kebab-state-keys", plugin.rules["kebab-state-keys"], {
		valid: [
			{ code: 'the("theme", "dark");' },
			{ code: 'the("model-offline", "1");' },
			{ code: 'the(el, "post-url", "/x");' },
			{ code: 'the({ theme: "dark", "post-url": "/x" });' },
			{ code: 'the(el, { expanded: true, "tags-0": "a" });' },
			{ code: 'the.boot({ persistKeys: ["theme", "model-offline"] });' },
			{ code: "the(el, dynamicKey, val);" },
		],
		invalid: [
			{
				code: 'the("chapterHasNav", true);',
				errors: [{ messageId: "notKebab" }],
			},
			{
				code: 'the("chapter_has_nav");',
				errors: [{ messageId: "notKebab" }],
			},
			{
				code: 'the(el, "postUrl", "/x");',
				errors: [{ messageId: "notKebab" }],
			},
			{
				code: 'the({ modelOffline: "1" });',
				errors: [{ messageId: "notKebab" }],
			},
			{
				code: 'the(el, { profile_url: "/x" });',
				errors: [{ messageId: "notKebab" }],
			},
			{
				code: 'the.boot({ persistKeys: ["myTheme"] });',
				errors: [{ messageId: "notKebab" }],
			},
			{
				code: 'the("bad--key", "1");',
				errors: [{ messageId: "notKebab" }],
			},
			{
				code: 'the("slot", "toolbar");',
				errors: [{ messageId: "reservedSlot" }],
			},
			{
				code: 'the(el, { slot: "actions" });',
				errors: [{ messageId: "reservedSlot" }],
			},
		],
	});
});

test("prefer-submit", () => {
	tester.run("prefer-submit", plugin.rules["prefer-submit"], {
		valid: [
			{ code: 'on("#form", "submit", "form", (e) => {});' },
			{ code: 'on("#nav", "click", "a", fn);' },
			{ code: 'on("main", "click", \'button[data-action="close"]\', fn);' },
			{ code: 'on("main", "click", \'button[type="button"]\', fn);' },
			{ code: 'on("main", "click", \'[data-target="button-bar"]\', fn);' },
		],
		invalid: [
			{
				code: 'on("#parent", "click", "button.go", fn);',
				errors: [{ messageId: "useSubmit" }],
			},
			{
				code: 'on(form, "click", "button", fn);',
				errors: [{ messageId: "useSubmit" }],
			},
			{
				code: 'on("#form", "click", \'button[type="submit"]\', fn);',
				errors: [{ messageId: "useSubmit" }],
			},
			{
				code: 'on("#form", "click", \'input[type="submit"]\', fn);',
				errors: [{ messageId: "useSubmit" }],
			},
		],
	});
});

test("no-style-mutation", () => {
	tester.run("no-style-mutation", plugin.rules["no-style-mutation"], {
		valid: [
			{ code: 'the(el, "theme", "dark");' },
			{ code: 'el.setAttribute("data-x", "y");' },
			{ code: "const c = el.style.color;" },
		],
		invalid: [
			{
				code: 'el.style.color = "red";',
				errors: [{ messageId: "noStyle" }],
			},
			{
				code: 'el.style.setProperty("color", "red");',
				errors: [{ messageId: "noStyle" }],
			},
		],
	});
});

test("no-server-dom", () => {
	tester.run("no-server-dom", plugin.rules["no-server-dom"], {
		valid: [
			{ code: 'import { the } from "on_the_money";' },
			{ code: 'import fs from "node:fs/promises";' },
			{ code: 'import express from "express";' },
		],
		invalid: [
			{
				code: 'import { parseHTML } from "linkedom";',
				errors: [{ messageId: "noServerDom" }],
			},
			{
				code: 'import jsdom from "jsdom";',
				errors: [{ messageId: "noServerDom" }],
			},
			{
				code: 'import cheerio from "cheerio";',
				errors: [{ messageId: "noServerDom" }],
			},
			{
				code: 'import parse5 from "parse5";',
				errors: [{ messageId: "noServerDom" }],
			},
		],
	});
});

test("no-document-query", () => {
	tester.run("no-document-query", plugin.rules["no-document-query"], {
		valid: [
			{ code: '$(".x")' },
			{ code: '$$(".x")' },
			{ code: "$.clone('#parent', '#tmpl')" },
			{ code: "const b = document.body;" },
			{ code: "const t = document.title;" },
			{ code: "on(document.body, 'click', '.btn', fn);" },
		],
		invalid: [
			{
				code: 'document.querySelector(".x");',
				errors: [{ messageId: "noDocumentQuery" }],
			},
			{
				code: 'document.querySelectorAll(".x");',
				errors: [{ messageId: "noDocumentQuery" }],
			},
			{
				code: 'document.getElementById("x");',
				errors: [{ messageId: "noDocumentQuery" }],
			},
			{
				code: 'document.createElement("div");',
				errors: [{ messageId: "noDocumentQuery" }],
			},
			{
				code: 'document.write("x");',
				errors: [{ messageId: "noDocumentQuery" }],
			},
		],
	});
});

test("no-raw-websocket", () => {
	tester.run("no-raw-websocket", plugin.rules["no-raw-websocket"], {
		valid: [
			{ code: 'const ch = live("/ws", { onMessage });' },
			{ code: "const wss = new WebSocketServer({ noServer: true });" },
			{
				code: 'import WebSocket from "ws"; const s = new WebSocket(url, { headers });',
			},
			{
				code: 'const { WebSocket } = await import("ws"); new WebSocket(url);',
			},
		],
		invalid: [
			{
				code: 'new WebSocket("wss://example.test/ws");',
				errors: [{ messageId: "useLive" }],
			},
			{
				code: "const s = new WebSocket(url);",
				errors: [{ messageId: "useLive" }],
			},
		],
	});
});

test("plugin: exports meta and configs.recommended", () => {
	assert.strictEqual(plugin.meta.name, "eslint-plugin-otm");
	assert.ok(plugin.configs.recommended.rules);
	assert.strictEqual(
		plugin.configs.recommended.rules["otm/prefer-on"],
		"error",
	);
});

test("plugin: meta.version is single-sourced from package.json", () => {
	assert.strictEqual(plugin.meta.version, pkg.version);
});
