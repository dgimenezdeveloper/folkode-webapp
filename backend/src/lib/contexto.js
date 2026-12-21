import { AsyncLocalStorage } from 'node:async_hooks';

// Datos del request en curso ({ reqId }); el logger los suma solo a cada línea,
// así los controladores no tienen que pasarse el request para loguear.
export const contextoDeRequest = new AsyncLocalStorage();
