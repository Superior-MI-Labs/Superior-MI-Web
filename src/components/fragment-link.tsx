"use client";

import Link from "next/link";
import type { ReactNode } from "react";

interface FragmentLinkProps {
  readonly targetId: string;
  readonly className?: string;
  readonly children: ReactNode;
}

// The framework owns history entries, including same-document navigation.
// Preserve native link fallback and explicitly focus the destination for keyboard users.
export function FragmentLink({ targetId, className, children }: FragmentLinkProps) {
  return (
    <Link href={"#" + targetId} className={className}
      onNavigate={() => document.getElementById(targetId)?.focus()}>
      {children}
    </Link>
  );
}
