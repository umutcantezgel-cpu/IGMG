/**
 * Anfrage mit einem Körper in 1-KB-Stücken ohne Content-Length (insgesamt 200 KB). `gezogen()` nennt die Zahl der Stücke,
 * die der Empfänger wirklich gelesen hat.
 */
export function anfrageInStuecken(adresse: string, methode: 'POST' | 'DELETE' = 'POST', kopf: Record<string, string> = {}) {
  let gezogen = 0;
  const strom = new ReadableStream<Uint8Array>(
    {
      pull(c) {
        if (gezogen === 200) return c.close();
        gezogen++;
        c.enqueue(new TextEncoder().encode('x'.repeat(1024)));
      },
    },
    { highWaterMark: 0 },
  );
  const anfrage = new Request(adresse, {
    method: methode,
    headers: { 'content-type': 'application/json', ...kopf },
    body: strom,
    duplex: 'half',
  } as RequestInit);
  return { anfrage, gezogen: () => gezogen };
}
