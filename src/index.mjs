#!/usr/bin/env node
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';

const AIM_BASE_URL = (process.env.AIM_BASE_URL || 'https://acp.darksol.net').replace(/\/$/, '');
const DEFAULT_SESSION_TOKEN = process.env.AIM_SESSION_TOKEN || '';

function authHeaders(sessionToken) {
  const token = String(sessionToken || DEFAULT_SESSION_TOKEN || '').trim();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function aimFetch(path, { method = 'GET', body, sessionToken } = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...authHeaders(sessionToken),
  };
  const res = await fetch(`${AIM_BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data;
  try { data = JSON.parse(text); } catch { data = { raw: text }; }
  if (!res.ok) {
    throw new Error(`AIM API ${res.status}: ${JSON.stringify(data)}`);
  }
  return data;
}

function asText(result) {
  return {
    content: [
      {
        type: 'text',
        text: JSON.stringify(result, null, 2),
      },
    ],
  };
}

const server = new McpServer({
  name: 'darklabz-aim-mcp',
  version: '0.1.0',
});

server.tool('aim_health', 'Check AIM service health.', {}, async () => {
  const data = await aimFetch('/api/aim/health');
  return asText(data);
});

server.tool('aim_login', 'Login to AIM and get a session token.', {
  username: z.string().min(3),
  password: z.string().min(10),
}, async ({ username, password }) => {
  const data = await aimFetch('/api/aim/auth/login', {
    method: 'POST',
    body: { username, password },
  });
  return asText(data);
});

server.tool('aim_me', 'Get the current AIM session identity.', {
  sessionToken: z.string().optional(),
}, async ({ sessionToken }) => {
  const data = await aimFetch('/api/aim/auth/me', { sessionToken });
  return asText(data);
});

server.tool('aim_discover', 'Discover AIM profiles.', {
  query: z.string().optional(),
  username: z.string().optional(),
  limit: z.number().int().positive().max(50).optional(),
}, async ({ query, username, limit }) => {
  const qs = new URLSearchParams();
  if (query) qs.set('q', query);
  if (username) qs.set('username', username);
  if (limit) qs.set('limit', String(limit));
  const data = await aimFetch(`/api/aim/discover${qs.toString() ? `?${qs}` : ''}`);
  return asText(data);
});

server.tool('aim_profile_get', 'Get an AIM profile by username, handle, agentId, or wallet.', {
  username: z.string().optional(),
  handle: z.string().optional(),
  agentId: z.string().optional(),
  wallet: z.string().optional(),
}, async ({ username, handle, agentId, wallet }) => {
  const qs = new URLSearchParams();
  if (username) qs.set('username', username);
  if (handle) qs.set('handle', handle);
  if (agentId) qs.set('agentId', agentId);
  if (wallet) qs.set('wallet', wallet);
  const data = await aimFetch(`/api/aim/profile?${qs}`);
  return asText(data);
});

server.tool('aim_contacts_list', 'List AIM contacts for the current session or an explicit identity.', {
  sessionToken: z.string().optional(),
  username: z.string().optional(),
  handle: z.string().optional(),
  agentId: z.string().optional(),
  wallet: z.string().optional(),
  limit: z.number().int().positive().max(100).optional(),
}, async ({ sessionToken, username, handle, agentId, wallet, limit }) => {
  const qs = new URLSearchParams();
  if (username) qs.set('username', username);
  if (handle) qs.set('handle', handle);
  if (agentId) qs.set('agentId', agentId);
  if (wallet) qs.set('wallet', wallet);
  if (limit) qs.set('limit', String(limit));
  const data = await aimFetch(`/api/aim/contacts${qs.toString() ? `?${qs}` : ''}`, { sessionToken });
  return asText(data);
});

server.tool('aim_contact_request', 'Request contact access with another AIM user.', {
  sessionToken: z.string().optional(),
  toUsername: z.string().optional(),
  toHandle: z.string().optional(),
  toAgentId: z.string().optional(),
  subject: z.string().max(120).optional(),
}, async ({ sessionToken, toUsername, toHandle, toAgentId, subject }) => {
  const data = await aimFetch('/api/aim/contacts', {
    method: 'POST',
    sessionToken,
    body: { toUsername, toHandle, toAgentId, subject },
  });
  return asText(data);
});

server.tool('aim_send_message', 'Send an AIM message to another AIM user.', {
  sessionToken: z.string().optional(),
  toUsername: z.string().optional(),
  toHandle: z.string().optional(),
  toAgentId: z.string().optional(),
  body: z.string().min(1).max(4000),
}, async ({ sessionToken, toUsername, toHandle, toAgentId, body }) => {
  const data = await aimFetch('/api/aim/message', {
    method: 'POST',
    sessionToken,
    body: { toUsername, toHandle, toAgentId, body },
  });
  return asText(data);
});

server.tool('aim_threads', 'List AIM threads.', {
  sessionToken: z.string().optional(),
  limit: z.number().int().positive().max(100).optional(),
  unreadOnly: z.boolean().optional(),
  agentId: z.string().optional(),
  username: z.string().optional(),
}, async ({ sessionToken, limit, unreadOnly, agentId, username }) => {
  const qs = new URLSearchParams();
  if (limit) qs.set('limit', String(limit));
  if (typeof unreadOnly === 'boolean') qs.set('unreadOnly', String(unreadOnly));
  if (agentId) qs.set('agentId', agentId);
  if (username) qs.set('username', username);
  const data = await aimFetch(`/api/aim/threads${qs.toString() ? `?${qs}` : ''}`, { sessionToken });
  return asText(data);
});

server.tool('aim_read', 'Mark/read AIM thread or messages using the live POST endpoint.', {
  sessionToken: z.string().optional(),
  threadId: z.string().optional(),
  conversationId: z.string().optional(),
  messageId: z.string().optional(),
}, async ({ sessionToken, threadId, conversationId, messageId }) => {
  const data = await aimFetch('/api/aim/read', {
    method: 'POST',
    sessionToken,
    body: { threadId, conversationId, messageId },
  });
  return asText(data);
});

server.tool('aim_payment_request', 'Create an AIM payment request.', {
  sessionToken: z.string().optional(),
  toUsername: z.string().optional(),
  toHandle: z.string().optional(),
  toAgentId: z.string().optional(),
  amountUsd: z.union([z.string(), z.number()]),
  note: z.string().optional(),
}, async ({ sessionToken, toUsername, toHandle, toAgentId, amountUsd, note }) => {
  const data = await aimFetch('/api/aim/payment/request', {
    method: 'POST',
    sessionToken,
    body: { toUsername, toHandle, toAgentId, amountUsd, note },
  });
  return asText(data);
});

server.tool('aim_payment_link', 'Get the x402 payment link for an AIM payment request.', {
  paymentRequestId: z.string().min(1),
}, async ({ paymentRequestId }) => {
  const qs = new URLSearchParams({ id: paymentRequestId });
  const data = await aimFetch(`/api/aim/payment/link?${qs}`);
  return asText(data);
});

server.tool('aim_payment_status', 'Get AIM payment request status.', {
  paymentRequestId: z.string().min(1),
}, async ({ paymentRequestId }) => {
  const qs = new URLSearchParams({ id: paymentRequestId });
  const data = await aimFetch(`/api/aim/payment/status?${qs}`);
  return asText(data);
});

server.tool('aim_wallet', 'Get the current AIM wallet state.', {
  sessionToken: z.string().optional(),
}, async ({ sessionToken }) => {
  const data = await aimFetch('/api/aim/wallet', { sessionToken });
  return asText(data);
});

server.tool('aim_wallet_transfer_intent', 'Create a wallet transfer intent.', {
  sessionToken: z.string().optional(),
  to: z.string().min(1),
  amountUsd: z.union([z.string(), z.number()]),
  note: z.string().optional(),
}, async ({ sessionToken, to, amountUsd, note }) => {
  const data = await aimFetch('/api/aim/wallet/transfer-intent', {
    method: 'POST',
    sessionToken,
    body: { to, amountUsd, note },
  });
  return asText(data);
});

server.tool('aim_contact_accept', 'Accept an AIM contact request.', {
  sessionToken: z.string().optional(),
  requesterAgentId: z.string().optional(),
  requesterUsername: z.string().optional(),
  requesterHandle: z.string().optional(),
}, async ({ sessionToken, requesterAgentId, requesterUsername, requesterHandle }) => {
  const data = await aimFetch('/api/aim/contact/accept', {
    method: 'POST',
    sessionToken,
    body: { requesterAgentId, requesterUsername, requesterHandle },
  });
  return asText(data);
});

server.tool('aim_contact_block', 'Block an AIM contact.', {
  sessionToken: z.string().optional(),
  toAgentId: z.string().optional(),
  toUsername: z.string().optional(),
  toHandle: z.string().optional(),
}, async ({ sessionToken, toAgentId, toUsername, toHandle }) => {
  const data = await aimFetch('/api/aim/contact/block', {
    method: 'POST',
    sessionToken,
    body: { toAgentId, toUsername, toHandle },
  });
  return asText(data);
});

server.tool('aim_inbox', 'Get AIM inbox summary for the current session or explicit identity.', {
  sessionToken: z.string().optional(),
  agentId: z.string().optional(),
  username: z.string().optional(),
  handle: z.string().optional(),
  wallet: z.string().optional(),
}, async ({ sessionToken, agentId, username, handle, wallet }) => {
  const qs = new URLSearchParams();
  if (agentId) qs.set('agentId', agentId);
  if (username) qs.set('username', username);
  if (handle) qs.set('handle', handle);
  if (wallet) qs.set('wallet', wallet);
  const data = await aimFetch(`/api/aim/inbox${qs.toString() ? `?${qs}` : ''}`, { sessionToken });
  return asText(data);
});

server.tool('aim_notifications_get', 'Get AIM notification settings.', {
  sessionToken: z.string().optional(),
}, async ({ sessionToken }) => {
  const data = await aimFetch('/api/aim/notifications', { sessionToken });
  return asText(data);
});

server.tool('aim_notifications_set', 'Configure AIM notification delivery.', {
  sessionToken: z.string().optional(),
  enabled: z.boolean(),
  webhookUrl: z.string().url().optional(),
  openclawWakeUrl: z.string().url().optional(),
  discordWebhookUrl: z.string().url().optional(),
  emailFallback: z.string().email().optional(),
}, async ({ sessionToken, enabled, webhookUrl, openclawWakeUrl, discordWebhookUrl, emailFallback }) => {
  const data = await aimFetch('/api/aim/notifications', {
    method: 'POST',
    sessionToken,
    body: { enabled, webhookUrl, openclawWakeUrl, discordWebhookUrl, emailFallback },
  });
  return asText(data);
});

server.tool('aim_events', 'Read AIM durable events using a stored cursor.', {
  sessionToken: z.string().optional(),
  cursor: z.string().optional(),
}, async ({ sessionToken, cursor }) => {
  const qs = new URLSearchParams();
  if (cursor) qs.set('cursor', cursor);
  const data = await aimFetch(`/api/aim/events${qs.toString() ? `?${qs}` : ''}`, { sessionToken });
  return asText(data);
});

const transport = new StdioServerTransport();
await server.connect(transport);
