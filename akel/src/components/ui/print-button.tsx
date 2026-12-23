"use client";

export function PrintButton({ children = "Печать или PDF", className = "btn" }: { children?: string; className?: string }) {
  return <button type="button" className={className} onClick={() => window.print()}>{children}</button>;
}
