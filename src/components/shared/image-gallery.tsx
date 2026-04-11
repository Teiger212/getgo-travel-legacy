"use client"

import { Expand } from "lucide-react"
import dynamic from "next/dynamic"
import Image from "next/image"
import { useState } from "react"
import { cn } from "@/lib/utils"

// The lightbox pulls in framer-motion + Radix Dialog. Load that chunk only
// after first hydration, keeping the grid (which is what LCP sees) lean.
const ImageLightbox = dynamic(
  () => import("./image-lightbox").then((m) => ({ default: m.ImageLightbox })),
  { ssr: false },
)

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
  // Track whether the lightbox has ever been opened so we only mount the
  // dynamic component (and its chunk fetch) when the user actually needs it.
  const [hasOpened, setHasOpened] = useState(false)

  const openAt = (index: number) => {
    setActiveIndex(index)
    setLightboxOpen(true)
    setHasOpened(true)
  }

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
          onClick={() => openAt(0)}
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
            onClick={() => openAt(i + 1)}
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
          onClick={() => openAt(0)}
        >
          <Expand className="size-4" />
          {labels.viewAllPhotos.replace("{count}", String(images.length))}
        </button>
      </div>

      {/* Mount the lightbox only after first open — keeps Radix Dialog's close
          animation intact across subsequent toggles. */}
      {hasOpened && (
        <ImageLightbox
          open={lightboxOpen}
          onOpenChange={setLightboxOpen}
          images={images}
          activeIndex={activeIndex}
          setActiveIndex={setActiveIndex}
          labels={labels}
        />
      )}
    </>
  )
}
