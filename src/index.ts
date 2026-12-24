import { translateElement } from './localization';
import { initMapSelector } from './mapSelector';
import options from './options';
import { Roulette } from './roulette';
import type { RenderResolution } from './rouletteRenderer';
import { parseName } from './utils/utils';

type WinnerType = 'first' | 'last' | 'multi' | 'custom';

const roulette = new Roulette();
(window as unknown as { roulette: Roulette; options: typeof options }).roulette = roulette;
(window as unknown as { roulette: Roulette; options: typeof options }).options = options;

let ready = false;
let winnerType: WinnerType = 'first';

function getNamesInput(): HTMLTextAreaElement {
  return document.querySelector<HTMLTextAreaElement>('#in_names')!;
}

function getNames(): string[] {
  const value = getNamesInput().value.trim();
  return value
    .split(/[,\r\n]/g)
    .map((v) => v.trim())
    .filter((v) => Boolean(v));
}

function getConfiguredMarbleCount(): number {
  let total = 0;
  for (const nameSrc of getNames()) {
    const parsed = parseName(nameSrc);
    if (parsed) total += parsed.count;
  }
  return total;
}

function syncWinnerButtons() {
  const rankInput = document.querySelector<HTMLInputElement>('#in_winningRank')!;
  document.querySelector('.btn-first-winner')?.classList.toggle('active', winnerType === 'first');
  document.querySelector('.btn-last-winner')?.classList.toggle('active', winnerType === 'last');
  document.querySelector('.btn-multi-winner')?.classList.toggle('active', winnerType === 'multi');
  rankInput.classList.toggle('active', winnerType === 'custom');
  document.querySelector('.row-range')?.classList.toggle('active', winnerType === 'multi');
}

function applyWinnerSetting(edited?: 'start' | 'end', preserveInput = false) {
  const rankInput = document.querySelector<HTMLInputElement>('#in_winningRank')!;
  const startInput = document.querySelector<HTMLInputElement>('#in_rangeStart')!;
  const endInput = document.querySelector<HTMLInputElement>('#in_rangeEnd')!;
  const totalCount = Math.max(roulette.getCount(), getConfiguredMarbleCount());

  let start: number;
  let end: number;
  switch (winnerType) {
    case 'first':
      start = end = 1;
      break;
    case 'last':
      start = end = Math.max(1, totalCount);
      break;
    case 'multi':
      start = Number.parseInt(startInput.value, 10) || 1;
      end = Number.parseInt(endInput.value, 10) || 1;
      if (!preserveInput && end < start) {
        if (edited === 'end') {
          start = end;
        } else {
          end = start;
        }
      }
      break;
    default:
      start = end = Number.parseInt(rankInput.value, 10) || 1;
  }

  const maxRank = Math.max(1, totalCount);
  const clampedStart = Math.min(Math.max(1, start), maxRank);
  const clampedEnd = Math.min(Math.max(clampedStart, end), maxRank);

  roulette.setWinnerRange(clampedStart - 1, clampedEnd - 1);
  if (!preserveInput) {
    if (winnerType === 'multi') {
      startInput.value = String(clampedStart);
      endInput.value = String(clampedEnd);
    } else {
      rankInput.value = String(clampedStart);
    }
  }

  syncWinnerButtons();
}

function selectWinnerType(type: WinnerType, edited?: 'start' | 'end', preserveInput = false) {
  winnerType = type;
  applyWinnerSetting(edited, preserveInput);
}

function getReady() {
  const names = getNames();
  roulette.setMarbles(names);
  ready = names.length > 0;
  try {
    localStorage.setItem('mbr_names', names.join(','));
  } catch {
    // Ignore storage errors in restricted browsing modes.
  }
  applyWinnerSetting();
}

function simpleToast(msg: string) {
  const toast = document.createElement('div');
  toast.classList.add('toast');
  toast.setAttribute('data-trans', '');
  toast.textContent = msg;
  translateElement(toast);

  document.body.appendChild(toast);
  window.setTimeout(() => {
    toast.remove();
  }, 1200);
}

let initialized = false;

function initialize() {
  if (initialized) return;
  if (!roulette.isReady) {
    roulette.addEventListener('ready', initialize, { once: true });
    return;
  }
  initialized = true;

  const namesInput = getNamesInput();
  const urlParams = new URLSearchParams(window.location.search);
  const namesFromUrl = urlParams.get('names');

  if (namesFromUrl) {
    namesInput.value = namesFromUrl.replace(/,/g, '\n');
  } else {
    try {
      const savedNames = localStorage.getItem('mbr_names');
      if (savedNames) {
        namesInput.value = savedNames;
      }
    } catch {
      // Ignore storage errors.
    }
  }

  namesInput.addEventListener('input', () => {
    getReady();
  });

  namesInput.addEventListener('blur', () => {
    const nameSource = getNames();
    const nameSet = new Set<string>();
    const nameCounts: Record<string, number> = {};
    nameSource.forEach((nameSrc) => {
      const parsed = parseName(nameSrc);
      if (!parsed) return;
      const key = parsed.weight > 1 ? `${parsed.name}/${parsed.weight}` : parsed.name;
      if (!nameSet.has(key)) {
        nameSet.add(key);
        nameCounts[key] = 0;
      }
      nameCounts[key] += parsed.count;
    });
    const result: string[] = [];
    Object.keys(nameCounts).forEach((key) => {
      if (nameCounts[key] > 1) {
        result.push(`${key}*${nameCounts[key]}`);
      } else {
        result.push(key);
      }
    });

    const oldValue = namesInput.value;
    const newValue = result.join(',');

    if (oldValue !== newValue) {
      namesInput.value = newValue;
      getReady();
    }
  });

  const btnShuffle = document.querySelector<HTMLButtonElement>('#btnShuffle')!;
  btnShuffle.addEventListener('click', () => {
    getReady();
  });

  document.querySelector<HTMLButtonElement>('#btnStart')?.addEventListener('click', () => {
    applyWinnerSetting();
    if (!ready) {
      if (getNames().length === 0) return;
      getReady();
    }
    if (!ready) return;
    document.querySelector('#settings')?.classList.add('hide');
    roulette.start();
  });

  document.querySelector<HTMLInputElement>('#chkAutoRecording')?.addEventListener('change', (e) => {
    const target = e.target as HTMLInputElement;
    options.autoRecording = target.checked;
    roulette.setAutoRecording(options.autoRecording);
  });

  const resolutionButtons = document.querySelectorAll<HTMLButtonElement>('.btn-resolution');
  const syncResolutionButtons = () => {
    const current = roulette.getResolution();
    resolutionButtons.forEach((btn) => btn.classList.toggle('active', btn.dataset.resolution === current));
  };
  resolutionButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = btn.dataset.resolution as RenderResolution | undefined;
      if (res) {
        roulette.setResolution(res);
        syncResolutionButtons();
      }
    });
  });
  syncResolutionButtons();

  document.querySelector<HTMLInputElement>('#chkSkill')?.addEventListener('change', (e) => {
    const target = e.target as HTMLInputElement;
    options.useSkills = target.checked;
  });

  const rankInput = document.querySelector<HTMLInputElement>('#in_winningRank');
  rankInput?.addEventListener('focus', () => {
    winnerType = 'custom';
    syncWinnerButtons();
    rankInput.select();
  });
  rankInput?.addEventListener('input', () => {
    selectWinnerType('custom', undefined, true);
  });
  rankInput?.addEventListener('change', () => selectWinnerType('custom'));
  rankInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      selectWinnerType('custom');
      rankInput.blur();
    }
  });

  document.querySelector('.btn-last-winner')?.addEventListener('click', () => selectWinnerType('last'));
  document.querySelector('.btn-first-winner')?.addEventListener('click', () => selectWinnerType('first'));
  document.querySelector('.btn-multi-winner')?.addEventListener('click', () => selectWinnerType('multi'));

  const rangeStartInput = document.querySelector<HTMLInputElement>('#in_rangeStart');
  const rangeEndInput = document.querySelector<HTMLInputElement>('#in_rangeEnd');
  rangeStartInput?.addEventListener('focus', () => rangeStartInput.select());
  rangeStartInput?.addEventListener('input', () => selectWinnerType('multi', 'start', true));
  rangeStartInput?.addEventListener('change', () => selectWinnerType('multi', 'start'));
  rangeEndInput?.addEventListener('focus', () => rangeEndInput.select());
  rangeEndInput?.addEventListener('input', () => selectWinnerType('multi', 'end', true));
  rangeEndInput?.addEventListener('change', () => selectWinnerType('multi', 'end'));

  roulette.addEventListener('goal', () => {
    ready = false;
    window.setTimeout(() => {
      document.querySelector('#settings')?.classList.remove('hide');
    }, 3000);
  });

  roulette.addEventListener('message', (e) => {
    const detail = (e as CustomEvent<string>).detail;
    if (typeof detail === 'string') {
      simpleToast(detail);
    }
  });

  const toggleBtn = document.querySelector<HTMLButtonElement>('#btnToggleSettings');
  const collapsible = document.querySelector<HTMLElement>('.collapsible-rows');
  toggleBtn?.addEventListener('click', () => {
    if (!collapsible) return;
    collapsible.classList.toggle('collapsed');
    const arrow = toggleBtn.querySelector('.toggle-arrow');
    if (arrow) {
      arrow.textContent = collapsible.classList.contains('collapsed') ? '▲' : '▼';
    }
  });

  btnShuffle.click();
  initMapSelector({ roulette, onMapChange: getReady });

  const noticeEl = document.querySelector<HTMLElement>('#notice');
  document.querySelector('#closeNotice')?.addEventListener('click', () => {
    if (noticeEl) noticeEl.style.display = 'none';
  });
  document.querySelector('#btnNotice')?.addEventListener('click', () => {
    if (noticeEl) noticeEl.style.display = 'flex';
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initialize);
} else {
  initialize();
}
