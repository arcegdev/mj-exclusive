import supabase from '../config/supabase';
// ==========================================
// 1. MÉTODOS DE AUTENTICACIÓN (SUPABASE AUTH)
// ==========================================

/**
 * Inicia sesión de administrador mediante correo y contraseña.
 * @param {string} email - Correo del administrador configurado en Supabase Auth.
 * @param {string} password - Contraseña del administrador.
 * @param {string} anonKey - Anon Key pública de tu proyecto (la que empieza con 'eyJ...').
 * @returns {Promise<{data: object|null, error: Error|null}>} Devuelve los datos de sesión (incluyendo el access_token) o el error.
 */
export const signInAdmin = async (email, password) => {
//   try {
//     const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
//       method: 'POST',
//       headers: {
//         'apikey': anonKey,
//         'Content-Type': 'application/json'
//       },
//       body: JSON.stringify({ email, password })
//     });
    
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      return new Error(error.message || 'Credenciales incorrectas') 
    }
    
    // const data = await res.json();
    return { data, error: null };
};

/**
 * Cierra la sesión activa del administrador.
 * @param {string} sessionToken - El token JWT de la sesión activa (access_token).
 * @param {string} anonKey - Tu Anon Key pública de Supabase.
 * @returns {Promise<{error: Error|null}>}
 */
export const signOutAdmin = async (sessionToken, anonKey) => {
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/logout`, {
      method: 'POST',
      headers: {
        'apikey': anonKey,
        'Authorization': `Bearer ${sessionToken}`
      }
    });

    if (!res.ok) {
      const errorMsg = await res.text();
      return { error: new Error(errorMsg) };
    }
    return { error: null };
  } catch (e) {
    return { error: e };
  }
};

