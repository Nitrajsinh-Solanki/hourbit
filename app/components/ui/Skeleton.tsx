import type { HTMLAttributes } from "react";

export function Skeleton({ className = "", ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div aria-hidden="true" className={"animate-pulse rounded-[10px] bg-soft " + className} {...props} />;
}
export default Skeleton;
