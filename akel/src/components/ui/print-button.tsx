"use client";

export function PrintButton({ children = "Печать или PDF" }: { children?: string }) {
  return <button type="button" className="btn" onClick={() => window.print()}>{children}</button>;
}
