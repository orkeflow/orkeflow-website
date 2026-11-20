import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { topicLabels } from "@/content/blog-topics";
import { getPost, posts } from "@/lib/blog/posts";

// One share image per post, built at build time in the brand colours with the real emblem.
// This is a route handler, not the opengraph-image file convention: inside the (site) route
// group that convention adds a hash to the URL, and the JSON-LD and sitemap need a stable one.
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return posts.map((p) => ({ slug: p.slug }));
}

const size = { width: 1200, height: 630 };

const font = (file: string) => readFile(join(process.cwd(), "node_modules/@fontsource/barlow/files", file));

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return new Response("Not found", { status: 404 });
  const title = post.title;
  const [logo, latin, latinExt] = await Promise.all([
    readFile(join(process.cwd(), "public/brand/orkeflow-emblem-512.png")),
    font("barlow-latin-500-normal.woff"),
    font("barlow-latin-ext-500-normal.woff"),
  ]);
  const logoSrc = `data:image/png;base64,${logo.toString("base64")}`;
  const fontSize = title.length > 70 ? 54 : title.length > 45 ? 62 : 72;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%", height: "100%", display: "flex", flexDirection: "column",
          justifyContent: "space-between", padding: "72px 80px",
          backgroundColor: "#111111", color: "#F5F3EE", fontFamily: "Barlow",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logoSrc} width={72} height={72} alt="" />
          <div style={{ fontSize: 40, letterSpacing: -1 }}>Orkeflow Blog</div>
          <div style={{ marginLeft: "auto", fontSize: 28, color: "#FF7A00" }}>{topicLabels[post.topic]}</div>
        </div>
        <div style={{ display: "flex", fontSize, lineHeight: 1.06, letterSpacing: -2, maxWidth: 1040 }}>{title}</div>
        <div style={{ display: "flex", height: 6, width: 240, backgroundColor: "#FF7A00" }} />
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Barlow", data: latin, weight: 500, style: "normal" },
        { name: "Barlow", data: latinExt, weight: 500, style: "normal" },
      ],
    },
  );
}
