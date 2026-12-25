import Link from "next/link";
import Image from "next/image";
import { Gallery } from "@/components/gallery";

export default function HomePage() {
  return (
    <main id="main" className="page-width">
      <section className="intro" aria-labelledby="intro-heading">
        <div>
          <p className="eyebrow">An independent art & print studio</p>
          <h1 id="intro-heading">
            Familiar faces.
            <br />A new <em>dimension.</em>
          </h1>
        </div>
        <div className="intro-note">

          <p>
            Playful little worlds, built in layers.
            <br />
            Art that invites you to look a little closer.
          </p>
          <a className="text-link" href="#work">
            Find your favorite
          </a>
        </div>
      </section>
      <Gallery />
      <section
        className="artist-invitation"
        aria-labelledby="artist-invitation-heading"
      >
        <div className="artist-invitation-image">
          <Image
            src="/images/xici.jpg"
            alt="Illustrated portrait of Xici in glasses and a blue beret, with Pikachu on her shoulder"
            width={220}
            height={220}
          />
        </div>
        <div>
          <p className="eyebrow">The person behind the prints</p>
          <h2 id="artist-invitation-heading">
            A little curiosity goes a long way.
          </h2>
          <p>Meet Xici, and the studio behind these little worlds.</p>
        </div>
        <Link className="outlined-link" href="/about">
          About Xici
        </Link>
      </section>
    </main>
  );
}
