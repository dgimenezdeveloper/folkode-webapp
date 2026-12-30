// El cliente guarda nombre y apellido por separado (#334).
export const nombreCompleto = ({ firstName, lastName }) =>
  [firstName, lastName].filter(Boolean).join(' ');

export const ordenPorNombre = (order = 'asc') => [{ firstName: order }, { lastName: order }];

// Cada palabra buscada tiene que estar en el nombre o en el apellido, en cualquier orden.
export const filtroPorNombre = (busqueda) => ({
  AND: busqueda
    .split(/\s+/)
    .filter(Boolean)
    .map((palabra) => ({
      OR: [
        { firstName: { contains: palabra, mode: 'insensitive' } },
        { lastName: { contains: palabra, mode: 'insensitive' } },
      ],
    })),
});
