import { Smartphone } from "lucide-react";

export const InstallHint = () => (
  <div className="rounded-2xl bg-[var(--soft)] p-4" data-testid="install-hint">
    <p className="flex items-center gap-2 font-display font-bold"><Smartphone className="w-5 h-5 text-[var(--terra)]" /> Add to Home Screen</p>
    <ul className="mt-2 text-sm text-[var(--muted)] space-y-1">
      <li><b>iPhone:</b> open in Safari → Share → "Add to Home Screen"</li>
      <li><b>Android:</b> open in Chrome → ⋮ menu → "Install app"</li>
    </ul>
  </div>
);
