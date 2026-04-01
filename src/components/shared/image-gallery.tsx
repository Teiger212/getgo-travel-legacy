"use client"

import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react"
import Image from "next/image"
import { VisuallyHidden } from "radix-ui"
import { useCallback, useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { cn } from "@/lib/utils"

interface GalleryImage {
  url: string
  alt: string
  lqip?: string
}

interface ImageGalleryLabels {
  morePhotos: string
  viewAllPhotos: string
  viewFullGallery: string
  closeGallery: string
  previousImage: string
  nextImage: string
  goToImage: string
}

interface ImageGalleryProps {
  images: GalleryImage[]
  labels: ImageGalleryLabels
}

export function ImageGallery({ images, labels }: ImageGalleryProps) {
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const touchStartX = useRef<number | null>(null)
  const touchStartY = useRef<number | null>(null)
  const prefersReducedMotion = useReducedMotion()

  const goTo = useCallback(
    (index: number) => {
      setActiveIndex((index + images.length) % images.length)
    },
    [images.length],
  )

  const goPrev = useCallback(() => goTo(activeIndex - 1), [activeIndex, goTo])
  const goNext = useCallback(() => goTo(activeIndex + 1), [activeIndex, goTo])

  useEffect(() => {
    if (!lightboxOpen) return
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "ArrowLeft") goPrev()
      else if (e.key === "ArrowRight") goNext()
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [lightboxOpen, goPrev, goNext])

  if (images.length === 0) return null

  const mainImage = images[0]
  const thumbImages = images.slice(1, 5)
  const remainingCount = images.length - 5

  return (
    <>
      {/* Gallery Grid */}
      <div className="grid grid-cols-1 gap-2 md:grid-cols-4 md:grid-rows-2">
        {/* Main image */}
        <button
          type="button"
          className="relative aspect-[4/3] cursor-pointer overflow-hidden rounded-xl md:col-span-2 md:row-span-2 md:rounded-l-xl md:rounded-r-none"
          onClick={() => {
            setActiveIndex(0)
            setLightboxOpen(true)
          }}
          aria-label={labels.viewFullGallery}
        >
          <Image
            src={mainImage.url}
            alt={mainImage.alt}
            fill
            className="object-cover transition-transform duration-300 hover:scale-105"
            sizes="(max-width: 768px) 100vw, 50vw"
            priority
            {...(mainImage.lqip ? { placeholder: "blur", blurDataURL: mainImage.lqip } : {})}
          />
          <div className="absolute inset-0 bg-black/0 transition-colors hover:bg-black/10" />
        </button>

        {/* Thumbnail images */}
        {thumbImages.map((img, i) => (
          <button
            type="button"
            key={img.url}
            className={cn(
              "relative hidden aspect-[4/3] cursor-pointer overflow-hidden md:block",
              i === 1 && "rounded-tr-xl",
              i === 3 && "rounded-br-xl",
            )}
            onClick={() => {
              setActiveIndex(i + 1)
              setLightboxOpen(true)
            }}
            aria-label={labels.goToImage.replace("{number}", String(i + 2))}
          >
            <Image
              src={img.url}
              alt={img.alt}
              fill
              className="object-cover transition-transform duration-300 hover:scale-105"
              sizes="25vw"
              {...(img.lqip ? { placeholder: "blur", blurDataURL: img.lqip } : {})}
            />
            <div className="absolute inset-0 bg-black/0 transition-colors hover:bg-black/10" />
            {/* Show remaining count on last visible thumb */}
            {i === 3 && remainingCount > 0 && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                <span className="text-lg font-semibold text-white">
                  {labels.morePhotos.replace("{count}", String(remainingCount))}
                </span>
              </div>
            )}
          </button>
        ))}

        {/* Mobile: Show all button */}
        <button
          type="button"
          className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-border bg-muted py-3 text-sm font-medium text-muted-foreground md:hidden"
          onClick={() => {
            setActiveIndex(0)
            setLightboxOpen(true)
          }}
        >
          <Expand className="size-4" />
          {labels.viewAllPhotos.replace("{count}", String(images.length))}
        </button>
      </div>

      {/* Lightbox Dialog */}
      <Dialog open={lightboxOpen} onOpenChange={setLightboxOpen}>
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
              onClick={() => setLightboxOpen(false)}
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
    </>
  )
}
