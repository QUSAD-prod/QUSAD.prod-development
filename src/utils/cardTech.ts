// Keep the same single row of technology chips on the home reel and catalogue.
export function cardTech(technologies: string[] = []) {
  let used = 0;
  const chips: string[] = [];
  for (const item of technologies) {
    if (chips.length === 3 || (chips.length && used + item.length > 24)) break;
    chips.push(item);
    used += item.length;
  }
  const hidden = technologies.length - chips.length;
  if (hidden) chips.push('+' + hidden);
  return chips;
}
