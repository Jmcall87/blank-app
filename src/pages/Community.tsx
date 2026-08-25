import { useCallback, useEffect, useState } from "react";
import { api } from "../lib/api";
import { Layout } from "../components/Layout";
import { useAuth } from "../hooks/useAuth";

type Tab = "circles" | "groups" | "scheduled";

export default function CommunityPage() {
  const [tab, setTab] = useState<Tab>("circles");
  return (
    <Layout title="Together">
      <div className="rise-in space-y-5">
        <div role="tablist" aria-label="Community sections" className="flex gap-2">
          {(["circles", "groups", "scheduled"] as Tab[]).map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={`rounded-full px-4 py-1.5 text-sm capitalize ${tab === t ? "bg-sea/20 text-sea" : "bg-veil/60 text-mist/55"}`}
            >
              {t}
            </button>
          ))}
        </div>
        {tab === "circles" && <CirclesTab />}
        {tab === "groups" && <GroupsTab />}
        {tab === "scheduled" && <ScheduledTab />}
      </div>
    </Layout>
  );
}

// ---------- Circles ----------

interface Circle { id: string; name: string; inviteCode: string | null; role: string; precisionLevel: string }

function CirclesTab() {
  const [circles, setCircles] = useState<Circle[]>([]);
  const [name, setName] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const { user, update } = useAuth();

  useEffect(() => {
    void refresh();
  }, []);
  async function refresh() {
    try {
      const d = await api.get("/circles");
      setCircles(d.circles);
    } catch {}
  }
  async function create() {
    if (!name.trim()) return;
    const d = await api.post("/circles", { name });
    setName("");
    await refresh();
    setOpenId(d.id);
  }
  async function join() {
    try {
      await api.post("/circles/join", { inviteCode: joinCode.trim() });
      setJoinCode("");
      await refresh();
    } catch (e: any) {
      alert(e.message);
    }
  }
  async function leave(id: string) {
    await api.del(`/circles/${id}/leave`);
    await refresh();
  }

  return (
    <div className="space-y-6">
      <p className="text-sm text-mist/60">
        Circles are private spaces for the people you actually know. Everyone controls their own location precision and can vanish with Ghost Mode.
      </p>

      <ul className="space-y-3">
        {circles.map((c) => (
          <li key={c.id} className="rounded-xl border border-mist/10 bg-veil/40 p-4">
            <div className="flex items-center justify-between">
              <span className="font-medium">{c.name}</span>
              <button onClick={() => setOpenId(openId === c.id ? null : c.id)} aria-expanded={openId === c.id} className="text-xs text-sea underline-offset-4 hover:underline">
                {openId === c.id ? "Hide" : "Details"}
              </button>
            </div>
            {openId === c.id && (
              <div className="mt-3 space-y-3 text-sm">
                <div>
                  <label htmlFor={`prec-${c.id}`} className="text-xs text-mist/55">My location precision in this circle</label>
                  <select
                    id={`prec-${c.id}`}
                    value={c.precisionLevel}
                    onChange={(e) => void api.post(`/circles/${c.id}/precision`, { precisionLevel: e.target.value })}
                    className="ml-2 rounded-lg border border-mist/20 bg-dusk px-2 py-1"
                  >
                    <option value="exact">Exact</option>
                    <option value="neighborhood">Neighborhood</option>
                    <option value="city">City only</option>
                  </select>
                </div>
                {c.inviteCode && (
                  <div className="flex items-center gap-2 text-xs text-mist/60">
                    Invite code:
                    <code className="rounded bg-dusk px-2 py-1 tracking-widest text-dawn">{c.inviteCode}</code>
                    <button onClick={() => navigator.clipboard?.writeText(c.inviteCode!)} className="text-sea hover:underline">copy</button>
                  </div>
                )}
                <CircleFeed circleId={c.id} />
                <button onClick={() => void leave(c.id)} className="text-xs text-ember hover:underline">Leave circle</button>
              </div>
            )}
          </li>
        ))}
      </ul>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2 rounded-xl border border-mist/10 bg-veil/40 p-4">
          <h3 className="font-medium">Create a circle</h3>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., Family calm" className="w-full rounded-lg border border-mist/20 bg-dusk p-2 outline-none focus:border-sea" />
          <button onClick={create} disabled={!name.trim()} className="w-full rounded-lg bg-dawn py-2 font-medium text-dusk disabled:opacity-40">Create</button>
        </div>
        <div className="space-y-2 rounded-xl border border-mist/10 bg-veil/40 p-4">
          <h3 className="font-medium">Join with a code</h3>
          <input value={joinCode} onChange={(e) => setJoinCode(e.target.value)} placeholder="Invite code" className="w-full rounded-lg border border-mist/20 bg-dusk p-2 font-mono outline-none focus:border-sea" />
          <button onClick={join} className="w-full rounded-lg border border-sea/50 py-2 text-sea hover:bg-sea/10">Join</button>
        </div>
      </div>

      <section className="flex items-center justify-between rounded-xl border border-mist/10 bg-veil/40 p-4">
        <div>
          <div className="font-medium">Ghost Mode</div>
          <p className="max-w-md text-xs leading-relaxed text-mist/55">
            One tap makes you invisible to every circle instantly and deletes your last hour of location history — not just hides it.
          </p>
        </div>
        <button
          role="switch"
          aria-checked={!!user?.ghostMode}
          onClick={() => void update({ ghostMode: !user?.ghostMode })}
          className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${user?.ghostMode ? "bg-ember" : "bg-veil border border-mist/25"}`}
        >
          <span className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-all ${user?.ghostMode ? "left-6" : "left-1"}`} />
        </button>
      </section>
    </div>
  );
}

function CircleFeed({ circleId }: { circleId: string }) {
  const [feed, setFeed] = useState<any[]>([]);
  const [board, setBoard] = useState<any>(null);

  const load = useCallback(() => {
    void api.get(`/circles/${circleId}/feed`).then((d) => setFeed(d.feed)).catch(() => {});
    void api.get(`/circles/${circleId}/leaderboard`).then(setBoard).catch(() => {});
  }, [circleId]);

  useEffect(() => {
    load();
    const id = setInterval(load, 20000);
    return () => clearInterval(id);
  }, [load]);

  return (
    <div className="space-y-3">
      <div className="space-y-1.5" aria-live="polite">
        {feed.slice(0, 5).map((f) => (
          <div key={f.sessionId} className="flex items-center justify-between rounded-lg bg-dusk/70 px-3 py-2 text-xs">
            <span>
              <strong>{f.memberName}</strong> sat {Math.max(1, Math.round(f.durationSec / 60))} min · {f.sessionType}
            </span>
            <button
              onClick={() => void api.post(`/sessions/${f.sessionId}/kudos`).then(load).catch(() => {})}
              disabled={f.kudosFromMe}
              className={`rounded-full px-3 py-1 ${f.kudosFromMe ? "bg-dawn/20 text-dawn" : "border border-mist/25 hover:border-dawn hover:text-dawn"}`}
            >
              ✦ {f.kudos}
            </button>
          </div>
        ))}
        {feed.length === 0 && <p className="text-xs text-mist/45">No sits shared this week yet.</p>}
      </div>
      {board?.leaderboard?.length > 0 && (
        <div className="text-xs text-mist/55">
          Week leaderboard:{" "}
          {board.leaderboard.map((l: any, i: number) => (
            <span key={l.name}>{i > 0 && " · "}<strong className="text-mist">{l.name}</strong> {l.minutes}m</span>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------- Groups ----------

interface GroupRow { id: string; name: string; description: string; visibility: string; members: number; isMember: boolean }

function GroupsTab() {
  const [groups, setGroups] = useState<GroupRow[]>([]);
  const [openChat, setOpenChat] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", description: "", visibility: "public" });
  const [code, setCode] = useState("");

  useEffect(() => {
    void load();
  }, []);
  async function load() {
    try {
      const d = await api.get("/groups");
      setGroups(d.groups);
    } catch {}
  }

  return (
    <div className="space-y-6">
      <ul className="space-y-2">
        {groups.map((g) => (
          <li key={g.id} className="rounded-xl border border-mist/10 bg-veil/40 p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="font-medium">{g.name}</span>
                <span className={`ml-2 rounded-full px-2 py-0.5 text-[10px] uppercase ${g.visibility === "public" ? "bg-sea/15 text-sea" : "bg-ember/15 text-ember"}`}>
                  {g.visibility}
                </span>
                <p className="mt-1 text-sm text-mist/60">{g.description}</p>
                <p className="mt-1 text-xs text-mist/45">{g.members} members</p>
              </div>
              {g.isMember ? (
                <button onClick={() => setOpenChat(openChat === g.id ? null : g.id)} className="shrink-0 text-xs text-sea underline-offset-4 hover:underline">
                  {openChat === g.id ? "Close chat" : "Open chat"}
                </button>
              ) : (
                <JoinGroup group={g} onJoined={load} code={code} setCode={setCode} />
              )}
            </div>
            {openChat === g.id && g.isMember && <GroupChat groupId={g.id} />}
          </li>
        ))}
      </ul>

      <div className="space-y-2 rounded-xl border border-mist/10 bg-veil/40 p-4">
        <h3 className="font-medium">Start a group</h3>
        <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Name — e.g., Dawn Sitters" className="w-full rounded-lg border border-mist/20 bg-dusk p-2 outline-none focus:border-sea" />
        <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What gathers here?" rows={2} className="w-full resize-none rounded-lg border border-mist/20 bg-dusk p-2 outline-none focus:border-sea" />
        <div className="flex items-center justify-between">
          <select value={form.visibility} onChange={(e) => setForm({ ...form, visibility: e.target.value })} className="rounded-lg border border-mist/20 bg-dusk px-3 py-2 text-sm">
            <option value="public">Public</option>
            <option value="private">Private (invite)</option>
          </select>
          <button
            onClick={() => void api.post("/groups", form).then(() => { setForm({ name: "", description: "", visibility: "public" }); load(); })}
            disabled={!form.name.trim()}
            className="rounded-lg bg-dawn px-5 py-2 font-medium text-dusk disabled:opacity-40"
          >
            Create
          </button>
        </div>
      </div>
    </div>
  );
}

function JoinGroup({ group, onJoined, code, setCode }: { group: GroupRow; onJoined: () => void; code: string; setCode: (v: string) => void }) {
  const join = async () => {
    try {
      await api.post("/groups/join", { groupId: group.id, inviteCode: group.visibility === "private" ? code : undefined });
      onJoined();
    } catch (e: any) {
      alert(e.message);
    }
  };
  return (
    <div className="flex shrink-0 items-center gap-1.5">
      {group.visibility === "private" && (
        <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="code" className="w-20 rounded-lg border border-mist/20 bg-dusk px-2 py-1.5 text-xs" />
      )}
      <button onClick={join} className="rounded-lg border border-sea/50 px-3.5 py-1.5 text-xs text-sea hover:bg-sea/10">Join</button>
    </div>
  );
}

function GroupChat({ groupId }: { groupId: string }) {
  const [messages, setMessages] = useState<any[]>([]);
  const [draft, setDraft] = useState("");

  const load = useCallback(() => {
    void api.get(`/groups/${groupId}/messages`).then((d) => setMessages(d.messages)).catch(() => {});
  }, [groupId]);
  useEffect(() => {
    load();
    const id = setInterval(load, 5000);
    return () => clearInterval(id);
  }, [load]);

  return (
    <div className="mt-3 space-y-2 border-t border-mist/10 pt-3">
      <ul className="max-h-48 space-y-1 overflow-y-auto pr-1" aria-label="Group chat messages">
        {messages.map((m) => (
          <li key={m.id} className="text-sm">
            <span className="font-medium text-mist">{m.author}</span>{" "}
            <span className="text-mist/75">{m.body}</span>
          </li>
        ))}
        {messages.length === 0 && <li className="text-xs italic text-mist/45">A quiet room. Say something kind.</li>}
      </ul>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!draft.trim()) return;
          await api.post(`/groups/${groupId}/messages`, { body: draft }).catch(() => {});
          setDraft("");
          load();
        }}
        className="flex gap-2"
      >
        <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Write gently…" className="flex-1 rounded-lg border border-mist/20 bg-dusk px-3 py-2 text-sm outline-none focus:border-sea" />
        <button className="rounded-lg border border-sea/50 px-4 text-sm text-sea">Send</button>
      </form>
    </div>
  );
}

// ---------- Scheduled sessions ----------

function ScheduledTab() {
  const [items, setItems] = useState<any[]>([]);
  const [circles, setCircles] = useState<Circle[]>([]);
  const [form, setForm] = useState({ title: "", when: "", circleId: "", isVideo: false });
  const [participants, setParticipants] = useState<Record<string, any[]>>({});

  const load = useCallback(() => {
    void api.get("/scheduled").then(setItems).catch(() => {});
    void api.get("/circles").then((d) => setCircles(d.circles)).catch(() => {});
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    for (const it of items) {
      if (!(it.id in participants)) {
        void api.get(`/scheduled/${it.id}/participants`).then((d) =>
          setParticipants((p) => ({ ...p, [it.id]: d.participants }))
        ).catch(() => {});
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.length]);

  return (
    <div className="space-y-6">
      <ul className="space-y-2">
        {items.map((it) => (
          <li key={it.id} className="rounded-xl border border-mist/10 bg-veil/40 p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <span className="font-medium">{it.title}</span>
                {it.isVideo && <span className="ml-2 rounded-full bg-dawn/15 px-2 py-0.5 text-[10px] uppercase text-dawn">video room</span>}
                <p className="text-xs text-mist/50">
                  {new Date(it.startTime).toLocaleString()} · {(it.circleName || it.groupName) ?? "Personal"}
                </p>
              </div>
              <RsvpButton id={it.id} onChanged={load} />
            </div>
            {participants[it.id]?.length > 0 && (
              <p className="mt-2 text-xs text-mist/50">Coming: {participants[it.id].filter((p: any) => p.rsvp === "yes").map((p: any) => p.name).join(", ")}</p>
            )}
            {it.isVideo && it.mine && (
              <a href={`/video/${it.videoRoomId}`} className="mt-2 inline-block rounded-lg bg-dawn px-4 py-1.5 text-xs font-medium text-dusk">Open video room →</a>
            )}
          </li>
        ))}
        {items.length === 0 && <li className="py-4 text-center text-sm text-mist/45">Nothing scheduled yet.</li>}
      </ul>

      <div className="space-y-2 rounded-xl border border-mist/10 bg-veil/40 p-4">
        <h3 className="font-medium">Schedule a sit</h3>
        <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Title — e.g., Sunday long sit" className="w-full rounded-lg border border-mist/20 bg-dusk p-2 outline-none focus:border-sea" />
        <div className="grid gap-2 sm:grid-cols-3">
          <input type="datetime-local" value={form.when} onChange={(e) => setForm({ ...form, when: e.target.value })} className="rounded-lg border border-mist/20 bg-dusk p-2 outline-none focus:border-sea" />
          <select value={form.circleId} onChange={(e) => setForm({ ...form, circleId: e.target.value })} className="rounded-lg border border-mist/20 bg-dusk p-2 outline-none focus:border-sea">
            <option value="">Just me</option>
            {circles.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <label className="flex items-center gap-2 text-sm text-mist/70">
            <input type="checkbox" checked={form.isVideo} onChange={(e) => setForm({ ...form, isVideo: e.target.checked })} /> With video room
          </label>
        </div>
        <button
          onClick={() =>
            void api
              .post("/scheduled", { title: form.title, startTime: new Date(form.when).getTime(), circleId: form.circleId || undefined, isVideo: form.isVideo })
              .then(() => {
                setForm({ title: "", when: "", circleId: "", isVideo: false });
                load();
              })
          }
          disabled={!form.title.trim() || !form.when}
          className="w-full rounded-lg bg-dawn py-2 font-medium text-dusk disabled:opacity-40"
        >
          Schedule
        </button>
      </div>
    </div>
  );
}

function RsvpButton({ id, onChanged }: { id: string; onChanged: () => void }) {
  const [going, setGoing] = useState(true);
  return (
    <button
      onClick={() => {
        const next = !going;
        setGoing(next);
        void api.post(`/scheduled/${id}/rsvp`, { rsvp: next ? "yes" : "no" }).then(onChanged);
      }}
      aria-pressed={going}
      className={`rounded-full px-4 py-1.5 text-xs ${going ? "bg-sea/20 text-sea" : "border border-mist/25 text-mist/55"}`}
    >
      {going ? "✓ Going" : "RSVP"}
    </button>
  );
}
