export type PrintView = {
  src: string;
  width: number;
  height: number;
  label: string;
  caption: string;
  alt: string;
};

export type Work = {
  kind?: "object";
  textureMode?: "embedded-photo";
  interiorLidNode?: string;
  material?: string;
  dimensions?: string;
  slug: string;
  title: string;
  subject: string;
  collection: string;
  description: string;
  image: string;
  photo: {
    width: number;
    height: number;
    caption?: string;
    // Product-page static views only; never used by collection cards or 3D textures.
    additionalViews?: PrintView[];
    // Prepared 4:5 source for gallery cards and next-work thumbnails only.
    gallery?: { src: string; width: number; height: number };
    // Display-only crop [x, y, width, height], in source pixels, at 4:5.
    crop: [number, number, number, number];
  };
  alt: string;
  sizes: string[];
  // Display-only prices in USD, keyed by an available print size.
  pricesUsd?: Partial<Record<string, number>>;
};

// Edit this catalog to add works. Images and models share the work's slug.
export const works: Work[] = [
  {
    slug: "pikachu-portrait",
    title: "Pikachu with Grey Felt Hat",
    subject: "Inspired by Vincent van Gogh",
    collection: "Pokémon",
    description: [
      "Originally illustrated for the 2023 Pokémon × Van Gogh Museum collaboration, Pikachu takes on the role of the Dutch master in a charming tribute to his iconic Self-Portrait with Grey Felt Hat.",
      "Recreated layer by layer through 3D printing, the swirling blues and golden yellows take on a tactile dimension, bringing Van Gogh’s expressive brushstrokes to life.",
    ].join("\n\n"),
    image: "/images/pikachu-portrait.jpg",
    photo: {
      width: 1752, height: 2336, crop: [240, 270, 1280, 1600],
      additionalViews: [{
        src: "/images/pikachu-portrait-angle45.jpg",
        width: 1200,
        height: 1500,
        label: "45° view",
        caption: "45° rendered view from the 3D model, with colors from the photographed print.",
        alt: "45° rendered view of Pikachu with Grey Felt Hat, with colors from the photographed print",
      }],
    },
    alt: "Black-framed relief print of Pikachu in a grey hat against a textured blue background",
    sizes: ["9.45 × 11.81″", "6.93 × 8.66″"],
    pricesUsd: { "9.45 × 11.81″": 40, "6.93 × 8.66″": 25 },
  },
  {
    slug: "eevee-portrait",
    title: "Eevee with Straw Hat",
    subject: "Inspired by Vincent van Gogh",
    collection: "Pokémon",
    description: [
      "Part of the 2023 Pokémon × Van Gogh Museum collaboration, this portrait reimagines Van Gogh’s Self-Portrait with a Straw Hat with the ever-curious Eevee.",
      "A sunlit straw hat, soft golden fur, and sweeping shades of blue come together in a textured 3D print that captures the warmth and quiet charm of the original illustration.",
    ].join("\n\n"),
    image: "/images/eevee-portrait.jpg",
    photo: {
      width: 1752, height: 2336, crop: [240, 270, 1280, 1600],
      additionalViews: [{
        src: "/images/eevee-portrait-angle45.jpg",
        width: 1200,
        height: 1500,
        label: "45° view",
        caption: "45° rendered view from the 3D model, with colors from the photographed print.",
        alt: "45° rendered view of Eevee with Straw Hat, with colors from the photographed print",
      }],
    },
    alt: "Black-framed relief print of Eevee wearing a straw hat against swirling blue strokes",
    sizes: ["9.45 × 11.81″", "6.93 × 8.66″"],
    pricesUsd: { "9.45 × 11.81″": 40, "6.93 × 8.66″": 25 },
  },
  {
    slug: "the-little-scream",
    title: "Pikachu, The Scream",
    subject: "Inspired by Edvard Munch",
    collection: "Pokémon",
    description: [
      "What could possibly have startled Pikachu?",
      "A playful reinterpretation of Edvard Munch’s iconic The Scream, this piece places Pikachu beneath a fiery orange sky, surrounded by swirling waters and dramatic lines. Recreated in layered 3D texture, it turns a masterpiece of existential angst into an adorably relatable moment of panic.",
    ].join("\n\n"),
    image: "/images/the-little-scream.jpg",
    photo: {
      width: 1752, height: 2336, crop: [240, 270, 1280, 1600],
      additionalViews: [{
        src: "/images/the-little-scream-angle45.jpg",
        width: 1200,
        height: 1500,
        label: "45° view",
        caption: "45° rendered view from the 3D model, with colors from the photographed print.",
        alt: "45° rendered view of Pikachu, The Scream, with colors from the photographed print",
      }],
    },
    alt: "Framed relief of a surprised Pikachu on a bridge beneath an orange sky, inspired by The Scream",
    sizes: ["9.45 × 11.81″", "6.93 × 8.66″"],
    pricesUsd: { "9.45 × 11.81″": 40, "6.93 × 8.66″": 25 },
  },
  {
    slug: "a-little-kitchen-chaos",
    title: "I Think I Can Still Save This",
    subject: "Psyduck Adventures · In the Kitchen",
    collection: "Pokémon",
    description: [
      "The pasta is airborne. The stove is on fire. Charmander has found the fire extinguisher.",
      "But with enough confidence, there’s nothing a Psyduck can’t handle.",
      "Probably.",
    ].join("\n\n"),
    image: "/images/a-little-kitchen-chaos.jpg",
    photo: {
      width: 1752, height: 2336, crop: [240, 270, 1280, 1600],
      additionalViews: [{
        src: "/images/a-little-kitchen-chaos-angle45.jpg",
        width: 1200,
        height: 1500,
        label: "45° view",
        caption: "45° rendered view from the 3D model, with colors from the photographed print.",
        alt: "45° rendered view of I Think I Can Still Save This, with colors from the photographed print",
      }],
    },
    alt: "Framed relief illustration of chef Psyduck in a chaotic kitchen with Pikachu and Charmander",
    sizes: ["9.45 × 11.81″", "6.93 × 8.66″"],
    pricesUsd: { "9.45 × 11.81″": 40, "6.93 × 8.66″": 25 },
  },
  {
    slug: "a-snow-day",
    title: "Just Five More Minutes",
    subject: "Psyduck Adventures · At the Onsen",
    collection: "Pokémon",
    description: [
      "Snow-covered rooftops, freshly steamed buns, and a perfectly warm bath surrounded by friends.",
      "For once, there’s nothing to figure out, nothing to worry about, and absolutely no reason to get out.",
      "Maybe five more minutes. Or fifty.",
    ].join("\n\n"),
    image: "/images/a-snow-day.jpg",
    photo: {
      width: 1752, height: 2336, crop: [240, 270, 1280, 1600],
      additionalViews: [{
        src: "/images/a-snow-day-angle45.jpg",
        width: 1200,
        height: 1500,
        label: "45° view",
        caption: "45° rendered view from the 3D model, with colors from the photographed print.",
        alt: "45° rendered view of Just Five More Minutes, with colors from the photographed print",
      }],
    },
    alt: "Framed relief illustration of Pokémon enjoying a snowy hot spring beside a warm dumpling stand",
    sizes: ["9.45 × 11.81″", "6.93 × 8.66″"],
    pricesUsd: { "9.45 × 11.81″": 40, "6.93 × 8.66″": 25 },
  },
  {
    slug: "psyduck-office",
    title: "But It Worked On My Machine…",
    subject: "Psyduck Adventures · At the Office",
    collection: "Pokémon",
    description: [
      "It’s 3 AM. Production is down.\nSlowpoke found the bug.\nPsyduck ran git blame.\nApparently, it was Psyduck. 🫠",
      "At least the rubber duck is listening.",
    ].join("\n\n"),
    image: "/images/psyduck-office.jpg",
    photo: {
      width: 955, height: 1280, crop: [125, 150, 704, 880],
      additionalViews: [{
        src: "/images/psyduck-office-angle45.jpg",
        width: 1200,
        height: 1500,
        label: "45° view",
        caption: "45° rendered view from the 3D model, with colors from the photographed print.",
        alt: "45° rendered view of But It Worked On My Machine…, with colors from the photographed print",
      }],
    },
    alt: "Black-framed relief of Psyduck and Slowpoke at computer desks in a late-night coding office",
    sizes: ["9.45 × 11.81″", "6.93 × 8.66″"],
    pricesUsd: { "9.45 × 11.81″": 40, "6.93 × 8.66″": 25 },
  },
  {
    slug: "painting-tomorrow",
    title: "Painting Tomorrow",
    subject: "Making Tomorrow",
    collection: "Making Tomorrow",
    description: [
      "Overlooking San Francisco, an artist and her little companion watch as a monochromatic world comes to life through the strokes of her paintbrush.",
      "Color flows across the sky, breathes life into the city, and transforms the ordinary into something extraordinary. Yet some corners remain untouched, holding space for possibilities still waiting to be discovered.",
      "Painting Tomorrow is a reflection on imagination, creativity, and the quiet beauty of becoming. A reminder that the future is not something we simply wait for, but something we have the freedom to create, one brushstroke at a time.",
    ].join("\n\n"),
    image: "/images/painting-tomorrow-display-5e2af66f5b75.jpg",
    photo: {
      width: 955, height: 1280, crop: [125, 150, 704, 880],
      caption: "Artwork photographed from the finished print, shown in a display mockup.",
      additionalViews: [{
        src: "/images/painting-tomorrow-angle45.jpg",
        width: 1200,
        height: 1500,
        label: "45° view",
        caption: "45° rendered view from the 3D model, with colors from the photographed print.",
        alt: "45° rendered view of Painting Tomorrow, with colors from the photographed print",
      }],
    },
    alt: "Black-framed display mockup of an artist and her little companion overlooking San Francisco as painted color brings a monochromatic world to life",
    sizes: ["9.45 × 11.81″"],
  },
  {
    slug: "boba-by-the-bay",
    title: "Boba by the Bay",
    subject: "Boba · Golden Gate Bridge",
    collection: "Pet Portraits",
    description: "A little gift I made for a friend, featuring Boba against the iconic Golden Gate Bridge. This piece turns a favorite memory into a one-of-a-kind keepsake.",
    image: "/images/boba-by-the-bay.jpg",
    photo: {
      width: 955, height: 1280, crop: [125, 150, 704, 880],
      additionalViews: [{
        src: "/images/boba-by-the-bay-angle45.jpg",
        width: 1200,
        height: 1500,
        label: "45° view",
        caption: "45° rendered view from the 3D model, with colors from the photographed print.",
        alt: "45° rendered view of Boba by the Bay, with colors from the photographed print",
      }],
    },
    alt: "Black-framed portrait of Boba wearing a blue harness, with the Golden Gate Bridge and yellow flowers behind him",
    sizes: ["5 × 7″"],
  },
  {
    slug: "ghost-bakery",
    title: "I Said Rise, Not Levitate",
    subject: "Pikachu Bakery · The Ghost Shift",
    collection: "Pokémon",
    description: [
      "The oven is warm. The dough is floating. The new assistants are all ghosts.",
      "Pikachu is starting to think ‘extra hands’ was a poor choice of words.",
    ].join("\n\n"),
    image: "/images/ghost-bakery-3cf0681eb957.jpg",
    photo: {
      additionalViews: [{
        src: "/images/ghost-bakery-angle45.jpg",
        width: 1200,
        height: 1500,
        label: "45° view",
        caption: "45° rendered view from the 3D model, with colors from the photographed print.",
        alt: "45° rendered view of I Said Rise, Not Levitate, with colors from the photographed print",
      }],
      width: 955,
      height: 1280,
      crop: [125, 150, 704, 880],
      caption: "Display mockup using the photographed print.",
    },
    alt: "Black-framed display mockup of chef Pikachu in a warm bakery with Gastly, Haunter, and Gengar",
    sizes: ["9.45 × 11.81″", "6.93 × 8.66″"],
    pricesUsd: { "9.45 × 11.81″": 40, "6.93 × 8.66″": 25 },
  },
  {
    slug: "winter-window",
    title: "We Can Go Out Later",
    subject: "A Winter Getaway · By the Window",
    collection: "Pokémon",
    description: [
      "A snowy village, a warm scarf, and the best seat by the window.",
      "Pikachu is ready to explore. Eevee has other plans. For now, the mountains can wait.",
    ].join("\n\n"),
    image: "/images/winter-window-original-71cd726d5aaf.jpg",
    photo: {
      additionalViews: [{
        src: "/images/winter-window-angle45.jpg",
        width: 1200,
        height: 1500,
        label: "45° view",
        caption: "45° rendered view from the 3D model, with colors from the photographed print.",
        alt: "45° rendered view of We Can Go Out Later, with colors from the photographed print",
      }],
      width: 955,
      height: 1280,
      crop: [125, 150, 704, 880],
      caption: "Display mockup using the photographed print.",
    },
    alt: "Black-framed display mockup of Eevee sleeping beside scarf-wearing Pikachu, a camera, and a map by a snowy window",
    sizes: ["9.45 × 11.81″", "6.93 × 8.66″"],
    pricesUsd: { "9.45 × 11.81″": 40, "6.93 × 8.66″": 25 },
  },
  {
    kind: "object",
    textureMode: "embedded-photo",
    interiorLidNode: "Lid",
    slug: "bambu-tool-head",
    title: "Bambu Lab H3C/P3C Tool Head",
    subject: "Tool Storage",
    collection: "Playful Objects",
    description: [
      "Pikachu is ready for battle. Your tool heads are ready for their next print.",
      "A blue, console-inspired storage box with a sliding lid, keeping a little order between adventures. Less hunting for tools. More printing.",
    ].join("\n\n"),
    image: "/images/bambu-tool-head-b6bb9da10cbc.jpg",
    photo: {
      width: 1280, height: 960, crop: [0, 0, 1280, 960],
      caption: "Display image of the storage box.",
      gallery: { src: "/images/bambu-tool-head-gallery-matched-007d7cd49758.jpg", width: 960, height: 1200 },
    },
    alt: "Blue console-inspired tool storage box with a sliding Pikachu lid",
    material: "PLA filament",
    dimensions: "10.39 × 5.20 × 1.90″",
    sizes: [],
  },
  {
    kind: "object",
    textureMode: "embedded-photo",
    interiorLidNode: "Lid",
    slug: "bambu-hotend-storage",
    title: "Bambu Lab H3C/P3C Hotend Storage",
    subject: "Tool Storage",
    collection: "Playful Objects",
    description: "Pikachu and Eevee are keeping your hotends company. A little less searching, a little more printing.",
    image: "/images/bambu-hotend-storage.jpg",
    photo: {
      width: 1280, height: 960, crop: [0, 0, 1280, 960],
      caption: "Display image of the hotend storage box.",
      gallery: { src: "/images/bambu-hotend-storage-gallery-matched-fdebbbf159d3.jpg", width: 960, height: 1200 },
    },
    alt: "Orange console-inspired hotend storage box with Pikachu and Eevee on the lid",
    material: "PLA filament",
    dimensions: "2.99 × 3.07 × 1.16″",
    sizes: [],
  },
];

export function getWork(slug: string) {
  return works.find((work) => work.slug === slug);
}
