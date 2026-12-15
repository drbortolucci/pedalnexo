import type { ReactNode } from "react";
export const Cabeca = ({ t, children }: { t: string; children?: ReactNode }) => <div className="cabeca"><div className="larg"><h1>{t}</h1>{children && <p>{children}</p>}</div></div>;
