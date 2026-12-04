/** Prevent delayed React echoes from replacing a newer ProseMirror document.
 * Truly external values (loading a record / source editing) are still applied. */
export function createNewsEditorSync(initialValue: string) {
  const pending = new Set([initialValue]);
  let latest = initialValue;
  return {
    emitted(value: string) {
      latest = value;
      pending.add(value);
      // Bound memory for very long edits; React usually coalesces intermediate values.
      if (pending.size > 256) pending.delete(pending.values().next().value!);
    },
    shouldApply(value: string): boolean {
      if (pending.has(value)) {
        if (value === latest) pending.clear();
        else pending.delete(value);
        return false;
      }
      pending.clear();
      latest = value;
      return true;
    },
  };
}
