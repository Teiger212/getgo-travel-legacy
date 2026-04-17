import { setRequestLocale } from "next-intl/server"
import { HeroLabClient } from "./hero-lab-client"

interface Props {
  params: Promise<{ locale: string }>
}

export default async function HeroLabPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)

  return <HeroLabClient />
}
