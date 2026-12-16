import { decorateSeason } from './decorate.mjs';

const get = (id) => document.getElementById(id);
const sample = get('sample');
function render() {
  decorateSeason(sample, {
    config: { enabled: get('enabled').checked, region: 'HU', timeZone: 'Europe/Budapest' },
    surface: get('surface').value,
    now: new Date(`${get('date').value}T12:00:00Z`),
  });
  get('result').textContent = sample.dataset.seasonalTheme ?? 'None';
}
get('controls').addEventListener('input', render);
get('controls').addEventListener('submit', (event) => event.preventDefault());
render();
