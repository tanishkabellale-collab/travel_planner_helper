import Image from "next/image";

interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CLASSES = {
  sm: "h-9 w-auto",
  md: "h-11 w-auto",
  lg: "h-14 w-auto",
} as const;

export function BrandLogo({ size = "md", className }: BrandLogoProps) {
  return (
    <Image
      src="/images/safar-go-logo.png"
      alt="Safar Go — Your trusted local guide, exactly when you need it."
      width={1024}
      height={682}
      priority
      className={["object-contain", SIZE_CLASSES[size], className].filter(Boolean).join(" ")}
    />
  );
}
