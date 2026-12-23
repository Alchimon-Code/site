import { PHOTOS } from "@/data/photos";

/** Фото серии, не крупнее оригинала. Если снимка нет, показывает обозначение серии, а не чужое изделие. alt пустой там, где название стоит рядом. */
export function ProductPhoto({ slug, name, alt = "", eager = false, className = "" }: { slug: string; name: string; alt?: string; eager?: boolean; className?: string }) {
  const photo = PHOTOS[slug];
  if (!photo) return <span aria-hidden className="text-center text-[0.6875rem] leading-tight font-medium text-muted">{name.split(" ").pop()}</span>;
  // eslint-disable-next-line @next/next/no-img-element -- снимки уже сжаты в WebP и меньше 60 КБ
  return <img src={photo.src} width={photo.width} height={photo.height} alt={alt} style={{ maxWidth: `min(100%, ${photo.width}px)`, maxHeight: photo.height }} loading={eager ? "eager" : "lazy"} decoding="async" className={`object-contain ${className}`} />;
}

export function Thumb({ slug, name, className = "size-12" }: { slug: string; name: string; className?: string }) {
  return (
    <span className={`grid shrink-0 grid-rows-[minmax(0,1fr)] place-items-center overflow-hidden rounded-md bg-panel p-1 print:hidden ${className}`}>
      <ProductPhoto slug={slug} name={name} className="size-full" />
    </span>
  );
}
