import * as transactionService from '../services/transaction.service.js';

export async function list(req, res) {
  try {
    const clientId = req.validated?.clientId;
    const projectId = req.validated?.projectId;

    const transactions = await transactionService.list({ clientId, projectId });
    return res.json(transactions);
  } catch (error) {
    console.error('Error al obtener transacciones:', error);
    return res.status(500).json({ error: 'Error al obtener transacciones' });
  }
}

export async function getById(req, res) {
  try {
    const id = req.validated.id;
    const transaction = await transactionService.getById(id);
    if (!transaction) {
      return res.status(404).json({ error: 'Transacción no encontrada' });
    }
    return res.json(transaction);
  } catch (error) {
    console.error('Error al obtener transacción:', error);
    return res.status(500).json({ error: 'Error al obtener la transacción' });
  }
}

export async function create(req, res) {
  try {
    const { id: _unusedId, ...data } = req.validated;
    const created = await transactionService.create(data);
    return res.status(201).json(created);
  } catch (error) {
    console.error('Error al crear transacción:', error);
    return res.status(500).json({ error: 'Error al crear la transacción' });
  }
}

export async function update(req, res) {
  try {
    const { id, ...data } = req.validated;
    const updated = await transactionService.update(id, data);
    if (!updated) {
      return res.status(404).json({ error: 'Transacción no encontrada' });
    }
    return res.json(updated);
  } catch (error) {
    console.error('Error al actualizar transacción:', error);
    return res
      .status(500)
      .json({ error: 'Error al actualizar la transacción' });
  }
}

export async function remove(req, res) {
  try {
    const id = req.validated.id;
    const deleted = await transactionService.remove(id);
    if (!deleted) {
      return res.status(404).json({ error: 'Transacción no encontrada' });
    }
    return res.status(204).send();
  } catch (error) {
    console.error('Error al eliminar transacción:', error);
    return res.status(500).json({ error: 'Error al eliminar la transacción' });
  }
}
