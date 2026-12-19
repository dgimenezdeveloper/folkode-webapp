import { prisma } from '../lib/prisma.js';

export function create({ name, email, phone, company, message }) {
  return prisma.contactMessage.create({
    data: { name, email, phone, company, message },
  });
}
