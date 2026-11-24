import type { Viewport } from "next";

// The blog wears the light theme (site-theme.css .blog-light); the browser chrome follows.
export const viewport: Viewport = { themeColor: "#f5f3ee", colorScheme: "light" };

export default function BlogLayout({ children }: LayoutProps<"/blog">) {
  return <div className="blog-light">{children}</div>;
}
