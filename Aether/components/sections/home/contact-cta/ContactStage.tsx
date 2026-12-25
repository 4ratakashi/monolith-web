'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type AnimationEvent,
  type CSSProperties,
} from 'react';
import Link from 'next/link';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';
import { ArrowUpRight, Check, Copy } from 'lucide-react';
import { ease } from '@/lib/motion';
import { ContactConstellation } from './ContactConstellation';
import styles from './ContactCta.module.css';

gsap.registerPlugin(ScrollTrigger);

const REVEAL_ENTER_PROGRESS = 0.14;
const CHANNEL_SWAP_ENTER_MS = 600;
const CHANNEL_SWAP_EXIT_MS = 420;
const COPY_FEEDBACK_MS = 2000;

type ChannelPhase = 'idle' | 'enter' | 'exit';
type CopyStatus = 'idle' | 'copied' | 'failed';

export interface ContactChannelItem {
  id: string;
  label: string;
  value: string;
  href: string | null;
  external?: boolean;
  isPlaceholder?: boolean;
}

export interface ContactCopyLabels {
  copy: string;
  copyAria: string;
  copied: string;
  failed: string;
}

export interface ContactStageProps {
  index: string;
  label: string;
  title: string;
  description: string;
  buttonLabel: string;
  channelsLabel: string;
  placeholderNote: string;
  copyLabels: ContactCopyLabels;
  channels: ContactChannelItem[];
}

function splitHeadlineIntoLines(text: string): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length <= 2) return [text.trim()];
  if (words.length <= 4) {
    const mid = Math.ceil(words.length / 2);
    return [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
  }
  const firstBreak = Math.ceil(words.length / 3);
  const secondBreak = Math.ceil((words.length * 2) / 3);
  return [
    words.slice(0, firstBreak).join(' '),
    words.slice(firstBreak, secondBreak).join(' '),
    words.slice(secondBreak).join(' '),
  ].filter(Boolean);
}

export function ContactStage({
  index,
  label,
  title,
  description,
  buttonLabel,
  channelsLabel,
  placeholderNote,
  copyLabels,
  channels,
}: ContactStageProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const clipRef = useRef<HTMLDivElement>(null);
  const revealedRef = useRef(false);
  const useStaticRef = useRef(false);
  const copyTimerRef = useRef<number | null>(null);

  const [useStaticLayout, setUseStaticLayout] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [activeChannelId, setActiveChannelId] = useState<string | null>(null);
  const [channelPhases, setChannelPhases] = useState<Record<string, ChannelPhase>>({});
  const [copyStatus, setCopyStatus] = useState<CopyStatus>('idle');

  const headlineLines = useMemo(() => splitHeadlineIntoLines(title), [title]);
  const channelIds = useMemo(() => channels.map((channel) => channel.id), [channels]);

  const motionVars = useMemo(
    () =>
      ({
        '--channel-enter-ms': `${CHANNEL_SWAP_ENTER_MS}ms`,
        '--channel-exit-ms': `${CHANNEL_SWAP_EXIT_MS}ms`,
        '--channel-enter-ease': `cubic-bezier(${ease.bootReveal.join(', ')})`,
        '--channel-exit-ease': `cubic-bezier(${ease.exit.join(', ')})`,
      }) as CSSProperties,
    [],
  );

  const setRevealedState = useCallback((next: boolean) => {
    if (revealedRef.current === next) return;
    revealedRef.current = next;
    setRevealed(next);
  }, []);

  const activateChannel = useCallback((nextId: string | null) => {
    setActiveChannelId((prev) => {
      if (prev === nextId) return prev;
      setChannelPhases((current) => {
        const updated = { ...current };
        if (prev) updated[prev] = 'exit';
        if (nextId) updated[nextId] = 'enter';
        return updated;
      });
      return nextId;
    });
  }, []);

  const deactivateChannel = useCallback((targetId: string) => {
    setActiveChannelId((prev) => {
      if (prev !== targetId) return prev;
      setChannelPhases((current) =>
        current[targetId] === 'idle' || !current[targetId]
          ? current
          : { ...current, [targetId]: 'exit' },
      );
      return null;
    });
  }, []);

  const handleChannelSwapEnd = useCallback(
    (id: string) => (e: AnimationEvent<HTMLSpanElement>) => {
      if (e.target !== e.currentTarget) return;
      setChannelPhases((current) => {
        if (current[id] !== 'exit') return current;
        return { ...current, [id]: 'idle' };
      });
    },
    [],
  );

  const handleCopyEmail = useCallback(async (emailValue: string) => {
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = null;
    }

    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('Clipboard API unavailable');
      }
      await navigator.clipboard.writeText(emailValue);
      setCopyStatus('copied');
    } catch {
      setCopyStatus('failed');
    }

    copyTimerRef.current = window.setTimeout(() => {
      setCopyStatus('idle');
      copyTimerRef.current = null;
    }, COPY_FEEDBACK_MS);
  }, []);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const mqDesktop = window.matchMedia('(min-width: 1024px)');
    const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');

    const sync = () => {
      const nextStatic = !mqDesktop.matches || mqReduce.matches;
      useStaticRef.current = nextStatic;
      setUseStaticLayout(nextStatic);
    };

    sync();
    mqDesktop.addEventListener('change', sync);
    mqReduce.addEventListener('change', sync);
    return () => {
      mqDesktop.removeEventListener('change', sync);
      mqReduce.removeEventListener('change', sync);
    };
  }, []);

  useGSAP(
    () => {
      const sectionEl = sectionRef.current;
      const clipEl = clipRef.current;
      if (!sectionEl || !clipEl) return;

      if (useStaticLayout) {
        clipEl.style.clipPath = 'inset(0 0 0% 0)';
        setRevealedState(true);
        return;
      }

      const applyProgress = (progress: number) => {
        const clamped = Math.max(0, Math.min(1, progress));
        const halfInset = (1 - clamped) * 50;
        clipEl.style.clipPath = `inset(${halfInset.toFixed(2)}% 0% ${halfInset.toFixed(2)}% 0%)`;
      };

      const st = ScrollTrigger.create({
        id: 'aether-contact-stage',
        trigger: sectionEl,
        start: 'top 92%',
        end: 'top 22%',
        scrub: true,
        invalidateOnRefresh: true,
        refreshPriority: -6,
        onRefresh: (self) => applyProgress(self.progress),
        onUpdate: (self) => applyProgress(self.progress),
        onLeaveBack: () => applyProgress(0),
        onLeave: () => applyProgress(1),
      });

      // Reset hanya saat scroll ke atas keluar dari bawah viewport; naik dari footer tidak memicu ulang.
      const headlineSt = ScrollTrigger.create({
        id: 'aether-contact-headline',
        trigger: sectionEl,
        start: 'top bottom',
        end: 'bottom top',
        invalidateOnRefresh: true,
        refreshPriority: -6,
        onRefresh: (self) => {
          if (self.progress >= REVEAL_ENTER_PROGRESS && self.progress < 1) {
            setRevealedState(true);
          } else if (self.progress <= 0) {
            setRevealedState(false);
          }
        },
        onUpdate: (self) => {
          if (self.direction > 0 && self.progress >= REVEAL_ENTER_PROGRESS) {
            setRevealedState(true);
          }
        },
        onLeaveBack: () => setRevealedState(false),
      });

      applyProgress(st.progress);
      if (headlineSt.progress >= REVEAL_ENTER_PROGRESS && headlineSt.progress < 1) {
        setRevealedState(true);
      }

      return () => {
        headlineSt.kill();
        st.kill();
      };
    },
    {
      dependencies: [useStaticLayout, setRevealedState],
      revertOnUpdate: true,
    },
  );

  const isRevealed = useStaticLayout || revealed;
  const copyAnnouncement =
    copyStatus === 'copied'
      ? copyLabels.copied
      : copyStatus === 'failed'
        ? copyLabels.failed
        : '';

  return (
    <section
      ref={sectionRef}
      id="contact-cta"
      className={styles.section}
      style={motionVars}
      aria-labelledby="contact-cta-heading"
      data-revealed={isRevealed ? 'true' : 'false'}
      data-static={useStaticLayout ? 'true' : 'false'}
    >
      <div className={styles.topBorder} aria-hidden="true" />

      <div ref={clipRef} className={styles.revealClip}>
        <div className={styles.aurora} aria-hidden="true" />

        <div className={styles.grid}>
          <div className={styles.leftCol}>
            <div className={styles.eyebrow}>
              <span className={styles.eyebrowIndex}>{index}</span>
              <span className={styles.eyebrowLine} aria-hidden="true" />
              <span>{label}</span>
            </div>

            <h2
              id="contact-cta-heading"
              className={styles.title}
              aria-label={title}
            >
              {headlineLines.map((line, lineIndex) => (
                <span
                  key={`${line}-${lineIndex}`}
                  className={styles.headlineLine}
                  style={{ '--line-index': lineIndex } as CSSProperties}
                  aria-hidden="true"
                >
                  <span className={styles.headlineText}>{line}</span>
                  <span
                    className={styles.swapBlock}
                    data-dir={lineIndex % 2 === 0 ? 'ltr' : 'rtl'}
                  />
                </span>
              ))}
            </h2>

            <p className={styles.description}>{description}</p>

            <Link href="/contact" className={styles.ctaButton}>
              <span>{buttonLabel}</span>
              <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>

          <div className={styles.rightCol}>
            <div className={styles.decorationSpace} aria-hidden="true">
              <ContactConstellation
                channelIds={channelIds}
                activeChannelId={activeChannelId}
                disabled={useStaticLayout}
              />
            </div>

            <div className={styles.channelsBlock}>
              <p className={styles.channelsHeading}>{channelsLabel}</p>
              <span className={styles.srOnly} role="status" aria-live="polite">
                {copyAnnouncement}
              </span>
              <ul className={styles.channelList} aria-label={channelsLabel}>
                {channels.map((channel, idx) => {
                  const isActive = activeChannelId === channel.id;
                  const phase = channelPhases[channel.id] ?? 'idle';
                  const isCopyableEmail = channel.id === 'email' && !channel.isPlaceholder;

                  return (
                    <li
                      key={channel.id}
                      className={styles.channelItem}
                      style={{ '--channel-index': idx } as CSSProperties}
                      data-active={isActive ? 'true' : undefined}
                      data-phase={phase}
                      onPointerEnter={(e) => {
                        if (e.pointerType !== 'touch') activateChannel(channel.id);
                      }}
                      onPointerLeave={(e) => {
                        if (e.pointerType !== 'touch') deactivateChannel(channel.id);
                      }}
                      onPointerDown={(e) => {
                        if (e.pointerType === 'touch') {
                          activateChannel(channel.id);
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') {
                          activateChannel(null);
                        }
                      }}
                    >
                      <span className={styles.channelRule} aria-hidden="true" />
                      <span
                        className={styles.channelSwapBlock}
                        aria-hidden="true"
                        onAnimationEnd={handleChannelSwapEnd(channel.id)}
                      />
                      <div className={styles.channelEntry}>
                        {channel.href ? (
                          <a
                            href={channel.href}
                            className={styles.channelRow}
                            target={channel.external ? '_blank' : undefined}
                            rel={channel.external ? 'noopener noreferrer' : undefined}
                            onFocus={(e) => {
                              if (e.currentTarget.matches(':focus-visible')) {
                                activateChannel(channel.id);
                              }
                            }}
                            onBlur={() => deactivateChannel(channel.id)}
                          >
                            <span className={styles.channelLabel}>{channel.label}</span>
                            <span className={styles.channelValue}>{channel.value}</span>
                            <ArrowUpRight
                              size={15}
                              className={styles.channelIcon}
                              aria-hidden="true"
                            />
                          </a>
                        ) : (
                          <div
                            className={`${styles.channelRow} ${styles.channelPlaceholder}`}
                            title={channel.isPlaceholder ? placeholderNote : undefined}
                            tabIndex={0}
                            onFocus={(e) => {
                              if (e.currentTarget.matches(':focus-visible')) {
                                activateChannel(channel.id);
                              }
                            }}
                            onBlur={() => deactivateChannel(channel.id)}
                          >
                            <span className={styles.channelLabel}>{channel.label}</span>
                            <span className={styles.channelValue}>{channel.value}</span>
                          </div>
                        )}

                        {isCopyableEmail ? (
                          <button
                            type="button"
                            className={styles.copyButton}
                            aria-label={copyLabels.copyAria}
                            onClick={() => {
                              void handleCopyEmail(channel.value);
                            }}
                            onFocus={(e) => {
                              if (e.currentTarget.matches(':focus-visible')) {
                                activateChannel(channel.id);
                              }
                            }}
                            onBlur={() => deactivateChannel(channel.id)}
                          >
                            {copyStatus === 'copied' ? (
                              <>
                                <Check size={14} aria-hidden="true" />
                                <span>{copyLabels.copied}</span>
                              </>
                            ) : copyStatus === 'failed' ? (
                              <span>{copyLabels.failed}</span>
                            ) : (
                              <>
                                <Copy size={14} aria-hidden="true" />
                                <span>{copyLabels.copy}</span>
                              </>
                            )}
                          </button>
                        ) : null}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
