'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import Link from 'next/link';
import { useReducedMotion } from 'framer-motion';
import { RotateCcw, Send } from 'lucide-react';
import ThoughtLine from '@/components/typography/thought-line/ThoughtLine';
import type { IntroCopy } from './intro-types';
import styles from './Introduction.module.css';

type ChatItem =
  | { id: string; kind: 'thinking'; mode: 'long' | 'short'; key: number }
  | { id: string; kind: 'assistant'; text: string }
  | { id: string; kind: 'user'; text: string };

type Phase =
  | 'waiting'
  | 'long-thinking'
  | 'ready'
  | 'short-thinking'
  | 'done';

let idSeq = 0;
const nextId = () => `intro-${++idSeq}`;

export function IntroChat({ copy }: { copy: IntroCopy }) {
  const reduce = useReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const startedRef = useRef(false);
  const [phase, setPhase] = useState<Phase>('waiting');
  const [items, setItems] = useState<ChatItem[]>([]);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [chunkIndex, setChunkIndex] = useState(0);
  const [thinkKey, setThinkKey] = useState(0);

  const question = copy.questions[questionIndex];
  const filled = question?.chunks.slice(0, chunkIndex).join('') ?? '';
  const remaining = question?.chunks.slice(chunkIndex).join('') ?? '';
  const canSend = Boolean(question && chunkIndex >= question.chunks.length);
  const inputOpen = phase === 'ready' && questionIndex < copy.questions.length;

  const scrollToBottom = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [items, phase, chunkIndex, scrollToBottom]);

  useEffect(() => {
    const node = rootRef.current;
    if (!node) return undefined;

    const start = () => {
      if (startedRef.current) return;
      startedRef.current = true;
      const key = 1;
      setThinkKey(key);
      setItems([{ id: nextId(), kind: 'thinking', mode: 'long', key }]);
      setPhase('long-thinking');
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) start();
      },
      { threshold: 0.35 },
    );
    io.observe(node);
    return () => io.disconnect();
  }, []);

  const onLongSettle = useCallback(() => {
    setItems((prev) => [
      ...prev.filter((item) => item.kind !== 'thinking'),
      { id: nextId(), kind: 'assistant', text: copy.greeting },
    ]);
    setPhase('ready');
    setQuestionIndex(0);
    setChunkIndex(0);
  }, [copy.greeting]);

  const onShortSettle = useCallback(() => {
    const current = copy.questions[questionIndex];
    if (!current) return;
    const nextIndex = questionIndex + 1;
    setItems((prev) => [
      ...prev.filter((item) => item.kind !== 'thinking'),
      { id: nextId(), kind: 'assistant', text: current.answer },
    ]);
    if (nextIndex >= copy.questions.length) {
      setPhase('done');
      setQuestionIndex(nextIndex);
      return;
    }
    setQuestionIndex(nextIndex);
    setChunkIndex(0);
    setPhase('ready');
  }, [copy.questions, questionIndex]);

  const fillChunk = () => {
    if (!inputOpen || !question || canSend) return;
    setChunkIndex((n) => Math.min(n + 1, question.chunks.length));
  };

  const send = () => {
    if (!inputOpen || !question || !canSend) return;
    const text = question.chunks.join('');
    const key = thinkKey + 1;
    setThinkKey(key);
    setItems((prev) => [
      ...prev,
      { id: nextId(), kind: 'user', text },
      { id: nextId(), kind: 'thinking', mode: 'short', key },
    ]);
    setPhase('short-thinking');
  };

  const onGhostKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (canSend) send();
      else fillChunk();
    }
  };

  const reset = () => {
    setItems([{ id: nextId(), kind: 'assistant', text: copy.greeting }]);
    setPhase('ready');
    setQuestionIndex(0);
    setChunkIndex(0);
  };

  const longSettle = reduce ? 0.15 : 10.0;  // 4 steps × 2.5 s each
  const shortSettle = reduce ? 0.12 : 1.5;

  return (
    <div ref={rootRef} className={styles.chatColumn}>
      <div className={styles.chatCard}>
        <div ref={scrollRef} className={styles.chatScroll} tabIndex={0}>
          <ul className={styles.chatList} aria-live="polite">
            {items.map((item) => {
              if (item.kind === 'thinking') {
                return (
                  <li key={item.id} className={styles.chatThinking}>
                    <ThoughtLine
                      key={item.key}
                      label={
                        item.mode === 'long'
                          ? copy.thinkingLabel
                          : copy.thinkingShort
                      }
                      doneLabel={copy.thinkingDone}
                      steps={item.mode === 'long' ? copy.thinkingSteps : []}
                      settleAfter={
                        item.mode === 'long' ? longSettle : shortSettle
                      }
                      fontSize={13}
                      collapseOnSettle={item.mode === 'long'}
                      onSettle={
                        item.mode === 'long' ? onLongSettle : onShortSettle
                      }
                    />
                  </li>
                );
              }
              return (
                <li
                  key={item.id}
                  className={
                    item.kind === 'user'
                      ? styles.chatBubbleUser
                      : styles.chatBubbleAssistant
                  }
                >
                  <p>{item.text}</p>
                </li>
              );
            })}
          </ul>
        </div>

        {inputOpen ? (
          <div className={styles.chatComposer}>
            <p className={styles.typeHint}>{copy.typeHint}</p>
            <div className={styles.composerRow}>
              <button
                type="button"
                className={styles.ghostField}
                onClick={fillChunk}
                onKeyDown={onGhostKey}
                aria-label={copy.typeHint}
              >
                <span className={styles.ghostFilled}>{filled}</span>
                <span className={styles.ghostRemaining}>{remaining}</span>
              </button>
              <button
                type="button"
                className={styles.sendButton}
                onClick={send}
                disabled={!canSend}
                aria-label={copy.sendAria}
              >
                <Send size={15} aria-hidden="true" />
                <span>{copy.send}</span>
              </button>
            </div>
          </div>
        ) : null}
      </div>

      {phase === 'done' ? (
        <div className={styles.afterActions}>
          <Link href="/contact" className={styles.contactCta}>
            {copy.getInTouch}
          </Link>
          <button
            type="button"
            className={styles.resetButton}
            onClick={reset}
            aria-label={copy.resetAria}
          >
            <RotateCcw size={16} aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
