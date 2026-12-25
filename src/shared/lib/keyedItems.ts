// Distinguish repeated content without tying keys to absolute list positions.
export function keyedItems<T>(items: readonly T[], identity: (item: T) => string) {
  const occurrences = new Map<string, number>()
  return items.map((item) => {
    const id = identity(item)
    const occurrence = occurrences.get(id) ?? 0
    occurrences.set(id, occurrence + 1)
    return { item, key: JSON.stringify([id, occurrence]) }
  })
}
