"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent, type PointerEvent } from "react";
import { ArrowLeft, ArrowRight, Laptop, Pause, Play, Smartphone, Tablet } from "lucide-react";
import styles from "./DeviceShowcase.module.css";

const devices = [
  {
    name: "Laptop", kind: "laptop", icon: Laptop, src: "/images/dashboard-laptop.webp", width: 1440, height: 900,
    title: "Lihat gambaran outlet dalam satu layar.",
    description: "Ringkasan penjualan, transaksi terbaru, dan pintasan operasional berdampingan. Ruang kerja yang luas untuk memulai pemeriksaan harian.",
    detail: "Tampilan desktop · 1440 × 900",
  },
  {
    name: "Tablet", kind: "tablet", icon: Tablet, src: "/images/dashboard-tablet.webp", width: 820, height: 1180,
    title: "Ruang kerja yang pas di meja kasir.",
    description: "Ringkasan outlet mengikuti lebar tablet. Navigasi tetap bisa dijangkau saat Anda berpindah dari dashboard ke pekerjaan operasional.",
    detail: "Tampilan tablet · 820 × 1180",
  },
  {
    name: "HP", kind: "phone", icon: Smartphone, src: "/images/dashboard-mobile.webp", width: 390, height: 844,
    title: "Cek outlet dari layar yang lebih ringkas.",
    description: "Informasi tersusun vertikal di ponsel. Buka navigasi untuk beralih halaman tanpa memaksakan tampilan desktop ke layar kecil.",
    detail: "Tampilan mobile · 390 × 844",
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
  const current = devices[active];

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
    <section ref={region} id="preview" aria-labelledby="preview-title" aria-roledescription="carousel"
      className="mx-auto max-w-[1440px] scroll-mt-24 px-5 pb-16 sm:px-8 sm:pb-20 lg:px-12"
      onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}
      onKeyDown={handleKeyDown}>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
        <div className="max-w-xl">
          <p className="text-xs font-semibold text-brand-primary-dark">Lihat ruang kerja Anda</p>
          <h2 id="preview-title" className="mt-2 text-[clamp(1.75rem,3vw,2.75rem)] font-semibold leading-[1.15] tracking-[-0.025em] text-brand-ink-dark">Satu dashboard. Tiga ukuran layar.</h2>
        </div>
        <p className="max-w-xs text-sm leading-relaxed text-brand-ink-muted">Geser kartunya atau pilih perangkat untuk melihat tampilan yang sesuai.</p>
      </div>
      <div className={styles.showcase}>
        <div className={styles.stage} aria-label="Kartu preview perangkat. Gunakan tombol pilihan atau geser ke samping."
          onPointerDown={handlePointerDown} onPointerUp={handlePointerUp} onPointerCancel={() => { drag.current = null; }}>
          {devices.map((device, index) => (
            <div key={device.kind} className={styles.card} data-position={(index - active + devices.length) % devices.length}
              data-device={device.kind} aria-hidden={index !== active} role="group" aria-roledescription="slide" aria-label={`${index + 1} dari ${devices.length}: ${device.name}`}>
              <span className={styles.deviceLabel}>{device.name}</span>
              <div className={styles[device.kind]}>
                <div className={styles.screen}>
                  <Image src={device.src}
                    alt={index === active ? `Dashboard StackPlus POS di ${device.name}, outlet demo kosong dengan penjualan dan transaksi nol.` : ""}
                    width={device.width} height={device.height}
                    sizes={device.kind === "laptop" ? "(max-width: 640px) 82vw, (max-width: 1024px) 80vw, 700px" : "(max-width: 640px) 220px, 340px"}
                    loading={index === 0 ? "eager" : "lazy"} className={styles.screenshot} draggable={false} />
                </div>
                {device.kind === "laptop" && <div className={styles.laptopBase} aria-hidden="true" />}
              </div>
            </div>
          ))}
        </div>
        <div className={styles.explanation}>
          <div className={styles.devicePicker} role="group" aria-label="Pilih perangkat preview">
            {devices.map(({ name, icon: Icon }, index) => (
              <button key={name} type="button" aria-pressed={index === active} aria-controls="preview-description" onClick={() => select(index)}><Icon size={17} aria-hidden="true" />{name}</button>
            ))}
          </div>
          <div id="preview-description" aria-live="off" className={styles.description}>
            <p className="text-xs font-medium text-brand-ink-muted">{current.detail}</p>
            <h3 className="mt-3 text-2xl font-semibold leading-tight tracking-tight text-brand-ink-dark">{current.title}</h3>
            <p className="mt-3 text-sm leading-relaxed text-brand-ink">{current.description}</p>
          </div>
          <div className={styles.controls}>
            <button type="button" aria-label="Perangkat sebelumnya" onClick={() => select(active - 1)}><ArrowLeft size={18} aria-hidden="true" /></button>
            <span className="min-w-12 text-center text-sm tabular-nums text-brand-ink-muted">0{active + 1} / 03</span>
            <button type="button" aria-label="Perangkat berikutnya" onClick={() => select(active + 1)}><ArrowRight size={18} aria-hidden="true" /></button>
            <button type="button" className={styles.playback} disabled={reducedMotion} aria-pressed={paused || reducedMotion} onClick={() => setPaused((value) => !value)}>
              {paused || reducedMotion ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}
              {reducedMotion ? "Gerak dikurangi" : paused ? "Putar otomatis" : "Jeda otomatis"}
            </button>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-brand-ink-muted">{reducedMotion ? "Pergantian otomatis nonaktif mengikuti pengaturan perangkat Anda." : "Berganti setiap 6 detik. Berhenti sementara saat diarahkan pointer atau digunakan dengan keyboard."}</p>
        </div>
      </div>
      <p className="mt-5 text-xs leading-relaxed text-brand-ink-muted">Tampilan dashboard aplikasi pada outlet baru. Data demo kosong, tanpa data pelanggan. Tangkapan layar dari aplikasi pada masing-masing ukuran perangkat.</p>
      <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">{announcement}</p>
    </section>
  );
}
