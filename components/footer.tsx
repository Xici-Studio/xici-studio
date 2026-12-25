import Link from "next/link";

export function Footer() {
  return (
    <footer className="site-footer page-width">
      <p>A little art. A little everyday joy.</p>
      <div>
        <span>© {new Date().getFullYear()} Xici Studio</span>
        <Link href="/about">Meet the artist</Link>
      </div>
    </footer>
  );
}
