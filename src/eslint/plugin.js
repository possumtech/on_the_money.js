import pkg from "../../package.json" with { type: "json" };

const meta = {
	name: "eslint-plugin-otm",
	version: pkg.version,
};

const preferOn = {
	meta: {
		type: "problem",
		docs: {
			description:
				"Disallow direct addEventListener; use on() from on_the_money for event delegation.",
		},
		messages: {
			onSignature:
				"on() requires four arguments: parent, event, selector, handler. For a form's own submit event, use on(form, 'submit', 'form', handler).",
			onTargetSignature:
				"on.target() requires three or four arguments: target, event, handler[, options]. For DOM elements, use delegated on(parent, event, selector, handler).",
			onTargetDom:
				"DOM elements use delegated on(parent, event, selector, handler), not on.target().",
			useOn:
				"Direct addEventListener is forbidden — use on(parent, event, selector, handler) for DOM delegation, on.target(target, event, handler, { signal }) for shared non-Element EventTargets (window, document, visualViewport, AbortSignal, MediaQueryList), or handler properties (worker.onmessage = fn) for privately owned 1:1 targets; sockets get live() from on_the_money/live. Common LLM mistake: copying raw addEventListener patterns instead of OTM's event helpers. See README §The Discipline.",
		},
		schema: [],
	},
	create(context) {
		const resolvesToOn = (node, identifier) => {
			if (identifier?.type !== "Identifier") return { match: false };
			const reference = context.sourceCode
				.getScope(node)
				.references.find((ref) => ref.identifier === identifier);
			if (!reference?.resolved)
				return { match: identifier.name === "on", namespace: false };
			const definition = reference.resolved.defs[0];
			const source = definition?.parent?.source?.value;
			if (
				definition?.type !== "ImportBinding" ||
				!(source === "on_the_money" || source?.endsWith("/src/core/index.js"))
			)
				return { match: false };
			if (
				["ImportNamespaceSpecifier", "ImportDefaultSpecifier"].includes(
					definition.node.type,
				)
			) {
				return { match: true, namespace: true };
			}
			return {
				match: definition.node.imported?.name === "on",
				namespace: false,
			};
		};
		const isOn = (node) => {
			const callee = node.callee;
			if (callee.type === "Identifier") {
				const res = resolvesToOn(node, callee);
				return res.match && !res.namespace;
			}
			if (
				callee.type === "MemberExpression" &&
				!callee.computed &&
				callee.property.name === "on"
			) {
				const res = resolvesToOn(node, callee.object);
				return res.match && res.namespace;
			}
			return false;
		};
		const isOnTarget = (node) => {
			const callee = node.callee;
			if (
				callee.type !== "MemberExpression" ||
				callee.computed ||
				callee.property.name !== "target"
			)
				return false;
			if (callee.object.type === "Identifier") {
				const res = resolvesToOn(node, callee.object);
				return res.match && !res.namespace;
			}
			if (
				callee.object.type === "MemberExpression" &&
				!callee.object.computed &&
				callee.object.property.name === "on"
			) {
				const res = resolvesToOn(node, callee.object.object);
				return res.match && res.namespace;
			}
			return false;
		};
		return {
			CallExpression(node) {
				if (
					isOn(node) &&
					node.arguments.length !== 4 &&
					!node.arguments.some((arg) => arg.type === "SpreadElement")
				) {
					context.report({ node, messageId: "onSignature" });
				}
				if (isOnTarget(node)) {
					if (
						(node.arguments.length < 3 || node.arguments.length > 4) &&
						!node.arguments.some((arg) => arg.type === "SpreadElement")
					) {
						context.report({ node, messageId: "onTargetSignature" });
						return;
					}
					const first = node.arguments[0];
					if (
						first?.type === "MemberExpression" &&
						!first.computed &&
						first.object?.type === "Identifier" &&
						first.object.name === "document" &&
						(first.property?.name === "body" ||
							first.property?.name === "documentElement")
					) {
						context.report({ node, messageId: "onTargetDom" });
					}
				}
				if (node.callee?.property?.name === "addEventListener") {
					context.report({ node, messageId: "useOn" });
				}
			},
		};
	},
};

const flatState = {
	meta: {
		type: "problem",
		docs: {
			description:
				"Disallow nested objects or arrays passed to the(); state must be flat primitives.",
		},
		messages: {
			notFlat:
				"State must be flat. Nested objects or arrays are forbidden in the(). Common LLM mistake: passing a nested object — use the.flat(obj) to compose first. See README §The Discipline.",
		},
		schema: [],
	},
	create(context) {
		const isObjectOrArray = (n) =>
			n?.type === "ObjectExpression" || n?.type === "ArrayExpression";

		const checkPrimitive = (node) => {
			if (!node) return;
			if (isObjectOrArray(node)) {
				context.report({ node, messageId: "notFlat" });
			}
		};

		return {
			CallExpression(node) {
				const name = node.callee?.name || node.callee?.property?.name;
				if (name !== "the") return;

				const args = node.arguments;
				if (args.length === 1 && args[0].type === "ObjectExpression") {
					for (const prop of args[0].properties) {
						if (prop.type === "Property") checkPrimitive(prop.value);
					}
				} else if (args.length === 2) {
					if (args[0].type === "Literal") {
						checkPrimitive(args[1]);
					} else if (args[1].type === "ObjectExpression") {
						for (const prop of args[1].properties) {
							if (prop.type === "Property") checkPrimitive(prop.value);
						}
					}
				} else if (args.length === 3) {
					checkPrimitive(args[2]);
				}
			},
		};
	},
};

const preferSubmit = {
	meta: {
		type: "suggestion",
		docs: {
			description:
				"Prefer form submit events over button click listeners for data gathering.",
		},
		messages: {
			useSubmit:
				"Prefer using <form> submit events over direct button click listeners. Common LLM mistake: per-button click handlers — one form submit handler captures every input route.",
		},
		schema: [],
	},
	create(context) {
		const isSubmitButtonSelector = (n) => {
			if (n?.type !== "Literal" || typeof n.value !== "string") return false;
			const sel = n.value;
			if (/\[type\s*=\s*["']?submit["']?\]/i.test(sel)) return true;
			const hasButtonTag = /(?:^|[\s>+~,])button(?=$|[\s.#[:>+~,])/i.test(sel);
			if (!hasButtonTag) return false;
			// Explicit OTM action controls and non-submit buttons legitimately use click.
			if (
				/\[data-action\b/i.test(sel) ||
				/\[type\s*=\s*["']?(?:button|reset)["']?\]/i.test(sel)
			) {
				return false;
			}
			return true;
		};

		return {
			CallExpression(node) {
				const isOn =
					node.callee?.name === "on" || node.callee?.property?.name === "on";
				if (!isOn) return;
				const [, evt, sel] = node.arguments;
				if (evt?.value === "click" && isSubmitButtonSelector(sel)) {
					context.report({ node, messageId: "useSubmit" });
				}
			},
		};
	},
};

const noStyleMutation = {
	meta: {
		type: "problem",
		docs: {
			description:
				"Disallow direct style mutation; drive transitions from attribute selectors instead.",
		},
		messages: {
			noStyle:
				"Direct style manipulation is forbidden. Use the() with attribute selectors instead. Common LLM mistake: copying React/Vue inline-style patterns — CSS rules keyed off [data-state=...] handle state-driven styling cleanly. See README §The Discipline.",
		},
		schema: [],
	},
	create(context) {
		const isStyleMember = (node) => {
			let current = node;
			while (current?.type === "MemberExpression") {
				if (
					current.object?.type === "MemberExpression" &&
					current.object.property?.name === "style"
				) {
					return true;
				}
				if (current.property?.name === "style") {
					return current === node;
				}
				current = current.object;
			}
			return false;
		};

		return {
			AssignmentExpression(node) {
				if (node.left?.type !== "MemberExpression") return;
				if (
					node.left.object?.type === "MemberExpression" &&
					node.left.object.property?.name === "style"
				) {
					context.report({ node, messageId: "noStyle" });
				}
			},
			CallExpression(node) {
				const callee = node.callee;
				if (callee?.property?.name === "setProperty" && isStyleMember(callee)) {
					context.report({ node, messageId: "noStyle" });
				}
			},
		};
	},
};

const noServerDom = {
	meta: {
		type: "problem",
		docs: {
			description: "Disallow imports of server-side DOM libraries.",
		},
		messages: {
			noServerDom:
				"Browser-DOM emulation library '{{name}}' is forbidden in application code. Common LLM mistake: importing a server-side DOM shim to run OTM outside the browser. Render real HTML documents on the server and enhance them in the browser, or use 'on_the_money/test' in '*.test.*' files. See README §The Discipline.",
		},
		schema: [],
	},
	create(context) {
		const banned = new Set([
			"linkedom",
			"jsdom",
			"cheerio",
			"parse5",
			"htmlparser2",
			"happy-dom",
			"node-html-parser",
			"parse5-htmlparser2-tree-adapter",
			"fast-html-parser",
		]);
		return {
			ImportDeclaration(node) {
				const src = node.source?.value;
				if (typeof src === "string" && banned.has(src)) {
					context.report({
						node,
						messageId: "noServerDom",
						data: { name: src },
					});
				}
			},
		};
	},
};

const noDocumentQuery = {
	meta: {
		type: "problem",
		docs: {
			description:
				"Disallow direct document.* DOM queries; use $/$$/$.clone instead.",
		},
		messages: {
			noDocumentQuery:
				"Direct document.{{method}} is forbidden. Common LLM mistake: querying through document instead of OTM's selectors. Use $(selector) for one, $$(selector) for many, or $.clone(parent, '#tmpl') for templates. See README §The Discipline.",
		},
		schema: [],
	},
	create(context) {
		const banned = new Set([
			"querySelector",
			"querySelectorAll",
			"getElementById",
			"getElementsByClassName",
			"getElementsByTagName",
			"getElementsByName",
			"createElement",
			"createTextNode",
			"createDocumentFragment",
			"write",
			"writeln",
		]);
		return {
			CallExpression(node) {
				const callee = node.callee;
				if (
					callee?.type === "MemberExpression" &&
					callee.object?.type === "Identifier" &&
					callee.object.name === "document" &&
					banned.has(callee.property?.name)
				) {
					context.report({
						node,
						messageId: "noDocumentQuery",
						data: { method: callee.property.name },
					});
				}
			},
		};
	},
};

const noRawWebsocket = {
	meta: {
		type: "problem",
		docs: {
			description:
				"Disallow raw WebSocket construction; use live() from on_the_money/live.",
		},
		messages: {
			useLive:
				"Raw WebSocket construction is forbidden. Use live() from on_the_money/live — it owns reconnection, jittered backoff, JSON dispatch, and req_id correlation. Common LLM mistake: hand-rolling the socket lifecycle per consumer. See README §on_the_money/live.",
		},
		schema: [],
	},
	create(context) {
		return {
			NewExpression(node) {
				if (node.callee?.name !== "WebSocket") return;
				// Only the browser GLOBAL is banned. An imported or locally
				// declared WebSocket (a Node ws-package client) resolves to a
				// definition and is outside live()'s reach — let it pass.
				const scope = context.sourceCode.getScope(node);
				const ref = scope.references.find((r) => r.identifier === node.callee);
				if (ref?.resolved?.defs.length) return;
				context.report({ node, messageId: "useLive" });
			},
		};
	},
};

const KEBAB_KEY_RE = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;

const suggestKebab = (key) =>
	key
		.replace(/_/g, "-")
		.replace(/([a-z0-9])([A-Z])/g, "$1-$2")
		.toLowerCase()
		.replace(/[^a-z0-9-]+/g, "-")
		.replace(/^-+|-+$/g, "")
		.replace(/-{2,}/g, "-") || "my-key";

const kebabStateKeys = {
	meta: {
		type: "problem",
		docs: {
			description:
				"Require canonical kebab-case state keys in the() and the.boot({ persistKeys }).",
		},
		messages: {
			notKebab:
				'State key "{{key}}" must be canonical kebab-case (e.g. "{{suggestion}}") so HTML, CSS, and JS share one greppable spelling.',
			reservedSlot:
				'State key "slot" is reserved for static [data-slot="..."] structural hooks in structure.css and style.css.',
		},
		schema: [],
	},
	create(context) {
		const checkKey = (node, key) => {
			if (typeof key !== "string") return;
			if (key === "slot") {
				context.report({ node, messageId: "reservedSlot" });
				return;
			}
			if (KEBAB_KEY_RE.test(key)) return;
			context.report({
				node,
				messageId: "notKebab",
				data: { key, suggestion: suggestKebab(key) },
			});
		};

		const checkObjectKeys = (objNode) => {
			for (const prop of objNode.properties) {
				if (prop.type !== "Property" || prop.computed) continue;
				if (prop.key.type === "Identifier") {
					checkKey(prop.key, prop.key.name);
				} else if (
					prop.key.type === "Literal" &&
					typeof prop.key.value === "string"
				) {
					checkKey(prop.key, prop.key.value);
				}
			}
		};

		return {
			CallExpression(node) {
				const callee = node.callee;
				const isThe =
					callee?.name === "the" || callee?.property?.name === "the";
				if (isThe) {
					const args = node.arguments;
					if (args.length === 1) {
						if (
							args[0].type === "Literal" &&
							typeof args[0].value === "string"
						) {
							checkKey(args[0], args[0].value);
						} else if (args[0].type === "ObjectExpression") {
							checkObjectKeys(args[0]);
						}
					} else if (args.length === 2) {
						if (
							args[0].type === "Literal" &&
							typeof args[0].value === "string"
						) {
							checkKey(args[0], args[0].value);
						} else if (
							args[1].type === "Literal" &&
							typeof args[1].value === "string"
						) {
							checkKey(args[1], args[1].value);
						} else if (args[1].type === "ObjectExpression") {
							checkObjectKeys(args[1]);
						}
					} else if (args.length === 3) {
						if (
							args[1].type === "Literal" &&
							typeof args[1].value === "string"
						) {
							checkKey(args[1], args[1].value);
						}
					}
					return;
				}

				const isBoot =
					callee?.type === "MemberExpression" &&
					!callee.computed &&
					callee.property?.name === "boot" &&
					(callee.object?.name === "the" ||
						callee.object?.property?.name === "the");
				if (isBoot && node.arguments[0]?.type === "ObjectExpression") {
					for (const prop of node.arguments[0].properties) {
						if (
							prop.type === "Property" &&
							!prop.computed &&
							((prop.key.type === "Identifier" &&
								prop.key.name === "persistKeys") ||
								(prop.key.type === "Literal" &&
									prop.key.value === "persistKeys")) &&
							prop.value.type === "ArrayExpression"
						) {
							for (const el of prop.value.elements) {
								if (el?.type === "Literal" && typeof el.value === "string") {
									checkKey(el, el.value);
								}
							}
						}
					}
				}
			},
		};
	},
};

const rules = {
	"prefer-on": preferOn,
	"flat-state": flatState,
	"kebab-state-keys": kebabStateKeys,
	"prefer-submit": preferSubmit,
	"no-style-mutation": noStyleMutation,
	"no-server-dom": noServerDom,
	"no-document-query": noDocumentQuery,
	"no-raw-websocket": noRawWebsocket,
};

const plugin = {
	meta,
	rules,
};

plugin.configs = {
	recommended: {
		plugins: { otm: plugin },
		rules: {
			"otm/prefer-on": "error",
			"otm/flat-state": "error",
			"otm/kebab-state-keys": "error",
			"otm/prefer-submit": "warn",
			"otm/no-style-mutation": "error",
			"otm/no-server-dom": "error",
			"otm/no-document-query": "error",
			"otm/no-raw-websocket": "error",
		},
	},
};

export default plugin;
