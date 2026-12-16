"use client";

import React, { useState } from "react";
import { useStore } from "@/context/StoreContext";

interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  showText?: boolean;
}

export function BrandLogo({ size = "md", showText = true }: BrandLogoProps) {
  const { settings } = useStore();
  const [imgFailed, setImgFailed] = useState(false);

  const dims =
    size === "sm"
      ? "h-10 w-10"
      : size === "lg"
        ? "h-20 w-20"
        : "h-12 w-12";

  return (
    <div className="inline-flex items-center gap-3 select-none">
      {!imgFailed && settings.logo_url ? (
        <div
          className={`${dims} relative rounded-full overflow-hidden border border-[#8C6239]/30 bg-[#FAF6F2] shrink-0 shadow-sm`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={settings.logo_url}
            alt={settings.store_name}
            className="h-full w-full object-cover"
            onError={() => setImgFailed(true)}
          />
        </div>
      ) : null}

      {(showText || imgFailed) && (
        <div className="flex flex-col leading-none min-w-0">
          <span className="font-serif-display text-base sm:text-xl font-semibold tracking-[0.12em] sm:tracking-[0.16em] uppercase whitespace-nowrap">
            {settings.store_name}
          </span>
          <span className="hidden sm:block text-[10px] tracking-[0.22em] uppercase text-muted-brand mt-0.5 whitespace-nowrap">
            {settings.slogan}
          </span>
        </div>
      )}
    </div>
  );
}
