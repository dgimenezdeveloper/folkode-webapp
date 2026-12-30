// Autenticador WebAuthn de mentira: firma con una clave ES256 real, como lo haría un celular.
import { createHash, generateKeyPairSync, randomBytes, sign } from 'node:crypto';

const sha256 = (d) => createHash('sha256').update(d).digest();
const b64 = (d) => Buffer.from(d).toString('base64url');

// CBOR mínimo: enteros, textos, bytes y mapas.
function cabecera(tipo, n) {
  if (n < 24) return Buffer.from([(tipo << 5) | n]);
  if (n < 256) return Buffer.from([(tipo << 5) | 24, n]);
  return Buffer.from([(tipo << 5) | 25, n >> 8, n & 255]);
}
function cbor(v) {
  if (typeof v === 'number') return v >= 0 ? cabecera(0, v) : cabecera(1, -1 - v);
  if (typeof v === 'string') return Buffer.concat([cabecera(3, Buffer.byteLength(v)), Buffer.from(v)]);
  if (Buffer.isBuffer(v)) return Buffer.concat([cabecera(2, v.length), v]);
  const pares = v instanceof Map ? [...v] : Object.entries(v);
  return Buffer.concat([cabecera(5, pares.length), ...pares.flatMap(([k, x]) => [cbor(k), cbor(x)])]);
}

export function crearAutenticador({ origen = 'http://localhost:3000' } = {}) {
  const { publicKey, privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const jwk = publicKey.export({ format: 'jwk' });
  const id = randomBytes(16);
  let contador = 0;

  const datosDeCliente = (type, challenge, desde) =>
    Buffer.from(JSON.stringify({ type, challenge, origin: desde, crossOrigin: false }));

  const datosDelAutenticador = (rpId, flags, extra = Buffer.alloc(0)) => {
    const cuenta = Buffer.alloc(4);
    cuenta.writeUInt32BE(++contador);
    return Buffer.concat([sha256(rpId), Buffer.from([flags]), cuenta, extra]);
  };

  return {
    id: b64(id),
    registrar(opciones, { desde = origen, verificado = true } = {}) {
      const clave = cbor(
        new Map([[1, 2], [3, -7], [-1, 1], [-2, Buffer.from(jwk.x, 'base64url')], [-3, Buffer.from(jwk.y, 'base64url')]]),
      );
      const largo = Buffer.alloc(2);
      largo.writeUInt16BE(id.length);
      // Presente (0x01), verificado (0x04) y con datos de la credencial (0x40).
      const authData = datosDelAutenticador(
        opciones.rp.id,
        0x41 | (verificado ? 0x04 : 0),
        Buffer.concat([Buffer.alloc(16), largo, id, clave]),
      );
      return {
        id: b64(id),
        rawId: b64(id),
        type: 'public-key',
        clientExtensionResults: {},
        response: {
          clientDataJSON: b64(datosDeCliente('webauthn.create', opciones.challenge, desde)),
          attestationObject: b64(cbor({ fmt: 'none', attStmt: {}, authData })),
          transports: ['internal'],
        },
      };
    },
    firmar(opciones, { desde = origen, verificado = true } = {}) {
      const authData = datosDelAutenticador(opciones.rpId, 0x01 | (verificado ? 0x04 : 0));
      const cliente = datosDeCliente('webauthn.get', opciones.challenge, desde);
      return {
        id: b64(id),
        rawId: b64(id),
        type: 'public-key',
        clientExtensionResults: {},
        response: {
          authenticatorData: b64(authData),
          clientDataJSON: b64(cliente),
          signature: b64(sign('sha256', Buffer.concat([authData, sha256(cliente)]), privateKey)),
        },
      };
    },
  };
}
