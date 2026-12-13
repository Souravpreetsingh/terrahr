"use client";

import {
  createRealtimeClient,
  type SealedLiveQuery,
} from "@neon/realtime/client";
import { RealtimeProvider, useLiveQuery } from "@neon/realtime-react";
import {
  startTransition,
  useCallback,
  useMemo,
  useOptimistic,
  useState,
  type FormEvent,
} from "react";
import type { LiveUpdateRow } from "@/lib/realtime";
import { postLiveUpdate } from "@/lib/actions/live-updates";
import { relativeTime } from "@/lib/utils";
import { Card, CardHeader } from "@/components/ui/card";
import { buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";

type Props = {
  initialRows: LiveUpdateRow[];
  sealedQuery: SealedLiveQuery<LiveUpdateRow> | null;
  realtimeUrl: string | null;
  userId: number;
  userName: string;
  title?: string;
};

type OptimisticAction = { type: "add"; row: LiveUpdateRow };

function applyOptimisticAction(
  current: readonly LiveUpdateRow[],
  action: OptimisticAction,
) {
  if (current.some((row) => row.id === action.row.id)) return current;
  return [action.row, ...current];
}

function timeOf(row: LiveUpdateRow) {
  const value = new Date(row.created_at).getTime();
  return Number.isFinite(value) ? value : 0;
}

function FeedList({
  rows,
  posting,
  body,
  setBody,
  onSubmit,
  status,
  error,
  notice,
  onReload,
}: {
  rows: readonly LiveUpdateRow[];
  posting: boolean;
  body: string;
  setBody: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  status?: string;
  error?: Error | null;
  notice?: string | null;
  onReload?: () => void;
}) {
  return (
    <Card>
      <CardHeader
        title="Live workspace feed"
        subtitle="Posts appear instantly for everyone who has the workspace open."
        icon={<Icon name="bolt" />}
        action={
          status === "live" ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-fixed/40 px-3 py-1 text-[11px] font-bold text-on-primary-fixed-variant">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" />
              Live
            </span>
          ) : status === "error" ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-error-container px-3 py-1 text-[11px] font-bold text-on-error-container">
              <span className="h-1.5 w-1.5 rounded-full bg-error" />
              Offline
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-container-high px-3 py-1 text-[11px] font-bold text-on-surface-variant">
              <span className="h-1.5 w-1.5 rounded-full bg-on-surface-variant/60" />
              Connecting
            </span>
          )
        }
      />

      <div className="space-y-4 p-6 pt-4">
        <form onSubmit={onSubmit} className="flex flex-col gap-2 sm:flex-row">
          <input
            value={body}
            onChange={(event) => setBody(event.target.value)}
            maxLength={500}
            placeholder="Share a quick update with the team…"
            aria-label="Live feed message"
            className="min-w-0 flex-1 rounded-[12px] border border-outline-variant/60 bg-surface-container-low px-4 py-3 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
          />
          <button
            type="submit"
            disabled={posting || !body.trim()}
            className={buttonClass("primary", "md")}
          >
            <Icon name={posting ? "progress_activity" : "send"} className={posting ? "animate-spin !text-[18px]" : "!text-[18px]"} />
            Post
          </button>
        </form>

        {notice ? (
          <p className="rounded-[10px] bg-surface-container-low px-3 py-2 text-xs text-on-surface-variant">
            {notice}
          </p>
        ) : null}

        {status === "error" ? (
          <div className="flex flex-wrap items-center gap-3 rounded-[10px] bg-error-container/40 px-3 py-2 text-xs text-on-error-container">
            <span>Live updates stopped: {error?.message ?? "connection lost"}.</span>
            {onReload ? (
              <button type="button" onClick={onReload} className="font-bold underline">
                Reload
              </button>
            ) : null}
          </div>
        ) : null}

        <ul className="space-y-2">
          {rows.length === 0 ? (
            <li className="rounded-[10px] bg-surface-container-low px-4 py-6 text-center text-sm text-on-surface-variant">
              No posts yet. Share the first update.
            </li>
          ) : (
            rows.map((row) => (
              <li
                key={row.id}
                className="flex items-start gap-3 rounded-[10px] bg-surface-container-low px-3 py-2.5"
              >
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-fixed/40 text-xs font-bold uppercase text-primary">
                  {row.author_name.slice(0, 1)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <span className="text-sm font-bold text-on-surface">{row.author_name}</span>
                    <span className="text-[11px] text-on-surface-variant">
                      {relativeTime(row.created_at)}
                    </span>
                  </div>
                  <p className="mt-0.5 whitespace-pre-wrap text-sm leading-snug text-on-surface">
                    {row.body}
                  </p>
                </div>
              </li>
            ))
          )}
        </ul>
      </div>
    </Card>
  );
}

function StaticFeed({ initialRows }: { initialRows: LiveUpdateRow[] }) {
  return (
    <Card>
      <CardHeader
        title="Live workspace feed"
        subtitle="Once Realtime is enabled on this database, posts appear without a refresh."
        icon={<Icon name="bolt" />}
      />
      <div className="p-6 pt-4">
        <ul className="space-y-2">
          {initialRows.length === 0 ? (
            <li className="rounded-[10px] bg-surface-container-low px-4 py-6 text-center text-sm text-on-surface-variant">
              No posts yet.
            </li>
          ) : (
            initialRows.map((row) => (
              <li key={row.id} className="rounded-[10px] bg-surface-container-low px-4 py-3">
                <p className="text-sm font-bold text-on-surface">{row.author_name}</p>
                <p className="mt-0.5 text-sm text-on-surface">{row.body}</p>
              </li>
            ))
          )}
        </ul>
      </div>
    </Card>
  );
}

function RealtimeFeed({
  initialRows,
  sealedQuery,
  realtimeUrl,
  userId,
  userName,
}: Props & { sealedQuery: SealedLiveQuery<LiveUpdateRow>; realtimeUrl: string }) {
  const [client] = useState(() => createRealtimeClient({ url: realtimeUrl }));

  return (
    <RealtimeProvider client={client}>
      <LiveFeedInner
        initialRows={initialRows}
        sealedQuery={sealedQuery}
        realtimeUrl={realtimeUrl}
        userId={userId}
        userName={userName}
      />
    </RealtimeProvider>
  );
}

function LiveFeedInner({
  initialRows,
  sealedQuery,
  userId,
  userName,
}: Props & { sealedQuery: SealedLiveQuery<LiveUpdateRow> }) {
  // Keep the first sealed query. Re-renders send a new object for the same
  // query; renewals go through refreshQuery instead.
  const [query] = useState(sealedQuery);

  const refreshQuery = useCallback(async () => {
    const response = await fetch("/api/live-updates/live-query", {
      method: "POST",
      cache: "no-store",
    });
    if (response.status === 401) {
      window.location.assign("/login");
      throw new Error("Your session has ended.");
    }
    if (!response.ok) {
      throw new Error(`Could not renew the live query (${response.status}).`);
    }
    return (await response.json()) as SealedLiveQuery<LiveUpdateRow>;
  }, []);

  const { data, status, error, utils } = useLiveQuery(query, {
    initialData: initialRows,
    refreshQuery,
  });

  const [optimisticRows, addOptimisticRow] = useOptimistic<
    readonly LiveUpdateRow[],
    OptimisticAction
  >(data ?? initialRows, applyOptimisticAction);

  const rows = useMemo(
    () =>
      [...optimisticRows].sort(
        (a, b) => timeOf(b) - timeOf(a) || (a.id < b.id ? 1 : a.id > b.id ? -1 : 0),
      ),
    [optimisticRows],
  );

  const [body, setBody] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [posting, setPosting] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = body.trim();
    if (!text) return;

    const row: LiveUpdateRow = {
      id: crypto.randomUUID(),
      employee_id: userId,
      author_name: userName,
      body: text,
      created_at: new Date(),
    };

    setBody("");
    setNotice(null);
    setPosting(true);
    startTransition(async () => {
      addOptimisticRow({ type: "add", row });
      try {
        const result = await postLiveUpdate({ id: row.id, body: text });
        if (result.kind === "rejected") {
          if (result.reason === "UNAUTHENTICATED") {
            window.location.assign("/login");
            return;
          }
          setNotice("That message could not be posted.");
          return;
        }
        await utils.awaitTxId(result.txid, 10_000);
      } catch {
        setNotice("Saved. It will appear when live updates reconnect.");
      } finally {
        setPosting(false);
      }
    });
  }

  return (
    <FeedList
      rows={rows}
      posting={posting}
      body={body}
      setBody={setBody}
      onSubmit={submit}
      status={status}
      error={error}
      notice={notice}
      onReload={() => window.location.reload()}
    />
  );
}

export function LiveFeed(props: Props) {
  if (!props.sealedQuery || !props.realtimeUrl) {
    return <StaticFeed initialRows={props.initialRows} />;
  }
  return <RealtimeFeed {...props} sealedQuery={props.sealedQuery} realtimeUrl={props.realtimeUrl} />;
}
