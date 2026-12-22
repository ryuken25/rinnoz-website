'use client';

import { useHashScrollOffset } from '@/hooks/useHashScrollOffset';
import { useNavHeight } from '@/hooks/useNavHeight';
import { useReveal } from '@/hooks/useReveal';
import { useScrollFx } from '@/hooks/useScrollFx';
import { useWitchery } from '@/hooks/useWitchery';

export function SiteShell({ children }: { children: React.ReactNode }) {
  useNavHeight();
  useHashScrollOffset();
  useReveal();
  useScrollFx();
  useWitchery();
  return <>{children}</>;
}
