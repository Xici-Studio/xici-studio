import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { studio } from "@/lib/studio";
import { ContactIcon } from "@/components/icons";

export const metadata: Metadata = {
  title: "About Xici",
  description:
    "Meet Xici, a designer and 3D printing enthusiast creating playful, textured prints at Xici Studio.",
};

export default function AboutPage() {
  return (
    <main id="main" className="page-width about-page">
      <div className="about-portrait">
        <Image
          src="/images/xici.jpg"
          alt="Illustrated portrait of Xici wearing glasses and a blue beret, thinking with Pikachu beside her"
          width={1600}
          height={1600}
          priority
          sizes="(max-width: 800px) 100vw, 50vw"
        />
        <span className="portrait-caption">
          A little self-portrait, with a little company.
        </span>
      </div>
      <section className="about-copy">
        <p className="eyebrow">The artist behind the studio</p>
        <h1>
          Hello,
          <br />
          I’m <em>{studio.artist}.</em>
        </h1>
        {studio.bioIsDraft && (
          <span className="draft-label">A little introduction · draft</span>
        )}
        <div className="bio">
          {studio.bio.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
        <div className="about-links">
          <Link href="/" className="filled-link">
            Explore the work
          </Link>
        </div>
        <nav className="social-links" aria-label="Connect with Xici">
          <p>{studio.socialHandle}</p>
          <div>
            {studio.socials.map((social) => (
              <a
                key={social.name}
                href={social.url}
                className="social-link"
                target="_blank"
                rel="noopener noreferrer"
              >
                <span className={`social-icon social-icon-${social.name.toLowerCase()}`}>
                  <ContactIcon platform={social.name} />
                </span>
                <span>{social.name}</span>
              </a>
            ))}
            <a href={`mailto:${studio.email}`} className="social-link email-link">
              <span className="social-icon social-icon-email">
                <ContactIcon platform="Email" />
              </span>
              <span>{studio.email}</span>
            </a>
          </div>
        </nav>
      </section>
      <section className="about-detail">
        <p className="eyebrow">A different point of view</p>
        <h2>
          Some details
          <br />
          come to light <em>slowly.</em>
        </h2>
        <p>
          A raised edge. A tiny shadow. A familiar character in an unexpected
          place. These prints are made to be seen up close, from more than one
          angle.
        </p>
      </section>
    </main>
  );
}
