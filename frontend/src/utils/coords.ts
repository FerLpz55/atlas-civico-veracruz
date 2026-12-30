/** Formato grados-minutos-segundos con hemisferio. Redondea segundos; si dan 60, los normaliza a 59 subiendo el minuto. */
export function formatDMS(deg: number, posHem: string, negHem: string): string {
  const hem = deg >= 0 ? posHem : negHem;
  const total = Math.round(Math.abs(deg) * 3600);
  const d = Math.floor(total / 3600);
  const rem = total % 3600;
  const m = Math.floor(rem / 60);
  const s = rem % 60;
  return `${d}°${String(m).padStart(2, '0')}'${String(s).padStart(2, '0')}" ${hem}`;
}
