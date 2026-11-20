import Link from "next/link";
import { blogTopics, topicLabels, type BlogTopic } from "@/content/blog-topics";

/** Topic links. Each topic is its own indexable page, so these are plain links, not filters. */
export function TopicNav({ active }: { active?: BlogTopic }) {
  const items: { href: string; label: string; current: boolean }[] = [
    { href: "/blog", label: "Tümü", current: !active },
    ...blogTopics.map((t) => ({ href: `/blog/konu/${t}`, label: topicLabels[t], current: active === t })),
  ];
  return (
    <nav aria-label="Konular">
      <p className="t-label">Konu</p>
      <ul className="mt-3 flex flex-wrap gap-2">
        {items.map((item) => (
          <li key={item.href}>
            <Link href={item.href} className="chip no-underline" aria-current={item.current ? "page" : undefined}>
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
