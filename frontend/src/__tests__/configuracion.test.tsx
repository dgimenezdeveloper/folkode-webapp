import React, { act } from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import ConfiguracionPage from '@/app/admin/configuracion/page';
import { userService } from '@/services/user.service';
import { Role } from '@/lib/db/types';

let rolActual = 'ADMIN';
let idActual = 'u-admin';

jest.mock('next-auth/react', () => ({
  useSession: () => ({
    data: {
      user: { id: idActual, role: rolActual, name: 'Admin Usuario' },
      accessToken: 'token-test',
    },
    status: 'authenticated',
  }),
}));

jest.mock('@/services/user.service', () => ({
  userService: {
    getUsers: jest.fn(),
    cambiarPassword: jest.fn(),
    createUser: jest.fn(),
    updateUser: jest.fn(),
  },
}));

describe('Pantalla /admin/configuracion (#243)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    rolActual = 'ADMIN';
    idActual = 'u-admin';
    (userService.getUsers as jest.Mock).mockResolvedValue([
      {
        id: 'u-admin',
        firstName: 'Darío',
        lastName: 'Giménez',
        email: 'admin@folkode.com.ar',
        role: Role.ADMIN,
        active: true,
      },
      {
        id: 'u-editor',
        firstName: 'Facundo',
        lastName: 'Dallera',
        email: 'facu@folkode.com.ar',
        role: Role.EDITOR,
        active: true,
      },
    ]);
  });

  it('renderiza encabezado y formulario de cambio de contraseña para cualquier usuario', async () => {
    await act(async () => {
      render(<ConfiguracionPage />);
    });

    expect(
      screen.getByRole('heading', { level: 1, name: 'Configuración' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: 'Cambiar mi contraseña' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/contraseña actual/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^nueva contraseña/i)).toBeInTheDocument();
    expect(
      screen.getByLabelText(/confirmar nueva contraseña/i),
    ).toBeInTheDocument();
  });

  it('permite cambiar la contraseña propia con éxito', async () => {
    (userService.cambiarPassword as jest.Mock).mockResolvedValue({
      message: 'OK',
    });

    await act(async () => {
      render(<ConfiguracionPage />);
    });

    fireEvent.change(screen.getByLabelText(/contraseña actual/i), {
      target: { value: 'claveActual12' },
    });
    fireEvent.change(screen.getByLabelText(/^nueva contraseña/i), {
      target: { value: 'nuevaClave2026' },
    });
    fireEvent.change(screen.getByLabelText(/confirmar nueva contraseña/i), {
      target: { value: 'nuevaClave2026' },
    });

    fireEvent.click(
      screen.getByRole('button', { name: /actualizar mi contraseña/i }),
    );

    await waitFor(() => {
      expect(userService.cambiarPassword).toHaveBeenCalledWith(
        { currentPassword: 'claveActual12', newPassword: 'nuevaClave2026' },
        'token-test',
      );
    });
  });

  it('valida coincidencia de contraseñas y largo mínimo antes de enviar', async () => {
    await act(async () => {
      render(<ConfiguracionPage />);
    });

    fireEvent.change(screen.getByLabelText(/contraseña actual/i), {
      target: { value: 'claveActual12' },
    });
    fireEvent.change(screen.getByLabelText(/^nueva contraseña/i), {
      target: { value: 'corta' },
    });
    fireEvent.change(screen.getByLabelText(/confirmar nueva contraseña/i), {
      target: { value: 'otra' },
    });

    fireEvent.click(
      screen.getByRole('button', { name: /actualizar mi contraseña/i }),
    );

    expect(
      await screen.findByText(
        /la nueva contraseña debe tener al menos 8 caracteres/i,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/las contraseñas no coinciden/i),
    ).toBeInTheDocument();
    expect(userService.cambiarPassword).not.toHaveBeenCalled();
  });

  it('EDITOR solo ve el cambio de contraseña y NO ve la gestión de usuarios', async () => {
    rolActual = 'EDITOR';
    idActual = 'u-editor';

    await act(async () => {
      render(<ConfiguracionPage />);
    });

    expect(
      screen.queryByRole('heading', { level: 2, name: 'Gestión de usuarios' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /crear usuario/i }),
    ).not.toBeInTheDocument();
    expect(userService.getUsers).not.toHaveBeenCalled();
  });

  it('ADMIN ve la lista de usuarios con nombre y apellido separados y botones de rol/estado', async () => {
    await act(async () => {
      render(<ConfiguracionPage />);
    });

    expect(
      screen.getByRole('heading', { level: 2, name: 'Gestión de usuarios' }),
    ).toBeInTheDocument();
    expect(await screen.findByText('Darío Giménez')).toBeInTheDocument();
    expect(screen.getByText('Facundo Dallera')).toBeInTheDocument();
    expect(screen.getByText('admin@folkode.com.ar')).toBeInTheDocument();

    // El botón de desactivar a Darío (cuenta propia) debe estar deshabilitado
    const botonDesactivarPropio = screen.getByRole('button', {
      name: /desactivar a darío giménez/i,
    });
    expect(botonDesactivarPropio).toBeDisabled();

    // El botón de desactivar a Facundo debe estar habilitado
    const botonDesactivarOtro = screen.getByRole('button', {
      name: /desactivar a facundo dallera/i,
    });
    expect(botonDesactivarOtro).toBeEnabled();
  });
});
