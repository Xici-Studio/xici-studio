"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function Header() {
  const pathname = usePathname();
  return (
    <header className="site-header page-width">
      <Link href="/" className="wordmark" aria-label="Xici Studio home">
        xici<span>studio</span>

      </Link>
      <nav aria-label="Main navigation">
        <Link
          href="/"
          aria-current={
            pathname === "/" || pathname.startsWith("/works/")
              ? "page"
              : undefined
          }
        >
          The work
        </Link>
        <Link
          href="/about"
          aria-current={pathname === "/about" ? "page" : undefined}
        >
          About Xici
        </Link>
      </nav>
    </header>
  );
}
