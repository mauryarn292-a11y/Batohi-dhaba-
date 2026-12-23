import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';

interface TiltCard3DProps {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
  glare?: boolean;
}

export function TiltCard3D({
  children,
  className = '',
  maxTilt = 7,
  glare = true,
}: TiltCard3DProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [canTilt, setCanTilt] = useState(false);
  const [style, setStyle] = useState<{
    transform: string;
    glareX: number;
    glareY: number;
    active: boolean;
  }>({
    transform: 'perspective(1100px) rotateX(0deg) rotateY(0deg) scale3d(1,1,1)',
    glareX: 50,
    glareY: 50,
    active: false,
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setCanTilt(finePointer && !reduced);
  }, []);

  const handleMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!canTilt || !ref.current) return;
      const rect = ref.current.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;
      const rotateY = (px - 0.5) * maxTilt * 2;
      const rotateX = (0.5 - py) * maxTilt * 2;
      setStyle({
        transform: `perspective(1100px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale3d(1.018,1.018,1.018)`,
        glareX: px * 100,
        glareY: py * 100,
        active: true,
      });
    },
    [canTilt, maxTilt],
  );

  const handleLeave = useCallback(() => {
    if (!canTilt) return;
    setStyle({
      transform: 'perspective(1100px) rotateX(0deg) rotateY(0deg) scale3d(1,1,1)',
      glareX: 50,
      glareY: 50,
      active: false,
    });
  }, [canTilt]);

  return (
    <div
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className={`relative card-3d transition-transform duration-200 ease-out ${className}`}
      style={{ transform: style.transform }}
    >
      {children}
      {glare && canTilt && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-200"
          style={{
            opacity: style.active ? 1 : 0,
            background: `radial-gradient(360px circle at ${style.glareX}% ${style.glareY}%, rgba(214,173,96,0.2), transparent 60%)`,
          }}
        />
      )}
    </div>
  );
}
