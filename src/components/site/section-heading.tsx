import * as React from "react";

import { cn } from "@/src/lib/utils";

type SectionHeadingProps = {
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  titleAs?: React.ElementType;
  align?: "left" | "center";
  className?: string;
  eyebrowClassName?: string;
  titleClassName?: string;
  descriptionClassName?: string;
  children?: React.ReactNode;
};

export default function SectionHeading({
  eyebrow,
  title,
  description,
  titleAs: TitleTag = "h2",
  align = "left",
  className,
  eyebrowClassName,
  titleClassName,
  descriptionClassName,
  children,
}: SectionHeadingProps) {
  const isCentered = align === "center";

  return (
    <div
      className={cn(
        "space-y-4",
        isCentered ? "mx-auto text-center" : "text-left",
        className,
      )}
    >
      {/* DESIGN.md: no tracked eyebrow; the bronze statement rule opens the block.
          The eyebrow text stays available to screen readers only when it adds context. */}
      <span aria-hidden="true" className={cn("d-rule", isCentered ? "mx-auto" : "")} />
      {eyebrow && eyebrowClassName?.includes("sr-keep") ? <span className="sr-only">{eyebrow}</span> : null}
      <div className="space-y-3">
        <TitleTag
          className={cn(
            "d-h2 text-foreground",
            titleClassName,
          )}
        >
          {title}
        </TitleTag>
        {description ? (
          <p
            className={cn(
              "max-w-[62ch] text-base leading-7 text-muted-foreground sm:text-[17px]",
              isCentered ? "mx-auto" : "",
              descriptionClassName,
            )}
          >
            {description}
          </p>
        ) : null}
      </div>

      {children}
    </div>
  );
}
