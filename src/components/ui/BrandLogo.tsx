import Image from "next/image";

interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CLASSES = {
  sm: "h-10 w-auto sm:h-11",
  md: "h-12 w-auto sm:h-14",
  lg: "h-16 w-auto sm:h-20",
} as const;

export function BrandLogo({ size = "md", className }: BrandLogoProps) {
  return (
    <Image
      src="/images/safar-go-logo.png"
      alt="SAFAR GO — Your verified local travel companion"
      width={938}
      height={336}
      priority
      className={["object-contain", SIZE_CLASSES[size], className].filter(Boolean).join(" ")}
    />
  );
}
