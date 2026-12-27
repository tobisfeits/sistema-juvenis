"use client";

import { useSyncExternalStore } from "react";

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}

function getSnapshot() {
  return document.documentElement.classList.contains("dark");
}

function getServerSnapshot() {
  return true;
}

export function useDarkMode() {
  const dark = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const alternarTema = () => {
    const novo = !getSnapshot();
    document.documentElement.classList.toggle("dark", novo);
    localStorage.setItem("tema-juvenis", novo ? "dark" : "light");
  };

  return { dark, alternarTema };
}
