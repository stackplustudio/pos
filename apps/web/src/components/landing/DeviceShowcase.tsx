"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent, type PointerEvent } from "react";
import { Pause, Play } from "lucide-react";
import styles from "./DeviceShowcase.module.css";

const devices = [
  {
    name: "Laptop", kind: "laptop", src: "/images/dashboard-laptop.webp", width: 1440, height: 900,
  },
  {
    name: "Tablet", kind: "tablet", src: "/images/dashboard-tablet.webp", width: 820, height: 1180,
  },
  {
    name: "HP", kind: "phone", src: "/images/dashboard-mobile.webp", width: 390, height: 844,
  },
] as const;

function subscribeMotion(callback: () => void) {
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}
function subscribeVisibility(callback: () => void) {
  document.addEventListener("visibilitychange", callback);
  return () => document.removeEventListener("visibilitychange", callback);
}
const getReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const getVisibility = () => document.visibilityState === "visible";
const serverReducedMotion = () => true;
const serverVisibility = () => false;

export function DeviceShowcase() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [inView, setInView] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const region = useRef<HTMLElement>(null);
  const drag = useRef<{ x: number; y: number; id: number } | null>(null);
  const reducedMotion = useSyncExternalStore(subscribeMotion, getReducedMotion, serverReducedMotion);
  const visible = useSyncExternalStore(subscribeVisibility, getVisibility, serverVisibility);
  const rotating = !paused && !hovered && !focused && !reducedMotion && visible && inView;

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.35 });
    if (region.current) observer.observe(region.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!rotating) return;
    const timer = window.setInterval(() => setActive((index) => (index + 1) % devices.length), 6000);
    return () => window.clearInterval(timer);
  }, [rotating, active]);

  function select(index: number) {
    const next = (index + devices.length) % devices.length;
    setActive(next);
    setAnnouncement(`${devices[next].name}, tampilan ${next + 1} dari ${devices.length}.`);
  }
  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    if (event.key === "Home") select(0);
    else if (event.key === "End") select(devices.length - 1);
    else select(active + (event.key === "ArrowRight" ? 1 : -1));
  }
  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0) return;
    drag.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function handlePointerUp(event: PointerEvent<HTMLDivElement>) {
    const start = drag.current;
    drag.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    if (!start || start.id !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      setPaused(true);
      select(active + (dx < 0 ? 1 : -1));
    }
  }

  return (
    <section ref={region} id="preview" aria-label="Preview dashboard StackPlus POS di laptop, tablet, dan HP" aria-roledescription="carousel"
      className={styles.showcase}
      onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}
      onKeyDown={handleKeyDown}>
        <div id="preview-devices" className={styles.stage}
          onPointerDown={handlePointerDown} onPointerUp={handlePointerUp} onPointerCancel={() => { drag.current = null; }}>
          {devices.map((device, index) => (
            <div key={device.kind} className={styles.card} data-position={(index - active + devices.length) % devices.length}
              data-device={device.kind} aria-hidden={index !== active} role="group" aria-roledescription="slide" aria-label={`${index + 1} dari ${devices.length}: ${device.name}`}>
              <div className={styles[device.kind]}>
                <div className={styles.screen}>
                  <Image src={device.src}
                    alt={index === active ? `Dashboard StackPlus POS di ${device.name}, outlet demo kosong dengan penjualan dan transaksi nol.` : ""}
                    width={device.width} height={device.height}
                    sizes={device.kind === "laptop" ? "(max-width: 640px) 90vw, (max-width: 1024px) 700px, 920px" : "(max-width: 640px) 220px, 350px"}
                    loading={index === 0 ? "eager" : "lazy"} className={styles.screenshot} draggable={false} />
                </div>
                {device.kind === "laptop" && <div className={styles.laptopBase} aria-hidden="true" />}
              </div>
            </div>
          ))}
        </div>
          <div className={styles.controls} role="group" aria-label="Kontrol preview perangkat">
            {devices.map(({ name }, index) => (
              <button key={name} type="button" aria-label={`Tampilkan ${name}`} aria-pressed={index === active} aria-controls="preview-devices" onClick={() => select(index)}><span className={styles.dot} aria-hidden="true" /></button>
            ))}
            <button type="button" disabled={reducedMotion} aria-label={reducedMotion ? "Pergantian otomatis nonaktif sesuai pengaturan perangkat" : paused ? "Putar preview otomatis" : "Jeda preview otomatis"} aria-pressed={paused || reducedMotion} onClick={() => setPaused((value) => !value)}>
              {paused || reducedMotion ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}
            </button>
          </div>
      <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">{announcement}</p>
    </section>
  );
}
