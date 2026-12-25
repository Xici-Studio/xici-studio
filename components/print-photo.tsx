import Image from "next/image";
import type { Work } from "@/lib/works";

/** A consistent display crop around each frame; original photo files stay intact. */
export function PrintPhoto({
  work,
  sizes,
  priority = false,
}: {
  work: Work;
  sizes: string;
  priority?: boolean;
}) {
  const { width, height, crop } = work.photo;
  const [x, y, cropWidth, cropHeight] = crop;
  return (
    <div className="print-photo">
      <Image
        src={work.image}
        alt={work.alt}
        width={width}
        height={height}
        sizes={sizes}
        priority={priority}
        style={{
          width: `${(width / cropWidth) * 100}%`,
          height: `${(height / cropHeight) * 100}%`,
          left: `${(-x / cropWidth) * 100}%`,
          top: `${(-y / cropHeight) * 100}%`,
        }}
      />
    </div>
  );
}
