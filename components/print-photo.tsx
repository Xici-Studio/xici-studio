import Image from "next/image";
import type { Work } from "@/lib/works";

/** Prepared object gallery sources or display crops; detail photos stay intact. */
export function PrintPhoto({
  work,
  sizes,
  priority = false,
  detail = false,
}: {
  work: Work;
  sizes: string;
  priority?: boolean;
  detail?: boolean;
}) {
  const gallery = work.kind === "object" && !detail ? work.photo.gallery : undefined;
  const { width, height } = gallery ?? work.photo;
  const { crop } = work.photo;
  const [x, y, cropWidth, cropHeight] = crop;
  return (
    <div className={`print-photo${work.kind === "object" ? " object-photo" : ""}`}>
      <Image
        src={gallery?.src ?? work.image}
        alt={work.alt}
        width={width}
        height={height}
        sizes={sizes}
        priority={priority}
        style={work.kind === "object" ? { width: "100%", height: "100%", left: 0, top: 0, objectFit: "contain" } : {
          width: `${(width / cropWidth) * 100}%`,
          height: `${(height / cropHeight) * 100}%`,
          left: `${(-x / cropWidth) * 100}%`,
          top: `${(-y / cropHeight) * 100}%`,
        }}
      />
    </div>
  );
}
