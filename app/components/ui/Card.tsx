import type { HTMLAttributes } from "react";

export function Card({ className = "", ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={"rounded-[12px] border border-border bg-surface p-4 sm:p-5 " + className} {...props} />;
}
export default Card;
