import * as clientService from '../services/client.service.js';

export async function list(req, res) {
  try {
    const search = req.validated?.search;
    const clients = await clientService.list(search);
    return res.json(clients);
  } catch (error) {
    console.error('Error al obtener clientes:', error);
    return res.status(500).json({ error: 'Error al obtener clientes' });
  }
}

export async function getById(req, res) {
  try {
    const id = req.validated.id;
    const client = await clientService.getById(id);
    if (!client) {
      return res.status(404).json({ error: 'Cliente no encontrado' });
    }
    return res.json(client);
  } catch (error) {
    console.error('Error al obtener cliente:', error);
    return res.status(500).json({ error: 'Error al obtener el cliente' });
  }
}

export async function create(req, res) {
  try {
    const { id: _unusedId, ...data } = req.validated;
    const client = await clientService.create(data);
    return res.status(201).json(client);
  } catch (error) {
    console.error('Error al crear cliente:', error);
    return res.status(500).json({ error: 'Error al crear el cliente' });
  }
}

export async function update(req, res) {
  try {
    const { id, ...data } = req.validated;
    const updated = await clientService.update(id, data);
    if (!updated) {
      return res.status(404).json({ error: 'Cliente no encontrado' });
    }
    return res.json(updated);
  } catch (error) {
    console.error('Error al actualizar cliente:', error);
    return res.status(500).json({ error: 'Error al actualizar el cliente' });
  }
}

export async function remove(req, res) {
  try {
    const id = req.validated.id;
    const deleted = await clientService.remove(id);
    if (!deleted) {
      return res.status(404).json({ error: 'Cliente no encontrado' });
    }
    return res.status(204).send();
  } catch (error) {
    console.error('Error al eliminar cliente:', error);
    return res.status(500).json({ error: 'Error al eliminar el cliente' });
  }
}
