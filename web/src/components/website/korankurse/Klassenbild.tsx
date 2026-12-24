import '@/app/gestaltung/klassenbild.css';
import type { Klasse } from '@/lib/lernen/schueler';
import { stern } from '@/lib/ornament/stern';
import { Gitter } from '@/components/website/ornament/Gitter';
import { Holzfeld } from '@/components/website/ornament/Holzfeld';
import { Rahle } from './Rahle';

/*
 * Bilder der drei Klassen (Welle 20, A1): Türflügel und das Ding im Raum. Eigene Datei ohne Browser-Programm, weil die Startseite sie
 * mitbenutzt (`start/Kachelbilder.tsx`). Bewegung in `gestaltung/klassenbild.css`.
 */

/** Füllung eines Türflügels: Das Muster wächst mit den Klassen – ein Stern, ein Gitter, das ganze Kündekâri-Feld */
function Fuellung({ klasse, id, klein }: { klasse: Klasse; id: string; klein: boolean }) {
  if (klasse === 'kindergarten')
    return (
      <svg viewBox="0 0 100 200" className="bg-salbei">
        {[36, 100, 164].map((y, i) => (
          <g key={y} transform={`translate(50 ${y})`}>
            <path d={stern(8, 30, 22)} className={i === 1 ? 'fill-koralle' : 'fill-gold'} />
            <path d={stern(8, 13, 9.5)} className={i === 1 ? 'fill-gold' : 'fill-koralle'} />
          </g>
        ))}
      </svg>
    );
  if (klasse === 'vorbereitung')
    return (
      <>
        <span className="bg-koralle" />
        <Gitter art="acht" groesse={klein ? 34 : 56} winkel={67.5} strich={klein ? 1.8 : 2.5} className="text-gold" />
      </>
    );
  return <Holzfeld id={id} groesse={klein ? 84 : 150} />;
}

/** Die zwei Flügel einer Klassentür: Rahmen aus dunklem Holz, ein Feld, ein Griff. `klein`: für die Startseite. */
export function Klassenfluegel({ klasse, klein = false }: { klasse: Klasse; klein?: boolean }) {
  return (['links', 'rechts'] as const).map((seite) => (
    <span key={seite} aria-hidden data-seite={seite} className="klassentuer-fluegel">
      <span>
        <Fuellung klasse={klasse} id={`klasse-${klasse}-${seite}`} klein={klein} />
      </span>
    </span>
  ));
}

/** Was in der Klasse auf dem Boden steht: Bauklötze, Lesepult, Bücherstapel */
export function Klassending({ klasse, className }: { klasse: Klasse; className?: string }) {
  if (klasse === 'vorbereitung') return <Rahle nr={2} className={className} />;
  return (
    <svg aria-hidden="true" data-taglicht="" viewBox="0 0 320 320" className={className}>
      <ellipse cx="160" cy="306" rx="150" ry="11" className="fill-tinte/25" />
      {klasse === 'kindergarten' ? (
        <>
          <path d="M28 184H146V304H28Z" className="fill-koralle" />
          <path d="M28 184H146V198H28Z" className="fill-gold" />
          <path d="M160 184H278V304H160Z" className="fill-zypresse" />
          <path d="M160 184H278V198H160Z" className="fill-minze" />
          <path d="M96 60H214V180H96Z" className="fill-gold" />
          <path d="M96 60H214V74H96Z" className="fill-lampe" />
          <path d={stern(8, 40, 29)} transform="translate(155 127)" className="fill-zypresse" />
          <circle cx="87" cy="251" r="28" className="fill-lampe" />
          <path d="M219 222 251 278H187Z" className="fill-gold" />
        </>
      ) : (
        <>
          <path d="M30 252H284V304H30C16 304 16 252 30 252Z" className="fill-zypresse" />
          <path d="M36 262H290V294H36C28 294 28 262 36 262Z" className="fill-(--tag-papier)" />
          <path d="M62 194H300V246H62C48 246 48 194 62 194Z" className="fill-koralle" />
          <path d="M68 204H306V236H68C60 236 60 204 68 204Z" className="fill-(--tag-papier)" />
          <path d="M44 136H270V188H44C30 188 30 136 44 136Z" className="fill-salbei" />
          <path d="M50 146H276V178H50C42 178 42 146 50 146Z" className="fill-(--tag-papier)" />
          <path d="M50 162H276M36 278H290M68 220H306" strokeWidth="3" className="stroke-linie" />
          <path d="M208 136V188M232 194V246" strokeWidth="14" className="stroke-gold" />
          {/* Aufgeschlagenes Heft obenauf, mit Stift */}
          <path d="M62 128C96 108 130 108 160 126C190 108 224 108 258 128V136H62Z" className="fill-gruen-950" />
          <path
            d="M70 122C100 104 132 104 160 120C188 104 220 104 250 122V112C220 92 188 92 160 108C132 92 100 92 70 112Z"
            className="fill-weiss"
          />
          <path d="M208 96 262 34 276 46 222 108 204 114Z" className="fill-gold" />
          <path d="M208 96 222 108 204 114Z" className="fill-tinte" />
        </>
      )}
    </svg>
  );
}
