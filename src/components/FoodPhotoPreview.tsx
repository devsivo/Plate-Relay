type FoodPhotoPreviewProps = {
  src?: string;
  alt: string;
  label?: string;
};

export function FoodPhotoPreview({
  src,
  alt,
  label = 'Food photo',
}: FoodPhotoPreviewProps) {
  if (!src) return null;

  return (
    <section className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold text-[#1f1b16]">{label}</p>
        <a
          href={src}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs font-medium text-[#15693b] underline underline-offset-2 hover:text-[#115530]"
        >
          Open full photo
        </a>
      </div>
      <a
        href={src}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Open full-size image: ${alt}`}
        className="group block overflow-hidden rounded-2xl border border-[#1f1b16]/15 bg-[#efe9df] shadow-sm"
      >
        <div className="flex aspect-[4/3] min-h-[220px] max-h-[440px] w-full items-center justify-center p-2 sm:p-3">
          <img
            src={src}
            alt={alt}
            loading="lazy"
            className="h-full w-full object-contain transition-transform duration-200 group-hover:scale-[1.015]"
          />
        </div>
      </a>
    </section>
  );
}
