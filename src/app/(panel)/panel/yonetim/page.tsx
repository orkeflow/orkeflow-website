import Link from "next/link";
import { requireRole } from "@/lib/auth/dal";
import { ROLES } from "@/lib/auth/access";
import { posts } from "@/lib/blog/posts";
import { topicLabels } from "@/content/blog-topics";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { usd } from "@/lib/merkez/etiketler";
import { PIPELINE_STATUS_LABEL, ROLE_LABEL, type PipelineStatus } from "@/lib/panel/labels";
import { RECENT_LEADS, dateTimeFormat, daysAgo, formatDay, latestRun, serviceLabel } from "@/lib/panel/yonetim";
import { DikkatKarti } from "@/components/panel/musteri-ui";

export const metadata = { title: "Yönetim" };

const STATUSES = Object.keys(PIPELINE_STATUS_LABEL) as PipelineStatus[];

// The center writes a heartbeat every few seconds; two minutes of silence means it is down.
const NABIZ_ESIGI_MS = 2 * 60_000;
const sinceMs = (t: number) => Date.now() - t;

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
  const [nabiz, bekleyen, hatalar, ozet, harcama, taslaklar] = await Promise.all([
    supabase.from("merkez_nabiz").select("zaman, butce_usd").eq("id", 1).maybeSingle(),
    supabase.from("onaylar").select("id", { count: "exact", head: true }).eq("durum", "bekliyor"),
    supabase.from("ajan_isleri").select("id", { count: "exact", head: true }).eq("durum", "hata").gte("finished_at", daysAgo(1)),
    supabase.from("ajan_isleri").select("sonuc, finished_at").eq("ajan", "ozet").eq("durum", "bitti")
      .order("finished_at", { ascending: false }).limit(1).maybeSingle(),
    supabase.rpc("ay_harcamalari"),
    supabase.from("outbound_mails").select("id", { count: "exact", head: true }).eq("durum", "taslak").is("benzerlik_engeli", null),
  ]);

  const people = profiles.data;
  const leads = recent.data ?? [];
  const newestPost = posts[0];
  const butce = nabiz.data ? Number(nabiz.data.butce_usd) : null;
  const zaman = nabiz.data?.zaman ? Date.parse(nabiz.data.zaman) : null;
  const merkez = nabiz.error ? "Okunamadı" : zaman && sinceMs(zaman) < NABIZ_ESIGI_MS ? "Çalışıyor" : "Yanıt vermiyor";
  const yzHarcama = harcama.error || !harcama.data ? null
    : harcama.data.filter((h) => h.kalem === "yapay_zeka").reduce((t, h) => t + Number(h.toplam), 0);
  const harcamaMetni = yzHarcama === null || butce === null ? "Okunamadı" : `${usd(yzHarcama)} / ${butce.toLocaleString("tr-TR")} $`;
  const ozetMetni = (ozet.data?.sonuc as { metin?: string } | null)?.metin ?? null;

  return (
    <div className="grid gap-12">
      <section aria-labelledby="yonetim-baslik" className="grid gap-6">
        <div>
          <h1 id="yonetim-baslik" className="t-h2">Yönetim</h1>
          <p className="mt-2 text-mute">Önce seni bekleyenler, sonra talepler, ajanlar, panel hesapları ve blog yazıları.</p>
        </div>
        <div aria-label="Seni bekleyenler" className="grid gap-3 sm:grid-cols-3">
          <DikkatKarti
            href="/panel/yonetim/musteri-bulma#kisiler" etiket="Onay bekleyen mail taslağı" deger={shown(taslaklar.count)}
            aciklama="Müşteri Bulma" vurgu={(taslaklar.count ?? 0) > 0}
          />
          <DikkatKarti
            href="/panel/onaylar" etiket="Onay bekleyen ajan işi" deger={shown(bekleyen.count)}
            aciklama="Onaylar" vurgu={(bekleyen.count ?? 0) > 0}
          />
          <DikkatKarti href="/panel/ajanlar" etiket="Ajan merkezi" deger={merkez} aciklama="Ajanlar" vurgu={merkez !== "Çalışıyor"} />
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

      <section aria-labelledby="merkez-baslik" className="grid gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="merkez-baslik" className="t-h3">Ajan merkezi</h2>
          <div className="flex flex-wrap gap-4">
            <Link href="/panel/yonetim/musteri-bulma" className="text-ink underline decoration-rule underline-offset-4">Müşteri Bulma</Link>
            <Link href="/panel/onaylar" className="text-ink underline decoration-rule underline-offset-4">Onaylar</Link>
            <Link href="/panel/ajanlar" className="text-ink underline decoration-rule underline-offset-4">Ajanlar</Link>
          </div>
        </div>
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="Merkez" value={merkez} />
          <Stat label="Onay bekleyen" value={shown(bekleyen.count)} />
          <Stat label="Son 24 saatte hata" value={shown(hatalar.count)} />
          <Stat label="Bu ay yapay zeka" value={harcamaMetni} />
        </dl>
        {yzHarcama !== null && butce !== null && yzHarcama >= 0.8 * butce ? (
          <p role="status" className="text-ink">
            {yzHarcama >= butce
              ? "Yapay zeka bütçesi doldu. Yapay zeka isteyen işler bekliyor."
              : "Yapay zeka bütçesinin %80'i doldu."}
          </p>
        ) : null}
        <div className="rounded-[6px] border border-rule bg-deep p-4">
          <h3 className="text-ink">Sabah özeti</h3>
          {ozet.error ? (
            <p className="mt-2 text-mute">Özet okunamadı.</p>
          ) : ozetMetni ? (
            <p className="mt-2 whitespace-pre-wrap text-sm text-mute">{ozetMetni}</p>
          ) : (
            <p className="mt-2 text-mute">Henüz özet yok. Her sabah 07.30&apos;da gelir.</p>
          )}
        </div>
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
          <Link href="/panel/yonetim/talepler" className="text-ink underline decoration-rule underline-offset-4 hover:text-cyan-ink">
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
                        <Link href={`/panel/talepler/${lead.id}`} className="text-ink underline decoration-rule underline-offset-4 hover:text-cyan-ink">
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
                      <Link href={`/blog/${post.slug}`} className="text-ink underline decoration-rule underline-offset-4 hover:text-cyan-ink">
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
