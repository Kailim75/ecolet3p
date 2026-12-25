function normalize(value: string) {
  return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

export function bindLocal(root: HTMLElement): () => void {
  const box = root.querySelector<HTMLElement>(".loc-search");
  const input = box?.querySelector("input");
  const status = box?.querySelector('[role="status"]');
  if (!box || !input || !status) return () => {};
  const links = Array.from(root.querySelectorAll<HTMLAnchorElement>("[data-city]"), a => ({
    row: a.closest("li")!, keywords: normalize(a.dataset.city || ""),
  }));
  const groups = root.querySelectorAll<HTMLElement>("[data-city-group]");
  function filter() {
    const term = normalize(input!.value);
    let count = 0;
    for (const { row, keywords } of links) {
      row.hidden = !keywords.includes(term);
      if (!row.hidden) count++;
    }
    groups.forEach(group => { group.hidden = !group.querySelector("li:not([hidden])"); });
    status!.textContent = count === 0 ? "Aucune ville trouvée. Choisissez votre département ci-dessous." :
      count === 1 ? "1 ville" : count + " villes";
  }
  input.addEventListener("input", filter);
  box.hidden = false;
  filter();
  return () => input.removeEventListener("input", filter);
}
