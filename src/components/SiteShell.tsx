'use client';

import { Decor } from '@/components/Decor';
import { useHashScrollOffset } from '@/hooks/useHashScrollOffset';
import { useNavHeight } from '@/hooks/useNavHeight';
import { useReveal } from '@/hooks/useReveal';
import { useScrollFx } from '@/hooks/useScrollFx';

export function SiteShell({ children }: { children: React.ReactNode }) {
  useNavHeight();
  useHashScrollOffset();
  useReveal();
  useScrollFx();
  return (
    <>
      <Decor fixed />
      {children}
    </>
  );
}
