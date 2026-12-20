'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { RotateCw } from 'lucide-react';
import styles from './RetryButton.module.css';

export function RetryButton({ label }: { label: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <button
      type="button"
      className={styles.button}
      disabled={isPending}
      onClick={() => startTransition(() => router.refresh())}
    >
      <RotateCw size={14} className={isPending ? styles.spin : ''} aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}
