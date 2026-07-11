/**
 * SERVICIOS REST CLIENT PARA SUPABASE - MJ EXCLUSIVE
 * Proyecto: mj-exclusive (ID: potphdmclxyfbkoghvsm)
 * * Este archivo contiene los métodos nativos aislados para interactuar con:
 * 1. Supabase Auth (Inicio y cierre de sesión de administradores)
 * 2. Base de Datos (Consultas e inserciones en la tabla 'perfumes')
 * 3. Storage S3 (Subida de binarios al bucket 'image' en la carpeta 'image')
 */

const SUPABASE_PROJECT_ID = 'potphdmclxyfbkoghvsm';
const SUPABASE_URL = `https://${SUPABASE_PROJECT_ID}.supabase.co`;

/**
 * Obtiene las cabeceras estándar para peticiones seguras.
 * Si se pasa un token de sesión (JWT de Auth), se utiliza como portador de autorización (Bearer),
 * lo que permite interactuar con tablas que tengan políticas de RLS activas.
 */
const getHeaders = (anonKey, sessionToken = null) => {
  return {
    'apikey': anonKey,
    'Authorization': sessionToken ? `Bearer ${sessionToken}` : `Bearer ${anonKey}`,
    'Content-Type': 'application/json'
  };
};

// ==========================================
// 2. MÉTODOS DE BASE DE DATOS (POSTGRESQL REST)
// ==========================================

/**
 * Obtiene la lista completa de perfumes de la base de datos.
 * @param {string} anonKey - Tu Anon Key pública de Supabase.
 * @returns {Promise<{data: Array|null, error: Error|null}>}
 */
export const fetchPerfumes = async (anonKey) => {
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/perfumes?select=*`, {
      method: 'GET',
      headers: getHeaders(anonKey)
    });

    if (!res.ok) {
      const errorMsg = await res.text();
      return { data: null, error: new Error(errorMsg) };
    }

    const data = await res.json();
    return { data, error: null };
  } catch (e) {
    return { data: null, error: e };
  }
};

/**
 * Inserta un nuevo registro de perfume en la base de datos.
 * Requiere que la sesión del administrador esté activa si configuraste políticas RLS de escritura.
 * @param {object} perfumeRecord - Objeto con { name, brand, family, ml, price, img, badge }.
 * @param {string} anonKey - Tu Anon Key pública de Supabase.
 * @param {string} sessionToken - JWT de sesión activa del administrador (opcional si RLS está desactivado).
 * @returns {Promise<{data: object|null, error: Error|null}>}
 */
export const insertPerfume = async (perfumeRecord, anonKey, sessionToken = null) => {
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/perfumes`, {
      method: 'POST',
      headers: {
        ...getHeaders(anonKey, sessionToken),
        'Prefer': 'return=representation' // Obliga a la API a devolver el objeto insertado
      },
      body: JSON.stringify([perfumeRecord])
    });

    if (!res.ok) {
      const errorMsg = await res.text();
      return { data: null, error: new Error(errorMsg) };
    }

    const data = await res.json();
    return { data, error: null };
  } catch (e) {
    return { data: null, error: e };
  }
};


// ==========================================
// 3. MÉTODOS DE ALMACENAMIENTO (STORAGE S3)
// ==========================================

/**
 * Sube una imagen directamente al bucket 'image' y dentro de la carpeta 'image/'.
 * Envia el archivo en formato binario mediante una petición HTTP POST nativa.
 * @param {File} file - El objeto de tipo File obtenido del input de formulario.
 * @param {string} anonKey - Tu Anon Key pública de Supabase.
 * @param {string} sessionToken - JWT de sesión activa del administrador para validar permisos de escritura de Storage.
 * @returns {Promise<{publicUrl: string|null, error: Error|null}>} Retorna la URL pública de la imagen subida lista para guardar en la base de datos.
 */
export const uploadPerfumeImage = async (file, anonKey, sessionToken = null) => {
  try {
    const fileExt = file.name.split('.').pop();
    const fileName = `${Date.now()}_perfume.${fileExt}`;
    const fullPath = `image/${fileName}`; // Ruta en el bucket: "image/123456789_perfume.png"

    const res = await fetch(`${SUPABASE_URL}/storage/v1/object/image/${fullPath}`, {
      method: 'POST',
      headers: {
        'apikey': anonKey,
        'Authorization': sessionToken ? `Bearer ${sessionToken}` : `Bearer ${anonKey}`,
        'Content-Type': file.type || 'application/octet-stream'
      },
      body: file // Se envía el binario del archivo directamente en el body
    });

    if (!res.ok) {
      const errorMsg = await res.text();
      return { publicUrl: null, error: new Error(`Error en Storage: ${errorMsg}`) };
    }

    // Si la subida fue exitosa, generamos su URL pública
    const publicUrl = `${SUPABASE_URL}/storage/v1/object/public/image/${fullPath}`;
    return { publicUrl, error: null };

  } catch (e) {
    return { publicUrl: null, error: e };
  }
};

/**
 * Elimina un registro de perfume de la base de datos de Supabase filtrando por su id único.
 * Requiere que la sesión del administrador esté activa si configuraste políticas RLS de eliminación.
 * @param {string|number} perfumeId - El identificador único (id) del perfume que deseas eliminar.
 * @param {string} anonKey - Tu Anon Key pública de Supabase.
 * @param {string} sessionToken - JWT de sesión activa del administrador (opcional si RLS está desactivado).
 * @returns {Promise<{error: Error|null}>} Retorna un objeto con un posible error si falla la operación.
 */
export const deletePerfume = async (perfumeId) => {
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/perfumes?id=eq.${perfumeId}`, {
      method: 'DELETE',
      headers: getHeaders(anonKey, sessionToken)
    });
    console.log('Respuesta de eliminación:', res);
    if (!res.ok) {
      const errorMsg = await res.text();
      return { error: new Error(`Error al eliminar perfume: ${errorMsg}`) };
    }

    return { error: null };
  } catch (e) {
    return { error: e };
  }
};
