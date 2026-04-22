import React, { useEffect, useState } from 'react';

interface ImageWithFallbackProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  /** Big glyph shown on the outdoorsy gradient when no image is available. */
  fallbackEmoji?: string;
  /** Optional label rendered under the emoji in the empty state. */
  fallbackLabel?: string;
}

const DEFAULT_EMOJI = '🏕️';

export function ImageWithFallback(props: ImageWithFallbackProps) {
  const { src, alt, style, className, fallbackEmoji, fallbackLabel, ...rest } = props;

  const hasSrc = typeof src === 'string' && src.trim().length > 0;
  const [didError, setDidError] = useState(!hasSrc);

  useEffect(() => {
    setDidError(!hasSrc);
  }, [hasSrc]);

  if (didError) {
    return (
      <div
        className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-[#FDEDD7] via-[#FFF9F0] to-[#DDF3E8] ${className ?? ''}`}
        style={style}
        role="img"
        aria-label={alt || fallbackLabel || 'No image available'}
        data-original-url={src}
      >
        <div className="absolute inset-0 opacity-[0.35] bg-[radial-gradient(circle_at_20%_20%,rgba(244,162,97,0.35),transparent_45%),radial-gradient(circle_at_80%_80%,rgba(47,143,110,0.3),transparent_45%)]" />
        <div className="relative flex flex-col items-center justify-center gap-1.5 text-center px-4">
          <span className="text-5xl drop-shadow-sm select-none" aria-hidden>
            {fallbackEmoji ?? DEFAULT_EMOJI}
          </span>
          {fallbackLabel ? (
            <span className="text-xs font-bold uppercase tracking-wider text-[#1F6B53]/70">
              {fallbackLabel}
            </span>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      style={style}
      {...rest}
      onError={() => setDidError(true)}
    />
  );
}
