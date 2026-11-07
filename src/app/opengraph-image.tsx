import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

// Share image built at build time from the real logo file and brand colours.
// The logo is placed whole, never cropped or recoloured.
export const alt = "Orkeflow: Tekrarlayan işleri akıllı akışlara dönüştürün.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const font = (file: string) =>
  readFile(join(process.cwd(), "node_modules/@fontsource/barlow/files", file));

export default async function OpengraphImage() {
  const [logo, latin, latinExt] = await Promise.all([
    readFile(join(process.cwd(), "public/brand/orkeflow-emblem-512.png")),
    font("barlow-latin-500-normal.woff"),
    font("barlow-latin-ext-500-normal.woff"),
  ]);
  const logoSrc = `data:image/png;base64,${logo.toString("base64")}`;

  const ring = (color: string, filled = false) => (
    <div
      style={{
        width: 18,
        height: 18,
        borderRadius: 9,
        border: `3px solid ${color}`,
        backgroundColor: filled ? color : "#111111",
      }}
    />
  );

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          backgroundColor: "#111111",
          color: "#F5F3EE",
          fontFamily: "Barlow",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logoSrc} width={84} height={84} alt="" />
          <div style={{ fontSize: 56, letterSpacing: -1 }}>Orkeflow</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 36 }}>
          <div style={{ fontSize: 70, lineHeight: 1.04, letterSpacing: -2, maxWidth: 900 }}>
            Tekrarlayan işleri akıllı akışlara dönüştürün.
          </div>
          <div style={{ display: "flex", alignItems: "center", width: 520 }}>
            {ring("#FFB000")}
            <div style={{ flex: 1, height: 2, backgroundColor: "#FFB000" }} />
            {ring("#FF7A00", true)}
            <div style={{ flex: 1, height: 2, backgroundColor: "#F04A00" }} />
            {ring("#F04A00")}
          </div>
        </div>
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
