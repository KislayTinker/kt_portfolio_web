"use client";

import { useEffect, useRef, useState } from "react";
import { SITE } from "@/data/content";

/* About portrait — scroll-driven 3D tilt + a sheen that sweeps across the card,
   mirroring the static build. Scroll drives the base tilt; a fine pointer refines
   it on hover. rAF-throttled, IntersectionObserver-gated, disabled under
   prefers-reduced-motion, and fully torn down on unmount. */
export default function ProfilePhoto() {
  const [failed, setFailed] = useState(false);
  const cardRef = useRef<HTMLElement>(null);
  const sheenRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const card = cardRef.current;
    const sheen = sheenRef.current;
    if (!card || !sheen) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    card.classList.add("is-tilt");

    const MAXX = 7;
    const MAXY = 7;
    let inView = false;
    let hovering = false;
    let px = 0;
    let py = 0;
    let raf: number | null = null;

    const apply = (
      rx: number,
      ry: number,
      lift: number,
      sc: number,
      sheenPos: number,
      sheenOp: number
    ) => {
      card.style.transform =
        "perspective(900px) rotateX(" +
        rx.toFixed(2) +
        "deg) rotateY(" +
        ry.toFixed(2) +
        "deg) translateY(" +
        lift.toFixed(1) +
        "px) scale(" +
        sc.toFixed(3) +
        ")";
      sheen.style.setProperty("--sheen", sheenPos.toFixed(1) + "%");
      sheen.style.opacity = String(sheenOp);
    };

    const compute = () => {
      raf = null;
      const rect = card.getBoundingClientRect();
      const vh = window.innerHeight || document.documentElement.clientHeight;
      if (hovering) {
        apply(-py * MAXX, px * MAXY, -6, 1.035, (px * 0.5 + 0.5) * 100, 0.85);
        return;
      }
      if (!inView) return;
      const center = rect.top + rect.height / 2;
      let sp = (center - vh / 2) / (vh / 2 + rect.height / 2);
      sp = Math.max(-1, Math.min(1, sp));
      apply(sp * MAXX, sp * 2.2, 0, 1, (sp * 0.5 + 0.5) * 100, 0.5);
    };

    const schedule = () => {
      if (raf == null) raf = requestAnimationFrame(compute);
    };

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0].isIntersecting;
        if (inView) schedule();
      },
      { threshold: [0, 0.15, 0.5, 1] }
    );
    io.observe(card);

    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });

    const fine = window.matchMedia("(hover:hover) and (pointer:fine)").matches;
    const onEnter = () => {
      hovering = true;
      schedule();
    };
    const onMove = (e: PointerEvent) => {
      const rect = card.getBoundingClientRect();
      px = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width) * 2 - 1));
      py = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height) * 2 - 1));
      schedule();
    };
    const onLeave = () => {
      hovering = false;
      schedule();
    };
    if (fine) {
      card.addEventListener("pointerenter", onEnter);
      card.addEventListener("pointermove", onMove);
      card.addEventListener("pointerleave", onLeave);
    }

    schedule();

    return () => {
      io.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (fine) {
        card.removeEventListener("pointerenter", onEnter);
        card.removeEventListener("pointermove", onMove);
        card.removeEventListener("pointerleave", onLeave);
      }
      if (raf != null) cancelAnimationFrame(raf);
      card.classList.remove("is-tilt");
      card.style.transform = "";
    };
  }, []);

  return (
    <figure className="about__photo" ref={cardRef}>
      {!failed && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={SITE.photo}
          alt="Kislay Tinker — Data Science & ML"
          loading="lazy"
          onError={() => setFailed(true)}
        />
      )}
      <span className="about__photo-fallback" aria-hidden="true">
        KT
      </span>
      <span className="about__photo-sheen" aria-hidden="true" ref={sheenRef} />
      <figcaption className="about__photo-cap">
        Kislay Tinker <span aria-hidden="true">·</span> Jaipur, India
      </figcaption>
    </figure>
  );
}
