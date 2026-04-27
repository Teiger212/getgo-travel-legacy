import { type PortableTextComponents, PortableText as PortableTextReact } from "@portabletext/react"
import type { TypedObject } from "@portabletext/types"
import Image from "next/image"
import { urlFor } from "@/sanity/lib/image"

function extractYouTubeId(url: string): string | null {
  const match = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/)
  return match?.[1] ?? null
}

function buildComponents(idByKey?: Record<string, string>): PortableTextComponents {
  return {
    block: {
      h2: ({ children, value }) => (
        <h2
          id={value?._key ? idByKey?.[value._key] : undefined}
          className="font-serif text-2xl font-bold text-foreground mt-10 mb-4 leading-snug tracking-tight scroll-mt-24"
        >
          {children}
        </h2>
      ),
      h3: ({ children, value }) => (
        <h3
          id={value?._key ? idByKey?.[value._key] : undefined}
          className="font-serif text-xl font-bold text-foreground mt-8 mb-3 leading-snug scroll-mt-24"
        >
          {children}
        </h3>
      ),
      normal: ({ children }) => (
        <p className="text-base sm:text-lg leading-[1.8] text-foreground mb-6">{children}</p>
      ),
      blockquote: ({ children }) => (
        <blockquote className="border-l-2 border-emerald-bay pl-6 py-1 italic text-lg text-muted-foreground my-8 leading-relaxed">
          {children}
        </blockquote>
      ),
    },
    list: {
      bullet: ({ children }) => (
        <ul className="list-disc space-y-2 pl-6 mb-4 text-foreground">{children}</ul>
      ),
      number: ({ children }) => (
        <ol className="list-decimal space-y-2 pl-6 mb-4 text-foreground">{children}</ol>
      ),
    },
    listItem: {
      bullet: ({ children }) => <li className="leading-[1.8]">{children}</li>,
      number: ({ children }) => <li className="leading-[1.8]">{children}</li>,
    },
    marks: {
      strong: ({ children }) => (
        <strong className="font-semibold text-foreground">{children}</strong>
      ),
      em: ({ children }) => <em>{children}</em>,
      link: ({ children, value }) => (
        <a
          href={value?.href}
          className="text-emerald-bay underline hover:text-emerald-bay/80 transition-colors"
          target={value?.href?.startsWith("http") ? "_blank" : undefined}
          rel={value?.href?.startsWith("http") ? "noopener noreferrer" : undefined}
        >
          {children}
        </a>
      ),
    },
    types: {
      image: ({ value }) => {
        if (!value?.asset) return null
        return (
          <figure className="my-8 -mx-4 sm:-mx-6 lg:-mx-8">
            <Image
              src={urlFor(value).width(800).auto("format").quality(80).url()}
              alt={value.alt || ""}
              width={800}
              height={450}
              className="rounded-lg w-full"
              sizes="(max-width: 768px) 100vw, 800px"
            />
            {value.caption && (
              <figcaption className="text-sm text-muted-foreground mt-2 text-center">
                {value.caption}
              </figcaption>
            )}
          </figure>
        )
      },
      youtube: ({ value }) => {
        if (!value?.url) return null
        const videoId = extractYouTubeId(value.url)
        if (!videoId) return null
        return (
          <div className="my-8 aspect-video overflow-hidden rounded-lg">
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${videoId}`}
              title={value.title || "Video"}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="h-full w-full"
              loading="lazy"
            />
          </div>
        )
      },
      imageGallery: ({ value }) => {
        if (!value?.images?.length) return null
        return (
          <div className="my-8 grid grid-cols-2 gap-2 md:grid-cols-3">
            {value.images.map(
              (img: { asset?: { _ref: string }; alt?: string; caption?: string }, i: number) => {
                if (!img.asset) return null
                return (
                  <figure key={i}>
                    <Image
                      src={urlFor(img).width(400).auto("format").quality(80).url()}
                      alt={img.alt || ""}
                      width={400}
                      height={300}
                      className="rounded-lg w-full aspect-[4/3] object-cover"
                      sizes="(max-width: 768px) 50vw, 33vw"
                    />
                    {img.caption && (
                      <figcaption className="text-xs text-muted-foreground mt-1">
                        {img.caption}
                      </figcaption>
                    )}
                  </figure>
                )
              },
            )}
          </div>
        )
      },
    },
  }
}

export function PortableText({
  value,
  idByKey,
}: {
  value: TypedObject | TypedObject[]
  idByKey?: Record<string, string>
}) {
  return <PortableTextReact value={value} components={buildComponents(idByKey)} />
}
