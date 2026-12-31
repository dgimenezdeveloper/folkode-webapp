'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import {
  Lock,
  UserPlus,
  Users,
  Shield,
  Eye,
  EyeOff,
  Loader2,
  CheckCircle2,
} from 'lucide-react';
import { PageHeader } from '@/components/admin/PageHeader';
import { FormField } from '@/components/admin/FormField';
import { FormErrorAlert, useFormErrors } from '@/components/admin/FormErrors';
import { useToast } from '@/components/admin/Toast';
import { getAccessToken } from '@/lib/auth/getAccessToken';
import { userService } from '@/services/user.service';
import { Role, type UserConNombre } from '@/lib/db/types';

function calcularBytes(texto: string): number {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(texto).length;
  }
  if (typeof Buffer !== 'undefined') {
    return Buffer.byteLength(texto, 'utf8');
  }
  return new Blob([texto]).size;
}

export default function ConfiguracionPage() {
  const { data: session } = useSession();
  const token = getAccessToken(session);
  const currentUserId = session?.user?.id;
  const esAdmin = session?.user?.role === 'ADMIN';
  const { success, error: toastError } = useToast();

  // --- Estado de cambio de contraseña propia ---
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwdLoading, setPwdLoading] = useState(false);
  const pwdErrors = useFormErrors();
  const [pwdValidationErrors, setPwdValidationErrors] = useState<string[]>([]);

  // --- Estado de gestión de usuarios (solo ADMIN) ---
  const [users, setUsers] = useState<UserConNombre[] | null>(null);
  const [crearAbierto, setCrearAbierto] = useState(false);
  const [nuevoLoading, setNuevoLoading] = useState(false);
  const nuevoErrors = useFormErrors();

  const [nuevoForm, setNuevoForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    role: Role.EDITOR,
  });

  useEffect(() => {
    if (!token || !esAdmin) return;
    let cancelado = false;

    userService
      .getUsers(token)
      .then((data) => {
        if (!cancelado) setUsers(data);
      })
      .catch((err) => {
        console.error('Error al cargar usuarios:', err);
        if (!cancelado) setUsers([]);
      });

    return () => {
      cancelado = true;
    };
  }, [token, esAdmin]);

  const recargarUsuarios = useCallback(async () => {
    if (!token || !esAdmin) return;
    try {
      const data = await userService.getUsers(token);
      setUsers(data);
    } catch (err) {
      console.error('Error al recargar usuarios:', err);
    }
  }, [token, esAdmin]);

  const handleCambiarPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    pwdErrors.reset();
    const nuevosErrores: string[] = [];

    if (!currentPassword) {
      nuevosErrores.push('La contraseña actual es requerida.');
    }

    if (newPassword.length < 8) {
      nuevosErrores.push(
        'La nueva contraseña debe tener al menos 8 caracteres.',
      );
    }

    if (calcularBytes(newPassword) > 72) {
      nuevosErrores.push('La contraseña no puede superar los 72 bytes.');
    }

    if (newPassword !== confirmPassword) {
      nuevosErrores.push('Las contraseñas no coinciden.');
    }

    setPwdValidationErrors(nuevosErrores);
    if (nuevosErrores.length > 0) {
      return;
    }

    setPwdLoading(true);
    try {
      await userService.cambiarPassword(
        { currentPassword, newPassword },
        token,
      );
      success('Contraseña actualizada correctamente');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPwdValidationErrors([]);
    } catch (err) {
      pwdErrors.showError(err, 'No se pudo actualizar la contraseña');
    } finally {
      setPwdLoading(false);
    }
  };

  const handleCrearUsuario = async (e: React.FormEvent) => {
    e.preventDefault();
    nuevoErrors.reset();
    setNuevoLoading(true);

    try {
      await userService.createUser(nuevoForm, token);
      success('Usuario creado correctamente');
      setNuevoForm({
        firstName: '',
        lastName: '',
        email: '',
        password: '',
        role: Role.EDITOR,
      });
      setCrearAbierto(false);
      await recargarUsuarios();
    } catch (err) {
      nuevoErrors.showError(err, 'No se pudo crear el usuario');
    } finally {
      setNuevoLoading(false);
    }
  };

  const handleToggleActive = async (user: UserConNombre) => {
    if (!token || user.id === currentUserId) return;
    try {
      await userService.updateUser(user.id, { active: !user.active }, token);
      success(user.active ? 'Usuario desactivado' : 'Usuario activado');
      await recargarUsuarios();
    } catch (err) {
      toastError(
        err instanceof Error ? err.message : 'Error al modificar usuario',
      );
    }
  };

  const handleChangeRole = async (user: UserConNombre, nuevoRol: Role) => {
    if (!token || user.role === nuevoRol) return;
    try {
      await userService.updateUser(user.id, { role: nuevoRol }, token);
      success(`Rol actualizado a ${nuevoRol}`);
      await recargarUsuarios();
    } catch (err) {
      toastError(err instanceof Error ? err.message : 'Error al cambiar rol');
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <PageHeader
        title="Configuración"
        description="Ajustes de cuenta, seguridad y gestión de usuarios"
      />

      {/* SECCIÓN 1: CAMBIO DE CONTRASEÑA (Para todos los roles) */}
      <section className="bg-surface rounded-md border border-border-subtle p-5 sm:p-6 shadow-card">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2.5 rounded-sm bg-brand-moss/10 text-brand-moss border border-brand-moss/20">
            <Lock className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-display font-bold text-text-primary m-0">
              Cambiar mi contraseña
            </h2>
            <p className="text-xs text-text-secondary m-0 mt-0.5">
              Actualizá tu clave de acceso. Se exige mínimo 8 caracteres (máx. 72 bytes).
            </p>
          </div>
        </div>

        <form
          onSubmit={handleCambiarPassword}
          className="space-y-4 max-w-md"
          noValidate
        >
          <FormErrorAlert
            message={pwdErrors.message}
            details={pwdErrors.details}
          />

          {pwdValidationErrors.length > 0 && (
            <div className="space-y-1">
              {pwdValidationErrors.map((msg, idx) => (
                <p
                  key={idx}
                  role="alert"
                  className="text-xs text-status-error font-medium m-0"
                >
                  {msg}
                </p>
              ))}
            </div>
          )}

          <FormField
            id="currentPassword"
            label="Contraseña actual"
            required
            error={pwdErrors.fieldErrors.currentPassword}
          >
            <input
              type="password"
              id="currentPassword"
              name="currentPassword"
              required
              aria-invalid={Boolean(pwdErrors.fieldErrors.currentPassword)}
              aria-describedby={
                pwdErrors.fieldErrors.currentPassword
                  ? 'currentPassword-error'
                  : undefined
              }
              value={currentPassword}
              onChange={(e) => {
                setCurrentPassword(e.target.value);
                pwdErrors.clearFieldError('currentPassword');
              }}
              className="campo"
              placeholder="Tu contraseña actual"
            />
          </FormField>

          <FormField
            id="newPassword"
            label="Nueva contraseña"
            required
            error={pwdErrors.fieldErrors.newPassword}
          >
            <input
              type="password"
              id="newPassword"
              name="newPassword"
              required
              aria-invalid={Boolean(pwdErrors.fieldErrors.newPassword)}
              aria-describedby={
                pwdErrors.fieldErrors.newPassword
                  ? 'newPassword-error'
                  : undefined
              }
              value={newPassword}
              onChange={(e) => {
                setNewPassword(e.target.value);
                pwdErrors.clearFieldError('newPassword');
              }}
              className="campo"
              placeholder="Mínimo 8 caracteres"
            />
          </FormField>

          <FormField
            id="confirmPassword"
            label="Confirmar nueva contraseña"
            required
          >
            <input
              type="password"
              id="confirmPassword"
              name="confirmPassword"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="campo"
              placeholder="Reingresá la nueva clave"
            />
          </FormField>

          <button
            type="submit"
            disabled={pwdLoading}
            className="btn btn-sm btn-primary inline-flex items-center gap-2"
          >
            {pwdLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            )}
            <span>Actualizar mi contraseña</span>
          </button>
        </form>
      </section>

      {/* SECCIÓN 2: GESTIÓN DE USUARIOS (Solo ADMIN) */}
      {esAdmin && (
        <section className="bg-surface rounded-md border border-border-subtle p-5 sm:p-6 shadow-card space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border-subtle pb-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-sm bg-status-info/10 text-status-info border border-status-info/20">
                <Users className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-lg font-display font-bold text-text-primary m-0">
                  Gestión de usuarios
                </h2>
                <p className="text-xs text-text-secondary m-0 mt-0.5">
                  Alta de cuentas de equipo, roles y desactivación
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setCrearAbierto((v) => !v)}
              className="btn btn-sm btn-primary inline-flex items-center gap-2 self-start sm:self-auto"
            >
              <UserPlus className="w-4 h-4" aria-hidden="true" />
              <span>{crearAbierto ? 'Cancelar alta' : 'Nuevo usuario'}</span>
            </button>
          </div>

          {/* Formulario de Alta Plegable */}
          {crearAbierto && (
            <div className="p-4 rounded-md border border-border-default bg-surface-elevated space-y-4">
              <h3 className="text-base font-bold text-text-primary m-0 flex items-center gap-2">
                <Shield
                  className="w-4 h-4 text-brand-moss"
                  aria-hidden="true"
                />
                <span>Crear nueva cuenta</span>
              </h3>

              <form
                onSubmit={handleCrearUsuario}
                className="space-y-4"
                noValidate
              >
                <FormErrorAlert
                  message={nuevoErrors.message}
                  details={nuevoErrors.details}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField
                    id="userFirstName"
                    label="Nombre"
                    required
                    error={nuevoErrors.fieldErrors.firstName}
                  >
                    <input
                      type="text"
                      id="userFirstName"
                      required
                      aria-invalid={Boolean(nuevoErrors.fieldErrors.firstName)}
                      aria-describedby={
                        nuevoErrors.fieldErrors.firstName
                          ? 'userFirstName-error'
                          : undefined
                      }
                      value={nuevoForm.firstName}
                      onChange={(e) => {
                        setNuevoForm({
                          ...nuevoForm,
                          firstName: e.target.value,
                        });
                        nuevoErrors.clearFieldError('firstName');
                      }}
                      className="campo"
                      placeholder="Ej. Martín"
                    />
                  </FormField>

                  <FormField
                    id="userLastName"
                    label="Apellido"
                    required
                    error={nuevoErrors.fieldErrors.lastName}
                  >
                    <input
                      type="text"
                      id="userLastName"
                      required
                      aria-invalid={Boolean(nuevoErrors.fieldErrors.lastName)}
                      aria-describedby={
                        nuevoErrors.fieldErrors.lastName
                          ? 'userLastName-error'
                          : undefined
                      }
                      value={nuevoForm.lastName}
                      onChange={(e) => {
                        setNuevoForm({
                          ...nuevoForm,
                          lastName: e.target.value,
                        });
                        nuevoErrors.clearFieldError('lastName');
                      }}
                      className="campo"
                      placeholder="Ej. Gómez"
                    />
                  </FormField>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField
                    id="userEmail"
                    label="Correo electrónico"
                    required
                    error={nuevoErrors.fieldErrors.email}
                  >
                    <input
                      type="email"
                      id="userEmail"
                      required
                      aria-invalid={Boolean(nuevoErrors.fieldErrors.email)}
                      aria-describedby={
                        nuevoErrors.fieldErrors.email
                          ? 'userEmail-error'
                          : undefined
                      }
                      value={nuevoForm.email}
                      onChange={(e) => {
                        setNuevoForm({
                          ...nuevoForm,
                          email: e.target.value,
                        });
                        nuevoErrors.clearFieldError('email');
                      }}
                      className="campo"
                      placeholder="nombre@folkode.com.ar"
                    />
                  </FormField>

                  <FormField id="userRole" label="Rol" required>
                    <select
                      id="userRole"
                      value={nuevoForm.role}
                      onChange={(e) =>
                        setNuevoForm({
                          ...nuevoForm,
                          role: e.target.value as Role,
                        })
                      }
                      className="campo"
                    >
                      <option value={Role.ADMIN}>ADMIN (Control total)</option>
                      <option value={Role.EDITOR}>
                        EDITOR (Proyectos y contenido)
                      </option>
                      <option value={Role.VIEWER}>VIEWER (Lectura)</option>
                    </select>
                  </FormField>
                </div>

                <FormField
                  id="userPassword"
                  label="Contraseña inicial"
                  required
                  error={nuevoErrors.fieldErrors.password}
                >
                  <input
                    type="password"
                    id="userPassword"
                    required
                    aria-invalid={Boolean(nuevoErrors.fieldErrors.password)}
                    aria-describedby={
                      nuevoErrors.fieldErrors.password
                        ? 'userPassword-error'
                        : undefined
                    }
                    value={nuevoForm.password}
                    onChange={(e) => {
                      setNuevoForm({
                        ...nuevoForm,
                        password: e.target.value,
                      });
                      nuevoErrors.clearFieldError('password');
                    }}
                    className="campo"
                    placeholder="Mínimo 8 caracteres (máx. 72 bytes)"
                  />
                </FormField>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setCrearAbierto(false)}
                    className="btn btn-sm btn-outline"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={nuevoLoading}
                    className="btn btn-sm btn-primary inline-flex items-center gap-2"
                  >
                    {nuevoLoading ? (
                      <Loader2
                        className="w-4 h-4 animate-spin"
                        aria-hidden="true"
                      />
                    ) : (
                      <UserPlus className="w-4 h-4" aria-hidden="true" />
                    )}
                    <span>Crear usuario</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Tabla de Usuarios */}
          {users === null ? (
            <div className="py-8 flex justify-center">
              <Loader2
                className="w-6 h-6 animate-spin text-brand-moss"
                aria-hidden="true"
              />
            </div>
          ) : (
            <div className="w-full overflow-x-auto rounded-md border border-border-subtle bg-surface">
              <table className="w-full border-collapse text-left">
                <caption className="sr-only">
                  Lista de usuarios del sistema
                </caption>
                <thead className="bg-surface-elevated border-b border-border-subtle">
                  <tr>
                    <th
                      scope="col"
                      className="px-4 py-3 text-xs font-semibold uppercase text-text-secondary"
                    >
                      Usuario
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-xs font-semibold uppercase text-text-secondary"
                    >
                      Rol
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-xs font-semibold uppercase text-text-secondary"
                    >
                      Estado
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-xs font-semibold uppercase text-text-secondary text-right"
                    >
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {users.map((u) => {
                    const esCuentaPropia = u.id === currentUserId;
                    const nombreCompleto =
                      `${u.firstName} ${u.lastName}`.trim() || u.email;

                    return (
                      <tr
                        key={u.id}
                        className="hover:bg-surface-hover/50 transition-colors"
                      >
                        <td className="px-4 py-3 text-sm">
                          <p className="font-semibold text-text-primary m-0">
                            {nombreCompleto}
                            {esCuentaPropia && (
                              <span className="ml-2 text-xs text-brand-moss font-normal">
                                (Tu cuenta)
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-text-muted m-0">
                            {u.email}
                          </p>
                        </td>

                        <td className="px-4 py-3 text-sm">
                          {esCuentaPropia ? (
                            <span className="inline-flex px-2 py-0.5 text-xs font-bold rounded-sm bg-brand-moss/10 text-brand-moss border border-brand-moss/30">
                              {u.role}
                            </span>
                          ) : (
                            <select
                              aria-label={`Cambiar rol de ${nombreCompleto}`}
                              value={u.role}
                              onChange={(e) =>
                                handleChangeRole(u, e.target.value as Role)
                              }
                              className="campo text-xs py-1 px-2 w-auto"
                            >
                              <option value={Role.ADMIN}>ADMIN</option>
                              <option value={Role.EDITOR}>EDITOR</option>
                              <option value={Role.VIEWER}>VIEWER</option>
                            </select>
                          )}
                        </td>

                        <td className="px-4 py-3 text-sm">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-medium rounded-full ${
                              u.active
                                ? 'bg-status-success/10 text-status-success'
                                : 'bg-status-error/10 text-status-error'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                u.active
                                  ? 'bg-status-success'
                                  : 'bg-status-error'
                              }`}
                            />
                            {u.active ? 'Activo' : 'Desactivado'}
                          </span>
                        </td>

                        <td className="px-4 py-3 text-sm text-right">
                          <button
                            type="button"
                            onClick={() => handleToggleActive(u)}
                            disabled={esCuentaPropia}
                            aria-label={`${u.active ? 'Desactivar' : 'Activar'} a ${nombreCompleto}`}
                            className={`p-1.5 rounded-sm border transition-colors inline-flex items-center gap-1 text-xs font-medium ${
                              esCuentaPropia
                                ? 'opacity-30 cursor-not-allowed border-transparent text-text-muted'
                                : u.active
                                  ? 'border-status-error/30 text-status-error hover:bg-status-error/10 cursor-pointer'
                                  : 'border-status-success/30 text-status-success hover:bg-status-success/10 cursor-pointer'
                            }`}
                          >
                            {u.active ? (
                              <>
                                <EyeOff
                                  className="w-3.5 h-3.5"
                                  aria-hidden="true"
                                />
                                <span>Desactivar</span>
                              </>
                            ) : (
                              <>
                                <Eye
                                  className="w-3.5 h-3.5"
                                  aria-hidden="true"
                                />
                                <span>Activar</span>
                              </>
                            )}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}