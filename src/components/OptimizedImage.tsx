import { ImgHTMLAttributes } from 'react';

interface OptimizedImageProps extends ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt: string;
}

const LOCAL_ASSET_RE = /^(\/src\/assets\/images\/.+)\.(jpe?g|png)$/i;

export function toWebpUrl(src: string): string {
  const match = src.match(LOCAL_ASSET_RE);
  return match ? `${match[1]}.webp` : src;
}

export function toAvifUrl(src: string): string | null {
  const match = src.match(LOCAL_ASSET_RE);
  return match ? `${match[1]}.avif` : null;
}

/**
 * Serves modern AVIF and WebP variants via <picture> for all bundled local assets
 * while falling back cleanly to the optimized JPEG or any remote Firebase Storage URL.
 */
export function OptimizedImage({
  src,
  alt,
  className,
  loading,
  decoding = 'async',
  referrerPolicy = 'no-referrer',
  ...imgProps
}: OptimizedImageProps) {
  const match = src.match(LOCAL_ASSET_RE);

  if (!match) {
    return (
      <img
        src={src}
        alt={alt}
        loading={loading}
        decoding={decoding}
        referrerPolicy={referrerPolicy}
        className={className}
        {...imgProps}
      />
    );
  }

  const base = match[1];
  return (
    <picture className="contents">
      <source srcSet={`${base}.avif`} type="image/avif" />
      <source srcSet={`${base}.webp`} type="image/webp" />
      <img
        src={src}
        alt={alt}
        loading={loading}
        decoding={decoding}
        referrerPolicy={referrerPolicy}
        className={className}
        {...imgProps}
      />
    </picture>
  );
}
