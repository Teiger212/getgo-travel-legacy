import {
  Body,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Img,
  Link,
  Preview,
  Section,
  Text,
} from "@react-email/components"
import type { ShortlistEmailItem } from "@/lib/shortlist-email"

interface Props {
  locale: string
  heading: string
  preheader: string
  items: ShortlistEmailItem[]
  tipsHeading: string
  decisionTips: string[]
  replyCta: string
  viewDetailsLabel: string
  unsubscribeLabel: string
  unsubscribeUrl: string
  trackUrl: (slug: string) => string
}

const bodyStyle = {
  fontFamily: "Arial, Helvetica, sans-serif",
  backgroundColor: "#f5f0e8",
  margin: 0,
  padding: 0,
}

const containerStyle = {
  maxWidth: 600,
  margin: "0 auto",
  padding: 24,
  backgroundColor: "#ffffff",
}

const headingStyle = {
  fontSize: 24,
  color: "#134E4A",
  margin: "0 0 16px",
}

const itemSectionStyle = {
  borderBottom: "1px solid #e5e5e5",
  padding: "16px 0",
}

const itemNameStyle = {
  fontSize: 18,
  color: "#262626",
  margin: "12px 0 4px",
}

const metaTextStyle = {
  margin: "4px 0",
  color: "#525252",
  fontSize: 14,
}

const linkStyle = {
  color: "#0F766E",
  fontWeight: 600,
  textDecoration: "none",
}

const tipHeadingStyle = {
  fontSize: 18,
  color: "#134E4A",
  margin: "16px 0 8px",
}

const tipTextStyle = {
  margin: "8px 0",
  color: "#262626",
  fontSize: 14,
  lineHeight: "20px",
}

const replyTextStyle = {
  color: "#262626",
  fontSize: 14,
  lineHeight: "20px",
}

const footerTextStyle = {
  color: "#737373",
  fontSize: 12,
  margin: "8px 0",
}

const footerLinkStyle = {
  color: "#737373",
}

const hrStyle = {
  borderColor: "#e5e5e5",
  margin: "24px 0",
}

export function ShortlistComparisonEmail({
  locale,
  heading,
  preheader,
  items,
  tipsHeading,
  decisionTips,
  replyCta,
  viewDetailsLabel,
  unsubscribeLabel,
  unsubscribeUrl,
  trackUrl,
}: Props) {
  return (
    <Html lang={locale}>
      <Head />
      <Preview>{preheader}</Preview>
      <Body style={bodyStyle}>
        <Container style={containerStyle}>
          <Heading as="h1" style={headingStyle}>
            {heading}
          </Heading>

          {items.map((item) => {
            const metaParts = [
              item.durationLabel,
              item.regionLabel,
              typeof item.price === "number" ? `From $${item.price}` : null,
              typeof item.rating === "number" ? `★ ${item.rating}` : null,
            ].filter(Boolean) as string[]

            return (
              <Section key={item.id} style={itemSectionStyle}>
                {item.imageUrl && (
                  <Img
                    src={item.imageUrl}
                    alt=""
                    width={560}
                    style={{ borderRadius: 8, maxWidth: "100%", height: "auto" }}
                  />
                )}
                <Heading as="h2" style={itemNameStyle}>
                  {item.name}
                </Heading>
                {metaParts.length > 0 && <Text style={metaTextStyle}>{metaParts.join(" · ")}</Text>}
                {item.highlights && item.highlights.length > 0 && (
                  <Text style={metaTextStyle}>{item.highlights.slice(0, 3).join(" · ")}</Text>
                )}
                <Link href={trackUrl(item.slug)} style={linkStyle}>
                  {viewDetailsLabel} →
                </Link>
              </Section>
            )
          })}

          <Section style={{ marginTop: 24 }}>
            <Heading as="h3" style={tipHeadingStyle}>
              {tipsHeading}
            </Heading>
            {decisionTips.map((tip, i) => (
              <Text key={`tip-${i}`} style={tipTextStyle}>
                • {tip}
              </Text>
            ))}
          </Section>

          <Hr style={hrStyle} />
          <Text style={replyTextStyle}>{replyCta}</Text>

          <Hr style={hrStyle} />
          <Text style={footerTextStyle}>
            <Link href={unsubscribeUrl} style={footerLinkStyle}>
              {unsubscribeLabel}
            </Link>
          </Text>
        </Container>
      </Body>
    </Html>
  )
}

export default ShortlistComparisonEmail
