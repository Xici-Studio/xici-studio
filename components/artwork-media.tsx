"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import type { Work } from "@/lib/works";
import { CubeIcon } from "./icons";
import { PrintPhoto } from "./print-photo";

const ReliefViewer = dynamic(() => import("./relief-viewer"), {
  ssr: false,
  loading: () => (
    <div className="viewer-loading">
      <CubeIcon />
      <p>Opening the 3D view…</p>
    </div>
  ),
});

export function ArtworkMedia({ work }: { work: Work }) {
  const object = work.kind === "object";
  const [selection, setSelection] = useState<{ slug: string; src: string | null }>({
    slug: work.slug,
    src: null,
  });
  // Reset synchronously on navigation so neither a previous render nor its caption flashes.
  if (selection.slug !== work.slug) setSelection({ slug: work.slug, src: null });
  const printViews = object ? undefined : work.photo.additionalViews;
  const selectedPrintView = selection.slug === work.slug
    ? printViews?.find((item) => item.src === selection.src)
    : undefined;
  // Keep this display-only work separate from the original photo used by the 3D viewer.
  const displayWork: Work = selectedPrintView ? {
    ...work,
    image: selectedPrintView.src,
    alt: selectedPrintView.alt,
    photo: {
      width: selectedPrintView.width,
      height: selectedPrintView.height,
      crop: [0, 0, selectedPrintView.width, selectedPrintView.height],
      caption: selectedPrintView.caption,
    },
  } : work;
  const searchParams = useSearchParams();
  const view = searchParams.get("view") === "3d" ? "model" : "photo";

  function setView(next: "photo" | "model") {
    const url = new URL(window.location.href);
    if (next === "model") url.searchParams.set("view", "3d");
    else url.searchParams.delete("view");
    // Next.js synchronizes native history updates with useSearchParams.
    // Replacing avoids filling browser history with individual tab changes.
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
  }
  return (
    <section id="artwork" className="artwork-media" aria-label={`Views of ${work.title}`}>
      <div
        className="media-tabs"
        role="tablist"
        aria-label={object ? "Object view" : "Artwork view"}
        onKeyDown={(event) => {
          if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key))
            return;
          event.preventDefault();
          const next =
            event.key === "Home"
              ? "photo"
              : event.key === "End"
                ? "model"
                : view === "photo"
                  ? "model"
                  : "photo";
          setView(next);
          document
            .getElementById(next === "photo" ? "photo-tab" : "model-tab")
            ?.focus();
        }}
      >
        <button
          id="photo-tab"
          role="tab"
          tabIndex={view === "photo" ? 0 : -1}
          aria-selected={view === "photo"}
          aria-controls="artwork-panel"
          onClick={() => setView("photo")}
        >
          {object ? "The object" : "The print"}
        </button>
        <button
          id="model-tab"
          role="tab"
          tabIndex={view === "model" ? 0 : -1}
          aria-selected={view === "model"}
          aria-controls="artwork-panel"
          onClick={() => setView("model")}
        >
          <CubeIcon /> Explore in 3D
        </button>
      </div>
      <div
        id="artwork-panel"
        role="tabpanel"
        aria-labelledby={view === "photo" ? "photo-tab" : "model-tab"}
      >
        {view === "photo" ? (
          <>
          <div className="product-photo">
            <PrintPhoto
              work={displayWork}
              detail
              priority
              sizes="(max-width: 800px) 100vw, 60vw"
            />
            <button
              className="photo-3d-invitation"
              onClick={() => setView("model")}
            >
              <CubeIcon />
              <span>
                {object ? "View this object in 3D" : "View this print in 3D"}
              </span>
            </button>
          </div>
          {!!printViews?.length && (
            <div className="print-view-selector" role="group" aria-label="Print views">
              <button
                type="button"
                aria-pressed={!selectedPrintView}
                onClick={() => setSelection({ slug: work.slug, src: null })}
              >
                Front view
              </button>
              {printViews.map((item) => (
                <button
                  key={item.src}
                  type="button"
                  aria-pressed={selectedPrintView?.src === item.src}
                  onClick={() => setSelection({ slug: work.slug, src: item.src })}
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}
          </>
        ) : (
          <ReliefViewer
            slug={work.slug}
            title={work.title}
            photo={work.image}
            textureMode={work.textureMode}
            interiorLidNode={work.interiorLidNode}
            object={object}
            onBack={() => setView("photo")}
          />
        )}
      </div>
      <p className="media-caption">
        {view === "photo"
          ? displayWork.photo.caption ?? "The finished print, photographed in its frame."
          : object ? "3D preview with embedded photographed lid colors." : "3D preview with colors from the photographed print."}
      </p>
    </section>
  );
}
