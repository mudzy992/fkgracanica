export type MediaFolderRecord = { id: string; name: string; parentId?: string | null; _count?: { assets: number } };
export type MediaFolderNode = MediaFolderRecord & { children: MediaFolderNode[] };

export function buildMediaFolderTree(folders: MediaFolderRecord[]): MediaFolderNode[] {
  const nodes = new Map<string, MediaFolderNode>();
  for (const folder of folders) nodes.set(folder.id, { ...folder, children: [] });
  const roots: MediaFolderNode[] = [];
  for (const folder of folders) {
    const node = nodes.get(folder.id)!;
    const parent = folder.parentId ? nodes.get(folder.parentId) : undefined;
    if (parent && parent.id !== node.id) parent.children.push(node);
    else roots.push(node);
  }
  const sortTree = (items: MediaFolderNode[]) => {
    items.sort((a, b) => a.name.localeCompare(b.name, 'bs'));
    items.forEach((item) => sortTree(item.children));
  };
  sortTree(roots);
  return roots;
}

export function mediaQueryString(params: { page: number; limit: number; folderId?: string; search?: string }): string {
  const query = new URLSearchParams({ page: String(params.page), limit: String(params.limit) });
  if (params.folderId) query.set('folderId', params.folderId);
  if (params.search?.trim()) query.set('search', params.search.trim());
  return query.toString();
}

export function formatMediaSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toLocaleString('bs-BA', { maximumFractionDigits: 1 })} MB`;
}
