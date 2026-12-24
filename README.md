# x402 Live Docs

**Paid Remote MCP Server & Version-Pinned SDK Docs, TypeScript `.d.ts` & Release-Diff Extractor on Base Mainnet (`eip155:8453`, native USDC)**

Target Production Endpoint: `https://x402-live-docs.xiaolin-tools.workers.dev`  
Remote MCP Endpoint (Streamable HTTP): `https://x402-live-docs.xiaolin-tools.workers.dev/mcp`

## Why AI Agents Use This
Coding agents routinely hallucinate deprecated methods or wrong TypeScript signatures on fast-moving SDKs (`@x402/core`, `@modelcontextprotocol/sdk`, `pydantic`, `fastapi`). `x402 Live Docs` fetches exact version-pinned registry metadata, `.d.ts` declarations, GitHub release breaking changes, and PyPI dependency diffs:

| Tool / Endpoint | Price (Base USDC) | Purpose |
| :--- | :--- | :--- |
| `check_package_version` / `GET /v1/docs/latest-version?ecosystem=npm&name=...` | **FREE** | Resolves latest version, dist-tags, repo URL & TypeScript `.d.ts` entry |
| `get_github_release_diff` / `GET /v1/docs/release-notes?repo=...` | **$0.005** | Extracts recent GitHub Releases, breaking changes & highlights |
| `get_npm_typescript_defs` / `GET /v1/docs/npm-types?name=...` | **$0.010** | Extracts exported TypeScript `.d.ts` symbols & signatures from `unpkg.com` |
| `get_pypi_version_diff` / `GET /v1/docs/pypi-diff?name=...` | **$0.010** | Diffs `requires_python`, `requires_dist` dependencies & release highlights across PyPI versions |

## MCP Client Config
```json
{
  "mcpServers": {
    "x402-live-docs": {
      "type": "streamable-http",
      "url": "https://x402-live-docs.xiaolin-tools.workers.dev/mcp"
    }
  }
}
```

## Run Tests
```bash
node test_live_docs.mjs
```
