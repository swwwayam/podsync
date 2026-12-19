export function hasLaunched(storage) {
  try { return storage.getItem('podsync_launched') === 'true'; }
  catch { return false; }
}
export function markLaunched(storage) {
  try { storage.setItem('podsync_launched','true'); }
  catch { /* The app remains usable when session storage is unavailable. */ }
}
