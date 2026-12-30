"use client";

import { useCallback, useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface NavigatorWithStandalone extends Navigator {
  standalone?: boolean;
}

export function usePwaInstall() {
  const [promptEvent, setPromptEvent] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [isIos, setIsIos] = useState(false);

  useEffect(() => {
    const nav = window.navigator as NavigatorWithStandalone;
    const detect = () => {
      const mediaStandalone = window.matchMedia(
        "(display-mode: standalone)",
      ).matches;
      setIsStandalone(Boolean(mediaStandalone || nav.standalone));
      setIsIos(
        /iphone|ipad|ipod/i.test(nav.userAgent) ||
          (nav.platform === "MacIntel" && nav.maxTouchPoints > 1),
      );
    };

    detect();

    const handlePrompt = (event: Event) => {
      event.preventDefault();
      setPromptEvent(event as BeforeInstallPromptEvent);
    };
    const handleInstalled = () => {
      setIsStandalone(true);
      setPromptEvent(null);
    };
    const media = window.matchMedia("(display-mode: standalone)");
    const handleMediaChange = () => detect();

    window.addEventListener("beforeinstallprompt", handlePrompt);
    window.addEventListener("appinstalled", handleInstalled);
    media.addEventListener?.("change", handleMediaChange);

    return () => {
      window.removeEventListener("beforeinstallprompt", handlePrompt);
      window.removeEventListener("appinstalled", handleInstalled);
      media.removeEventListener?.("change", handleMediaChange);
    };
  }, []);

  const install = useCallback(async (): Promise<"accepted" | "dismissed" | "unavailable"> => {
    if (!promptEvent) return "unavailable";
    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    setPromptEvent(null);
    if (choice.outcome === "accepted") {
      setIsStandalone(true);
    }
    return choice.outcome;
  }, [promptEvent]);

  return {
    canInstall: promptEvent !== null,
    isStandalone,
    isIos,
    install,
  };
}
