"use client";

import { ReactNode, useRef } from "react";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

type MotionShellProps = {
  children: ReactNode;
};

export default function MotionShell({ children }: MotionShellProps) {
  const shellRef = useRef<HTMLDivElement | null>(null);
  const pathname = usePathname();

  useGSAP(
    () => {
      const root = shellRef.current;
      if (!root) return;

      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const q = gsap.utils.selector(root);

      gsap.defaults({
        duration: reduceMotion ? 0 : 0.72,
        ease: "power3.out",
        overwrite: "auto",
      });

      gsap.set(q(".motion-progress"), { scaleX: 0, transformOrigin: "left center" });
      const motionLiftItems = q(".motion-lift");
      if (motionLiftItems.length) {
        gsap.set(motionLiftItems, { willChange: "transform, opacity" });
      }

      if (reduceMotion) {
        gsap.set(
          q(
            ".site-header, .profile-panel, .side-panel, .koharu-post-card, .quick-post-card, .media-card, .home-tabs, .article-cover, .markdown-body > *, .code-shell"
          ),
          { clearProps: "all" }
        );
        return;
      }

      gsap.to(q(".motion-progress"), {
        scaleX: 1,
        ease: "none",
        scrollTrigger: {
          start: 0,
          end: "max",
          scrub: 0.25,
        },
      });

      if (pathname !== "/") {
        gsap.timeline({ defaults: { ease: "power3.out" } }).from(q(".site-header"), { y: -18, autoAlpha: 0, duration: 0.58 });
      }

      const homeRevealItems = q(".featured-browser, .profile-panel, .side-panel, .koharu-post-card, .quick-post-card, .media-card, .home-tabs");
      if (homeRevealItems.length) {
        ScrollTrigger.batch(homeRevealItems, {
          start: "top 86%",
          once: true,
          interval: 0.08,
          batchMax: 6,
          onEnter: (elements) => {
            gsap.fromTo(
              elements,
              { y: 34, autoAlpha: 0, scale: 0.985 },
              {
                y: 0,
                autoAlpha: 1,
                scale: 1,
                duration: 0.68,
                stagger: { each: 0.06, from: "start" },
                clearProps: "transform,opacity,visibility",
              }
            );
          },
        });
      }

      const articleRevealItems = q(".article-cover, .markdown-body > h1, .markdown-body > h2, .markdown-body > h3, .markdown-body > p, .markdown-body > blockquote, .markdown-body > ul, .markdown-body > ol, .markdown-body > table, .code-shell");
      if (articleRevealItems.length) {
        ScrollTrigger.batch(articleRevealItems, {
          start: "top 88%",
          once: true,
          interval: 0.08,
          batchMax: 5,
          onEnter: (elements) => {
            gsap.fromTo(
              elements,
              { y: 26, autoAlpha: 0 },
              {
                y: 0,
                autoAlpha: 1,
                duration: 0.6,
                stagger: 0.045,
                clearProps: "transform,opacity,visibility",
              }
            );
          },
        });
      }

      const navItems = pathname === "/" ? [] : q(".site-nav-item, .site-actions > *");
      if (navItems.length) {
        gsap.from(navItems, {
          y: -10,
          autoAlpha: 0,
          duration: 0.42,
          stagger: 0.035,
          delay: 0.08,
          clearProps: "transform,opacity,visibility",
        });
      }

      ScrollTrigger.refresh();
    },
    { scope: shellRef, dependencies: [pathname], revertOnUpdate: true }
  );

  return (
    <div ref={shellRef} className="motion-shell">
      <span className="motion-progress" aria-hidden="true" />
      {children}
    </div>
  );
}
