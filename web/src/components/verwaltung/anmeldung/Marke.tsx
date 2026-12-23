import Image from 'next/image';

/** Logo und Name der Gemeinde mit dem Bereich darunter: Kopf der Seiten vor der Anmeldung (Verwaltung, Vorführung). */
export function Marke({ bereich }: { bereich: string }) {
  return (
    <div className="flex items-center gap-4">
      <Image src="/bilder/logos/logo-igmg-wetzlar.png" alt="" width={40} height={40} className="size-11 rounded-sm bg-weiss p-0.5" />
      <p className="font-display text-24 leading-tight font-bold">
        IGMG Wetzlar <span className="block text-18 font-medium">{bereich}</span>
      </p>
    </div>
  );
}
