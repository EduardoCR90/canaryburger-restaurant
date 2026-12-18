import type { RichContent } from '../types/blocks';

type Item = { paragraph: RichContent[number]; lists: RichList[] };
export type RichList = { list: 'ul' | 'ol'; items: Item[] };
type RichGroup = RichList | { paragraph: RichContent[number] };

/** Preserva el orden y anida cada nivel bajo el último elemento de la lista anterior. */
export function groupRichText(body: RichContent): RichGroup[] {
  const groups: RichGroup[] = [];
  const levels: RichList[] = [];
  for (const paragraph of body) {
    if (!paragraph.listItem) {
      groups.push({ paragraph });
      levels.length = 0;
      continue;
    }
    const list = paragraph.listItem === 'bullet' ? 'ul' : 'ol';
    const depth = Math.min(paragraph.level ?? 1, levels.length + 1);
    levels.length = Math.min(levels.length, depth);
    let group = levels[depth - 1];
    if (group?.list !== list) {
      group = { list, items: [] };
      const siblings = levels[depth - 2]?.items.at(-1)?.lists ?? groups;
      siblings.push(group);
      levels[depth - 1] = group;
    }
    group.items.push({ paragraph, lists: [] });
  }
  return groups;
}
