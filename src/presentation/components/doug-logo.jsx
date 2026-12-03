/** Geometric Doberman mark and angular DOUG. wordmark inspired by the supplied references. */
export function DougMark({ className = "" }) {
  return <svg aria-hidden="true" viewBox="0 0 64 64" className={className} fill="none">
    <path d="M7 5 27 18l2 11-12 12L14 23 7 5Zm50 0L37 18l-2 11 12 12 3-18 7-18Z" fill="currentColor"/>
    <path d="m17 30 12-9 3 5 3-5 12 9-2 15-6 10-7 6-7-6-6-10-2-15Z" fill="currentColor"/>
    <path d="m12 16 10 7-3 13-6-7-1-13Zm40 0-10 7 3 13 6-7 1-13Z" fill="var(--pink)" opacity=".9"/>
    <path d="m23 36 7-3 2 3 2-3 7 3-4 4h-3l-2-2-2 2h-3l-4-4Z" fill="var(--brand)"/>
    <path d="m27 47 5-2 5 2-5 4-5-4Z" fill="var(--brand)"/>
    <path d="m25 55 7 6 7-6" stroke="var(--pink)" strokeWidth="1.7" strokeLinecap="square"/>
  </svg>;
}

export function DougWordmark({ className = "" }) {
  return <svg role="img" aria-label="DOUG." viewBox="0 0 304 70" className={className}>
    <path fill="currentColor" fillRule="evenodd" d="M3 4h34l20 16v30L38 66H3V4Zm15 15v32h13l11-9V28L31 19H18Zm55-15h41l14 14v34l-14 14H73L59 52V18L73 4Zm7 15v32h27l6-6V25l-6-6H80Zm62-15h16v39l10 8h14l10-8V4h16v46l-18 16h-30l-18-16V4Zm88 0h42l14 14v17h-16v-9l-7-7h-20l-9 9v15l9 8h17v-8h-9V31h35v20l-15 15h-43l-15-14V19l17-15Z" clipRule="evenodd"/>
    <path fill="currentColor" d="M285 51h16v15h-16z"/>
    <path fill="var(--brand)" d="m40 28 13 10-13 10V28Zm75 0 13 10-13 10V28Zm69 4 12 7-12 8V32Zm79 6 14 7-14 8V38Z" opacity=".42"/>
  </svg>;
}

export default function DougLogo({ className = "" }) {
  return <span className={`inline-flex items-center gap-2.5 ${className}`} aria-label="Doug">
    <span className="brand-fill grid h-10 w-10 shrink-0 place-items-center rounded-[15px] text-white"><DougMark className="h-8 w-8"/></span>
    <DougWordmark className="brand-wordmark h-6 w-[104px]"/>
  </span>;
}

