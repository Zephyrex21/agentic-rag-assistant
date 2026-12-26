import { Network } from 'lucide-react';

export function LogoMark({ size = 20 }: { size?: number }) {
  return <span aria-hidden="true" className="inline-grid shrink-0 place-items-center rounded-[29%] bg-accent text-accent-ink" style={{width:size,height:size}}><Network size={size*.67} strokeWidth={1.9}/></span>;
}

