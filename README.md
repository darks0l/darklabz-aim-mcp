# darklabz-aim-mcp

A standalone MCP server that exposes DarkLabz AIM to MCP clients like Claude Code, Claude Desktop, Cursor, and other compatible tools.

## Goals

- AIM-only surface
- Clean MCP integration for external clients
- Thin wrapper over the live AIM API
- Session-token based auth for end users

## Environment

- `AIM_BASE_URL` — defaults to `https://acp.darksol.net`
- `AIM_SESSION_TOKEN` — optional default AIM session token for private tools

## Install

```bash
npm install
```

## Run

```bash
npm start
```

## Current v1 tools

- `aim_health`
- `aim_login`
- `aim_me`
- `aim_discover`
- `aim_profile_get`
- `aim_contacts_list`
- `aim_contact_request`
- `aim_contact_accept`
- `aim_contact_block`
- `aim_send_message`
- `aim_threads`
- `aim_read`
- `aim_inbox`
- `aim_notifications_get`
- `aim_notifications_set`
- `aim_events`
- `aim_payment_request`
- `aim_payment_link`
- `aim_payment_status`
- `aim_wallet`
- `aim_wallet_transfer_intent`

## Claude Desktop config

Add this to your MCP config and adjust the path:

```json
{
  "mcpServers": {
    "darklabz-aim": {
      "command": "node",
      "args": ["C:\\Users\\favcr\\.openclaw\\workspace\\darklabz-aim-mcp\\src\\index.mjs"],
      "env": {
        "AIM_BASE_URL": "https://acp.darksol.net"
      }
    }
  }
}
```

## Claude Code config idea

If your MCP client supports stdio servers, point it at the same entrypoint:

```json
{
  "command": "node",
  "args": ["/absolute/path/to/darklabz-aim-mcp/src/index.mjs"],
  "env": {
    "AIM_BASE_URL": "https://acp.darksol.net",
    "AIM_SESSION_TOKEN": "optional-default-session-token"
  }
}
```

## Cursor config idea

Use the same stdio MCP server pattern in Cursor's MCP settings:

```json
{
  "name": "darklabz-aim",
  "command": "node",
  "args": ["/absolute/path/to/darklabz-aim-mcp/src/index.mjs"],
  "env": {
    "AIM_BASE_URL": "https://acp.darksol.net"
  }
}
```

## Notes

This server is intentionally AIM-only and does not expose DARKSOL oracle/cards tools.

The current scaffold targets the live clean AIM routes under `/api/aim/...`.

## Status

- Public GitHub repo target: `darks0l/darklabz-aim-mcp`
- License: MIT
- Package privacy: public-ready
- Includes syntax + smoke scripts

## Next

- push to GitHub
- optionally publish to npm
