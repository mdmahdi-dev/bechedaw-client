import Link from "next/link";
import { BagIcon } from "./icons";

type LogoProps = {
  readonly className?: string;
};

export function Logo({ className }: LogoProps) {
  return (
    <Link href="/" className={`inline-flex items-center gap-2.5 ${className ?? ""}`}>
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 shadow-sm shadow-emerald-600/30">
        <BagIcon className="h-5 w-5 text-white" />
      </span>
      <span className="text-lg font-semibold tracking-tight">Bechedaw</span>
    </Link>
  );
}
