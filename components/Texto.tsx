import type { ReactNode } from "react";
const neg = (s: string): ReactNode[] => s.split("**").map((t, i) => (i % 2 ? <strong key={i}>{t}</strong> : t));
export function Texto({ t }: { t: string }) {
  return <>{t.trim().split(/\n\n+/).map((b, i) => {
    const l = b.split("\n");
    if (b.startsWith("## ")) return <h2 key={i}>{b.slice(3)}</h2>;
    if (l.every((x) => x.startsWith("- "))) return <ul key={i}>{l.map((x) => <li key={x}>{neg(x.slice(2))}</li>)}</ul>;
    if (l.every((x) => /^\d+\. /.test(x))) return <ol key={i}>{l.map((x) => <li key={x}>{neg(x.replace(/^\d+\. /, ""))}</li>)}</ol>;
    return <p key={i}>{neg(b)}</p>;
  })}</>;
}
