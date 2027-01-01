"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { works } from "@/lib/works";
import { CubeIcon, GridIcon, ListIcon } from "./icons";
import { PrintPhoto } from "./print-photo";

const filters = ["All works", ...new Set(works.map((work) => work.collection))];

export function Gallery() {
  const [filter, setFilter] = useState<(typeof filters)[number]>("All works");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [orderedWorks, setOrderedWorks] = useState(works);

  useEffect(() => {
    // Keep SSR and hydration identical, then shuffle once per gallery visit.
    // Copy the catalog: product navigation and filter order must stay unchanged.
    const shuffled = [...works];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    setOrderedWorks(shuffled);
  }, []);

  const visible = orderedWorks.filter(
    (work) => filter === "All works"
      ? work.collection !== "Playful Objects"
      : work.collection === filter,
  );
  return (
    <section id="work" className="work-section" aria-labelledby="work-heading">
      <div className="gallery-toolbar">
        <h2 id="work-heading">
          Selected works <span>({visible.length})</span>
        </h2>
        <div className="gallery-tools">
          <div className="filters" aria-label="Filter works">
            {filters.map((label) => (
              <button
                key={label}
                onClick={() => setFilter(label)}
                aria-pressed={filter === label}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="view-switch" aria-label="Gallery layout">
            <button
              aria-label="Grid view"
              aria-pressed={view === "grid"}
              onClick={() => setView("grid")}
            >
              <GridIcon />
            </button>
            <button
              aria-label="List view"
              aria-pressed={view === "list"}
              onClick={() => setView("list")}
            >
              <ListIcon />
            </button>
          </div>
        </div>
      </div>
      <p className="sr-only" aria-live="polite">
        Showing {visible.length}{" "}
        {filter === "All works" ? "works" : `${filter} works`}
      </p>
      <div className={`gallery gallery-${view}`}>
        {visible.map((work, index) => (
          <article key={work.slug} className="work-card">
            <div className="work-image">
              <Link
                href={`/works/${work.slug}`}
                className="work-image-link"
                aria-label={`View ${work.title}`}
              >
                <PrintPhoto
                  work={work}
                  sizes={
                    view === "grid"
                      ? "(max-width: 600px) 100vw, (max-width: 1000px) 50vw, 33vw"
                      : "(max-width: 600px) 40vw, 260px"
                  }
                  priority={index < 3}
                />
              </Link>
              <Link
                href={`/works/${work.slug}?view=3d#artwork`}
                className="model-badge"
                aria-label={`Explore ${work.title} in 3D`}
              >
                <CubeIcon /> Explore in 3D
              </Link>
            </div>
            <div className="work-card-copy">
              <p className="work-collection">{work.collection}</p>
              <h3>
                <Link href={`/works/${work.slug}`}>{work.title}</Link>
              </h3>
              <p className="work-subject">{work.subject}</p>
              <p className="list-description">{work.description}</p>
            </div>
            <span className="work-medium">
              {work.kind === "object" ? "3D-printed storage box" : "3D-printed relief"}
            </span>
          </article>
        ))}
        {view === "grid" && filter === "All works" && (
          <div className="gallery-note">
            <CubeIcon />
            <h3>
              There’s more{" "}
              <br />
              to the surface.
            </h3>
            <p>
              Every piece has its own landscape of raised details. Open a work
              and turn it in 3D to see it from a different angle.
            </p>
            <span>Look closer. Take a different angle.</span>
          </div>
        )}
      </div>
    </section>
  );
}
