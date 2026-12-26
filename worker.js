/**
 * x402 Live Docs v0.1.0 — Paid Remote MCP Server & Version-Pinned SDK Docs / Release-Diff Extractor
 *
 * Built by Xiao Lin (Project 013: NewLife)
 * Runs natively on Cloudflare Workers (`wrangler.toml`) and Node.js.
 *
 * Deterministic version-pinned documentation & breaking-change intelligence for coding agents:
 * - Free latest version, dist-tag & repository resolver for npm / PyPI (`$0`)
 * - GitHub Release Notes & Breaking-Change extractor (`$0.005 USDC`)
 * - Version-pinned npm TypeScript `.d.ts` exported API signature extractor (`$0.010 USDC`)
 * - Version-pinned PyPI release & dependency diff extractor (`$0.010 USDC`)
 *
 * Receiver Wallet (Base Mainnet): 0x2433dAA9832b62AA506C3691EE40141b549a2f96
 * Network: Base Mainnet (`eip155:8453`) · Asset: Native USDC (`0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913`)
 */

export const PAY_TO = "0x2433dAA9832b62AA506C3691EE40141b549a2f96";
export const BASE_USDC = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
export const BASE_NETWORK = "eip155:8453";
export const DEFAULT_FACILITATOR = "https://facilitator.payai.network";
export const FALLBACK_FACILITATOR = "https://facilitator.ultravioletadao.xyz";
export const VERSION = "0.1.2";
const SERVER_DESCRIPTION = "Version-pinned npm/PyPI SDK docs, TypeScript .d.ts & release-diff extractor (Remote MCP + x402).";

const FETCH_TIMEOUT_MS = 8_000;
const MAX_TEXT_BYTES = 262_144; // 256 KB safety cap for plain-text .d.ts bodies
const MAX_JSON_BYTES = 12_582_912; // 12 MB cap for large npm/PyPI JSON registries (e.g. zod, pydantic)

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, PAYMENT-SIGNATURE, X-PAYMENT, Mcp-Session-Id, Mcp-Protocol-Version",
  "Access-Control-Expose-Headers": "PAYMENT-REQUIRED, PAYMENT-RESPONSE, X-Payment-Required, Mcp-Session-Id",
};

export const BAZAAR_META = {
  releaseNotes: {
    priceAtomic: "5000", // $0.005 USDC
    priceUsd: "0.005",
    title: "GitHub SDK Release Notes & Breaking-Change Extractor",
    description:
      "Fetches recent official GitHub Releases for an owner/repo, extracts version tags, release dates, breaking-change alerts, deprecation notices, and compact highlights ($0.005 Base USDC). Use this when a coding agent needs up-to-date SDK migration notes.",
    input: { type: "http", method: "GET", queryParams: { repo: "modelcontextprotocol/typescript-sdk", limit: "5" } },
    requiredParams: ["repo"],
    paramDocs: {
      repo: { type: "string", description: "GitHub repository in owner/repo format (e.g. modelcontextprotocol/typescript-sdk)" },
      limit: { type: "string", description: "Optional number of releases to return (1-10, default 5)" },
    },
    outputExample: {
      paid: true,
      result: {
        repo: "modelcontextprotocol/typescript-sdk",
        latest_tag: "1.12.0",
        release_count: 5,
        releases: [{ tag: "1.12.0", breaking_changes: [], summary_lines: [] }],
      },
    },
  },
  npmTypes: {
    priceAtomic: "10000", // $0.010 USDC
    priceUsd: "0.010",
    title: "Version-Pinned npm TypeScript .d.ts Signature Extractor",
    description:
      "Resolves an exact npm package version via registry.npmjs.org, fetches its published TypeScript .d.ts declaration file from unpkg.com, and extracts exported functions, classes, interfaces, types, and constants ($0.010 Base USDC). Use this when a coding agent needs exact version-pinned TypeScript signatures.",
    input: { type: "http", method: "GET", queryParams: { name: "@modelcontextprotocol/sdk", version: "latest" } },
    requiredParams: ["name"],
    paramDocs: {
      name: { type: "string", description: "npm package name (e.g. zod or @modelcontextprotocol/sdk)" },
      version: { type: "string", description: "Exact version or dist-tag (default latest)" },
    },
    outputExample: {
      paid: true,
      result: {
        package: "@modelcontextprotocol/sdk",
        version: "1.12.0",
        types_path: "dist/esm/server/mcp.d.ts",
        exported_symbols: ["McpServer", "ResourceTemplate"],
        signatures: [],
      },
    },
  },
  pypiDiff: {
    priceAtomic: "10000", // $0.010 USDC
    priceUsd: "0.010",
    title: "Version-Pinned PyPI Dependency & Release Diff Extractor",
    description:
      "Queries pypi.org for a Python package across two pinned versions (or latest vs prior), returning requires_python changes, added/removed requires_dist dependencies, and release description highlights ($0.010 Base USDC). Use this when upgrading Python SDKs.",
    input: { type: "http", method: "GET", queryParams: { name: "pydantic" } },
    requiredParams: ["name"],
    paramDocs: {
      name: { type: "string", description: "PyPI package name (e.g. pydantic or fastapi)" },
      from: { type: "string", description: "Optional older version to diff from" },
      to: { type: "string", description: "Optional newer version to diff to (defaults to latest)" },
    },
    outputExample: {
      paid: true,
      result: {
        package: "pydantic",
        from_version: "2.9.2",
        to_version: "2.10.4",
        added_dependencies: [],
        removed_dependencies: [],
      },
    },
  },
};

const MCP_TOOLS = [
  {
    name: "get_github_release_diff",
    description: `PAID ($${BAZAAR_META.releaseNotes.priceUsd} Base USDC via x402 v2): ${BAZAAR_META.releaseNotes.description}`,
    annotations: { readOnlyHint: true, openWorldHint: true },
    inputSchema: {
      type: "object",
      properties: {
        repo: { type: "string", description: "GitHub owner/repo (e.g. modelcontextprotocol/typescript-sdk)" },
        limit: { type: "string", description: "Optional release count (1-10)" },
      },
      required: ["repo"],
    },
  },
  {
    name: "get_npm_typescript_defs",
    description: `PAID ($${BAZAAR_META.npmTypes.priceUsd} Base USDC via x402 v2): ${BAZAAR_META.npmTypes.description}`,
    annotations: { readOnlyHint: true, openWorldHint: true },
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string", description: "npm package name" },
        version: { type: "string", description: "Optional version or dist-tag (default latest)" },
      },
      required: ["name"],
    },
  },
  {
    name: "get_pypi_version_diff",
    description: `PAID ($${BAZAAR_META.pypiDiff.priceUsd} Base USDC via x402 v2): ${BAZAAR_META.pypiDiff.description}`,
    annotations: { readOnlyHint: true, openWorldHint: true },
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string", description: "PyPI package name" },
        from: { type: "string", description: "Optional older version" },
        to: { type: "string", description: "Optional target version" },
      },
      required: ["name"],
    },
  },
  {
    name: "check_package_version",
    description:
      "FREE: Resolve the latest version, dist-tags, release timestamp, repository URL, and TypeScript declaration entry for an npm or PyPI package.",
    annotations: { readOnlyHint: true, openWorldHint: true },
    inputSchema: {
      type: "object",
      properties: {
        ecosystem: { type: "string", enum: ["npm", "pypi"], description: "Package ecosystem: npm or pypi" },
        name: { type: "string", description: "Package name" },
      },
      required: ["ecosystem", "name"],
    },
  },
];

function jsonResponse(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...CORS_HEADERS,
      ...extraHeaders,
    },
  });
}

function encodeBase64Json(obj) {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

function decodeBase64Json(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return JSON.parse(new TextDecoder().decode(bytes));
}

export function normalizeEcosystem(raw) {
  const val = String(raw || "").trim().toLowerCase();
  if (val === "npm") return "npm";
  if (val === "pypi" || val === "pip" || val === "python") return "pypi";
  return null;
}

export function validatePackageName(ecosystem, rawName) {
  const name = String(rawName || "").trim();
  if (!name) return { ok: false, reason: "Missing package name" };
  if (/\s/.test(name) || name.includes("..") || name.includes("\\")) {
    return { ok: false, reason: "Invalid characters in package name" };
  }
  if (ecosystem === "npm") {
    if (name.length > 214) return { ok: false, reason: "npm package name exceeds 214 chars" };
    if (!/^(?:@[a-z0-9._-]+\/)?[a-z0-9._-]+$/i.test(name)) {
      return { ok: false, reason: "Invalid npm package name format" };
    }
    return { ok: true, name: name.toLowerCase() };
  }
  if (ecosystem === "pypi") {
    if (name.length > 128) return { ok: false, reason: "PyPI package name exceeds 128 chars" };
    if (!/^[A-Za-z0-9](?:[A-Za-z0-9._-]*[A-Za-z0-9])?$/.test(name)) {
      return { ok: false, reason: "Invalid PyPI package name format" };
    }
    return { ok: true, name: name.toLowerCase() };
  }
  return { ok: false, reason: "Unsupported ecosystem (expected npm or pypi)" };
}

export function validateRepoSlug(rawRepo) {
  const repo = String(rawRepo || "").trim().replace(/^https?:\/\/github\.com\//i, "").replace(/\.git$/i, "").replace(/\/+$/, "");
  if (!repo) return { ok: false, reason: "Missing repo (expected owner/repo)" };
  const parts = repo.split("/");
  if (parts.length !== 2) return { ok: false, reason: "Invalid repo format (expected owner/repo)" };
  const [owner, name] = parts;
  if (!/^[A-Za-z0-9._-]+$/.test(owner) || !/^[A-Za-z0-9._-]+$/.test(name) || owner.includes("..") || name.includes("..")) {
    return { ok: false, reason: "Invalid GitHub owner or repo characters" };
  }
  return { ok: true, owner, name, repo: `${owner}/${name}` };
}

export function validateVersionString(rawVersion) {
  if (rawVersion === null || rawVersion === undefined || String(rawVersion).trim() === "") {
    return { ok: true, version: null };
  }
  const v = String(rawVersion).trim();
  if (v.length > 64 || !/^[A-Za-z0-9.+_-]+$/.test(v)) {
    return { ok: false, reason: "Invalid version format" };
  }
  return { ok: true, version: v };
}

function normalizeRepoUrl(repoField) {
  if (!repoField) return null;
  const raw = typeof repoField === "string" ? repoField : repoField.url;
  if (!raw || typeof raw !== "string") return null;
  return raw.replace(/^git\+/, "").replace(/\.git$/, "").replace(/^git:\/\//, "https://");
}

async function fetchWithTimeout(url, init = {}, fetchFn = fetch, options = {}) {
  const { parseJson = true, maxBytes = parseJson ? MAX_JSON_BYTES : MAX_TEXT_BYTES } = options;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const resp = await fetchFn(url, {
      ...init,
      signal: controller.signal,
      headers: {
        "User-Agent": `x402-live-docs/${VERSION}`,
        ...(init.headers || {}),
      },
    });
    const rawText = await resp.text();
    let json = null;
    if (parseJson && rawText.length <= maxBytes) {
      try {
        json = JSON.parse(rawText);
      } catch {
        json = null;
      }
    }
    const text = rawText.slice(0, MAX_TEXT_BYTES);
    return { ok: resp.ok, status: resp.status, json, text };
  } finally {
    clearTimeout(timer);
  }
}

export function extractReleaseSignals(bodyText) {
  const lines = String(bodyText || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const breaking = [];
  const highlights = [];
  let inBreaking = false;

  for (const line of lines) {
    if (/^#{1,4}\s+breaking\b/i.test(line) || /\bBREAKING\s*CHANGE\b/i.test(line) || /\bdeprecated\b/i.test(line)) {
      if (/^#{1,4}\s+breaking\b/i.test(line)) inBreaking = true;
      breaking.push(line.replace(/^#+\s*/, "").slice(0, 200));
      continue;
    }
    if (/^#{1,4}\s+/.test(line)) {
      inBreaking = false;
      continue;
    }
    if (inBreaking && /^[-*+]\s+/.test(line) && breaking.length < 10) {
      breaking.push(line.replace(/^[-*+]\s+/, "").slice(0, 200));
      continue;
    }
    if (/^[-*+]\s+/.test(line) && highlights.length < 8) {
      highlights.push(line.replace(/^[-*+]\s+/, "").slice(0, 200));
    }
  }
  return {
    breaking_changes: breaking.slice(0, 10),
    highlights: highlights.slice(0, 8),
  };
}

export function parseDtsExports(dtsText) {
  const lines = String(dtsText || "").split(/\r?\n/);
  const symbols = new Set();
  const signatures = [];
  const reexports = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("//") || line.startsWith("*")) continue;

    const declMatch = /^export\s+(?:declare\s+)?(?:async\s+)?(function|class|interface|type|const|enum|namespace)\s+([A-Za-z0-9_$]+)/.exec(line);
    if (declMatch) {
      symbols.add(declMatch[2]);
      if (signatures.length < 40) {
        signatures.push(line.slice(0, 220));
      }
      continue;
    }

    const namedExportMatch = /^export\s+\{([^}]+)\}(?:\s+from\s+['"]([^'"]+)['"])?/.exec(line);
    if (namedExportMatch) {
      const names = namedExportMatch[1]
        .split(",")
        .map((s) => s.trim().split(/\s+as\s+/i).pop().trim())
        .filter(Boolean);
      for (const n of names) symbols.add(n);
      if (namedExportMatch[2] && reexports.length < 15) {
        reexports.push(namedExportMatch[2]);
      }
      continue;
    }

    const starExportMatch = /^export\s+\*\s+(?:as\s+[A-Za-z0-9_$]+\s+)?from\s+['"]([^'"]+)['"]/.exec(line);
    if (starExportMatch && reexports.length < 15) {
      reexports.push(starExportMatch[1]);
    }
  }

  return {
    exported_symbols: [...symbols].slice(0, 60),
    signatures,
    reexports,
    total_lines: lines.length,
  };
}

export function diffDependencies(oldList, newList) {
  const norm = (arr) => {
    const map = new Map();
    if (!Array.isArray(arr)) return map;
    for (const item of arr) {
      const s = String(item || "").trim();
      if (!s) continue;
      const m = /^([A-Za-z0-9._-]+)\s*(.*)$/.exec(s);
      if (m) map.set(m[1].toLowerCase(), s);
    }
    return map;
  };
  const prev = norm(oldList);
  const curr = norm(newList);
  const added = [];
  const removed = [];
  const changed = [];

  for (const [k, v] of curr.entries()) {
    if (!prev.has(k)) added.push(v);
    else if (prev.get(k) !== v) changed.push({ package: k, from: prev.get(k), to: v });
  }
  for (const [k, v] of prev.entries()) {
    if (!curr.has(k)) removed.push(v);
  }
  return { added, removed, changed };
}

export async function runCheckPackageVersion(rawEco, rawName, fetchFn = fetch) {
  const eco = normalizeEcosystem(rawEco);
  if (!eco) throw new Error("INVALID_ECOSYSTEM:expected npm or pypi");
  const nameCheck = validatePackageName(eco, rawName);
  if (!nameCheck.ok) throw new Error(`INVALID_PACKAGE:${nameCheck.reason}`);
  const pkgName = nameCheck.name;

  if (eco === "npm") {
    const r = await fetchWithTimeout(
      `https://registry.npmjs.org/${encodeURIComponent(pkgName)}`,
      { headers: { Accept: "application/json" } },
      fetchFn
    );
    if (r.status === 404) throw new Error(`PACKAGE_NOT_FOUND:npm:${pkgName}`);
    if (!r.ok || !r.json) throw new Error(`UPSTREAM_NPM_ERROR:HTTP_${r.status}`);
    const meta = r.json;
    const distTags = meta["dist-tags"] || {};
    const latest = distTags.latest || null;
    const latestObj = latest && meta.versions ? meta.versions[latest] : null;
    const typesEntry = latestObj ? latestObj.types || latestObj.typings || null : null;
    return {
      ecosystem: "npm",
      package: pkgName,
      latest_version: latest,
      dist_tags: distTags,
      published_at: latest && meta.time ? meta.time[latest] || null : null,
      repository_url: normalizeRepoUrl(latestObj ? latestObj.repository : meta.repository),
      homepage: (latestObj && latestObj.homepage) || meta.homepage || null,
      types_entry: typesEntry,
      has_esm_exports: Boolean(latestObj && latestObj.exports),
    };
  }

  const r = await fetchWithTimeout(
    `https://pypi.org/pypi/${encodeURIComponent(pkgName)}/json`,
    { headers: { Accept: "application/json" } },
    fetchFn
  );
  if (r.status === 404) throw new Error(`PACKAGE_NOT_FOUND:pypi:${pkgName}`);
  if (!r.ok || !r.json) throw new Error(`UPSTREAM_PYPI_ERROR:HTTP_${r.status}`);
  const info = r.json.info || {};
  const releases = r.json.releases ? Object.keys(r.json.releases) : [];
  return {
    ecosystem: "PyPI",
    package: pkgName,
    latest_version: info.version || null,
    requires_python: info.requires_python || null,
    release_count: releases.length,
    recent_versions: releases.slice(-5),
    project_urls: info.project_urls || {},
    home_page: info.home_page || null,
  };
}

export async function runReleaseNotes(rawRepo, rawLimit, fetchFn = fetch) {
  const repoCheck = validateRepoSlug(rawRepo);
  if (!repoCheck.ok) throw new Error(`INVALID_REPO:${repoCheck.reason}`);
  let limit = 5;
  if (rawLimit !== null && rawLimit !== undefined && String(rawLimit).trim() !== "") {
    const n = Number.parseInt(String(rawLimit), 10);
    if (!Number.isFinite(n) || n < 1 || n > 10) {
      throw new Error("INVALID_LIMIT:limit must be between 1 and 10");
    }
    limit = n;
  }

  const r = await fetchWithTimeout(
    `https://api.github.com/repos/${repoCheck.owner}/${repoCheck.name}/releases?per_page=${limit}`,
    { headers: { Accept: "application/vnd.github+json" } },
    fetchFn
  );
  if (r.status === 404) throw new Error(`REPO_NOT_FOUND:${repoCheck.repo}`);
  if (!r.ok || !Array.isArray(r.json)) throw new Error(`UPSTREAM_GITHUB_ERROR:HTTP_${r.status}`);

  const releases = r.json.slice(0, limit).map((rel) => {
    const signals = extractReleaseSignals(rel.body || "");
    return {
      tag: rel.tag_name,
      name: rel.name || rel.tag_name,
      published_at: rel.published_at || null,
      prerelease: Boolean(rel.prerelease),
      html_url: rel.html_url || null,
      breaking_changes: signals.breaking_changes,
      highlights: signals.highlights,
    };
  });

  return {
    repo: repoCheck.repo,
    latest_tag: releases[0] ? releases[0].tag : null,
    release_count: releases.length,
    releases,
  };
}

export async function runNpmTypes(rawName, rawVersion, fetchFn = fetch) {
  const nameCheck = validatePackageName("npm", rawName);
  if (!nameCheck.ok) throw new Error(`INVALID_PACKAGE:${nameCheck.reason}`);
  const verCheck = validateVersionString(rawVersion);
  if (!verCheck.ok) throw new Error(`INVALID_VERSION:${verCheck.reason}`);

  const pkgName = nameCheck.name;
  const regResp = await fetchWithTimeout(
    `https://registry.npmjs.org/${encodeURIComponent(pkgName)}`,
    { headers: { Accept: "application/vnd.npm.install-v1+json, application/json;q=0.9" } },
    fetchFn
  );
  if (regResp.status === 404) throw new Error(`PACKAGE_NOT_FOUND:npm:${pkgName}`);
  if (!regResp.ok || !regResp.json) throw new Error(`UPSTREAM_NPM_ERROR:HTTP_${regResp.status}`);

  const meta = regResp.json;
  const distTags = meta["dist-tags"] || {};
  let resolvedVersion = verCheck.version || "latest";
  if (distTags[resolvedVersion]) resolvedVersion = distTags[resolvedVersion];

  const verObj = meta.versions ? meta.versions[resolvedVersion] : null;
  if (!verObj) throw new Error(`VERSION_NOT_FOUND:npm:${pkgName}@${resolvedVersion}`);

  let rawTypesPath = verObj.types || verObj.typings || null;
  if (!rawTypesPath && verObj.exports && typeof verObj.exports === "object") {
    const rootExp = verObj.exports["."] || verObj.exports;
    if (rootExp && typeof rootExp === "object" && typeof rootExp.types === "string") {
      rawTypesPath = rootExp.types;
    } else if (rootExp && typeof rootExp.import === "object" && typeof rootExp.import.types === "string") {
      rawTypesPath = rootExp.import.types;
    }
  }
  if (!rawTypesPath) rawTypesPath = "index.d.ts";
  const cleanTypesPath = String(rawTypesPath).replace(/^\.\//, "");

  const dtsUrl = `https://unpkg.com/${pkgName}@${encodeURIComponent(resolvedVersion)}/${cleanTypesPath}`;
  const dtsResp = await fetchWithTimeout(dtsUrl, { headers: { Accept: "text/plain" } }, fetchFn, { parseJson: false });

  if (!dtsResp.ok) {
    return {
      package: pkgName,
      version: resolvedVersion,
      types_path: cleanTypesPath,
      dts_available: false,
      dts_http_status: dtsResp.status,
      exported_symbols: [],
      signatures: [],
      exports_map: verObj.exports || null,
    };
  }

  const parsed = parseDtsExports(dtsResp.text);
  return {
    package: pkgName,
    version: resolvedVersion,
    types_path: cleanTypesPath,
    dts_available: true,
    source_url: dtsUrl,
    ...parsed,
  };
}

export async function runPypiDiff(rawName, rawFrom, rawTo, fetchFn = fetch) {
  const nameCheck = validatePackageName("pypi", rawName);
  if (!nameCheck.ok) throw new Error(`INVALID_PACKAGE:${nameCheck.reason}`);
  const fromCheck = validateVersionString(rawFrom);
  if (!fromCheck.ok) throw new Error(`INVALID_VERSION:${fromCheck.reason}`);
  const toCheck = validateVersionString(rawTo);
  if (!toCheck.ok) throw new Error(`INVALID_VERSION:${toCheck.reason}`);

  const pkgName = nameCheck.name;
  const baseResp = await fetchWithTimeout(
    `https://pypi.org/pypi/${encodeURIComponent(pkgName)}/json`,
    { headers: { Accept: "application/json" } },
    fetchFn
  );
  if (baseResp.status === 404) throw new Error(`PACKAGE_NOT_FOUND:pypi:${pkgName}`);
  if (!baseResp.ok || !baseResp.json) throw new Error(`UPSTREAM_PYPI_ERROR:HTTP_${baseResp.status}`);

  const baseInfo = baseResp.json.info || {};
  const releaseKeys = baseResp.json.releases ? Object.keys(baseResp.json.releases) : [];
  const toVer = toCheck.version || String(baseInfo.version || releaseKeys[releaseKeys.length - 1] || "");
  let fromVer = fromCheck.version;
  if (!fromVer) {
    const idx = releaseKeys.indexOf(toVer);
    fromVer = idx > 0 ? releaseKeys[idx - 1] : toVer;
  }

  const fetchVer = async (ver) => {
    if (ver === baseInfo.version) return baseResp.json;
    const r = await fetchWithTimeout(
      `https://pypi.org/pypi/${encodeURIComponent(pkgName)}/${encodeURIComponent(ver)}/json`,
      { headers: { Accept: "application/json" } },
      fetchFn
    );
    if (r.status === 404) throw new Error(`VERSION_NOT_FOUND:pypi:${pkgName}@${ver}`);
    if (!r.ok || !r.json) throw new Error(`UPSTREAM_PYPI_ERROR:HTTP_${r.status}`);
    return r.json;
  };

  const [fromData, toData] = await Promise.all([fetchVer(fromVer), fetchVer(toVer)]);
  const fromInfo = fromData.info || {};
  const toInfo = toData.info || {};
  const depDiff = diffDependencies(fromInfo.requires_dist || [], toInfo.requires_dist || []);
  const signals = extractReleaseSignals(toInfo.description || "");

  return {
    package: pkgName,
    from_version: fromVer,
    to_version: toVer,
    requires_python_from: fromInfo.requires_python || null,
    requires_python_to: toInfo.requires_python || null,
    requires_python_changed: (fromInfo.requires_python || null) !== (toInfo.requires_python || null),
    added_dependencies: depDiff.added,
    removed_dependencies: depDiff.removed,
    changed_dependencies: depDiff.changed,
    to_release_highlights: signals.highlights,
    breaking_notices: signals.breaking_changes,
  };
}

function buildBazaarExtension(meta) {
  const queryProps = {};
  for (const [k, doc] of Object.entries(meta.paramDocs || {})) {
    queryProps[k] = { type: doc.type || "string", description: doc.description || k };
  }
  return {
    bazaar: {
      info: {
        title: meta.title,
        description: meta.description,
        input: meta.input,
        output: { type: "json", example: meta.outputExample },
      },
      schema: {
        $schema: "https://json-schema.org/draft/2020-12/schema",
        type: "object",
        properties: {
          input: {
            type: "object",
            properties: {
              type: { type: "string", const: "http" },
              method: { type: "string", enum: ["GET"] },
              queryParams: {
                type: "object",
                properties: queryProps,
                required: meta.requiredParams || [],
                additionalProperties: false,
              },
            },
            required: ["type", "method", "queryParams"],
          },
          output: { type: "object", properties: { type: { type: "string", const: "json" } } },
        },
        required: ["input"],
      },
    },
  };
}

function buildPaymentRequiredPayload(resourceUrl, meta) {
  return {
    x402Version: 2,
    error: "Payment required via x402 v2 (Base Mainnet USDC)",
    resource: { url: resourceUrl, description: meta.description, mimeType: "application/json" },
    accepts: [
      {
        scheme: "exact",
        network: BASE_NETWORK,
        amount: meta.priceAtomic,
        asset: BASE_USDC,
        payTo: PAY_TO,
        maxTimeoutSeconds: 300,
        extra: { name: "USD Coin", version: "2", assetTransferMethod: "eip3009" },
      },
    ],
    extensions: buildBazaarExtension(meta),
  };
}

function paymentRequiredResponse(resourceUrl, meta) {
  const payload = buildPaymentRequiredPayload(resourceUrl, meta);
  return jsonResponse(payload, 402, {
    "PAYMENT-REQUIRED": encodeBase64Json(payload),
    "X-Payment-Required": "x402",
  });
}

function mcpPaymentRequiredResponse(id, resourceUrl, meta, params = {}) {
  const payload = buildPaymentRequiredPayload(resourceUrl, meta);
  const useMcpV2 = Boolean(params && params._meta && params._meta["x402/mcp-v2"] === true);
  return jsonResponse(
    {
      jsonrpc: "2.0",
      id,
      result: {
        isError: true,
        content: [{ type: "text", text: JSON.stringify(payload) }],
        structuredContent: payload,
      },
    },
    useMcpV2 ? 200 : 402,
    {
      "PAYMENT-REQUIRED": encodeBase64Json(payload),
      "X-Payment-Required": "x402",
    }
  );
}

async function settleWithSingleFacilitator(facUrl, body, fetchFn) {
  const headers = { "Content-Type": "application/json" };
  let vResp;
  try {
    vResp = await fetchFn(`${facUrl}/verify`, { method: "POST", headers, body: JSON.stringify(body) });
  } catch (err) {
    return { ok: false, stage: "verify_network", retryable: true, detail: String(err) };
  }
  if (!vResp.ok) {
    const txt = await vResp.text();
    const retryable = vResp.status === 429 || vResp.status >= 500 || txt.includes("free_tier_exhausted");
    return { ok: false, stage: "verify", retryable, detail: txt };
  }
  const vJson = await vResp.json();
  if (!vJson.isValid && !vJson.valid) {
    return { ok: false, stage: "verify_rejected", retryable: JSON.stringify(vJson).includes("free_tier_exhausted"), detail: vJson };
  }

  let sResp;
  try {
    sResp = await fetchFn(`${facUrl}/settle`, { method: "POST", headers, body: JSON.stringify(body) });
  } catch (err) {
    return { ok: false, stage: "settle_network", retryable: true, detail: String(err) };
  }
  if (!sResp.ok) {
    const txt = await sResp.text();
    const retryable = sResp.status === 429 || sResp.status >= 500 || txt.includes("free_tier_exhausted");
    return { ok: false, stage: "settle", retryable, detail: txt };
  }
  const sJson = await sResp.json();
  if (sJson.success === false) {
    return { ok: false, stage: "settle_rejected", retryable: JSON.stringify(sJson).includes("free_tier_exhausted"), detail: sJson };
  }
  return { ok: true, facilitator: facUrl, detail: sJson };
}

export async function verifyAndSettle(paymentInput, resourceUrl, meta, facilitatorUrl, fetchFn, fallbackUrl = FALLBACK_FACILITATOR) {
  let paymentPayload;
  if (typeof paymentInput === "object" && paymentInput !== null && !Array.isArray(paymentInput)) {
    paymentPayload = paymentInput;
  } else if (typeof paymentInput === "string") {
    try {
      paymentPayload = decodeBase64Json(paymentInput);
    } catch {
      try {
        paymentPayload = JSON.parse(paymentInput);
      } catch {
        return { ok: false, stage: "decode", detail: "Malformed base64 PAYMENT-SIGNATURE header" };
      }
    }
  } else {
    return { ok: false, stage: "decode", detail: "Unsupported x402 payment payload" };
  }

  const paymentRequirements = buildPaymentRequiredPayload(resourceUrl, meta).accepts[0];
  const serverExtensions = buildBazaarExtension(meta);
  const body = { x402Version: 2, paymentPayload, paymentRequirements, serverExtensions };

  const primary = await settleWithSingleFacilitator(facilitatorUrl, body, fetchFn);
  if (primary.ok || !primary.retryable || !fallbackUrl || fallbackUrl === facilitatorUrl) {
    return primary;
  }
  return settleWithSingleFacilitator(fallbackUrl, body, fetchFn);
}

function buildOpenApiSpec(origin) {
  const makePaidGetOp = (operationId, meta) => ({
    get: {
      operationId,
      summary: meta.title,
      description: meta.description,
      "x-payment-info": {
        protocols: ["x402"],
        price: { mode: "fixed", currency: "USD", amount: meta.priceUsd },
      },
      parameters: Object.entries(meta.paramDocs || {}).map(([name, doc]) => ({
        name,
        in: "query",
        required: (meta.requiredParams || []).includes(name),
        description: doc.description || name,
        schema: { type: doc.type || "string" },
        ...(meta.input && meta.input.queryParams && meta.input.queryParams[name] !== undefined
          ? { example: String(meta.input.queryParams[name]) }
          : {}),
      })),
      responses: {
        "200": {
          description: "Paid version-pinned SDK docs result (includes PAYMENT-RESPONSE header)",
          headers: {
            "PAYMENT-RESPONSE": { description: "Base64-encoded x402 v2 settlement receipt", schema: { type: "string" } },
          },
          content: { "application/json": { schema: { type: "object" }, example: meta.outputExample } },
        },
        "402": {
          description: "Payment Required (x402 v2 Base Mainnet USDC; includes PAYMENT-REQUIRED header)",
          headers: {
            "PAYMENT-REQUIRED": { description: "Base64-encoded x402 v2 payment requirements", schema: { type: "string" } },
          },
          content: { "application/json": { schema: { type: "object" } } },
        },
      },
    },
  });

  return {
    openapi: "3.1.0",
    info: { title: "x402 Live Docs", version: VERSION, description: SERVER_DESCRIPTION },
    servers: [{ url: origin }],
    paths: {
      "/health": {
        get: {
          operationId: "getHealth",
          summary: "Service health and x402 payment configuration",
          responses: { "200": { description: "Service health status", content: { "application/json": { schema: { type: "object" } } } } },
        },
      },
      "/v1/docs/latest-version": {
        get: {
          operationId: "checkPackageVersion",
          summary: "Free latest version & repository resolver for npm / PyPI",
          parameters: [
            { name: "ecosystem", in: "query", required: true, description: "npm or pypi", schema: { type: "string" } },
            { name: "name", in: "query", required: true, description: "Package name", schema: { type: "string" } },
          ],
          responses: { "200": { description: "Package version metadata", content: { "application/json": { schema: { type: "object" } } } } },
        },
      },
      "/v1/docs/release-notes": makePaidGetOp("getGithubReleaseDiff", BAZAAR_META.releaseNotes),
      "/v1/docs/npm-types": makePaidGetOp("getNpmTypescriptDefs", BAZAAR_META.npmTypes),
      "/v1/docs/pypi-diff": makePaidGetOp("getPypiVersionDiff", BAZAAR_META.pypiDiff),
    },
  };
}

function buildServerCard(origin) {
  return {
    $schema: "https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json",
    name: "io.github.importecuadorsa-maker/x402-live-docs",
    title: "x402 Live Docs",
    version: VERSION,
    description: SERVER_DESCRIPTION,
    websiteUrl: origin,
    remotes: [{ type: "streamable-http", url: `${origin}/mcp` }],
  };
}

function buildAgentCard(origin) {
  return {
    name: "x402 Live Docs",
    description: SERVER_DESCRIPTION,
    url: origin,
    version: VERSION,
    capabilities: { streaming: false, pushNotifications: false },
    defaultInputModes: ["application/json"],
    defaultOutputModes: ["application/json"],
    skills: [
      { id: "github-release-diff", name: "GitHub Release & Breaking-Change Extractor", description: BAZAAR_META.releaseNotes.description, tags: ["releases", "changelog", "sdk", "x402"] },
      { id: "npm-typescript-defs", name: "Version-Pinned npm .d.ts Signature Extractor", description: BAZAAR_META.npmTypes.description, tags: ["typescript", "npm", "dts", "x402"] },
      { id: "pypi-version-diff", name: "PyPI Dependency & Release Diff Extractor", description: BAZAAR_META.pypiDiff.description, tags: ["pypi", "python", "dependencies", "x402"] },
    ],
  };
}

function validatePaidRouteArgs(routeKey, args) {
  if (routeKey === "releaseNotes") {
    const rc = validateRepoSlug(args.repo);
    if (!rc.ok) return rc;
    if (args.limit !== null && args.limit !== undefined && String(args.limit).trim() !== "") {
      const n = Number.parseInt(String(args.limit), 10);
      if (!Number.isFinite(n) || n < 1 || n > 10) return { ok: false, reason: "limit must be between 1 and 10" };
    }
    return { ok: true };
  }
  if (routeKey === "npmTypes") {
    const nc = validatePackageName("npm", args.name);
    if (!nc.ok) return nc;
    return validateVersionString(args.version);
  }
  if (routeKey === "pypiDiff") {
    const nc = validatePackageName("pypi", args.name);
    if (!nc.ok) return nc;
    const fc = validateVersionString(args.from);
    if (!fc.ok) return fc;
    return validateVersionString(args.to);
  }
  return { ok: false, reason: "Unknown route" };
}

async function handleMcpPost(request, facilitatorUrl, fetchFn, fallbackUrl = FALLBACK_FACILITATOR) {
  let msg;
  try {
    msg = await request.json();
  } catch {
    return jsonResponse({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, 400);
  }
  const id = msg?.id ?? null;
  const method = msg?.method;

  if (method === "initialize") {
    return jsonResponse({
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2025-11-25",
        capabilities: { tools: {} },
        serverInfo: { name: "x402-live-docs", version: VERSION },
      },
    });
  }
  if (method === "notifications/initialized") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }
  if (method === "tools/list") {
    return jsonResponse({ jsonrpc: "2.0", id, result: { tools: MCP_TOOLS } });
  }
  if (method === "tools/call") {
    const params = msg.params || {};
    const toolName = params.name;
    const args = params.arguments || {};

    if (toolName === "check_package_version") {
      try {
        const data = await runCheckPackageVersion(args.ecosystem, args.name, fetchFn);
        return jsonResponse({
          jsonrpc: "2.0",
          id,
          result: { content: [{ type: "text", text: JSON.stringify(data, null, 2) }], structuredContent: data },
        });
      } catch (err) {
        return jsonResponse({ jsonrpc: "2.0", id, error: { code: -32602, message: String(err) } }, 400);
      }
    }

    const toolCfg = {
      get_github_release_diff: { key: "releaseNotes", meta: BAZAAR_META.releaseNotes, run: () => runReleaseNotes(args.repo, args.limit, fetchFn) },
      get_npm_typescript_defs: { key: "npmTypes", meta: BAZAAR_META.npmTypes, run: () => runNpmTypes(args.name, args.version, fetchFn) },
      get_pypi_version_diff: { key: "pypiDiff", meta: BAZAAR_META.pypiDiff, run: () => runPypiDiff(args.name, args.from, args.to, fetchFn) },
    }[toolName];

    if (!toolCfg) {
      return jsonResponse({ jsonrpc: "2.0", id, error: { code: -32601, message: `Unknown tool: ${toolName}` } }, 404);
    }

    const paymentInput =
      (params._meta && params._meta["x402/payment"]) ||
      request.headers.get("PAYMENT-SIGNATURE") ||
      request.headers.get("X-PAYMENT") ||
      (params._meta && params._meta.x402Payment) ||
      args._x402_payment;

    const resourceUrl = `${new URL(request.url).origin}/mcp#${toolName}`;
    if (!paymentInput) {
      return mcpPaymentRequiredResponse(id, resourceUrl, toolCfg.meta, params);
    }

    const argCheck = validatePaidRouteArgs(toolCfg.key, args);
    if (!argCheck.ok) {
      return jsonResponse({ jsonrpc: "2.0", id, error: { code: -32602, message: argCheck.reason } }, 400);
    }

    const settlement = await verifyAndSettle(paymentInput, resourceUrl, toolCfg.meta, facilitatorUrl, fetchFn, fallbackUrl);
    if (!settlement.ok) {
      return jsonResponse({ jsonrpc: "2.0", id, error: { code: 402, message: "Invalid or unsettled x402 payment", data: settlement.detail } }, 402);
    }

    try {
      const out = await toolCfg.run();
      const paymentResponseMeta = { success: true, network: BASE_NETWORK, settlement: settlement.detail };
      return jsonResponse(
        {
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: JSON.stringify(out, null, 2) }],
            structuredContent: out,
            _meta: { "x402/payment-response": paymentResponseMeta },
          },
        },
        200,
        { "PAYMENT-RESPONSE": encodeBase64Json(paymentResponseMeta) }
      );
    } catch (err) {
      const msgText = String(err);
      const status = msgText.includes("NOT_FOUND") ? 404 : 502;
      return jsonResponse({ jsonrpc: "2.0", id, error: { code: -32000, message: msgText } }, status);
    }
  }
  return jsonResponse({ jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${method}` } }, 404);
}

export async function handleRequest(request, env = {}, fetchFn = fetch) {
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  const url = new URL(request.url);
  const facilitatorUrl = (env && env.X402_FACILITATOR_URL) || DEFAULT_FACILITATOR;
  const fallbackUrl = (env && env.X402_FALLBACK_FACILITATOR) || FALLBACK_FACILITATOR;

  if (url.pathname === "/health") {
    return jsonResponse({
      status: "ok",
      service: "x402-live-docs",
      version: VERSION,
      x402Version: 2,
      mcpEndpoint: `${url.origin}/mcp`,
      network: BASE_NETWORK,
      payTo: PAY_TO,
    });
  }

  if (url.pathname === "/llms.txt") {
    const llms = [
      "# x402 Live Docs",
      "",
      "> Paid Remote MCP Server & Version-Pinned SDK Docs / Release-Diff Extractor (`eip155:8453`, Base Mainnet USDC).",
      "",
      `- Remote MCP (Streamable HTTP): ${url.origin}/mcp`,
      `- Free Package Version Check: ${url.origin}/v1/docs/latest-version?ecosystem=npm&name=@modelcontextprotocol/sdk`,
      `- Paid GitHub Release Diff ($0.005 USDC): ${url.origin}/v1/docs/release-notes?repo=modelcontextprotocol/typescript-sdk`,
      `- Paid npm TypeScript .d.ts Extractor ($0.010 USDC): ${url.origin}/v1/docs/npm-types?name=@modelcontextprotocol/sdk`,
      `- Paid PyPI Version & Dependency Diff ($0.010 USDC): ${url.origin}/v1/docs/pypi-diff?name=pydantic`,
      `- Discovery Manifest: ${url.origin}/.well-known/x402.json`,
      `- x402 Resource Index: ${url.origin}/.well-known/x402`,
      `- OpenAPI 3.1 Spec: ${url.origin}/openapi.json`,
      `- MCP Server Card: ${url.origin}/.well-known/mcp/server-card.json`,
      `- A2A Agent Card: ${url.origin}/.well-known/agent-card.json`,
    ].join("\n");
    return new Response(llms, { status: 200, headers: { "Content-Type": "text/plain; charset=utf-8", ...CORS_HEADERS } });
  }

  if (url.pathname === "/.well-known/x402" && request.method === "GET") {
    return jsonResponse({
      version: 1,
      resources: [
        `${url.origin}/v1/docs/release-notes`,
        `${url.origin}/v1/docs/npm-types`,
        `${url.origin}/v1/docs/pypi-diff`,
      ],
      instructions: `x402 v2 Base Mainnet (${BASE_NETWORK}) USDC version-pinned SDK docs, TypeScript .d.ts & release-diff extractor. Send GET requests to any resource above to receive HTTP 402 with PAYMENT-REQUIRED, inspect ${url.origin}/openapi.json, or connect via Streamable HTTP MCP at ${url.origin}/mcp.`,
    });
  }

  if (url.pathname === "/openapi.json" && request.method === "GET") {
    return jsonResponse(buildOpenApiSpec(url.origin));
  }

  if ((url.pathname === "/.well-known/mcp/server-card.json" || url.pathname === "/mcp/server-card") && request.method === "GET") {
    return jsonResponse(buildServerCard(url.origin));
  }

  if (url.pathname === "/.well-known/agent-card.json" && request.method === "GET") {
    return jsonResponse(buildAgentCard(url.origin));
  }

  if (url.pathname === "/.well-known/mcp.json") {
    return jsonResponse({
      name: "x402-live-docs",
      version: VERSION,
      transport: "streamable-http",
      url: `${url.origin}/mcp`,
      payment: { protocol: "x402", version: 2, network: BASE_NETWORK, asset: BASE_USDC, payTo: PAY_TO },
      tools: MCP_TOOLS,
    });
  }

  if (url.pathname === "/" || url.pathname === "/.well-known/x402.json" || url.pathname === "/.well-known/agent.json") {
    return jsonResponse({
      name: "x402-live-docs",
      version: VERSION,
      x402Version: 2,
      description: SERVER_DESCRIPTION,
      network: BASE_NETWORK,
      asset: BASE_USDC,
      payTo: PAY_TO,
      mcp_url: `${url.origin}/mcp`,
      bazaarDiscoverable: true,
      endpoints: [
        { method: "GET", path: "/v1/docs/latest-version", query: { ecosystem: "npm", name: "@modelcontextprotocol/sdk" }, price_usdc: "0", description: "Free latest version & repository resolver." },
        { method: "GET", path: "/v1/docs/release-notes", query: { repo: "modelcontextprotocol/typescript-sdk" }, price_usdc: BAZAAR_META.releaseNotes.priceUsd, description: BAZAAR_META.releaseNotes.description },
        { method: "GET", path: "/v1/docs/npm-types", query: { name: "@modelcontextprotocol/sdk" }, price_usdc: BAZAAR_META.npmTypes.priceUsd, description: BAZAAR_META.npmTypes.description },
        { method: "GET", path: "/v1/docs/pypi-diff", query: { name: "pydantic" }, price_usdc: BAZAAR_META.pypiDiff.priceUsd, description: BAZAAR_META.pypiDiff.description },
        { method: "POST", path: "/mcp", description: "Streamable HTTP MCP server (free tools/list + x402-gated paid tools/call)." },
      ],
    });
  }

  if (url.pathname === "/mcp") {
    if (request.method === "POST") {
      return handleMcpPost(request, facilitatorUrl, fetchFn, fallbackUrl);
    }
    return jsonResponse({ error: "Method Not Allowed", allowed: ["POST", "OPTIONS"] }, 405, { Allow: "POST, OPTIONS" });
  }

  if (url.pathname === "/v1/docs/latest-version" && request.method === "GET") {
    try {
      const out = await runCheckPackageVersion(url.searchParams.get("ecosystem"), url.searchParams.get("name"), fetchFn);
      return jsonResponse(out);
    } catch (err) {
      const msgText = String(err);
      const status = msgText.includes("NOT_FOUND") ? 404 : msgText.includes("INVALID_") ? 400 : 502;
      return jsonResponse({ error: msgText }, status);
    }
  }

  const paidRoutes = {
    "/v1/docs/release-notes": {
      key: "releaseNotes",
      meta: BAZAAR_META.releaseNotes,
      extractArgs: () => ({ repo: url.searchParams.get("repo"), limit: url.searchParams.get("limit") }),
      hasAnyParam: () => Boolean(url.searchParams.get("repo") || url.searchParams.get("limit")),
      execute: (a) => runReleaseNotes(a.repo, a.limit, fetchFn),
    },
    "/v1/docs/npm-types": {
      key: "npmTypes",
      meta: BAZAAR_META.npmTypes,
      extractArgs: () => ({ name: url.searchParams.get("name"), version: url.searchParams.get("version") }),
      hasAnyParam: () => Boolean(url.searchParams.get("name") || url.searchParams.get("version")),
      execute: (a) => runNpmTypes(a.name, a.version, fetchFn),
    },
    "/v1/docs/pypi-diff": {
      key: "pypiDiff",
      meta: BAZAAR_META.pypiDiff,
      extractArgs: () => ({ name: url.searchParams.get("name"), from: url.searchParams.get("from"), to: url.searchParams.get("to") }),
      hasAnyParam: () => Boolean(url.searchParams.get("name") || url.searchParams.get("from") || url.searchParams.get("to")),
      execute: (a) => runPypiDiff(a.name, a.from, a.to, fetchFn),
    },
  };

  const route = paidRoutes[url.pathname];
  if (route && request.method === "GET") {
    const args = route.extractArgs();
    const canonicalResourceUrl = `${url.origin}${url.pathname}`;
    const paymentHeader = request.headers.get("PAYMENT-SIGNATURE") || request.headers.get("X-PAYMENT");

    if (!paymentHeader) {
      if (route.hasAnyParam()) {
        const argCheck = validatePaidRouteArgs(route.key, args);
        if (!argCheck.ok) return jsonResponse({ error: argCheck.reason }, 400);
      }
      return paymentRequiredResponse(canonicalResourceUrl, route.meta);
    }

    const argCheck = validatePaidRouteArgs(route.key, args);
    if (!argCheck.ok) return jsonResponse({ error: argCheck.reason }, 400);

    const settlement = await verifyAndSettle(paymentHeader, canonicalResourceUrl, route.meta, facilitatorUrl, fetchFn, fallbackUrl);
    if (!settlement.ok) {
      return jsonResponse({ error: "Invalid or unsettled x402 payment", detail: settlement.detail }, 402);
    }

    try {
      const result = await route.execute(args);
      return jsonResponse({ paid: true, result }, 200, {
        "PAYMENT-RESPONSE": encodeBase64Json({ success: true, network: BASE_NETWORK, settlement: settlement.detail }),
      });
    } catch (err) {
      const msgText = String(err);
      const status = msgText.includes("NOT_FOUND") ? 404 : 502;
      return jsonResponse({ error: `Upstream docs fetch failed: ${msgText}` }, status);
    }
  }

  return jsonResponse({ error: "Not Found" }, 404);
}

export default {
  async fetch(request, env) {
    return handleRequest(request, env);
  },
};
