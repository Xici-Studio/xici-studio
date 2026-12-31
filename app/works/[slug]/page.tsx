import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getWork, works } from "@/lib/works";
import { ArtworkMedia } from "@/components/artwork-media";
import { CubeIcon } from "@/components/icons";
import { PrintPhoto } from "@/components/print-photo";

export function generateStaticParams() {
  return works.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const work = getWork((await params).slug);
  return work
    ? {
        title: work.title,
        description: work.description.replace(/\s+/g, " "),
        openGraph: { images: [{ url: work.image, alt: work.alt }] },
      }
    : {};
}

export default async function WorkPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const work = getWork((await params).slug);
  if (!work) notFound();
  const object = work.kind === "object";
  const material = work.material ?? (object ? undefined : "PLA filament");
  const nextWork =
    works[(works.findIndex((w) => w.slug === work.slug) + 1) % works.length];
  return (
    <main id="main" className="page-width product-page">
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link href="/">The work</Link>
        <span>/</span>
        <span>{work.title}</span>
      </nav>
      <div className="product-layout">
        <Suspense
          fallback={
            <section
              id="artwork"
              className="artwork-media"
              aria-label={`Views of ${work.title}`}
            >
              <div className="product-photo">
                <PrintPhoto
                  work={work}
                  detail
                  priority
                  sizes="(max-width: 800px) 100vw, 60vw"
                />
              </div>
            </section>
          }
        >
          <ArtworkMedia work={work} />
        </Suspense>
        <section className="product-copy">
          <p className="eyebrow">{work.collection}</p>
          <h1>{work.title}</h1>
          <p className="product-subject">{work.subject}</p>
          <div className="product-description">
            {work.description.split("\n\n").map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
          <dl className="specifications">
            <div>
              <dt>Medium</dt>
              <dd>{object ? "3D-printed storage box" : "3D-printed relief"}</dd>
            </div>
            {material && <div>
              <dt>Material</dt>
              <dd>{material}</dd>
            </div>}
            <div>
              <dt>{object ? "Dimensions" : "Print sizes"}</dt>
              <dd>
                {object ? work.dimensions : work.sizes.map((size) => (
                  <span key={size}>
                    {size}
                    {work.pricesUsd?.[size] !== undefined && ` — $${work.pricesUsd[size]}`}
                  </span>
                ))}
              </dd>
            </div>
            <div>
              <dt>By</dt>
              <dd>
                <Link href="/about">Xici Studio</Link>
              </dd>
            </div>
          </dl>
          <div className="relief-note">
            <CubeIcon />
            <div>
              <h2>{object ? "Turn this object into 3D" : "A new angle on the artwork."}</h2>
              <p>
                {object ? "Switch to 3D and take a spin around the box. A tidy little home for your next printing adventure." : "Switch to 3D and turn the artwork in your hands. See its colors and raised shape from a different angle."}
              </p>
            </div>
          </div>
          <p className="showroom-note">
            Part of the studio collection. Take a look around.
          </p>
        </section>
      </div>
      <section className="next-work">
        <div>
          <p className="eyebrow">A little more to explore</p>
          <h2>{nextWork.title}</h2>
          <Link href={`/works/${nextWork.slug}`} className="text-link">
            View the next work
          </Link>
        </div>
        <Link href={`/works/${nextWork.slug}`} className="next-work-photo" tabIndex={-1} aria-hidden="true">
          <PrintPhoto work={nextWork} sizes="100px" />
        </Link>
      </section>
    </main>
  );
}
