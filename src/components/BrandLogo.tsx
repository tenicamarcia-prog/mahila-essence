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
        ? "h-24 w-24"
        : "h-12 w-12 sm:h-14 sm:w-14";

  return (
    <div className="inline-flex items-center gap-3 select-none shrink-0">
      {!imgFailed && settings.logo_url ? (
        <div
          className={`${dims} relative rounded-full overflow-hidden border border-[#8C6239]/45 bg-[#FAF6F2] shrink-0 shadow-sm ring-1 ring-[#4A3525]/10`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={settings.logo_url}
            alt={settings.store_name}
            className="h-full w-full object-contain scale-[1.08]"
            style={{ imageRendering: "auto" }}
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
