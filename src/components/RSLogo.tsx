import { useState } from 'react';
import { cn } from '@/lib/utils';

// Served from the public root: that copy is in the desktop app's offline cache,
// while the bundled copy is not precached and breaks the header when the app is
// opened without a connection.
const RS_LOGO_SRC = '/rs-logo.png';

type RSLogoProps = {
  className?: string;
  size?: number;
  rounded?: boolean;
};

export default function RSLogo({ className, size = 40, rounded = true }: RSLogoProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <span
        aria-hidden="true"
        style={{ width: size, height: size, fontSize: Math.round(size * 0.35) }}
        className={cn(
          'inline-flex shrink-0 items-center justify-center bg-muted font-semibold leading-none text-foreground ring-1 ring-border',
          rounded && 'rounded-lg',
          className,
        )}
      >
        RS
      </span>
    );
  }

  return (
    <img
      src={RS_LOGO_SRC}
      alt="Reserved Suites logo"
      width={size}
      height={size}
      loading="eager"
      decoding="async"
      onError={() => setFailed(true)}
      className={cn('shrink-0 object-contain', rounded && 'rounded-lg', className)}
    />
  );
}