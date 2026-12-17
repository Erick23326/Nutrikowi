// NUTRIKOWI ERP · alta y administración de usuarios.
// Los trabajadores entran con usuario y contraseña; no necesitan correo. Por dentro, Supabase
// guarda a cada uno con un correo interno que nunca recibe mensajes.
//
// Acciones (POST con JSON):
//   { accion: 'inicial', usuario, nombre, password }  → crea al primer jefe (solo si no hay usuarios)
//   { accion: 'crear', usuario, nombre, rol, password } → solo jefe
//   { accion: 'password', id, password }                → solo jefe
//   { accion: 'activo', id, activo }                    → solo jefe (no puede darse de baja a sí mismo)
//   { accion: 'editar', id, nombre, rol }               → solo jefe
// Sin dependencias externas: habla directo con la API de Auth y la base de datos.

const DOMINIO = 'usuarios.nutrikowi.invalid';
const ROLES = ['jefe', 'almacenista', 'supervisor'];
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const resp = (cuerpo: unknown, status = 200) =>
  new Response(JSON.stringify(cuerpo), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
const error = (mensaje: string, status = 400) => resp({ error: mensaje }, status);

const limpiaUsuario = (u: unknown) => String(u ?? '').trim().toLowerCase();
const usuarioValido = (u: string) => /^[a-z0-9._-]{3,30}$/.test(u);
const nombreValido = (n: unknown) => typeof n === 'string' && n.trim().length >= 2 && n.trim().length <= 80;
const passValida = (p: unknown) => typeof p === 'string' && p.length >= 8 && p.length <= 72;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return error('Método no permitido', 405);

  const url = Deno.env.get('SUPABASE_URL')!;
  const llave = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const api = async (ruta: string, metodo = 'GET', cuerpo?: unknown, extra: Record<string, string> = {}) => {
    const r = await fetch(url + ruta, {
      method: metodo,
      headers: { apikey: llave, Authorization: `Bearer ${llave}`, 'Content-Type': 'application/json', ...extra },
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    });
    const texto = await r.text();
    let data: any = null; try { data = texto ? JSON.parse(texto) : null; } catch { data = texto; }
    return { ok: r.ok, status: r.status, data, headers: r.headers };
  };
  const perfiles = (q: string) => api(`/rest/v1/perfiles?${q}`);
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return error('Solicitud inválida'); }

  const crear = async (usuario: string, nombre: string, rol: string, password: string) => {
    const u = await api('/auth/v1/admin/users', 'POST', {
      email: `${usuario}@${DOMINIO}`, password, email_confirm: true, user_metadata: { usuario, nombre },
    });
    if (!u.ok) return error(u.status === 422 || /registered|exists/i.test(JSON.stringify(u.data)) ? 'Ese usuario ya existe' : 'No se pudo crear el usuario');
    const p = await api('/rest/v1/perfiles', 'POST', { id: u.data.id, usuario, nombre: nombre.trim(), rol }, { Prefer: 'return=minimal' });
    if (!p.ok) { await api(`/auth/v1/admin/users/${u.data.id}`, 'DELETE'); return error(p.status === 409 ? 'Ese usuario ya existe' : 'No se pudo crear el usuario'); }
    return resp({ id: u.data.id, usuario, nombre: nombre.trim(), rol, activo: true });
  };

  // Primer usuario: el jefe, solo mientras no exista ninguno
  if (b.accion === 'inicial') {
    const hay = await perfiles('select=id&limit=1');
    if (!hay.ok || hay.data.length > 0) return error('El ERP ya tiene usuarios. Pide al jefe que te dé de alta.', 403);
    const usuario = limpiaUsuario(b.usuario);
    if (!usuarioValido(usuario)) return error('Usuario: de 3 a 30 letras minúsculas, números, punto o guion, sin espacios');
    if (!nombreValido(b.nombre)) return error('Escribe el nombre completo');
    if (!passValida(b.password)) return error('La contraseña debe tener al menos 8 caracteres');
    return crear(usuario, String(b.nombre), 'jefe', String(b.password));
  }

  // El resto: solo un jefe con sesión
  const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  const quien = token ? await api('/auth/v1/user', 'GET', undefined, { Authorization: `Bearer ${token}` }) : null;
  if (!quien?.ok || !quien.data?.id) return error('Inicia sesión de nuevo', 401);
  const miId: string = quien.data.id;
  const yo = (await perfiles(`select=rol,activo&id=eq.${miId}`)).data?.[0];
  if (!yo || !yo.activo || yo.rol !== 'jefe') return error('Solo el jefe puede administrar usuarios', 403);

  if (b.accion === 'crear') {
    const usuario = limpiaUsuario(b.usuario);
    if (!usuarioValido(usuario)) return error('Usuario: de 3 a 30 letras minúsculas, números, punto o guion, sin espacios');
    if (!nombreValido(b.nombre)) return error('Escribe el nombre completo');
    if (!ROLES.includes(String(b.rol))) return error('Elige el puesto');
    if (!passValida(b.password)) return error('La contraseña debe tener al menos 8 caracteres');
    return crear(usuario, String(b.nombre), String(b.rol), String(b.password));
  }

  const id = String(b.id || '');
  if (!/^[0-9a-f-]{36}$/.test(id)) return error('No existe ese usuario', 404);
  const perfil = (await perfiles(`select=id&id=eq.${id}`)).data?.[0];
  if (!perfil) return error('No existe ese usuario', 404);

  if (b.accion === 'password') {
    if (!passValida(b.password)) return error('La contraseña debe tener al menos 8 caracteres');
    const e = !(await api(`/auth/v1/admin/users/${id}`, 'PUT', { password: String(b.password) })).ok;
    return e ? error('No se pudo cambiar la contraseña') : resp({ ok: true });
  }
  if (b.accion === 'activo') {
    if (id === miId) return error('No puedes darte de baja a ti mismo');
    const activo = b.activo === true;
    if (!(await api(`/rest/v1/perfiles?id=eq.${id}`, 'PATCH', { activo }, { Prefer: 'return=minimal' })).ok) return error('No se pudo actualizar');
    // Dado de baja: no puede volver a entrar
    await api(`/auth/v1/admin/users/${id}`, 'PUT', { ban_duration: activo ? 'none' : '876000h' });
    return resp({ ok: true });
  }
  if (b.accion === 'editar') {
    if (!nombreValido(b.nombre)) return error('Escribe el nombre completo');
    if (!ROLES.includes(String(b.rol))) return error('Elige el puesto');
    if (id === miId && b.rol !== 'jefe') return error('No puedes quitarte el puesto de jefe');
    const e = !(await api(`/rest/v1/perfiles?id=eq.${id}`, 'PATCH', { nombre: String(b.nombre).trim(), rol: String(b.rol) }, { Prefer: 'return=minimal' })).ok;
    return e ? error('No se pudo actualizar') : resp({ ok: true });
  }
  return error('Acción desconocida');
});
