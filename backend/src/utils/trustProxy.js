// Lee TRUST_PROXY: cantidad de saltos de proxy en los que se confía para leer la IP real del cliente (#213).
// Solo acepta enteros no negativos. "true" haría confiar en cualquier X-Forwarded-For y cada visitante
// podría falsear su IP para esquivar el límite de envíos.
export function leerTrustProxy(valor) {
  if (valor === undefined || valor === '') return undefined;
  if (!/^\d+$/.test(valor)) {
    throw new Error(
      `TRUST_PROXY debe ser un entero no negativo (cantidad de saltos de proxy), pero es "${valor}"`
    );
  }
  return Number(valor);
}
