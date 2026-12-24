import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  BASE_NETWORK,
  BASE_USDC,
  PAY_TO,
  VERSION,
  diffDependencies,
  extractReleaseSignals,
  handleRequest,
  parseDtsExports,
  validateRepoSlug,
} from "./worker.js";

function b64Json(obj) {
  return btoa(JSON.stringify(obj));
}

async function runTests() {
  // 1. Health & /llms.txt
  const rHealth = await handleRequest(new Request("https://docs.example/health"));
  assert.equal(rHealth.status, 200);
  const hJson = await rHealth.json();
  assert.equal(hJson.service, "x402-live-docs");
  assert.equal(hJson.network, BASE_NETWORK);
  assert.equal(hJson.payTo, PAY_TO);

  const rLlms = await handleRequest(new Request("https://docs.example/llms.txt"));
  assert.equal(rLlms.status, 200);

  // 2. Repo slug validation, release signals, .d.ts parser & PyPI dependency diff
  assert.equal(validateRepoSlug("https://github.com/x402-foundation/x402.git").repo, "x402-foundation/x402");
  assert.equal(validateRepoSlug("../bad/repo").ok, false);

  const signals = extractReleaseSignals("## Breaking Changes\n- Removed legacy v1 paywall\n## Features\n- Added MCP v2\n");
  assert.ok(signals.breaking_changes.some((s) => s.includes("Removed legacy v1 paywall")));
  assert.ok(signals.highlights.some((s) => s.includes("Added MCP v2")));

  const parsedDts = parseDtsExports(`
    export declare class McpServer { constructor(info: any); }
    export declare function registerTool(name: string): void;
    export type ServerConfig = { port: number };
    export { Client, Transport } from "./client.js";
  `);
  assert.ok(parsedDts.exported_symbols.includes("McpServer"));
  assert.ok(parsedDts.exported_symbols.includes("registerTool"));
  assert.ok(parsedDts.exported_symbols.includes("ServerConfig"));
  assert.ok(parsedDts.exported_symbols.includes("Client"));

  const diff = diffDependencies(["pydantic-core==2.23.0", "old-dep>=1.0"], ["pydantic-core==2.27.2", "typing-extensions>=4.12"]);
  assert.deepEqual(diff.added, ["typing-extensions>=4.12"]);
  assert.deepEqual(diff.removed, ["old-dep>=1.0"]);
  assert.equal(diff.changed.length, 1);

  // 3. Bare URL 402 discovery + pre-settlement 400 validation
  for (const path of ["/v1/docs/release-notes", "/v1/docs/npm-types", "/v1/docs/pypi-diff"]) {
    const rBare402 = await handleRequest(new Request(`https://docs.example${path}`));
    assert.equal(rBare402.status, 402);
    assert.ok(rBare402.headers.get("PAYMENT-REQUIRED"));
  }
  const rPaidMissing = await handleRequest(
    new Request("https://docs.example/v1/docs/npm-types", { headers: { "PAYMENT-SIGNATURE": b64Json({ sig: "mock" }) } })
  );
  assert.equal(rPaidMissing.status, 400);

  const rBadRepo = await handleRequest(new Request("https://docs.example/v1/docs/release-notes?repo=bad"));
  assert.equal(rBadRepo.status, 400);

  // 4. Unpaid REST returns 402 + canonical resource URL + Bazaar Draft 2020-12 schema
  const r402 = await handleRequest(new Request("https://docs.example/v1/docs/npm-types?name=@modelcontextprotocol/sdk"));
  assert.equal(r402.status, 402);
  const body402 = await r402.json();
  assert.equal(body402.x402Version, 2);
  assert.equal(body402.resource.url, "https://docs.example/v1/docs/npm-types");
  assert.equal(body402.accepts[0].amount, "10000");
  assert.equal(body402.accepts[0].payTo, PAY_TO);
  assert.equal(body402.accepts[0].asset, BASE_USDC);
  assert.ok(body402.extensions.bazaar.info.description.includes("Use this when"));

  // 5. Full MCP & REST integration with mockFetch
  let seenSettleBody = null;
  const mockFetch = async (url, init) => {
    const u = String(url);
    if (u.endsWith("/verify")) return new Response(JSON.stringify({ isValid: true }), { status: 200 });
    if (u.endsWith("/settle")) {
      seenSettleBody = JSON.parse(init.body);
      return new Response(JSON.stringify({ success: true, transaction: "0xmocktx" }), { status: 200 });
    }
    if (u === "https://registry.npmjs.org/%40modelcontextprotocol%2Fsdk") {
      return new Response(
        JSON.stringify({
          "dist-tags": { latest: "1.12.0" },
          time: { "1.12.0": "2026-12-20T00:00:00Z" },
          versions: {
            "1.12.0": {
              types: "./dist/esm/server/mcp.d.ts",
              repository: { url: "git+https://github.com/modelcontextprotocol/typescript-sdk.git" },
            },
          },
        }),
        { status: 200 }
      );
    }
    if (u === "https://unpkg.com/@modelcontextprotocol/sdk@1.12.0/dist/esm/server/mcp.d.ts") {
      return new Response("export declare class McpServer {}\nexport declare function createTool(): void;\n", { status: 200 });
    }
    if (u === "https://api.github.com/repos/modelcontextprotocol/typescript-sdk/releases?per_page=2") {
      return new Response(
        JSON.stringify([
          {
            tag_name: "1.12.0",
            name: "v1.12.0",
            published_at: "2026-12-20T00:00:00Z",
            body: "## Breaking Changes\n- Renamed old handler\n- Added Streamable HTTP\n",
          },
        ]),
        { status: 200 }
      );
    }
    if (u === "https://pypi.org/pypi/pydantic/json") {
      return new Response(
        JSON.stringify({
          info: {
            version: "2.10.4",
            requires_python: ">=3.8",
            requires_dist: ["pydantic-core==2.27.2", "typing-extensions>=4.12.2"],
            description: "- Added strict URL validation\n",
          },
          releases: { "2.9.2": [], "2.10.4": [] },
        }),
        { status: 200 }
      );
    }
    if (u === "https://pypi.org/pypi/pydantic/2.9.2/json") {
      return new Response(
        JSON.stringify({
          info: {
            version: "2.9.2",
            requires_python: ">=3.8",
            requires_dist: ["pydantic-core==2.23.4"],
          },
        }),
        { status: 200 }
      );
    }
    throw new Error(`Unexpected fetch: ${u}`);
  };

  // Free latest-version REST
  const rFree = await handleRequest(
    new Request("https://docs.example/v1/docs/latest-version?ecosystem=npm&name=@modelcontextprotocol/sdk"),
    {},
    mockFetch
  );
  assert.equal(rFree.status, 200);
  const freeJson = await rFree.json();
  assert.equal(freeJson.latest_version, "1.12.0");
  assert.equal(freeJson.types_entry, "./dist/esm/server/mcp.d.ts");

  // Paid npm-types REST
  const rNpmTypes = await handleRequest(
    new Request("https://docs.example/v1/docs/npm-types?name=@modelcontextprotocol/sdk", {
      headers: { "PAYMENT-SIGNATURE": b64Json({ sig: "mock" }) },
    }),
    {},
    mockFetch
  );
  assert.equal(rNpmTypes.status, 200);
  assert.ok(seenSettleBody && seenSettleBody.serverExtensions && seenSettleBody.serverExtensions.bazaar);
  const npmTypesJson = await rNpmTypes.json();
  assert.equal(npmTypesJson.result.dts_available, true);
  assert.ok(npmTypesJson.result.exported_symbols.includes("McpServer"));

  // Paid release-notes via @x402/mcp v2
  const rMcpV2Unpaid = await handleRequest(
    new Request("https://docs.example/mcp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name: "get_github_release_diff", arguments: { repo: "modelcontextprotocol/typescript-sdk", limit: "2" }, _meta: { "x402/mcp-v2": true } },
      }),
    })
  );
  assert.equal(rMcpV2Unpaid.status, 200);
  assert.equal((await rMcpV2Unpaid.json()).result.isError, true);

  const rMcpPaid = await handleRequest(
    new Request("https://docs.example/mcp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 2,
        method: "tools/call",
        params: {
          name: "get_github_release_diff",
          arguments: { repo: "modelcontextprotocol/typescript-sdk", limit: "2" },
          _meta: { "x402/payment": { sig: "mock" } },
        },
      }),
    }),
    {},
    mockFetch
  );
  assert.equal(rMcpPaid.status, 200);
  const mcpPaidJson = await rMcpPaid.json();
  assert.ok(mcpPaidJson.result._meta["x402/payment-response"].success);
  assert.equal(mcpPaidJson.result.structuredContent.latest_tag, "1.12.0");

  // Paid PyPI diff REST
  const rPypi = await handleRequest(
    new Request("https://docs.example/v1/docs/pypi-diff?name=pydantic", {
      headers: { "PAYMENT-SIGNATURE": b64Json({ sig: "mock" }) },
    }),
    {},
    mockFetch
  );
  assert.equal(rPypi.status, 200);
  const pypiJson = await rPypi.json();
  assert.equal(pypiJson.result.from_version, "2.9.2");
  assert.equal(pypiJson.result.to_version, "2.10.4");
  assert.deepEqual(pypiJson.result.added_dependencies, ["typing-extensions>=4.12.2"]);

  // 6. Discovery manifests (OpenAPI, .well-known/x402, SEP-2127 server-card, A2A agent-card, GET /mcp -> 405)
  const rOpenapi = await handleRequest(new Request("https://docs.example/openapi.json"));
  assert.equal(rOpenapi.status, 200);
  assert.equal((await rOpenapi.json()).paths["/v1/docs/npm-types"].get["x-payment-info"].price.amount, "0.010");

  const rWk402 = await handleRequest(new Request("https://docs.example/.well-known/x402"));
  assert.equal(rWk402.status, 200);
  assert.equal((await rWk402.json()).resources.length, 3);

  const rCard = await handleRequest(new Request("https://docs.example/.well-known/mcp/server-card.json"));
  assert.equal(rCard.status, 200);
  const card = await rCard.json();
  assert.equal(card.name, "io.github.importecuadorsa-maker/x402-live-docs");
  assert.equal(card.tools, undefined);

  const rA2a = await handleRequest(new Request("https://docs.example/.well-known/agent-card.json"));
  assert.equal(rA2a.status, 200);
  assert.equal((await rA2a.json()).skills.length, 3);

  const rMcpGet = await handleRequest(new Request("https://docs.example/mcp", { method: "GET" }));
  assert.equal(rMcpGet.status, 405);

  const srvJson = JSON.parse(readFileSync(new URL("./server.json", import.meta.url), "utf8"));
  assert.ok(srvJson.description.length <= 100);
  assert.equal(srvJson.version, VERSION);

  // 7. Regression: large (>300KB) upstream npm/PyPI JSON responses must NOT be truncated before JSON.parse
  const hugePadding = "x".repeat(320_000);
  const largeJsonFetch = async (url) => {
    const u = String(url);
    if (u.includes("registry.npmjs.org/zod")) {
      return new Response(
        JSON.stringify({
          "dist-tags": { latest: "3.24.2" },
          time: { "3.24.2": "2026-12-01T00:00:00Z" },
          readme: hugePadding,
          versions: { "3.24.2": { types: "index.d.ts" } },
        }),
        { status: 200 }
      );
    }
    throw new Error(`Unexpected url: ${u}`);
  };
  const rLargeNpm = await handleRequest(
    new Request("https://docs.example/v1/docs/latest-version?ecosystem=npm&name=zod"),
    {},
    largeJsonFetch
  );
  assert.equal(rLargeNpm.status, 200);
  assert.equal((await rLargeNpm.json()).latest_version, "3.24.2");

  console.log("ALL 7 x402-live-docs TESTS PASSED");
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
