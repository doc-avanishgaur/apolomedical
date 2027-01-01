"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { isValidMapsUrl } from "@/lib/pack";
import { useLanguage } from "./LanguageProvider";
import { usePublicCatalogue } from "./PublicCatalogueProvider";
import styles from "./StoreMapAnimation.module.css";

const DEFAULT_MAPS_URL = "https://maps.app.goo.gl/ft7kpiqHUanrkN7n7";
const LOOP_DURATION_SEC = 6.8;
const REDUCED_MOTION_TIME = 4.25;

const ROUTE_POINTS: readonly (readonly [number, number])[] = [
  [-104, 620.96],
  [214, 554.18],
  [216.24078125, 553.6599609375],
  [218.273125, 553.0573437499999],
  [220.09703125, 552.3721484375],
  [221.7125, 551.6043750000001],
  [223.11953125, 550.7540234375],
  [224.31812499999998, 549.82109375],
  [225.30828125, 548.8055859374999],
  [226.09, 547.7075],
  [226.66328124999998, 546.5268359375],
  [227.028125, 545.26359375],
  [227.18453125, 543.9177734375],
  [227.1325, 542.489375],
  [226.87203125, 540.9783984375],
  [226.403125, 539.3848437500001],
  [225.72578125, 537.7087109375001],
  [224.84, 535.95],
  [172.92, 441.55],
  [172.03125, 439.791484375],
  [171.345, 438.1159375],
  [170.86124999999998, 436.523359375],
  [170.57999999999998, 435.01375],
  [170.50125, 433.587109375],
  [170.625, 432.2434375],
  [170.95125, 430.982734375],
  [171.48, 429.80499999999995],
  [172.21125, 428.71023437499997],
  [173.14499999999998, 427.6984375],
  [174.28125, 426.769609375],
  [175.62, 425.92375],
  [177.16125, 425.160859375],
  [178.905, 424.4809375],
  [180.85125, 423.883984375],
  [183, 423.37],
  [480, 361],
];

const ROUTE_LENGTHS: readonly number[] = [
  0,
  324.9362528250734,
  327.23658785216776,
  329.35639175650294,
  331.3047568724555,
  333.0933919200706,
  334.7374219436173,
  336.2562981003061,
  337.6746300489919,
  339.02254582167086,
  340.33503163876776,
  341.6499049353989,
  343.00478324306226,
  344.4341290190133,
  345.9673915999664,
  347.62850255753125,
  349.43632327895335,
  351.40550396759875,
  459.1415072348446,
  461.1118508002842,
  462.9224850518166,
  464.5869126251067,
  466.1224978645473,
  467.55131032089014,
  468.90066874998377,
  470.20290199786405,
  471.4938841125956,
  472.8104092115518,
  474.1872250956698,
  475.6548032872123,
  477.2383845591322,
  478.9581094406795,
  480.82972847739705,
  482.8654696436427,
  485.07483753972616,
  788.553035932955,
];

const TOTAL_ROUTE_LENGTH = 788.553035932955;

function sampleAnimation(t: number) {
  const p = Math.min(1, Math.max(0, (t - 0.18) / 3.9));
  const d = TOTAL_ROUTE_LENGTH * (p * p * (3 - 2 * p));
  let k = 1;
  while (k < ROUTE_LENGTHS.length - 1 && ROUTE_LENGTHS[k] < d) {
    k += 1;
  }
  const a = ROUTE_POINTS[k - 1];
  const b = ROUTE_POINTS[k];
  const segLen = ROUTE_LENGTHS[k] - ROUTE_LENGTHS[k - 1] || 1;
  const m = (d - ROUTE_LENGTHS[k - 1]) / segLen;
  const x = a[0] + m * (b[0] - a[0]);
  const y = a[1] + m * (b[1] - a[1]);
  const angle = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
  const arrival = Math.max(0, t - 4.05);
  const wave = (t % 1.7) / 1.7;
  const py =
    143 -
    5 * Math.sin((t * Math.PI) / 1.7) -
    17 * Math.sin(Math.min(1, arrival / 0.55) * Math.PI);

  return {
    x,
    y,
    angle,
    d,
    py,
    wave,
    arrowOpacity: Math.max(0, 1 - arrival * 5),
    lineOpacity: Math.max(0, Math.min(1, (LOOP_DURATION_SEC - t) * 2)),
  };
}

export function StoreMapAnimation() {
  const { lang, t, read } = useLanguage();
  const { store } = usePublicCatalogue();
  const rawId = useId().replace(/:/g, "");
  const streetsId = `apolo-streets-${rawId}`;
  const gradientId = `apolo-pin-${rawId}`;

  const rootRef = useRef<HTMLElement | null>(null);
  const trackRef = useRef<SVGGElement | null>(null);
  const roadRef = useRef<SVGPathElement | null>(null);
  const haloRef = useRef<SVGCircleElement | null>(null);
  const travellerRef = useRef<SVGGElement | null>(null);
  const markerRef = useRef<SVGGElement | null>(null);

  const elapsedRef = useRef<number>(0);
  const thenRef = useRef<number | null>(null);
  const frameRef = useRef<number | null>(null);
  const onScreenRef = useRef<boolean>(true);
  const pausedRef = useRef<boolean>(false);
  const syncLoopRef = useRef<(() => void) | null>(null);

  const [mounted, setMounted] = useState(false);
  const [paused, setPaused] = useState(false);

  const mapsUrl = isValidMapsUrl(store.mapsUrl) ? store.mapsUrl : DEFAULT_MAPS_URL;

  useEffect(() => {
    const paint = (timeSec: number) => {
      const { x, y, angle, d, py, wave, arrowOpacity, lineOpacity } =
        sampleAnimation(timeSec);
      markerRef.current?.setAttribute("transform", `translate(487 ${py})`);
      haloRef.current?.setAttribute("r", String(12 + 30 * wave));
      haloRef.current?.setAttribute("opacity", String(1 - wave));
      roadRef.current?.setAttribute("stroke-dasharray", `${d} 1200`);
      trackRef.current?.setAttribute("opacity", String(lineOpacity));
      travellerRef.current?.setAttribute(
        "transform",
        `translate(${x} ${y}) rotate(${angle})`,
      );
      travellerRef.current?.setAttribute("opacity", String(arrowOpacity * lineOpacity));
    };

    const stopLoop = () => {
      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current);
        frameRef.current = null;
      }
      thenRef.current = null;
    };

    const tick = (now: number) => {
      if (thenRef.current !== null) {
        elapsedRef.current =
          (elapsedRef.current + Math.min(90, now - thenRef.current) / 1000) %
          LOOP_DURATION_SEC;
      }
      thenRef.current = now;
      paint(elapsedRef.current);
      frameRef.current = requestAnimationFrame(tick);
    };

    const syncLoop = () => {
      stopLoop();
      if (!pausedRef.current && !document.hidden && onScreenRef.current) {
        frameRef.current = requestAnimationFrame(tick);
      }
    };
    syncLoopRef.current = syncLoop;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const initialPaused = motion.matches;
    pausedRef.current = initialPaused;
    elapsedRef.current = initialPaused ? REDUCED_MOTION_TIME : 0;
    setPaused(initialPaused);
    setMounted(true);
    paint(elapsedRef.current);
    syncLoop();

    const onVisibility = () => syncLoop();
    const onMotionChange = (event: MediaQueryListEvent) => {
      pausedRef.current = event.matches;
      elapsedRef.current = event.matches ? REDUCED_MOTION_TIME : 0;
      setPaused(event.matches);
      paint(elapsedRef.current);
      syncLoop();
    };

    document.addEventListener("visibilitychange", onVisibility);
    if (typeof motion.addEventListener === "function") {
      motion.addEventListener("change", onMotionChange);
    }

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined" && rootRef.current) {
      observer = new IntersectionObserver(([entry]) => {
        onScreenRef.current = entry.isIntersecting;
        syncLoop();
      });
      observer.observe(rootRef.current);
    }

    return () => {
      syncLoopRef.current = null;
      stopLoop();
      document.removeEventListener("visibilitychange", onVisibility);
      if (typeof motion.removeEventListener === "function") {
        motion.removeEventListener("change", onMotionChange);
      }
      observer?.disconnect();
    };
  }, []);

  const handleTogglePause = () => {
    setPaused((prev) => {
      const next = !prev;
      pausedRef.current = next;
      syncLoopRef.current?.();
      return next;
    });
  };

  const controlLabel = paused
    ? t("Play animation", "एनीमेशन चलाएँ")
    : t("Pause animation", "एनीमेशन रोकें");

  return (
    <section
      ref={rootRef}
      className={styles.root}
      aria-label={t("Animated route map to pharmacy", "दुकान तक पहुँचने का एनिमेटेड मैप")}
    >
      <a
        href={mapsUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={styles.map}
        aria-label={t(
          "Open the pharmacy location in Google Maps",
          "Google Maps में दुकान की लोकेशन खोलें",
        )}
      >
        <svg
          className={styles.scene}
          viewBox="-1320 0 3600 600"
          width="3600"
          height="600"
          aria-hidden="true"
          xmlns="http://www.w3.org/2000/svg"
        >
          <image
            id={streetsId}
            href="/assets/map-streets.webp"
            x="-1320"
            y="0"
            width="3600"
            height="600"
          />
          <use href={`#${streetsId}`} transform="translate(-2640 0) scale(-1 1)" />
          <use href={`#${streetsId}`} transform="translate(4560 0) scale(-1 1)" />
          <image
            href="/assets/map-store.webp"
            x="282"
            y="102"
            width="401"
            height="267.3"
          />
          <g ref={trackRef}>
            <path
              ref={roadRef}
              d="M-104 620.96 L214 554.18 Q232.76 550.35 224.84 535.95 L172.92 441.55 Q165 427.15 183 423.37 L480 361"
              fill="none"
              stroke="#08765f"
              strokeWidth="11"
              strokeLinecap="round"
              strokeDasharray="0 1200"
            />
          </g>
          <circle
            ref={haloRef}
            cx="480"
            cy="361"
            r="22"
            stroke="#e6473c"
            strokeWidth="4"
            opacity=".7"
            fill="#ff7252"
            fillOpacity=".15"
          />
          <circle cx="480" cy="361" r="14" fill="white" stroke="none" />
          <circle cx="480" cy="361" r="10" fill="#e54537" stroke="none" />
          <g ref={travellerRef} opacity="0">
            <circle cx="0" cy="1" r="29" fill="#ffffff" stroke="none" />
            <circle cx="0" cy="1" r="24" fill="#08765f" stroke="none" />
            <path
              d="M15 0L-10 -12L-6 0L-10 12Z"
              fill="white"
              stroke="white"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
          </g>
          <g ref={markerRef} transform="translate(487 143)">
            <defs>
              <linearGradient id={gradientId} x2=".35" y2="1">
                <stop stopColor="#ff7962" />
                <stop offset="1" stopColor="#d72f2d" />
              </linearGradient>
            </defs>
            <path
              d="M0 0C-6 -6 -45 -49 -45 -72A45 45 0 1 1 45 -72C45 -49 6 -6 0 0Z"
              fill={`url(#${gradientId})`}
              stroke="#fff9f1"
              strokeWidth="6"
            />
            <circle cx="0" cy="-72" r="29" fill="#fffaf2" stroke="none" />
            <rect
              x="-6"
              y="-91"
              width="12"
              height="38"
              rx="3"
              fill="#08775e"
              stroke="none"
            />
            <rect
              x="-19"
              y="-78"
              width="38"
              height="12"
              rx="3"
              fill="#08775e"
              stroke="none"
            />
          </g>
        </svg>
      </a>

      <div className={styles.card}>
        <div className={styles.brand}>
          <img
            className={styles.brandLogo}
            src="/assets/map-logo.webp"
            width={55}
            height={36}
            alt=""
          />
          <h2 className={styles.title} lang={lang === 1 ? "hi" : "en"}>
            {read(store.name)}
          </h2>
        </div>
        <address className={styles.address}>
          <strong className={styles.addressPrimary}>
            {t("Alipur Bazar, Akhand Nagar", "अलीपुर बाज़ार, अखंड नगर")}
          </strong>
          <span>
            {read(store.locality).replace(/^(Alipur Bazar|अलीपुर बाज़ार)\s*,\s*/i, "")}
          </span>
        </address>
        <a
          className={styles.cta}
          href={mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          <span>{t("Open in Google Maps", "Google Maps में खोलें")}</span>
          <svg
            className={styles.ctaIcon}
            width="21"
            height="21"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path d="M5 19L19 5M6 5H19V18" />
          </svg>
        </a>
        <p className={styles.caption}>
          {t("Illustrated route", "सांकेतिक रास्ता")}
        </p>
      </div>

      {mounted && (
        <button
          type="button"
          className={styles.control}
          aria-pressed={paused}
          aria-label={controlLabel}
          onClick={handleTogglePause}
        >
          <svg
            className={styles.controlIcon}
            width="20"
            height="20"
            viewBox="0 0 20 20"
            aria-hidden="true"
          >
            <path className={styles.pauseIcon} d="M5 3h3v14H5zM12 3h3v14h-3z" />
            <path className={styles.playIcon} d="M4 2L18 10 4 18Z" />
          </svg>
        </button>
      )}
    </section>
  );
}
