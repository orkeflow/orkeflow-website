import type { ReactNode } from "react";

// The invite and password-reset confirmation page matches the login page's theme.
export default function AuthLayout({ children }: { children: ReactNode }) {
  return <div className="site-theme">{children}</div>;
}
