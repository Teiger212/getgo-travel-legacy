"use client"

import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { ChevronLeft, ChevronRight, X } from "lucide-react"
import Image from "next/image"
import { VisuallyHidden } from "radix-ui"
import { useCallback, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { cn } from "@/lib/utils"

interface LightboxImage {
  url: string
  alt: string
  lqip?: string
}

export interface ImageLightboxLabels {
  viewFullGallery: string
  closeGallery: string
  previousImage: string
  nextImage: string
  goToImage: string
}

interface ImageLightboxProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  images: LightboxImage[]
  activeIndex: number
  setActiveIndex: (index: number) => void
  labels: ImageLightboxLabels
}

export function ImageLightbox({
  open,
  onOpenChange,
  images,
  activeIndex,
  setActiveIndex,
  labels,
}: ImageLightboxProps) {
  const touchStartX = useRef<number | null>(null)
  const touchStartY = useRef<number | null>(null)
  const prefersReducedMotion = useReducedMotion()

  const goTo = useCallback(
    (index: number) => {
      setActiveIndex((index + images.length) % images.length)
    },
    [images.length, setActiveIndex],
  )

  const goPrev = useCallback(() => goTo(activeIndex - 1), [activeIndex, goTo])
  const goNext = useCallback(() => goTo(activeIndex + 1), [activeIndex, goTo])

  useEffect(() => {
    if (!open) return
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "ArrowLeft") goPrev()
      else if (e.key === "ArrowRight") goNext()
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [open, goPrev, goNext])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        aria-describedby={undefined}
        className="max-w-[95vw] border-none bg-black/95 p-0 sm:max-w-[90vw] [&>button]:hidden"
      >
        <VisuallyHidden.Root>
          <DialogTitle>{labels.viewFullGallery}</DialogTitle>
        </VisuallyHidden.Root>
        <div className="relative flex h-[90vh] flex-col items-center justify-center">
          {/* Close button */}
          <Button
            variant="ghost"
            size="icon"
            className="absolute right-2 top-2 z-10 size-12 cursor-pointer text-white hover:bg-white/20 sm:right-4 sm:top-4"
            onClick={() => onOpenChange(false)}
            aria-label={labels.closeGallery}
          >
            <X className="size-6" />
          </Button>

          {/* Image counter */}
          <div className="absolute left-4 top-4 z-10 rounded-full bg-black/60 px-3 py-1 text-sm text-white">
            {activeIndex + 1} / {images.length}
          </div>

          {/* Previous button */}
          {images.length > 1 && (
            <Button
              variant="ghost"
              size="icon"
              className="absolute left-2 top-1/2 z-10 size-12 -translate-y-1/2 cursor-pointer text-white hover:bg-white/20 sm:left-4"
              onClick={goPrev}
              aria-label={labels.previousImage}
            >
              <ChevronLeft className="size-8" />
            </Button>
          )}

          {/* Active image with cross-fade transition + swipe gesture */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeIndex}
              initial={{ opacity: prefersReducedMotion ? 1 : 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: prefersReducedMotion ? 1 : 0 }}
              transition={{ duration: 0.15 }}
              className="relative h-full w-full"
              onTouchStart={(e) => {
                touchStartX.current = e.touches[0].clientX
                touchStartY.current = e.touches[0].clientY
              }}
              onTouchEnd={(e) => {
                if (touchStartX.current === null || touchStartY.current === null) return
                const deltaX = e.changedTouches[0].clientX - touchStartX.current
                const deltaY = e.changedTouches[0].clientY - touchStartY.current
                // Vertical gesture guard: ignore swipe if vertical movement exceeds horizontal
                if (Math.abs(deltaY) > Math.abs(deltaX)) {
                  touchStartX.current = null
                  touchStartY.current = null
                  return
                }
                if (Math.abs(deltaX) > 50) {
                  if (deltaX < 0) goNext()
                  else goPrev()
                }
                touchStartX.current = null
                touchStartY.current = null
              }}
            >
              <Image
                src={images[activeIndex].url}
                alt={images[activeIndex].alt}
                fill
                className="object-contain"
                sizes="90vw"
                {...(images[activeIndex].lqip
                  ? { placeholder: "blur" as const, blurDataURL: images[activeIndex].lqip }
                  : {})}
              />
            </motion.div>
          </AnimatePresence>

          {/* Next button */}
          {images.length > 1 && (
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-2 top-1/2 z-10 size-12 -translate-y-1/2 cursor-pointer text-white hover:bg-white/20 sm:right-4"
              onClick={goNext}
              aria-label={labels.nextImage}
            >
              <ChevronRight className="size-8" />
            </Button>
          )}

          {/* Thumbnail strip */}
          <div className="absolute bottom-4 left-1/2 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 gap-2 overflow-x-auto rounded-lg bg-black/60 p-2">
            {images.map((img, i) => (
              <button
                type="button"
                key={img.url}
                className={cn(
                  "relative size-16 flex-shrink-0 overflow-hidden rounded transition-opacity",
                  i === activeIndex
                    ? "ring-2 ring-white opacity-100"
                    : "opacity-60 hover:opacity-80",
                )}
                onClick={() => setActiveIndex(i)}
                aria-label={labels.goToImage.replace("{number}", String(i + 1))}
              >
                <Image src={img.url} alt={img.alt} fill className="object-cover" sizes="64px" />
              </button>
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
