"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ThemeToggle } from "@/components/theme-toggle";

type Agent = {
  id: string;
  name: string;
  status: string;
  url?: string;
  createdAt?: string;
  updatedAt?: string;
};

function formatMsk(iso?: string): string {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("ru-RU", {
      dateStyle: "short",
      timeStyle: "short",
      timeZone: "Europe/Moscow",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function statusVariant(status: string): "default" | "secondary" | "destructive" | "outline" {
  if (status === "ARCHIVED") return "secondary";
  if (status === "ACTIVE") return "default";
  return "outline";
}

export function AgentsDashboard() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [truncated, setTruncated] = useState(false);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "archived">("all");
  const [includeArchived, setIncludeArchived] = useState(true);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    setTruncated(false);
    try {
      const res = await fetch(
        `/api/agents?includeArchived=${includeArchived ? "true" : "false"}`,
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.message ?? data.error ?? "Could not load the list");
        setAgents([]);
        return;
      }
      setTruncated(data.truncated === true);
      setAgents(data.agents ?? []);
      setSelected(new Set());
    } catch {
      setError("Network unavailable");
    } finally {
      setLoading(false);
    }
  }, [includeArchived]);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return agents.filter((a) => {
      if (statusFilter === "archived" && a.status !== "ARCHIVED") return false;
      if (statusFilter === "active" && a.status === "ARCHIVED") return false;
      if (!q) return true;
      return (
        a.name.toLowerCase().includes(q) ||
        a.id.toLowerCase().includes(q)
      );
    });
  }, [agents, query, statusFilter]);

  const allVisibleSelected =
    filtered.length > 0 && filtered.every((a) => selected.has(a.id));

  const toggleAll = () => {
    if (allVisibleSelected) {
      setSelected(new Set());
    } else {
      setSelected(new Set(filtered.map((a) => a.id)));
    }
  };

  const toggleOne = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const runBatch = async (action: "archive" | "unarchive" | "delete") => {
    const ids = [...selected];
    if (ids.length === 0) return;
    setBusy(true);
    try {
      const res = await fetch("/api/agents/batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids, action }),
      });
      const data = await res.json();
      const ok = data.succeeded?.length ?? 0;
      const fail = data.failed?.length ?? 0;
      if (ok > 0) {
        toast.success(
          action === "delete"
            ? `Deleted chats: ${ok}`
            : action === "archive"
              ? `Archived: ${ok}`
              : `Restored: ${ok}`,
        );
      }
      if (fail > 0) {
        toast.error(`Failed: ${fail}`);
      }
      await load();
    } catch {
      toast.error("The operation failed");
    } finally {
      setBusy(false);
      setConfirmDelete(false);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-10">
      <header className="flex flex-col gap-2">
        <div className="flex items-start justify-between gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">
            Cursor chat cleanup
          </h1>
          <ThemeToggle />
        </div>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Cloud agent chats on{" "}
          <a
            href="https://cursor.com/agents"
            className="underline underline-offset-2"
            target="_blank"
            rel="noreferrer"
          >
            cursor.com/agents
          </a>
          , through the{" "}
          <a
            href="https://cursor.com/docs/cloud-agent/api/endpoints"
            className="underline underline-offset-2"
            target="_blank"
            rel="noreferrer"
          >
            Cloud Agents API
          </a>
          . Local IDE history is not included. Delete those from History or{" "}
          <code className="text-xs">Developer: Delete Old Chats…</code>.
        </p>
      </header>

      {error && (
        <Alert variant="destructive">
          <AlertTitle>No API access</AlertTitle>
          <AlertDescription>
            {error}. Create a key in{" "}
            <a href="https://cursor.com/dashboard" className="underline">
              Dashboard → API Keys
            </a>{" "}
            with Cloud Agents access, then set{" "}
            <code className="text-xs">CLOUD_AGENTS_API_KEY</code> in{" "}
            <code className="text-xs">.env.local</code>.
          </AlertDescription>
        </Alert>
      )}

      {truncated && (
        <Alert>
          <AlertTitle>List is incomplete</AlertTitle>
          <AlertDescription>
            Loading stopped after 5000 agents. Older ones are not shown.
          </AlertDescription>
        </Alert>
      )}

      <MotionToolbar
        query={query}
        onQuery={setQuery}
        statusFilter={statusFilter}
        onStatusFilter={setStatusFilter}
        includeArchived={includeArchived}
        onIncludeArchived={setIncludeArchived}
        onRefresh={load}
        loading={loading}
        selectedCount={selected.size}
        busy={busy}
        onArchive={() => void runBatch("archive")}
        onUnarchive={() => void runBatch("unarchive")}
        onDeleteRequest={() => setConfirmDelete(true)}
      />

      <MotionTable
        agents={filtered}
        loading={loading}
        selected={selected}
        allVisibleSelected={allVisibleSelected}
        onToggleAll={toggleAll}
        onToggleOne={toggleOne}
      />

      <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete forever?</DialogTitle>
            <DialogDescription>
              This will permanently delete {selected.size} chats. This cannot be
              undone. To keep them, use Archive.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setConfirmDelete(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={busy}
              onClick={() => void runBatch("delete")}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function MotionToolbar({
  query,
  onQuery,
  statusFilter,
  onStatusFilter,
  includeArchived,
  onIncludeArchived,
  onRefresh,
  loading,
  selectedCount,
  busy,
  onArchive,
  onUnarchive,
  onDeleteRequest,
}: {
  query: string;
  onQuery: (v: string) => void;
  statusFilter: "all" | "active" | "archived";
  onStatusFilter: (v: "all" | "active" | "archived") => void;
  includeArchived: boolean;
  onIncludeArchived: (v: boolean) => void;
  onRefresh: () => void;
  loading: boolean;
  selectedCount: number;
  busy: boolean;
  onArchive: () => void;
  onUnarchive: () => void;
  onDeleteRequest: () => void;
}) {
  return (
    <div className="flex flex-col gap-4 rounded-lg border bg-card p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-1 flex-col gap-2">
          <Label htmlFor="search">Search</Label>
          <Input
            id="search"
            placeholder="Name or bc-id…"
            value={query}
            onChange={(e) => onQuery(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["all", "All"],
              ["active", "Active"],
              ["archived", "Archived"],
            ] as const
          ).map(([key, label]) => (
            <Button
              key={key}
              type="button"
              size="sm"
              variant={statusFilter === key ? "default" : "outline"}
              onClick={() => onStatusFilter(key)}
            >
              {label}
            </Button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={includeArchived}
            onCheckedChange={(v) => onIncludeArchived(v === true)}
          />
          Load archived chats from the API
        </label>
        <Button type="button" variant="outline" size="sm" onClick={onRefresh} disabled={loading}>
          {loading ? "Loading…" : "Refresh"}
        </Button>
      </div>

      <div className="flex flex-wrap gap-2 border-t pt-3">
        <span className="self-center text-sm text-muted-foreground">
          Selected: {selectedCount}
        </span>
        <Button
          size="sm"
          variant="secondary"
          disabled={selectedCount === 0 || busy}
          onClick={onArchive}
        >
          Archive
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={selectedCount === 0 || busy}
          onClick={onUnarchive}
        >
          Unarchive
        </Button>
        <Button
          size="sm"
          variant="destructive"
          disabled={selectedCount === 0 || busy}
          onClick={onDeleteRequest}
        >
          Delete forever
        </Button>
      </div>
    </div>
  );
}

function MotionTable({
  agents,
  loading,
  selected,
  allVisibleSelected,
  onToggleAll,
  onToggleOne,
}: {
  agents: Agent[];
  loading: boolean;
  selected: Set<string>;
  allVisibleSelected: boolean;
  onToggleAll: () => void;
  onToggleOne: (id: string) => void;
}) {
  if (loading && agents.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">Loading your chats…</p>
    );
  }

  if (!loading && agents.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No chats, or the API key is not set.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-10">
              <Checkbox
                checked={allVisibleSelected}
                onCheckedChange={onToggleAll}
                aria-label="Select all"
              />
            </TableHead>
            <TableHead>Name</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="hidden md:table-cell">Updated</TableHead>
            <TableHead className="hidden lg:table-cell">ID</TableHead>
            <TableHead className="w-24 text-right">Link</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {agents.map((a) => (
            <TableRow key={a.id} data-state={selected.has(a.id) ? "selected" : undefined}>
              <TableCell>
                <Checkbox
                  checked={selected.has(a.id)}
                  onCheckedChange={() => onToggleOne(a.id)}
                  aria-label={`Select ${a.name}`}
                />
              </TableCell>
              <TableCell className="max-w-[220px] truncate font-medium">
                {a.name || "Untitled"}
              </TableCell>
              <TableCell>
                <Badge variant={statusVariant(a.status)}>{a.status}</Badge>
              </TableCell>
              <TableCell className="hidden text-muted-foreground md:table-cell">
                {formatMsk(a.updatedAt ?? a.createdAt)}
              </TableCell>
              <TableCell className="hidden font-mono text-xs text-muted-foreground lg:table-cell">
                {a.id}
              </TableCell>
              <TableCell className="text-right">
                {a.url ? (
                  <a
                    href={a.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm underline"
                  >
                    Open
                  </a>
                ) : (
                  "—"
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
