"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";

const SIZES = [320, 390, 430] as const;

export function PhonePreview() {
  const [width, setWidth] = useState<number>(390);
  const [frameWidth, setFrameWidth] = useState<number | undefined>(undefined);
  const frameRef = useRef<HTMLIFrameElement | null>(null);

  const resize = useCallback((targetWidth: number) => {
    let gutter = 0;
    const frame = frameRef.current;
    if (frame) {
      try {
        const docWidth = frame.contentDocument?.documentElement.clientWidth ?? 0;
        if (docWidth > 0) {
          gutter = frame.clientWidth - docWidth;
        }
      } catch {
        gutter = 0;
      }
    }
    setFrameWidth(targetWidth + Math.max(0, gutter));
  }, []);

  useEffect(() => {
    if (window.matchMedia("(max-width:740px)").matches) {
      window.location.replace("/");
    }
    document.body.classList.add("has-phone-preview");
    document.title = "Bloom · Phone preview";
    return () => {
      document.body.classList.remove("has-phone-preview");
    };
  }, []);

  useEffect(() => {
    resize(width);
  }, [resize, width]);

  return (
    <div className="phone-preview-body">
      <main className="phone-preview-main">
        <section>
          <img src="/assets/logo.png" height={48} alt="A POLO PHARMACY logo" style={{ width: "auto", height: 48, objectFit: "contain", mixBlendMode: "multiply" }} />
          <h1>Bloom phone preview</h1>
          <div
            className="phone-preview-widths"
            role="group"
            aria-label="Screen width"
          >
            {SIZES.map((size) => (
              <button
                key={size}
                type="button"
                aria-pressed={width === size}
                onClick={() => setWidth(size)}
              >
                {size} px
              </button>
            ))}
          </div>
          <div>
            <Link href="/">Open full website</Link>
          </div>
        </section>
        <div
          className="phone-preview-frame"
          style={frameWidth ? { width: `${frameWidth}px` } : undefined}
        >
          <iframe
            ref={frameRef}
            src="/"
            title="Interactive pharmacy website"
            onLoad={() => resize(width)}
          />
        </div>
      </main>
    </div>
  );
}
