import * as authService from '../services/auth.service.js';

export async function login(req, res) {
  try {
    const { email, password } = req.validated;

    const result = await authService.login(email, password);

    if (result.error === 'INVALID_CREDENTIALS') {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    if (result.error === 'NO_SECRET') {
      return res.status(500).json({ error: 'AUTH_SECRET no configurado' });
    }

    return res.json(result);
  } catch (error) {
    console.error('Error en login:', error);
    return res.status(500).json({ error: 'Error en el servidor' });
  }
}
