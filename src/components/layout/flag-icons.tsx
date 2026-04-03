import type { SVGProps } from "react"

type FlagProps = SVGProps<SVGSVGElement>

function GB(props: FlagProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 60 30"
      preserveAspectRatio="xMidYMid slice"
      {...props}
    >
      <clipPath id="gb-a">
        <path d="M0 0v30h60V0z" />
      </clipPath>
      <clipPath id="gb-b">
        <path d="M30 15h30v15zv15H0zH0V0zV0h30z" />
      </clipPath>
      <g clipPath="url(#gb-a)">
        <path d="M0 0v30h60V0z" fill="#012169" />
        <path d="m0 0 60 30m0-30L0 30" stroke="#fff" strokeWidth="6" />
        <path d="m0 0 60 30m0-30L0 30" clipPath="url(#gb-b)" stroke="#C8102E" strokeWidth="4" />
        <path d="M30 0v30M0 15h60" stroke="#fff" strokeWidth="10" />
        <path d="M30 0v30M0 15h60" stroke="#C8102E" strokeWidth="6" />
      </g>
    </svg>
  )
}

function VN(props: FlagProps) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 20" {...props}>
      <path fill="#da251d" d="M0 0h30v20H0z" />
      <path fill="#ffeb00" d="m15 4-3.53 10.85 9.24-6.7H9.29l9.24 6.7z" />
    </svg>
  )
}

function CN(props: FlagProps) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 600" {...props}>
      <path fill="#EE1C25" d="M0 0h900v600H0" />
      <g transform="matrix(3 0 0 3 150 150)">
        <path id="cn-star" fill="#FF0" d="m0-30 17.634 54.27-46.166-33.54h57.064l-46.166 33.54Z" />
      </g>
      <use href="#cn-star" transform="rotate(23.036 2.784 766.082)" />
      <use href="#cn-star" transform="rotate(45.87 38.201 485.396)" />
      <use href="#cn-star" transform="rotate(69.945 29.892 362.328)" />
      <use href="#cn-star" transform="rotate(20.66 -590.66 957.955)" />
    </svg>
  )
}

function KR(props: FlagProps) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="-72 -48 144 96" {...props}>
      <path fill="#fff" d="M-72-48v96H72v-96z" />
      <g stroke="#000" strokeWidth="4">
        <path d="M-34.946-37.72-48.26-17.75m4.992 3.328 13.313-19.97m4.992 3.329-13.312 19.969m63.236 42.157 6.101-9.152m1.11-1.664 6.101-9.153m4.993 3.328-6.102 9.153m-1.11 1.664-6.101 9.152m4.992 3.329 6.102-9.153m1.11-1.664 6.1-9.153M-48.259 17.75l13.313 19.97m4.992-3.329-6.102-9.152m-1.109-1.664-6.102-9.153m4.993-3.328 13.312 19.97m63.236-42.158-6.101-9.153m-1.11-1.664-6.101-9.152m4.992-3.328 13.313 19.969m4.992-3.328-6.102-9.153m-1.11-1.664-6.1-9.153" />
      </g>
      <path fill="#cd2e3a" d="M9.985 6.656A18 18 0 1 1-19.97-13.313a24 24 0 1 1 39.938 26.626" />
      <path
        fill="#0047a0"
        d="M0 0a12 12 0 1 1 19.97 13.313 24 24 0 1 1-39.94-26.626A12 12 0 1 0 0 0"
      />
    </svg>
  )
}

function JP(props: FlagProps) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 600" {...props}>
      <path fill="#fff" d="M0 0h900v600H0z" />
      <circle fill="#bc002d" cx="450" cy="300" r="180" />
    </svg>
  )
}

export const flagIcons: Record<string, (props: FlagProps) => React.JSX.Element> = {
  en: GB,
  vi: VN,
  zh: CN,
  ko: KR,
  ja: JP,
}
