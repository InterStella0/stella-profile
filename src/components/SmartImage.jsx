import React, { useEffect, useRef, useState } from 'react';
import { canOptimize, imageUrl, isGif, srcSet } from '../media.js';

// An <img> that loads a resized WebP from /img/ (picked from `widths` by the browser
// using `sizes`), or for a GIF a muted looping <video> (MP4 is far smaller than GIF).
// If the backend can't convert it, it falls back to the original file.
export default function SmartImage({
  src,
  alt,
  widths = [480, 960],
  sizes,
  videoWidth = 1280, // GIFs are rarely this wide, and they're never enlarged
  aspect, // width / height of an object-fit: cover box: the server crops to it
  loading = 'lazy',
  onLoad,
  ...rest
}) {
  const [stage, setStage] = useState('optimized'); // → 'original' after an error
  useEffect(() => setStage('optimized'), [src]);

  if (stage === 'original' || !canOptimize(src)) {
    return <img src={src} alt={alt} loading={loading} decoding="async" onLoad={onLoad} {...rest} />;
  }

  if (isGif(src)) {
    return (
      <LazyVideo
        src={imageUrl(src, videoWidth, 'mp4')}
        label={alt}
        eager={loading === 'eager'}
        onLoad={onLoad}
        onError={() => setStage('original')}
        {...rest}
      />
    );
  }

  const largest = Math.max(...widths);
  return (
    <img
      src={imageUrl(src, largest, 'webp', aspect)}
      srcSet={srcSet(src, widths, aspect)}
      sizes={sizes}
      alt={alt}
      loading={loading}
      decoding="async"
      onLoad={onLoad}
      onError={() => setStage('original')}
      {...rest}
    />
  );
}

// Videos can't use loading="lazy", so the src is only set once it nears the viewport,
// and it pauses while off screen.
function LazyVideo({ src, label, eager, onLoad, onError, ...rest }) {
  const ref = useRef(null);
  const [near, setNear] = useState(eager);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setNear(true);
      return undefined;
    }
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setNear(true);
        el.play?.().catch(() => {});
      } else {
        el.pause?.();
      }
    }, { rootMargin: '300px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <video
      ref={ref}
      src={near ? src : undefined}
      aria-label={label}
      role="img"
      muted
      loop
      autoPlay
      playsInline
      preload="none"
      disablePictureInPicture
      onLoadedData={onLoad}
      onError={onError}
      {...rest}
    />
  );
}
