interface WhatsAppIconProps {
  className?: string;
}

/** Public-domain WhatsApp SVG icon (via Wikimedia Commons), served locally. */
export function WhatsAppIcon({ className = 'h-5 w-5' }: WhatsAppIconProps) {
  return (
    <img
      src="/whatsapp.svg"
      alt=""
      aria-hidden="true"
      width={24}
      height={24}
      className={className}
    />
  );
}
