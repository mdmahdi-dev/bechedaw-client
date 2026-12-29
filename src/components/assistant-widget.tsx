"use client";

import { useEffect, useId, useRef, useState } from "react";
import { AssistantChat } from "./assistant-chat";
import { SparklesIcon, XIcon } from "./icons";

/**
 * Floating site-wide launcher and panel for the Bechedaw AI Assistant.
 *
 * The chat stays mounted while collapsed (hidden via CSS) so the user's
 * conversation, scroll position, and draft input survive closing and
 * reopening the panel. Pressing Escape closes the panel and returns focus
 * to the launcher button.
 */
export function AssistantWidget() {
  const panelId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  const handleClose = () => {
    setIsOpen(false);
    triggerRef.current?.focus({ preventScroll: true });
  };

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setIsOpen(false);
        triggerRef.current?.focus({ preventScroll: true });
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  return (
    <>
      <div
        id={panelId}
        role="dialog"
        aria-modal="false"
        aria-label="Bechedaw AI Assistant"
        className={`fixed bottom-20 right-3 z-[70] h-[544px] max-h-[calc(100dvh-6.5rem)] w-[400px] max-w-[calc(100%-1.5rem)] overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl shadow-zinc-900/15 sm:bottom-24 sm:right-6 sm:max-h-[calc(100dvh-7.5rem)] ${
          isOpen ? "flex flex-col" : "hidden"
        }`}
      >
        <AssistantChat isOpen={isOpen} onClose={handleClose} />
      </div>

      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
        aria-controls={panelId}
        aria-label={isOpen ? "Close Bechedaw AI Assistant" : "Open Bechedaw AI Assistant"}
        className="fixed bottom-4 right-4 z-[60] inline-flex h-12 items-center justify-center gap-2 rounded-full bg-emerald-600 px-4 text-sm font-semibold text-white shadow-lg shadow-emerald-600/30 transition hover:bg-emerald-700 focus:outline-none focus:ring-4 focus:ring-emerald-500/30 sm:bottom-6 sm:right-6 sm:h-13 sm:px-5"
      >
        {isOpen ? (
          <>
            <XIcon className="h-5 w-5" />
            <span className="hidden sm:inline">Close</span>
          </>
        ) : (
          <>
            <SparklesIcon className="h-5 w-5" />
            <span className="hidden sm:inline">Ask AI</span>
          </>
        )}
      </button>
    </>
  );
}
