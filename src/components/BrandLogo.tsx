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
      ? "h-11 w-11"
      : size === "lg"
        ? "h-24 w-24"
        : "h-14 w-14 sm:h-16 sm:w-16";

  return (
    <div className="inline-flex items-center gap-3 select-none shrink-0">
      {!imgFailed && settings.logo_url ? (
        <div
          className={`${dims} relative rounded-full overflow-hidden bg-[#F7F1E9] shrink-0 shadow-sm`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={settings.logo_url}
            alt={settings.store_name}
            className="h-full w-full object-cover object-center"
            onError={() => setImgFailed(true)}
          />
        </div>
      ) : null}

      {(showText || imgFailed) && (
        <div className="flex flex-col leading-none shrink-0">
          <span className="font-serif-display text-lg sm:text-[22px] font-semibold tracking-[0.14em] uppercase whitespace-nowrap text-[#4A3525] dark:text-[#F5ECE4]">
            {settings.store_name}
          </span>
          <span className="hidden sm:block text-[9.5px] tracking-[0.22em] uppercase text-[#7C6350] dark:text-[#C2AD9B] mt-1 whitespace-nowrap font-medium">
            {settings.slogan}
          </span>
        </div>
      )}
    </div>
  );
}
