import * as clientService from '../services/client.service.js';

export async function list(req, res) {
  try {
    const search = req.query.search ? String(req.query.search) : undefined;
    const clients = await clientService.list(search);
    return res.json(clients);
  } catch (error) {
    console.error('Error al obtener clientes:', error);
    return res.status(500).json({ error: 'Error al obtener clientes' });
  }
}

export async function getById(req, res) {
  try {
    const client = await clientService.getById(req.params.id);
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
    const { name, email, phone, company, website, avatar, notes } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'El nombre es obligatorio' });
    }

    const client = await clientService.create({
      name,
      email: email || null,
      phone: phone || null,
      company: company || null,
      website: website || null,
      avatar: avatar || null,
      notes: notes || null,
    });

    return res.status(201).json(client);
  } catch (error) {
    console.error('Error al crear cliente:', error);
    return res.status(500).json({ error: 'Error al crear el cliente' });
  }
}

export async function update(req, res) {
  try {
    const { name, email, phone, company, website, avatar, notes } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'El nombre es obligatorio' });
    }

    const updated = await clientService.update(req.params.id, {
      name,
      email: email || null,
      phone: phone || null,
      company: company || null,
      website: website || null,
      avatar: avatar || null,
      notes: notes || null,
    });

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
    const deleted = await clientService.remove(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Cliente no encontrado' });
    }
    return res.status(204).send();
  } catch (error) {
    console.error('Error al eliminar cliente:', error);
    return res.status(500).json({ error: 'Error al eliminar el cliente' });
  }
}
