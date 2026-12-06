import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs, promisify } from "node:util";
import contentExample from "../test/content-example.js";

const exec = promisify(execFile);
const root = fileURLToPath(new URL("..", import.meta.url));
const pkg = JSON.parse(await fs.readFile(path.join(root, "package.json")));
const { values } = parseArgs({ options: { package: { type: "string" } } });
const temporary = await fs.mkdtemp(path.join(os.tmpdir(), "otm-package-"));
const npm = async (args, cwd) => {
	const result = await exec("npm", args, {
		cwd,
		timeout: 120000,
		maxBuffer: 4 * 1024 * 1024,
	});
	return result.stdout;
};

try {
	const packed = JSON.parse(
		await npm(
			[
				"pack",
				...(values.package ? [values.package] : []),
				"--ignore-scripts",
				"--json",
				"--pack-destination",
				temporary,
			],
			root,
		),
	);
	const artifacts = Object.values(packed);
	assert.equal(artifacts.length, 1);
	assert.equal(
		artifacts[0].name,
		pkg.name,
		"package name must match this release",
	);
	assert.equal(
		artifacts[0].version,
		pkg.version,
		"package version must match this release",
	);
	const artifact = path.join(temporary, artifacts[0].filename);
	for (const name of [
		"runtime-consumer",
		"stylelint-consumer",
		"eslint-consumer",
		"build-consumer",
	]) {
		const withStylelint = name === "stylelint-consumer";
		const withESLint = name === "eslint-consumer";
		const withBuild = name === "build-consumer";
		const cwd = path.join(temporary, name);
		await fs.mkdir(cwd);
		await fs.writeFile(
			path.join(cwd, "package.json"),
			JSON.stringify({
				name,
				private: true,
				type: "module",
				dependencies: {
					[pkg.name]: `file:${artifact}`,
					...(withStylelint
						? {
								stylelint: pkg.devDependencies.stylelint,
								"stylelint-config-standard":
									pkg.devDependencies["stylelint-config-standard"],
							}
						: {}),
					...(withESLint ? { eslint: pkg.devDependencies.eslint } : {}),
					...(withBuild ? { esbuild: pkg.devDependencies.esbuild } : {}),
				},
			}),
		);
		await npm(["install", "--ignore-scripts", "--fund=false"], cwd);
		const audit = JSON.parse(await npm(["audit", "--json"], cwd));
		assert.equal(audit.metadata.vulnerabilities.total, 0);
		const installed = path.join(cwd, "node_modules", pkg.name);
		const manifest = JSON.parse(
			await fs.readFile(path.join(installed, "package.json")),
		);
		const example = withESLint
			? contentExample(
					await fs.readFile(path.join(installed, "README.md"), "utf8"),
				)
			: null;
		if (withStylelint) {
			const fixture = path.join(cwd, "content");
			await fs.mkdir(fixture);
			await fs.writeFile(path.join(fixture, "index.css"), "a { color: red; }\n");
		}
		if (withESLint) {
			const fixture = path.join(cwd, "content");
			await fs.mkdir(fixture);
			await fs.writeFile(path.join(fixture, "index.html"), example.html);
			await fs.writeFile(path.join(fixture, "content.js"), example.javascript);
		}
		const source = withStylelint
			? `
				import assert from "node:assert/strict";
				import stylelint from "stylelint";
				import config from "on_the_money/stylelint-config";
				const good = await stylelint.lint({code: "[data-state] { color: red; }", config});
				assert.equal(good.errored, false);
				const bad = await stylelint.lint({code: ".active { color: red !important; }", config});
				assert.deepEqual(bad.results[0].warnings.map(({rule}) => rule).sort(),
					["declaration-no-important", "otm/prefer-attribute-selector"]);
				const unlayered = await stylelint.lint({
					code: "main { display: grid; }",
					codeFilename: "structure.css",
					config,
				});
				assert.deepEqual(unlayered.results[0].warnings.map(({rule}) => rule),
					["otm/layer-discipline"]);
				const {createRequire} = await import("node:module");
				const require = createRequire(import.meta.url);

				assert.throws(() => require.resolve("braces"), {code: "MODULE_NOT_FOUND"});
				assert.throws(() => require.resolve("minimatch"), {code: "MODULE_NOT_FOUND"});
				assert.throws(() => require.resolve("esbuild"), {code: "MODULE_NOT_FOUND"});
				const files = await stylelint.lint({
					files: "**/*.css",
					config: {...config, extends: ["stylelint-config-standard"]},
				});
				assert.equal(files.errored, false);
				assert.equal(files.results.length, 1);
			`
			: withESLint
				? `
				import assert from "node:assert/strict";
				import {createRequire} from "node:module";
				import {ESLint, Linter} from "eslint";
				import config from "on_the_money/eslint-config";
				import plugin from "on_the_money/eslint-plugin";
				const require = createRequire(import.meta.url);
				assert.throws(() => require.resolve("esbuild"), {code: "MODULE_NOT_FOUND"});
				assert.equal(Object.hasOwn(plugin.rules, "prefer-the-set"), false);
				const linter = new Linter();
				for (const rules of [config, [plugin.configs.recommended]]) {
					assert.deepEqual(linter.verify(${JSON.stringify(example?.javascript)}, rules), []);
					assert.deepEqual(linter.verify("outlet.replaceChildren(sanitizedFragment);", rules), []);
					for (const [code, ruleId, messageId] of [
						['the("body", {nested: "document"});', "otm/flat-state", "notFlat"],
						['outlet.style.color = "red";', "otm/no-style-mutation", "noStyle"],
						['import {parseHTML} from "linkedom";', "otm/no-server-dom", "noServerDom"],
					]) {
						assert.deepEqual(linter.verify(code, rules).map(({ruleId, messageId}) => ({ruleId, messageId})),
							[{ruleId, messageId}]);
					}
				}
				const cli = new ESLint({overrideConfigFile: true, overrideConfig: config});
				const fileResults = await cli.lintFiles(["content/**/*.js"]);
				assert.equal(fileResults.length, 1);
				assert.deepEqual(fileResults[0].messages, []);
			`
				: withBuild
					? `
				import assert from "node:assert/strict";
				import {createRequire} from "node:module";
				const require = createRequire(import.meta.url);
				assert.ok(require.resolve("esbuild").includes("esbuild"));
			`
					: `
				import assert from "node:assert/strict";
				import {createRequire} from "node:module";
				import {the} from "on_the_money";
				import {combobox} from "on_the_money/combobox";
				const require = createRequire(import.meta.url);
				assert.equal(typeof the.boot, "function");
				assert.equal(typeof combobox, "function");
				assert.ok(require.resolve("on_the_money/css").endsWith("src/css/index.css"));
				assert.ok(require.resolve("on_the_money/css/schema").endsWith("src/css/schema.css"));
				assert.ok(require.resolve("on_the_money/css/schemes/green").endsWith("src/css/schemes/green.css"));
				assert.ok(require.resolve("on_the_money/css/schemes/catppuccin").endsWith("src/css/schemes/catppuccin.css"));
				assert.throws(() => require.resolve("esbuild"), {code: "MODULE_NOT_FOUND"});
				assert.throws(() => require.resolve("stylelint"), {code: "MODULE_NOT_FOUND"});
				assert.throws(() => require.resolve("braces"), {code: "MODULE_NOT_FOUND"});
				assert.throws(() => require.resolve("minimatch"), {code: "MODULE_NOT_FOUND"});
			`;
		await exec(process.execPath, ["--input-type=module", "-e", source], {
			cwd,
			timeout: 10000,
		});
		if (name === "runtime-consumer") {
			const llmsSource = await fs.readFile(
				path.join(installed, "llms.txt"),
				"utf8",
			);
			assert.match(llmsSource, /^# on_the_money\.js/m);
			for (const [, target] of llmsSource.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)) {
				if (/^(?:https?:|\/\/|#)/i.test(target)) continue;
				await fs.access(path.resolve(installed, target));
			}
			await assert.rejects(
				exec(
					process.execPath,
					[path.join(installed, manifest.bin["otm-build"]), "."],
					{ cwd, timeout: 10000 },
				),
				(error) => {
					assert.match(error.stderr, /optional peer dependency "esbuild"/);
					return true;
				},
			);
		}
		if (withESLint) {
			const fixture = path.join(cwd, "content");
			await exec(
				process.execPath,
				[path.join(installed, manifest.bin["otm-lint"]), "--check", fixture],
				{
					cwd,
					timeout: 10000,
				},
			);
		}
		if (withBuild) {
			const buildFixture = path.join(cwd, "build-smoke");
			await fs.mkdir(buildFixture);
			await fs.writeFile(
				path.join(buildFixture, "index.html"),
				'<!DOCTYPE html><html><head><link rel="stylesheet" href="app.css"><script type="module" src="app.js"></script></head><body><main><button>Hi</button></main></body></html>',
			);
			await fs.writeFile(
				path.join(buildFixture, "app.css"),
				'@import "on_the_money/css";\n',
			);
			await fs.writeFile(
				path.join(buildFixture, "app.js"),
				'import { the } from "on_the_money";\nthe("ready", true);\n',
			);
			await exec(
				process.execPath,
				[
					path.join(installed, manifest.bin["otm-build"]),
					buildFixture,
					"--out",
					path.join(cwd, "dist-smoke"),
				],
				{
					cwd,
					timeout: 10000,
				},
			);
			const builtHtml = await fs.readFile(
				path.join(cwd, "dist-smoke", "index.html"),
				"utf8",
			);
			assert.match(builtHtml, /assets\/index\.[0-9a-f]{8}\.css/);
			assert.match(builtHtml, /assets\/app\.[0-9A-Za-z]{8}\.js/);
			const cssHref = builtHtml.match(/href="([^"]+)"/)?.[1];
			const builtCss = await fs.readFile(
				path.join(cwd, "dist-smoke", cssHref),
				"utf8",
			);
			assert.match(builtCss, /\btable\{/);
		}
		console.log(
			`${name}: packed imports, public contracts, and full audit passed`,
		);
	}
} finally {
	await fs.rm(temporary, { recursive: true, force: true });
}
