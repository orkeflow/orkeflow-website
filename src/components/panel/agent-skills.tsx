import { SKILL_STATUS_LABEL, type SkillStatus } from "@/lib/panel/labels";
import { LearnButton } from "./agent-forms";

export interface SkillRow {
  id: string;
  agent_id: string;
  skill_key: string;
  name: string;
  description: string;
  source_url: string | null;
  status: SkillStatus;
  learned_at: string | null;
  learn_via: string;
}
export interface MemoryRow {
  agent_id: string;
  key: string;
  content: string;
}

const dateFormat = new Intl.DateTimeFormat("tr-TR", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Istanbul" });

/** One skill and what the agent learned from it (memories keyed "<skill_key>:<topic>"). */
export function SkillCard({ agentName, skill, memories }: { agentName: string; skill: SkillRow; memories: readonly MemoryRow[] }) {
  const prefix = `${skill.skill_key}:`;
  // The overview ("<skill>:özet") reads first; the topics follow in the order they arrived.
  const learned = memories
    .filter((m) => m.agent_id === skill.agent_id && m.key.startsWith(prefix))
    .sort((a, b) => Number(b.key === `${prefix}özet`) - Number(a.key === `${prefix}özet`));
  return (
    <div className="rounded-lg border border-rule bg-deep p-4">
      <p className="text-ink">
        <span className="font-semibold">{agentName}</span>
        {" · "}
        {skill.source_url ? (
          <a href={skill.source_url} className="underline decoration-rule underline-offset-4 hover:text-cyan" rel="noreferrer" target="_blank">
            {skill.name}
          </a>
        ) : (
          skill.name
        )}
        {" · "}
        <span className={skill.status === "learned" ? "text-cyan" : "text-mute"}>{SKILL_STATUS_LABEL[skill.status]}</span>
        {skill.learned_at && <span className="text-mute"> · {dateFormat.format(new Date(skill.learned_at))}</span>}
      </p>
      {skill.description && <p className="mt-1 text-mute">{skill.description}</p>}
      {learned.length > 0 ? (
        <dl className="mt-3 grid gap-2 text-sm">
          {learned.map((m) => (
            <div key={m.key}>
              <dt className="text-ink">{m.key.slice(prefix.length)}</dt>
              <dd className="text-mute">{m.content}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="mt-3 text-sm text-mute">Henüz bir şey öğrenmedi.</p>
      )}
      {skill.learn_via === "graphify" ? (
        // Learned from a local graphify run; the panel leaves these memories alone.
        <p className="mt-3 text-sm text-mute">Yerelde öğrenilir: <code>npm run agent:learn</code></p>
      ) : (
        <LearnButton skillId={skill.id} learned={skill.status === "learned"} />
      )}
    </div>
  );
}
