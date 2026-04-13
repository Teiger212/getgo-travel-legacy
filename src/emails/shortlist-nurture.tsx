import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Link,
  Preview,
  Section,
  Text,
} from "@react-email/components"

interface Props {
  locale: string
  heading: string
  preheader: string
  body: string
  cta: string
  ctaUrl: string
  unsubscribeLabel: string
  unsubscribeUrl: string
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
  fontSize: 22,
  color: "#134E4A",
  margin: "0 0 12px",
}

const bodyTextStyle = {
  color: "#262626",
  fontSize: 15,
  lineHeight: "22px",
  margin: "0 0 24px",
}

const ctaButtonStyle = {
  backgroundColor: "#0F766E",
  color: "#ffffff",
  padding: "12px 24px",
  borderRadius: 8,
  fontWeight: 600,
  fontSize: 15,
  textDecoration: "none",
  display: "inline-block",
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

export function ShortlistNurtureEmail({
  locale,
  heading,
  preheader,
  body,
  cta,
  ctaUrl,
  unsubscribeLabel,
  unsubscribeUrl,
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
          <Text style={bodyTextStyle}>{body}</Text>

          <Section>
            <Button href={ctaUrl} style={ctaButtonStyle}>
              {cta}
            </Button>
          </Section>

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

export default ShortlistNurtureEmail
