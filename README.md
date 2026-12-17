# Cursor chat cleanup

A web app to **list, archive, and permanently delete** cloud agents (chats on [cursor.com/agents](https://cursor.com/agents)) through the official [Cloud Agents API](https://cursor.com/docs/cloud-agent/api/endpoints).

Local IDE chats and **CLI** sessions are **not included**. This dashboard only sees cloud agents (`bc-…`).

![Cursor chat cleanup dashboard](docs/screenshot.png)

| Chat type | How to delete |
|-----------|----------------|
| **Cloud agents** (this dashboard) | `DELETE /v1/agents/{id}`, or archive in the UI |
| **IDE, local** | History → ⋮ → Delete, or Command Palette → `Developer: Delete Old Chats…` |
| **Cursor CLI** | No official delete; `agent ls` only lists sessions |

There is **no** public API for IDE chat history.

## Features

- list every agent (paginated on the server);
- search by name and `bc-id`;
- filter active / archived;
- bulk **Archive**, **Unarchive**, and **Delete forever** (`DELETE /v1/agents/{id}`).

## API key

Each person runs their own copy and uses their own key. This repo does not ship a key.

1. [Cursor Dashboard → API Keys](https://cursor.com/dashboard) — create a key with **Cloud Agents** access.
2. Copy `.env.example` to `.env.local` and set `CLOUD_AGENTS_API_KEY`.

The key stays **on the server** (route handlers). It is not sent to the browser.

## Run

```bash
npm install
npm run dev -- --port 3847
```

Open `http://localhost:3847`.
