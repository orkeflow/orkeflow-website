import Link from "next/link";
import { requireRole } from "@/lib/auth/dal";
import { ROLES } from "@/lib/auth/access";
import { posts } from "@/lib/blog/posts";
import { topicLabels } from "@/content/blog-topics";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PIPELINE_STATUS_LABEL, ROLE_LABEL, type PipelineStatus } from "@/lib/panel/labels";
import { RECENT_LEADS, dateTimeFormat, daysAgo, formatDay, latestRun, serviceLabel } from "@/lib/panel/yonetim";

export const metadata = { title: "Yönetim" };

const STATUSES = Object.keys(PIPELINE_STATUS_LABEL) as PipelineStatus[];

// A count that could not be read is said so, never shown as zero.
const shown = (count: number | null | undefined) => (typeof count === "number" ? count.toLocaleString("tr-TR") : "Okunamadı");

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[6px] border border-rule bg-deep p-4">
      <dt className="text-sm text-mute">{label}</dt>
      <dd className="mt-1 text-2xl text-ink">{value}</dd>
    </div>
  );
}

// Owner-only overview: requests, agent runs, panel accounts and published blog posts at a glance.
export default async function AdminPage() {
  await requireRole(["owner"], "/panel/yonetim");
  const supabase = await createSupabaseServerClient();

  const leadCount = (days?: number) => {
    const query = supabase.from("leads").select("id", { count: "exact", head: true });
    return days ? query.gte("created_at", daysAgo(days)) : query;
  };
  const [total, week, month, profiles, recent, ...runs] = await Promise.all([
    leadCount(),
    leadCount(7),
    leadCount(30),
    supabase.from("profiles").select("role"),
    supabase
      .from("leads")
      .select("id, name, email, phone, service, created_at, pipeline_runs(status, created_at)")
      .order("created_at", { ascending: false })
      .limit(RECENT_LEADS),
    ...STATUSES.map((status) => supabase.from("pipeline_runs").select("id", { count: "exact", head: true }).eq("status", status)),
  ]);

  const people = profiles.data;
  const leads = recent.data ?? [];
  const newestPost = posts[0];

  return (
    <div className="grid gap-12">
      <section aria-labelledby="yonetim-baslik" className="grid gap-6">
        <div>
          <h1 id="yonetim-baslik" className="t-h2">Yönetim</h1>
          <p className="mt-2 text-mute">Talepler, ajan çalışmaları, panel hesapları ve blog yazıları tek yerde.</p>
        </div>
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="Toplam talep" value={shown(total.count)} />
          <Stat label="Son 7 gün" value={shown(week.count)} />
          <Stat label="Son 30 gün" value={shown(month.count)} />
          <Stat label="Yayındaki yazı" value={posts.length.toLocaleString("tr-TR")} />
        </dl>
        {newestPost ? (
          <p className="text-mute">Son yayın: {formatDay(newestPost.publishedAt)}</p>
        ) : null}
      </section>

      <div className="grid gap-12 lg:grid-cols-2">
        <section aria-labelledby="calisma-baslik">
          <h2 id="calisma-baslik" className="t-h3">Ajan çalışmaları</h2>
          <dl className="mt-4 grid grid-cols-2 gap-3">
            {STATUSES.map((status, i) => (
              <Stat key={status} label={PIPELINE_STATUS_LABEL[status]} value={shown(runs[i].count)} />
            ))}
          </dl>
        </section>
        <section aria-labelledby="hesap-baslik">
          <h2 id="hesap-baslik" className="t-h3">Panel hesapları</h2>
          <dl className="mt-4 grid grid-cols-2 gap-3">
            {ROLES.map((role) => (
              <Stat
                key={role}
                label={ROLE_LABEL[role]}
                value={people ? people.filter((p) => p.role === role).length.toLocaleString("tr-TR") : "Okunamadı"}
              />
            ))}
          </dl>
        </section>
      </div>

      <section aria-labelledby="son-talep-baslik">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="son-talep-baslik" className="t-h3">Son talepler</h2>
          <Link href="/panel/yonetim/talepler" className="text-ink underline decoration-rule underline-offset-4 hover:text-cyan">
            Tüm talepler
          </Link>
        </div>
        {leads.length > 0 ? (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="text-mute">
                <tr className="border-b border-rule">
                  <th scope="col" className="py-2 pr-4 font-normal">Tarih</th>
                  <th scope="col" className="py-2 pr-4 font-normal">Ad</th>
                  <th scope="col" className="py-2 pr-4 font-normal">E-posta</th>
                  <th scope="col" className="py-2 pr-4 font-normal">Telefon</th>
                  <th scope="col" className="py-2 pr-4 font-normal">Hizmet</th>
                  <th scope="col" className="py-2 font-normal">Durum</th>
                </tr>
              </thead>
              <tbody>
                {leads.map((lead) => {
                  const run = latestRun(lead.pipeline_runs);
                  return (
                    <tr key={lead.id} className="border-b border-rule align-top">
                      <td className="py-2 pr-4 whitespace-nowrap text-mute">{dateTimeFormat.format(new Date(lead.created_at))}</td>
                      <td className="py-2 pr-4">
                        <Link href={`/panel/talepler/${lead.id}`} className="text-ink underline decoration-rule underline-offset-4 hover:text-cyan">
                          {lead.name}
                        </Link>
                      </td>
                      <td className="py-2 pr-4 text-ink">{lead.email}</td>
                      <td className="py-2 pr-4 whitespace-nowrap text-ink">{lead.phone || <span className="text-mute">Yok</span>}</td>
                      <td className="py-2 pr-4 text-mute">{serviceLabel(lead.service)}</td>
                      <td className="py-2 text-mute">{run ? PIPELINE_STATUS_LABEL[run.status] : "Çalışma yok"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-4 text-mute">{recent.error ? "Talepler okunamadı." : "Henüz talep yok."}</p>
        )}
      </section>

      <section aria-labelledby="blog-baslik">
        <h2 id="blog-baslik" className="t-h3">Blog yazıları</h2>
        <p className="mt-2 text-mute">Taslaklar Telegram onayıyla yayına çıkar.</p>
        {posts.length > 0 ? (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="text-mute">
                <tr className="border-b border-rule">
                  <th scope="col" className="py-2 pr-4 font-normal">Başlık</th>
                  <th scope="col" className="py-2 pr-4 font-normal">Konu</th>
                  <th scope="col" className="py-2 pr-4 font-normal">Yayın tarihi</th>
                  <th scope="col" className="py-2 font-normal">Kapak</th>
                </tr>
              </thead>
              <tbody>
                {posts.map((post) => (
                  <tr key={post.slug} className="border-b border-rule align-top">
                    <td className="py-2 pr-4">
                      <Link href={`/blog/${post.slug}`} className="text-ink underline decoration-rule underline-offset-4 hover:text-cyan">
                        {post.title}
                      </Link>
                    </td>
                    <td className="py-2 pr-4 text-mute">{topicLabels[post.topic]}</td>
                    <td className="py-2 pr-4 whitespace-nowrap text-mute">{formatDay(post.publishedAt)}</td>
                    <td className="py-2 text-mute">{post.cover ? "Var" : "Yok"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-4 text-mute">Henüz yayında yazı yok.</p>
        )}
      </section>
    </div>
  );
}
