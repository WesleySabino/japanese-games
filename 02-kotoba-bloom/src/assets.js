// The single-file edition carries its own assets. Hosted games request them
// normally so the browser and the service worker can cache individual files.
const bundle = document.getElementById('embedded');
export const standalone = Boolean(bundle);
const files = standalone ? JSON.parse(bundle.textContent) : {};
export function asset(path) {
  if (!standalone) return path;
  if (!files[path]) throw new Error('Missing embedded file ' + path);
  if (typeof files[path] === 'string' && files[path].startsWith('blob:')) return files[path];
  const [type, encoded] = files[path];
  const bytes = Uint8Array.from(atob(encoded), c => c.charCodeAt(0));
  return files[path] = URL.createObjectURL(new Blob([bytes], {type}));
}
