import 'server-only';

/**
 * Körper einer Anfrage als Text, höchstens `grenze` Bytes. Bricht beim Lesen ab, statt einen großen Strom ganz zu laden –
 * auch ohne oder mit falscher Content-Length (S-L2 H-1). Route Handler haben in Next.js keine eigene Größengrenze.
 * `null`: Anfrage ohne Körper.
 */
export async function leseBegrenzt(anfrage: Request, grenze: number): Promise<string | 'zuGross' | null> {
  if (!anfrage.body) return null;
  const teile: Uint8Array[] = [];
  let gelesen = 0;
  const leser = anfrage.body.getReader();
  for (;;) {
    const { done, value } = await leser.read();
    if (done) break;
    gelesen += value.length;
    if (gelesen > grenze) {
      await leser.cancel();
      return 'zuGross';
    }
    teile.push(value);
  }
  return Buffer.concat(teile).toString('utf8');
}
