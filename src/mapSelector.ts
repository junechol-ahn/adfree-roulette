import { stages } from './data/maps';
import { localeChangeEvent, translate } from './localization';
import type { Roulette } from './roulette';

const SELECTED_MAP_STORAGE_KEY = 'mbr_selected_map';
const DEFAULT_MAP_ID = 'builtin:0';

export interface MapSelectorOptions {
  roulette: Roulette;
  onMapChange: () => void;
}

function getSelectedMapId(): string | null {
  try {
    return localStorage.getItem(SELECTED_MAP_STORAGE_KEY);
  } catch {
    return null;
  }
}

function setSelectedMapId(id: string) {
  try {
    localStorage.setItem(SELECTED_MAP_STORAGE_KEY, id);
  } catch {
    // Ignore storage errors in restricted browsing modes.
  }
}

export function initMapSelector({ roulette, onMapChange }: MapSelectorOptions) {
  const select = document.querySelector<HTMLSelectElement>('#sltMap');
  if (!select) return;

  function render() {
    const options = stages.map((stage, index) => {
      const el = document.createElement('option');
      el.value = `builtin:${index}`;
      el.textContent = translate(stage.title);
      return el;
    });
    select!.replaceChildren(...options);
  }

  function apply(id: string): boolean {
    if (!id.startsWith('builtin:')) return false;
    const index = Number(id.slice('builtin:'.length));
    if (!Number.isInteger(index) || index < 0 || index >= stages.length) return false;
    roulette.setMap(index);
    setSelectedMapId(id);
    select!.value = id;
    onMapChange();
    return true;
  }

  select.addEventListener('change', () => {
    if (!apply(select.value)) {
      render();
      apply(DEFAULT_MAP_ID);
    }
  });

  render();
  const saved = getSelectedMapId();
  if (saved && saved !== DEFAULT_MAP_ID && apply(saved)) {
    // Applied saved map selection.
  } else {
    select.value = roulette.getCurrentMap()?.id ?? DEFAULT_MAP_ID;
  }

  document.addEventListener(localeChangeEvent, () => {
    const selectedId = select.value;
    render();
    select.value = selectedId;
  });
}
