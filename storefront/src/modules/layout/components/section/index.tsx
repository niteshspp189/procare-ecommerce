import React from "react"
import clsx from "clsx"

interface SectionProps {
  children: React.ReactNode
  title?: string
  subtitle?: string
  titleAs?: "h1" | "h2"
  className?: string
  innerClassName?: string
  id?: string
  fullWidth?: boolean
}

export default function Section({
  children,
  title,
  subtitle,
  titleAs = "h2",
  className,
  innerClassName,
  id,
  fullWidth = false,
}: SectionProps) {
  const TitleTag = titleAs
  return (
    <section id={id} className={clsx("w-full bg-white", className)}>
      <div className={clsx(
        fullWidth ? "w-full" : "section-wrapper", 
        innerClassName
      )}>
        {(title || subtitle) && (
          <div className="mb-12 text-center">
            {subtitle && (
              <p className="text-sm uppercase tracking-[0.2em] text-gray-400 mb-2 font-bold">
                {subtitle}
              </p>
            )}
            {title && (
              <TitleTag className="text-[clamp(28px,4vw,42px)] font-normal text-black leading-tight">
                {title}
              </TitleTag>
            )}
          </div>
        )}
        {children}
      </div>
    </section>
  )
}
