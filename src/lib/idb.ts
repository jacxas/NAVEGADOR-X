/**
 * Abre una conexión IndexedDB reutilizable.
 *
 * Abrir una conexión nueva para cada lectura/escritura deja conexiones activas
 * durante toda la vida del renderer. En una sesión larga eso aumenta el trabajo
 * del proceso y puede contribuir a una degradación gradual. Se conserva una sola
 * conexión por base de datos y se invalida cuando el navegador pide cerrarla para
 * una actualización de versión.
 */
const connectionPromises = new Map<string, Promise<IDBDatabase>>();

export function openIndexedDB(
  name: string,
  version: number,
  onUpgrade: (database: IDBDatabase) => void,
): Promise<IDBDatabase> {
  const key = `${name}:${version}`;
  const cached = connectionPromises.get(key);
  if (cached) return cached;

  let connectionPromise: Promise<IDBDatabase>;
  connectionPromise = new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB no disponible'));
      return;
    }

    const request = indexedDB.open(name, version);
    request.onupgradeneeded = () => {
      onUpgrade(request.result);
    };
    request.onsuccess = () => {
      const database = request.result;
      const reset = () => {
        if (connectionPromises.get(key) === connectionPromise) {
          connectionPromises.delete(key);
        }
      };

      database.onversionchange = () => {
        database.close();
        reset();
      };
      database.onclose = reset;
      resolve(database);
    };
    request.onerror = () => {
      connectionPromises.delete(key);
      reject(request.error || new Error(`No se pudo abrir IndexedDB: ${name}`));
    };
    request.onblocked = () => {
      // La actualización queda a cargo del navegador; no se reemplaza una
      // conexión válida mientras otra pestaña termina de cerrarla.
    };
  });

  connectionPromises.set(key, connectionPromise);
  return connectionPromise;
}
