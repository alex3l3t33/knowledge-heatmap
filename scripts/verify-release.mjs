import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const releaseFiles = ["main.js", "manifest.json", "styles.css"];
const versionPattern = /^\d+\.\d+\.\d+$/u;

async function readJson(file) {
	return JSON.parse(await readFile(join(projectRoot, file), "utf8"));
}

const [manifest, packageJson, lock, versions] = await Promise.all([
	readJson("manifest.json"),
	readJson("package.json"),
	readJson("package-lock.json"),
	readJson("versions.json"),
]);

if (!versionPattern.test(manifest.version)) {
	throw new Error("manifest.json must use an unprefixed x.y.z version.");
}
if (manifest.id !== "knowledge-heatmap") {
	throw new Error("Unexpected plugin ID.");
}
for (const entry of [packageJson, lock, lock.packages[""]]) {
	if (entry?.name !== manifest.id || entry.version !== manifest.version) {
		throw new Error("Package and lockfile names and versions must match the manifest.");
	}
}
if (versions[manifest.version] !== manifest.minAppVersion) {
	throw new Error("versions.json must map the release to manifest minAppVersion.");
}
if (process.env.RELEASE_TAG && process.env.RELEASE_TAG !== manifest.version) {
	throw new Error("The release tag must exactly match manifest.json version.");
}

const hashes = new Map();
for (const file of releaseFiles) {
	const path = join(projectRoot, file);
	const details = await stat(path);
	if (!details.isFile() || details.size === 0) {
		throw new Error(`${file} must be a non-empty release file.`);
	}
	const contents = await readFile(path);
	hashes.set(file, createHash("sha256").update(contents).digest("hex"));
}

process.stdout.write(
	`Verified release ${manifest.version}:\n${Array.from(hashes, ([name, digest]) => `${name} ${digest}`).join("\n")}\n`,
);

function gh(...args) {
	return execFileSync("gh", ["release", ...args], {
		cwd: projectRoot,
		encoding: "utf8",
		stdio: ["ignore", "pipe", "pipe"],
	});
}

function readRelease() {
	const release = JSON.parse(gh("view", manifest.version, "--json", "isDraft,assets"));
	for (const { name } of release.assets) {
		if (!hashes.has(name)) throw new Error(`Unexpected release asset: ${name}`);
	}
	return release;
}

function publish() {
	if (process.env.RELEASE_TAG !== manifest.version) {
		throw new Error("Set RELEASE_TAG to the version to publish.");
	}
	const tag = manifest.version;
	const notesPath = `docs/releases/${tag}.md`;
	const notes = existsSync(join(projectRoot, notesPath)) ? ["--notes-file", notesPath] : [];
	let release;
	try {
		release = readRelease();
	} catch (error) {
		if (error.stderr?.trim() !== "release not found") throw error;
		gh("create", tag, "--draft", "--verify-tag", "--title", `Knowledge Heatmap ${tag}`,
			...(notes.length ? notes : ["--generate-notes"]));
		release = readRelease();
	}

	if (release.isDraft) {
		for (const [name, digest] of hashes) {
			const asset = release.assets.find((entry) => entry.name === name);
			if (asset?.digest === `sha256:${digest}`) continue;
			gh("upload", tag, name, ...(asset ? ["--clobber"] : []));
		}
		release = readRelease();
	}
	for (const [name, digest] of hashes) {
		const asset = release.assets.find((entry) => entry.name === name);
		if (asset?.digest !== `sha256:${digest}`) throw new Error(`Release asset mismatch: ${name}`);
	}
	if (release.isDraft) gh("edit", tag, "--draft=false", ...notes);
	process.stdout.write(`Verified GitHub release ${tag} and its three assets.\n`);
}

if (process.argv[2] === "--publish") publish();
