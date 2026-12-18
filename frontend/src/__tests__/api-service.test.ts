/**
 * @jest-environment node
 */
import { fetchApi } from '@/services/api';

const respuesta = (status: number, cuerpo?: unknown, esJson = true) =>
  ({
    ok: status >= 200 && status < 300,
    status,
    json: esJson
      ? async () => cuerpo
      : async () => {
          throw new SyntaxError('Unexpected token < in JSON');
        },
  }) as Response;

describe('fetchApi (#215)', () => {
  beforeEach(() => {
    global.fetch = jest.fn();
  });

  it('lanza el mensaje de `error` del backend [QA-I2]', async () => {
    (global.fetch as jest.Mock).mockResolvedValue(
      respuesta(409, {
        error:
          'No se puede eliminar el cliente porque tiene proyectos asociados',
        code: 'CLIENT_HAS_PROJECTS',
        status: 409,
      }),
    );

    await expect(
      fetchApi('/api/clients/c1', { method: 'DELETE' }),
    ).rejects.toThrow(
      'No se puede eliminar el cliente porque tiene proyectos asociados',
    );
  });

  it('usa `message` como respaldo (proxies de app/api/*)', async () => {
    (global.fetch as jest.Mock).mockResolvedValue(
      respuesta(404, { message: 'Cliente no encontrado' }),
    );

    await expect(fetchApi('/api/clients/x')).rejects.toThrow(
      'Cliente no encontrado',
    );
  });

  it('si la respuesta de error no es JSON, informa el status', async () => {
    (global.fetch as jest.Mock).mockResolvedValue(
      respuesta(502, undefined, false),
    );

    await expect(fetchApi('/api/clients')).rejects.toThrow('Error status: 502');
  });

  it('si el JSON de error no trae mensaje, informa el status', async () => {
    (global.fetch as jest.Mock).mockResolvedValue(respuesta(500, {}));

    await expect(fetchApi('/api/clients')).rejects.toThrow('Error status: 500');
  });

  it('devuelve los datos cuando la respuesta es exitosa', async () => {
    (global.fetch as jest.Mock).mockResolvedValue(
      respuesta(200, [{ id: 'c1' }]),
    );

    await expect(fetchApi('/api/clients')).resolves.toEqual([{ id: 'c1' }]);
  });

  it('devuelve un objeto vacío ante un 204 sin cuerpo', async () => {
    (global.fetch as jest.Mock).mockResolvedValue(respuesta(204));

    await expect(
      fetchApi('/api/clients/c1', { method: 'DELETE' }),
    ).resolves.toEqual({});
  });
});
