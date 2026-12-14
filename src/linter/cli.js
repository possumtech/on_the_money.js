import fs from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import Dictionary from "../core/Dictionary.js";
import Linter from "./Linter.js";
import Markup from "./Markup.js";

const stripQueryAndHash = (ref) => {
	const idx = ref.search(/[?#]/);
	return idx === -1 ? ref : ref.slice(0, idx);
};

const pathExists = async (targetPath) => {
	try {
		await fs.access(targetPath);
		return true;
	} catch {
		return false;
	}
};

export default class Cli {
	static async run(args = []) {
		console.log("on_the_money.js Linter (Experimental)");

		try {
			const { values, positionals } = parseArgs({
				args,
				allowPositionals: true,
				options: {
					check: { type: "boolean" },
					"public-root": { type: "string" },
				},
			});
			if (values.check) {
				const targets =
					positionals.length > 1 ? positionals : (positionals[0] ?? ".");
				return await Cli.scan(targets, {
					publicRoot: values["public-root"],
				});
			}
		} catch (e) {
			console.error(`Error scanning: ${e.message}`);
			return -1;
		}
		return 0;
	}

	static #excludeDirs = new Set(["node_modules", "dist", ".git"]);

	// parse5, not regex — attribute order must not matter.
	static #findI18nMeta(file, source) {
		const doc = Markup.parse(file, source);
		let content = null;
		const walk = (node) => {
			if (content) return;
			if (node.nodeName === "meta") {
				const attrs = Object.fromEntries(
					(node.attrs || []).map((a) => [a.name, a.value]),
				);
				if (attrs.name === "i18n" && attrs.content) {
					content = attrs.content;
					return;
				}
			}
			for (const child of node.childNodes || []) walk(child);
		};
		walk(doc);
		return content;
	}

	static async getFiles(dir, exts = [".html"]) {
		const resolvedTarget = path.resolve(dir);
		const stat = await fs.stat(resolvedTarget);
		if (stat.isFile()) {
			return exts.includes(path.extname(resolvedTarget))
				? [resolvedTarget]
				: [];
		}
		const entries = await fs.readdir(resolvedTarget, { withFileTypes: true });
		const files = await Promise.all(
			entries.map((res) => {
				const resPath = path.resolve(resolvedTarget, res.name);
				if (res.isDirectory()) {
					if (Cli.#excludeDirs.has(res.name) || res.name.startsWith("."))
						return [];
					return Cli.getFiles(resPath, exts);
				}
				return resPath;
			}),
		);
		return Array.prototype.concat
			.apply([], files)
			.filter((f) => exts.includes(path.extname(f)));
	}

	static async #resolveAndCheckTarget(target, baseDir, publicRoot) {
		const pathname = stripQueryAndHash(target);
		const resolved = pathname.startsWith("/")
			? path.resolve(publicRoot, pathname.slice(1))
			: path.resolve(baseDir, pathname);
		return { resolved, exists: await pathExists(resolved) };
	}

	static async scan(dir, options = {}) {
		const targets = Array.isArray(dir) ? dir : [dir];
		if (targets.length === 0) {
			throw new TypeError("Cli.scan requires at least one path");
		}
		const targetRoots = [];
		for (const target of targets) {
			const abs = path.resolve(target);
			const stat = await fs.stat(abs);
			targetRoots.push(stat.isDirectory() ? abs : path.dirname(abs));
		}
		const hasExplicitPublicRoot = options.publicRoot !== undefined;
		const publicRoot = options.publicRoot ?? targetRoots[0];
		const exts = [".html", ".ejs", ".js", ".json", ".css"];
		const discovered = await Promise.all(
			targets.map((target) => Cli.getFiles(target, exts)),
		);
		const allFiles = [...new Set(discovered.flat())];
		// .ejs joins the markup universe for cross-file rules (reveal spans,
		// slots, actions); per-file rules stay .html-only so template syntax
		// is not interpreted as ordinary HTML by Linter.check.
		const htmlPaths = allFiles.filter(
			(f) => f.endsWith(".html") || f.endsWith(".ejs"),
		);
		const jsPaths = allFiles.filter((f) => f.endsWith(".js"));
		const cssPaths = allFiles.filter((f) => f.endsWith(".css"));
		let totalViolations = 0;

		const htmlSources = [];
		const dictsCache = new Map();
		const declaredDocScopes = [];
		for (const file of htmlPaths) {
			const source = await fs.readFile(file, "utf-8");
			const isFullDoc = Linter.isFullDocument(file, source);
			let availableLocales = null;
			let dicts = [];

			const metaContent = Cli.#findI18nMeta(file, source);
			if (metaContent) {
				if (/^[a-z][a-z0-9+.-]*:|^\/\//i.test(metaContent)) {
					throw new Error(
						`Cannot validate remote dictionary endpoint ${metaContent} in ${file}; use a local served path`,
					);
				}
				let localesDir = metaContent.startsWith("/")
					? path.resolve(publicRoot, `.${metaContent}`)
					: path.resolve(path.dirname(file), metaContent);
				if (
					metaContent.startsWith("/") &&
					!hasExplicitPublicRoot &&
					targetRoots.length > 1
				) {
					for (const root of targetRoots) {
						const candidate = path.resolve(root, `.${metaContent}`);
						if (await pathExists(candidate)) {
							localesDir = candidate;
							break;
						}
					}
				}
				if (dictsCache.has(localesDir)) {
					const cached = dictsCache.get(localesDir);
					availableLocales = cached.availableLocales;
					dicts = cached.dicts;
				} else {
					const loadedDicts = [];
					try {
						const entries = await fs.readdir(localesDir);
						availableLocales = entries
							.filter((f) => f.endsWith(".json"))
							.map((f) => f.replace(".json", ""));
						for (const entry of entries) {
							if (!entry.endsWith(".json")) continue;
							const locale = entry.replace(".json", "");
							try {
								const raw = await fs.readFile(
									path.join(localesDir, entry),
									"utf-8",
								);
								loadedDicts.push({
									locale,
									dict: Dictionary.validate(JSON.parse(raw)),
								});
							} catch (cause) {
								throw new Error(
									`Invalid dictionary ${path.join(localesDir, entry)}: ${cause.message}`,
									{ cause },
								);
							}
						}
					} catch (cause) {
						throw new Error(
							`Cannot validate dictionary directory ${localesDir} declared in ${file}: ${cause.message}`,
							{ cause },
						);
					}
					dicts = loadedDicts;
					dictsCache.set(localesDir, { availableLocales, dicts });
				}
				declaredDocScopes.push({
					docDir: path.dirname(file),
					localesDir,
					dicts,
				});
			}

			const violations = Linter.check(file, source, availableLocales);

			// HTML-108: verify static local <link rel="alternate" type="text/markdown">
			// targets (relative paths always; root-relative only with explicit --public-root).
			for (const link of Linter.extractMarkdownAlternates(file, source)) {
				if (link.dynamic) continue;
				if (
					!Linter.isCheckableLocalTarget(link.href, {
						checkRootRelative: hasExplicitPublicRoot,
					})
				) {
					continue;
				}
				const { exists } = await Cli.#resolveAndCheckTarget(
					link.href,
					path.dirname(file),
					publicRoot,
				);
				if (!exists) {
					violations.push({
						file,
						ruleId: "HTML-108",
						line: link.line,
						column: link.column,
						message: `<link rel="alternate" type="text/markdown" href="${link.href}"> target does not exist on disk. Fix the path, emit the companion .md file, or mark dynamic SSR links data-otm-dynamic.`,
					});
				}
			}

			htmlSources.push({ file, source, dicts, isFullDoc });

			if (violations.length > 0) {
				totalViolations += violations.length;
				Cli.report(file, violations);
			}
		}

		// Partial .html/.ejs fragments lack <head><meta name="i18n">; inherit
		// dictionaries from the nearest enclosing localized document directory,
		// or from the scan's single shared dictionary set when unambiguous.
		const singleSharedDicts =
			dictsCache.size === 1 ? [...dictsCache.values()][0].dicts : null;
		for (const entry of htmlSources) {
			if (entry.isFullDoc || entry.dicts.length > 0) continue;
			const enclosing = declaredDocScopes.filter((scope) => {
				const rel = path.relative(scope.docDir, entry.file);
				return Boolean(rel && !rel.startsWith("..") && !path.isAbsolute(rel));
			});
			if (enclosing.length > 0) {
				const maxDepth = Math.max(
					...enclosing.map((s) => s.docDir.split(path.sep).length),
				);
				const nearest = enclosing.filter(
					(s) => s.docDir.split(path.sep).length === maxDepth,
				);
				const uniqueDirs = new Set(nearest.map((s) => s.localesDir));
				if (uniqueDirs.size === 1) {
					entry.dicts = nearest[0].dicts;
					continue;
				}
			}
			if (singleSharedDicts) {
				entry.dicts = singleSharedDicts;
			}
		}

		// LLMS-001 / LLMS-002: validate llms.txt if present in scanned roots or publicRoot.
		const llmsCandidates = [
			...new Set([
				...targetRoots.map((root) => path.resolve(root, "llms.txt")),
				path.resolve(publicRoot, "llms.txt"),
			]),
		];
		for (const llmsFile of llmsCandidates) {
			if (!(await pathExists(llmsFile))) continue;
			const source = await fs.readFile(llmsFile, "utf-8");
			const llmsViolations = Linter.checkLlmsTxt(llmsFile, source);
			for (const link of Linter.extractLlmsLinks(source)) {
				if (
					!link.target ||
					!Linter.isCheckableLocalTarget(link.target, {
						checkRootRelative: hasExplicitPublicRoot,
					})
				) {
					continue;
				}
				const { exists } = await Cli.#resolveAndCheckTarget(
					link.target,
					path.dirname(llmsFile),
					publicRoot,
				);
				if (!exists) {
					llmsViolations.push({
						file: llmsFile,
						ruleId: "LLMS-002",
						line: link.line,
						column: link.column,
						message: `Local link "${link.target}" in llms.txt does not exist on disk.`,
					});
				}
			}
			if (llmsViolations.length > 0) {
				totalViolations += llmsViolations.length;
				Cli.report(llmsFile, llmsViolations);
			}
		}

		const jsSources = [];
		for (const file of jsPaths) {
			const source = await fs.readFile(file, "utf-8");
			jsSources.push({ file, source });
		}

		const cssSources = [];
		for (const file of cssPaths) {
			const source = await fs.readFile(file, "utf-8");
			cssSources.push({ file, source });
		}

		const crossViolations = Linter.crossCheck({
			htmlSources,
			jsSources,
			cssSources,
		});

		if (crossViolations.length > 0) {
			const byFile = new Map();
			for (const v of crossViolations) {
				if (!byFile.has(v.file)) byFile.set(v.file, []);
				byFile.get(v.file).push(v);
			}
			for (const [file, vs] of byFile) Cli.report(file, vs);
			// Warn-level findings are reported but never fail the run.
			totalViolations += crossViolations.filter(
				(v) => v.severity !== "warn",
			).length;
		}

		if (totalViolations === 0) {
			console.log("✔ No violations found.");
		} else {
			console.log(
				`\n✖ Found ${totalViolations} violations across ${htmlPaths.length} HTML files.`,
			);
		}

		return totalViolations;
	}

	static report(file, violations) {
		console.log(`\nIn ${file}:`);
		for (const v of violations) {
			const tag =
				v.severity === "warn" ? `[${v.ruleId}][warn]` : `[${v.ruleId}]`;
			console.log(`  ${tag} Line ${v.line}, Col ${v.column}: ${v.message}`);
		}
	}
}
