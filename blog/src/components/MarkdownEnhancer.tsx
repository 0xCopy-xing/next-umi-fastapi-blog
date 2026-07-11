"use client";

import "@/lib/i18n";
import { AnimatePresence, motion } from "motion/react";
import { ImageIcon, X } from "lucide-react";
import { useEffect, useCallback, useState } from "react";
import { useTranslation } from "react-i18next";

function getLanguage(code: HTMLElement) {
  const className = code.className || "";
  const match = className.match(/language-([\w-]+)/);
  return match?.[1] || "text";
}

function safeSourceUrl(value: string) {
  try {
    const url = new URL(value, window.location.origin);
    return ["http:", "https:"].includes(url.protocol) ? url.href : "";
  } catch {
    return "";
  }
}

export default function MarkdownEnhancer({ contentSelector = ".markdown-body" }: { contentSelector?: string }) {
  const { t, i18n } = useTranslation(["common"]);
  const [lightbox, setLightbox] = useState<{ src: string; alt: string } | null>(null);
  const translateDom = useCallback((root: Element) => {
    root.querySelectorAll<HTMLElement>("[data-i18n-key]").forEach((element) => {
      const key = element.dataset.i18nKey;
      if (key) element.textContent = t(key);
    });
    root.querySelectorAll<HTMLInputElement>("[data-i18n-placeholder]").forEach((element) => {
      const key = element.dataset.i18nPlaceholder;
      if (key) element.placeholder = t(key);
    });
    root.querySelectorAll<HTMLElement>("[data-i18n-aria-label]").forEach((element) => {
      const key = element.dataset.i18nAriaLabel;
      if (key) element.setAttribute("aria-label", t(key));
    });
  }, [t]);

  useEffect(() => {
    const root = document.querySelector(contentSelector);
    if (!root) return;

    translateDom(root);
    const cleanup: Array<() => void> = [];

    root.querySelectorAll("pre").forEach((pre) => {
      if (pre.parentElement?.classList.contains("code-shell")) return;
      const code = pre.querySelector("code") as HTMLElement | null;
      const language = code ? getLanguage(code) : "text";

      const shell = document.createElement("div");
      shell.className = `code-shell ${language === "infographic" ? "infographic-shell" : ""} ${language === "mermaid" ? "mermaid-shell" : ""}`;
      const toolbar = document.createElement("div");
      toolbar.className = "mac-toolbar";
      const title = pre.dataset.title || "";
      const url = pre.dataset.url || "";
      const linkText = pre.dataset.linkText || "source";
      const dots = document.createElement("div");
      dots.className = "mac-dots";
      dots.append(document.createElement("span"), document.createElement("span"), document.createElement("span"));
      const languageLabel = document.createElement("div");
      languageLabel.className = "mac-lang";
      languageLabel.textContent = title || language;
      const copyButton = document.createElement("button");
      copyButton.type = "button";
      copyButton.className = "mac-copy";
      copyButton.dataset.i18nKey = "copy";
      copyButton.dataset.i18nAriaLabel = "copyCode";
      copyButton.textContent = t("copy");
      toolbar.replaceChildren(dots, languageLabel);
      const sourceUrl = safeSourceUrl(url);
      if (sourceUrl) {
        const sourceLink = document.createElement("a");
        sourceLink.className = "mac-source";
        sourceLink.href = sourceUrl;
        sourceLink.target = "_blank";
        sourceLink.rel = "noopener noreferrer";
        sourceLink.textContent = linkText;
        toolbar.appendChild(sourceLink);
      }
      toolbar.appendChild(copyButton);

      pre.parentElement?.insertBefore(shell, pre);
      shell.appendChild(toolbar);
      shell.appendChild(pre);

      const onCopy = async () => {
        await navigator.clipboard.writeText(code?.textContent || pre.textContent || "");
        if (copyButton) {
          copyButton.textContent = t("copied");
          window.setTimeout(() => {
            copyButton.textContent = t("copy");
          }, 1200);
        }
      };
      copyButton?.addEventListener("click", onCopy);
      cleanup.push(() => copyButton?.removeEventListener("click", onCopy));

      if (language === "infographic" && code?.textContent) {
        const source = code.textContent.trim();
        const mount = document.createElement("div");
        mount.className = "infographic-render";
        shell.appendChild(mount);
        pre.style.display = "none";
        import("@antv/infographic")
          .then(({ Infographic }) => {
            const instance = new Infographic({
              container: mount,
              width: "100%",
              height: "auto",
              theme: document.documentElement.classList.contains("dark") ? "dark" : "default",
            });
            instance.render(source);
            cleanup.push(() => instance.destroy?.());
          })
          .catch(() => {
            pre.style.display = "";
            mount.remove();
          });
      }

      if (language === "mermaid" && code?.textContent) {
        const source = code.textContent.trim();
        const mount = document.createElement("div");
        mount.className = "mermaid-render";
        shell.appendChild(mount);
        pre.style.display = "none";
        import("mermaid")
          .then(async (mod) => {
            const mermaid = mod.default;
            mermaid.initialize({
              startOnLoad: false,
              theme: document.documentElement.classList.contains("dark") ? "dark" : "default",
              securityLevel: "strict",
            });
            const id = `mermaid-${Math.random().toString(36).slice(2)}`;
            const { svg } = await mermaid.render(id, source);
            mount.innerHTML = svg;
          })
          .catch(() => {
            pre.style.display = "";
            mount.remove();
          });
      }
    });

    root.querySelectorAll(".tab-group").forEach((group) => {
      const headers = Array.from(group.querySelectorAll<HTMLButtonElement>(".tab-header"));
      const panels = Array.from(group.querySelectorAll<HTMLElement>(".tab-panel"));
      const activate = (index: number) => {
        headers.forEach((header, itemIndex) => {
          const active = itemIndex === index;
          header.classList.toggle("active", active);
          header.setAttribute("aria-selected", String(active));
        });
        panels.forEach((panel, itemIndex) => {
          panel.classList.toggle("active", itemIndex === index);
        });
      };

      headers.forEach((header, index) => {
        const onClick = () => activate(index);
        header.addEventListener("click", onClick);
        cleanup.push(() => header.removeEventListener("click", onClick));
      });
    });

    root.querySelectorAll(".spoiler").forEach((spoiler) => {
      const target = spoiler as HTMLElement;
      const reveal = () => target.classList.add("revealed");
      target.addEventListener("click", reveal);
      target.addEventListener("focus", reveal);
      cleanup.push(() => {
        target.removeEventListener("click", reveal);
        target.removeEventListener("focus", reveal);
      });
    });

    root.querySelectorAll(".encrypted-block").forEach((block) => {
      const box = block as HTMLElement;
      const input = box.querySelector<HTMLInputElement>('input[type="password"]');
      const button = box.querySelector<HTMLButtonElement>("button");
      const message = box.querySelector<HTMLElement>(".encrypted-message");
      const unlock = () => {
        const password = box.dataset.password || "";
        if ((input?.value || "") !== password) {
          if (message) message.textContent = t("passwordWrong");
          return;
        }
        box.innerHTML = box.dataset.content || "";
      };
      const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === "Enter") unlock();
      };
      button?.addEventListener("click", unlock);
      input?.addEventListener("keydown", onKeyDown);
      cleanup.push(() => {
        button?.removeEventListener("click", unlock);
        input?.removeEventListener("keydown", onKeyDown);
      });
    });

    root.querySelectorAll("img").forEach((image) => {
      const img = image as HTMLImageElement;
      if (img.closest(".article-cover")) return;
      img.classList.add("clickable-image");
      const onClick = () => setLightbox({ src: img.src, alt: img.alt || "" });
      img.addEventListener("click", onClick);
      cleanup.push(() => img.removeEventListener("click", onClick));
    });

    return () => {
      cleanup.forEach((item) => item());
    };
  }, [contentSelector, t, translateDom]);

  useEffect(() => {
    const root = document.querySelector(contentSelector);
    if (root) translateDom(root);
  }, [contentSelector, i18n.resolvedLanguage, translateDom]);

  return (
    <AnimatePresence>
      {lightbox && (
        <motion.div
          className="fixed inset-0 z-[100] grid place-items-center bg-[#120d1f]/80 p-4 backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setLightbox(null)}
        >
          <motion.div
            className="relative max-h-[92vh] max-w-5xl"
            initial={{ scale: 0.96, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.96, opacity: 0 }}
            onClick={(event) => event.stopPropagation()}
          >
            <img src={lightbox.src} alt={lightbox.alt} className="max-h-[92vh] rounded-[28px] object-contain shadow-2xl" />
            <button type="button" onClick={() => setLightbox(null)} className="icon-button absolute right-3 top-3" aria-label={t("closeImagePreview")}>
              <X className="h-4 w-4" />
            </button>
            <div className="glass-panel absolute bottom-3 left-3 flex items-center gap-2 rounded-full px-3 py-2 text-xs text-slate-600 dark:text-white">
              <ImageIcon className="h-4 w-4 text-pink-500" />
              {t("imagePreview")}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
