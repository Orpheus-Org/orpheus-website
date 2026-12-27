/**
 * A file's name as a storage key segment. Supabase Storage refuses keys with
 * accents and most punctuation, and people's files are called things like
 * "Menú de otoño (v2).mp4": the key gets a plain version, and the real name
 * stays in the file's `documents` row.
 */
export function storageSafeName(name: string): string {
  const plain = name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\w.-]+/g, '_')
    .replace(/^[._]+/, '')
  return plain.slice(-120) || 'archivo'
}
