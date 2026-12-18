/// <reference types="node" />
import { PrismaClient } from '@prisma/client'
import 'dotenv/config'
import { sembrar } from './sembrar'

const prisma = new PrismaClient()

sembrar(prisma)
  .catch((e) => {
    console.error('❌ Seed failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
