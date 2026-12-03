"use client";

import { useEffect, useRef, useState } from "react";
import { Monitor, Moon, Palette, Sun } from "lucide-react";
import { useDougTheme } from "./theme-provider";

const PALETTES = [
  { id: "burgundy", label: "Burgundy", colors: ["#7b1838", "#f6dfe7"] },
  { id: "pink", label: "Glossy pink", colors: ["#c64f7d", "#f7b8ce"] },
  { id: "black", label: "Black", colors: ["#181719", "#d47a99"] },
];
const MODES = [
  { id: "system", label: "Default", Icon: Monitor },
  { id: "light", label: "Light", Icon: Sun },
  { id: "dark", label: "Dark", Icon: Moon },
];

/** Opens the palette and appearance controls while keeping focus on native buttons. */
export default function ThemeToggle() {
  const { palette, mode, setPalette, setMode } = useDougTheme();
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    function handlePointer(event) { if (!rootRef.current?.contains(event.target)) setOpen(false); }
    function handleKey(event) { if (event.key === "Escape") setOpen(false); }
    window.addEventListener("pointerdown", handlePointer);
    window.addEventListener("keydown", handleKey);
    return () => {
      window.removeEventListener("pointerdown", handlePointer);
      window.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  return <div className="relative" ref={rootRef}>
    <button type="button" aria-label="Choose theme" aria-expanded={open} aria-haspopup="dialog" onClick={() => setOpen((value) => !value)} className="surface focus-ring grid h-10 w-10 place-items-center rounded-xl" title="Choose theme">
      <Palette size={17}/>
    </button>
    {open && <section role="dialog" aria-label="Theme settings" className="surface theme-popover absolute right-0 top-[calc(100%+10px)] z-30 w-[min(19rem,calc(100vw-2rem))] rounded-2xl p-4 shadow-soft">
      <div className="flex items-start justify-between gap-3"><div><p className="m-0 text-sm font-semibold">Appearance</p><p className="muted mb-0 mt-1 text-[11px]">Choose a color and display mode.</p></div><span className="soft-fill grid h-8 w-8 place-items-center rounded-lg brand-text"><Palette size={15}/></span></div>
      <fieldset className="mt-4 border-0 p-0"><legend className="muted mb-2 text-[10px] font-bold uppercase tracking-[.12em]">Color theme</legend><div className="grid grid-cols-3 gap-2">{PALETTES.map((item) => <button key={item.id} type="button" aria-pressed={palette === item.id} onClick={() => setPalette(item.id)} className={`theme-option focus-ring rounded-xl border p-2 text-left ${palette === item.id ? "theme-option-selected" : ""}`}><span aria-hidden="true" className="mb-2 flex h-7 overflow-hidden rounded-lg"><span className="w-1/2" style={{ backgroundColor: item.colors[0] }}/><span className="w-1/2" style={{ backgroundColor: item.colors[1] }}/></span><span className="block truncate text-[10px] font-semibold">{item.label}</span></button>)}</div></fieldset>
      <fieldset className="mt-4 border-0 p-0"><legend className="muted mb-2 text-[10px] font-bold uppercase tracking-[.12em]">Display</legend><div className="grid grid-cols-3 gap-1 rounded-xl bg-[var(--surface-soft)] p-1">{MODES.map(({ id, label, Icon }) => <button key={id} type="button" aria-pressed={mode === id} title={id === "system" ? "Default: follow your device setting" : `${label} mode`} onClick={() => setMode(id)} className={`focus-ring flex min-h-9 flex-col items-center justify-center gap-1 rounded-lg px-1 text-[9px] font-semibold ${mode === id ? "surface shadow-sm" : "muted"}`}><Icon size={14}/>{label}</button>)}</div></fieldset>
    </section>}
  </div>;
}

