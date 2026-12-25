import Link from "next/link";

export default function NotFound() {
  return (
    <main id="main" className="page-width not-found">
      <p className="eyebrow">Not in this collection</p>
      <h1>
        This little world
        <br />
        isn’t here.
      </h1>
      <p>Let’s take you back to the work.</p>
      <Link href="/" className="filled-link">
        Back to the gallery
      </Link>
    </main>
  );
}
