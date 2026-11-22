import Link from "next/link";
import type { QuestionBlock } from "@/content/types";

/** In-page index of the question blocks; sits under the page lead. */
export function QuestionIndex({ blocks }: { blocks: QuestionBlock[] }) {
  return (
    <nav aria-label="Sayfa içeriği" className="mt-8">
      <ul className="flex flex-wrap gap-x-5 gap-y-2 text-[0.95rem]">
        {blocks.map((block) => (
          <li key={block.id}>
            <Link href={`#${block.id}`} className="link-quiet inline-flex min-h-11 items-center">
              {block.question}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Question heading on the left, direct answer and support on the right. */
export function QuestionBlocks({ blocks, firstBorder = false }: { blocks: QuestionBlock[]; firstBorder?: boolean }) {
  return blocks.map((block, index) => {
    const List = block.ordered ? "ol" : "ul";
    return (
      <section
        key={block.id}
        id={block.id}
        aria-labelledby={`${block.id}-baslik`}
        className={`section scroll-mt-24 ${index > 0 || firstBorder ? "border-t border-rule" : ""}`}
      >
        <div className="shell grid gap-8 lg:grid-cols-12 lg:gap-8">
          <h2 id={`${block.id}-baslik`} className="t-h2 lg:col-span-5">
            {block.question}
          </h2>
          <div className="prose-flow lg:col-span-7 [&>*]:max-w-[68ch]">
            {block.paragraphs.map((text) => (
              <p key={text}>{text}</p>
            ))}
            {block.list ? (
              <List>
                {block.list.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </List>
            ) : null}
            {block.after?.map((text) => (
              <p key={text}>{text}</p>
            ))}
            {block.link ? (
              <p>
                <Link href={block.link.href}>{block.link.label}</Link>
              </p>
            ) : null}
            {block.source ? <p className="text-[0.9rem] text-mute">{block.source}</p> : null}
          </div>
        </div>
      </section>
    );
  });
}
