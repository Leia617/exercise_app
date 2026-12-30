"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { Check, LoaderCircle, PenLine } from "lucide-react";

import { Textarea } from "@/components/ui/textarea";

type SaveStatus = "idle" | "saving" | "saved";

interface DailyReflectionProps {
  dateKey: string;
  value: string;
  onSave: (text: string) => Promise<boolean>;
}

export function DailyReflection({
  dateKey,
  value,
  onSave,
}: DailyReflectionProps) {
  const [draft, setDraft] = useState(value);
  const [status, setStatus] = useState<SaveStatus>("idle");

  const savedRef = useRef(value);
  const draftRef = useRef(value);
  const requestedRef = useRef(value);
  const activeDateRef = useRef(dateKey);
  const onSaveRef = useRef(onSave);

  useEffect(() => {
    onSaveRef.current = onSave;
  }, [onSave]);

  /* Reset local editor state if the dashboard rolls over to a new day. */
  useEffect(() => {
    if (activeDateRef.current === dateKey) return;
    activeDateRef.current = dateKey;
    savedRef.current = value;
    draftRef.current = value;
    requestedRef.current = value;
    setDraft(value);
    setStatus("idle");
  }, [dateKey, value]);

  const persist = useCallback(async (text: string) => {
    if (text === savedRef.current) {
      setStatus("saved");
      return;
    }

    requestedRef.current = text;
    setStatus("saving");
    const ok = await onSaveRef.current(text);

    if (ok) {
      savedRef.current = text;
      setStatus(draftRef.current === text ? "saved" : "saving");
    } else {
      setStatus("idle");
    }
  }, []);

  /* Debounced auto-save while typing. */
  useEffect(() => {
    if (draft === savedRef.current) return;

    setStatus("saving");
    const timer = window.setTimeout(() => {
      void persist(draft);
    }, 700);

    return () => window.clearTimeout(timer);
  }, [draft, persist]);

  /* Best-effort flush if the page unmounts before the debounce fires. */
  useEffect(() => {
    return () => {
      const latest = draftRef.current;
      if (
        latest !== savedRef.current &&
        latest !== requestedRef.current
      ) {
        void onSaveRef.current(latest);
      }
    };
  }, []);

  const handleChange = (nextValue: string) => {
    const limited = nextValue.slice(0, 280);
    draftRef.current = limited;
    setDraft(limited);
  };

  const handleBlur = () => {
    if (draftRef.current !== savedRef.current) {
      void persist(draftRef.current);
    }
  };

  const statusLabel =
    status === "saved"
      ? "已保存"
      : status === "saving"
        ? "保存中…"
        : "自动保存到本机";

  return (
    <section
      aria-labelledby="reflection-heading"
      className="paper-card rounded-card p-5"
    >
      <div className="mb-3.5">
        <h2
          id="reflection-heading"
          className="flex items-center gap-2 text-[15px] leading-tight font-semibold tracking-[-0.01em] text-foreground"
        >
          <PenLine
            className="size-[15px] text-primary"
            strokeWidth={1.9}
            aria-hidden="true"
          />
          今日小结
        </h2>
        <p className="mt-1.5 text-[12px] leading-relaxed text-muted-foreground">
          留一句话给今天，只写给你自己看。
        </p>
      </div>

      <Textarea
        id="daily-reflection"
        data-testid="reflection-input"
        aria-label="今日小结"
        value={draft}
        onChange={(event) => handleChange(event.target.value)}
        onBlur={handleBlur}
        placeholder="今天有什么值得记住的小进展？哪怕只是按时吃了午饭。"
        maxLength={280}
        rows={4}
        className="min-h-[124px] resize-none border-line-soft bg-[#fbfaf7] text-[14px] leading-[1.75] placeholder:text-ink-faint/75 focus-visible:bg-card"
      />

      <div className="mt-2.5 flex items-center justify-between gap-3 px-1 text-[11px] text-ink-faint">
        <span className="tabular">{draft.length}/280</span>
        <span
          data-testid="reflection-status"
          aria-live="polite"
          className="inline-flex items-center gap-1.5"
        >
          {status === "saved" ? (
            <Check
              className="size-3 animate-check-pop stroke-[2.4] text-primary"
              aria-hidden="true"
            />
          ) : null}
          {status === "saving" ? (
            <LoaderCircle
              className="size-3 animate-spin text-primary/80"
              aria-hidden="true"
            />
          ) : null}
          {statusLabel}
        </span>
      </div>
    </section>
  );
}
