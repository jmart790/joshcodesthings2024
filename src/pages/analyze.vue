<template>
  <div class="analyze-page">
    <div class="back-button">
      <RetroButton sfx="back" @click="$router.push('/')">&lt; Back</RetroButton>
    </div>

    <RetroTitle class="analyze-title">Analyze</RetroTitle>

    <!-- the key: checked by the stats function, then kept in this browser -->
    <form v-if="!views" class="panel key-form" @submit.prevent="load(keyInput)">
      <label for="analyze-key" class="label">Key</label>
      <input id="analyze-key" v-model="keyInput" type="password" autocomplete="current-password" required />
      <RetroButton type="submit" sfx="none" :disabled="loading">{{ loading ? 'Loading' : 'Enter' }}</RetroButton>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
    </form>

    <template v-else>
      <div class="toolbar">
        <div class="ranges" role="group" aria-label="Time range">
          <RetroButton
            v-for="[days, label] in RANGES"
            :key="days"
            small
            :selected="range === days"
            :aria-pressed="range === days"
            @click="range = days"
          >
            {{ label }}
          </RetroButton>
        </div>
        <div class="actions">
          <RetroButton small @click="downloadCsv">CSV</RetroButton>
          <RetroButton small @click="load(savedKey())">Refresh</RetroButton>
          <RetroButton small sfx="back" @click="lock">Lock</RetroButton>
        </div>
      </div>

      <div class="totals">
        <div class="panel total">
          <span class="label">Views</span><strong>{{ inRange.length }}</strong>
        </div>
        <div class="panel total">
          <span class="label">Visits</span><strong>{{ visitCount }}</strong>
        </div>
        <div class="panel total">
          <span class="label">Pages / visit</span><strong>{{ perVisit }}</strong>
        </div>
      </div>

      <div class="tops">
        <section v-for="top in tops" :key="top.title" class="panel top">
          <h2 class="label">{{ top.title }}</h2>
          <ol v-if="top.items.length">
            <li v-for="[name, count] in top.items" :key="name">
              <span class="name">{{ name }}</span>
              <span class="bar" :style="{ '--share': count / top.items[0][1] }"></span>
              <span class="count">{{ count }}</span>
            </li>
          </ol>
          <p v-else class="empty">Nothing yet</p>
        </section>
      </div>

      <section class="panel table-panel">
        <div class="table-head">
          <h2 class="label">Every view</h2>
          <input v-model="search" type="search" placeholder="Filter, e.g. Mobile" aria-label="Filter the views" />
        </div>
        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th v-for="column in COLUMNS" :key="column.key" :aria-sort="sortKey === column.key ? (sortDesc ? 'descending' : 'ascending') : 'none'">
                  <button type="button" @click="sortBy(column.key)">
                    {{ column.label }}
                    <span class="arrow" aria-hidden="true">{{ sortKey === column.key ? (sortDesc ? '▼' : '▲') : '' }}</span>
                  </button>
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in rows" :key="row.time + row.visit + row.page">
                <td>{{ formatTime(row.time) }}</td>
                <td v-for="column in COLUMNS.slice(1)" :key="column.key">{{ row[column.key] || '-' }}</td>
              </tr>
            </tbody>
          </table>
          <p v-if="!rows.length" class="empty">No views match.</p>
        </div>
      </section>
    </template>
  </div>
</template>

<script setup lang="ts">
  import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
  import RetroButton from '../components/shared/RetroButton.vue';
  import RetroTitle from '../components/shared/RetroTitle.vue';
  import { ANALYZE_KEY } from '../state/analytics';

  type View = {
    time: string;
    page: string;
    visit: string;
    source: string;
    device: string;
    browser: string;
    os: string;
    city: string;
    region: string;
    country: string;
  };
  type Row = View & { location: string };
  type Column = { key: keyof Row; label: string };

  const COLUMNS: Column[] = [
    { key: 'time', label: 'Time' },
    { key: 'page', label: 'Page' },
    { key: 'source', label: 'Source' },
    { key: 'device', label: 'Device' },
    { key: 'browser', label: 'Browser' },
    { key: 'os', label: 'System' },
    { key: 'location', label: 'Location' },
    { key: 'country', label: 'Country' }
  ];
  // [days back, label]; 0 is everything
  const RANGES: [number, string][] = [
    [1, 'Today'],
    [7, '7 days'],
    [30, '30 days'],
    [0, 'All']
  ];

  const savedKey = () => localStorage.getItem(ANALYZE_KEY) ?? '';
  const keyInput = ref('');
  const views = ref<View[] | null>(null);
  const loading = ref(false);
  const error = ref('');
  const range = ref(30);
  const search = ref('');
  const sortKey = ref<keyof Row>('time');
  const sortDesc = ref(true);

  async function load(key: string) {
    if (!key) return;
    loading.value = true;
    error.value = '';
    try {
      const response = await fetch('/api/stats', { headers: { authorization: `Bearer ${key}` } });
      const data = response.headers.get('content-type')?.includes('json') ? await response.json() : null;
      if (!response.ok || !Array.isArray(data)) {
        error.value = data?.error ?? 'The stats only load on the live site.';
        if (response.status === 401) localStorage.removeItem(ANALYZE_KEY);
        return;
      }
      // the saved key also keeps this browser's own visits out of the counts
      localStorage.setItem(ANALYZE_KEY, key);
      views.value = data;
    } catch {
      error.value = "Couldn't reach the stats.";
    } finally {
      loading.value = false;
    }
  }

  function lock() {
    localStorage.removeItem(ANALYZE_KEY);
    views.value = null;
    keyInput.value = '';
  }

  const inRange = computed(() => {
    if (!views.value) return [];
    if (!range.value) return views.value;
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - (range.value - 1));
    return views.value.filter((view) => new Date(view.time) >= start);
  });

  // only a visit's first view records its source; every view of it shows that
  const allRows = computed<Row[]>(() => {
    const sources = new Map<string, string>();
    for (const view of inRange.value) if (view.source) sources.set(view.visit, view.source);
    return inRange.value.map((view) => ({
      ...view,
      source: sources.get(view.visit) ?? 'Direct',
      location: [view.city, view.region].filter(Boolean).join(', ')
    }));
  });

  const visitCount = computed(() => new Set(inRange.value.map((view) => view.visit)).size);
  const perVisit = computed(() => (visitCount.value ? (inRange.value.length / visitCount.value).toFixed(1) : '0'));

  // the top 6 of a column, most first; per visit for things that don't change within one
  const top = (key: keyof Row, perVisitOnly = false) => {
    const counts = new Map<string, number>();
    const seen = new Set<string>();
    for (const row of allRows.value) {
      if (perVisitOnly) {
        if (seen.has(row.visit)) continue;
        seen.add(row.visit);
      }
      const name = row[key] || 'Unknown';
      counts.set(name, (counts.get(name) ?? 0) + 1);
    }
    return [...counts].sort((a, b) => b[1] - a[1]).slice(0, 6);
  };

  const tops = computed(() => [
    { title: 'Top pages', items: top('page') },
    { title: 'Sources (visits)', items: top('source', true) },
    { title: 'Devices (visits)', items: top('device', true) },
    { title: 'Browsers (visits)', items: top('browser', true) },
    { title: 'Locations (visits)', items: top('location', true) },
    { title: 'Countries (visits)', items: top('country', true) }
  ]);

  const rows = computed(() => {
    const needle = search.value.trim().toLowerCase();
    const filtered = needle
      ? allRows.value.filter((row) => COLUMNS.some((column) => row[column.key].toLowerCase().includes(needle)))
      : allRows.value;
    const direction = sortDesc.value ? -1 : 1;
    return [...filtered].sort((a, b) => direction * a[sortKey.value].localeCompare(b[sortKey.value]));
  });

  function sortBy(key: keyof Row) {
    if (sortKey.value === key) sortDesc.value = !sortDesc.value;
    else {
      sortKey.value = key;
      sortDesc.value = key === 'time';
    }
  }

  const formatTime = (iso: string) =>
    new Date(iso).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

  function downloadCsv() {
    const cell = (text: string) => `"${text.replace(/"/g, '""')}"`;
    const lines = [
      COLUMNS.map((column) => cell(column.label)).join(','),
      ...rows.value.map((row) => COLUMNS.map((column) => cell(row[column.key])).join(','))
    ];
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' }));
    link.download = `jct-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  // keep this page out of search results
  const robots = document.createElement('meta');
  robots.name = 'robots';
  robots.content = 'noindex';
  onMounted(() => {
    document.head.append(robots);
    load(savedKey());
  });
  onBeforeUnmount(() => robots.remove());
</script>

<style scoped>
  .analyze-page {
    position: relative;
    min-height: 100dvh;
    max-width: 1200px;
    margin: 0 auto;
    padding: 5rem 1.5rem 3rem;
    box-sizing: border-box;
    color: #dfe6ff;
    font-family: 'Saira', sans-serif;
  }

  .back-button {
    position: absolute;
    top: 1.5rem;
    left: 1.5rem;
  }

  .analyze-title {
    text-align: center;
    margin-bottom: 2rem;
  }

  .panel {
    background: rgba(8, 14, 36, 0.88);
    border: 2px solid #3a4a7a;
    box-shadow: 0 0 0 2px #000, 4px 4px 0 2px rgba(0, 0, 0, 0.5);
    padding: 1rem;
  }

  .label {
    margin: 0;
    font: 10px/1.6 'Press Start 2P', monospace;
    text-transform: uppercase;
    color: #ffcc00;
  }

  input {
    font: inherit;
    color: #fff;
    background: #000;
    border: 2px solid #3a4a7a;
    padding: 0.5rem 0.75rem;
  }

  input:focus-visible {
    outline: 2px solid #ffcc00;
    outline-offset: 2px;
  }

  .key-form {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 1rem;
    max-width: 420px;
    margin: 0 auto;
  }

  .key-form input {
    flex: 1;
    min-width: 0;
  }

  .error {
    flex-basis: 100%;
    margin: 0;
    color: #ff6b6b;
  }

  .toolbar {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 1rem;
    margin-bottom: 1rem;
  }

  .ranges,
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }

  .totals {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 1rem;
    margin-bottom: 1rem;
  }

  .total strong {
    display: block;
    margin-top: 0.5rem;
    font: 24px/1.2 'Press Start 2P', monospace;
    color: #fff;
  }

  .tops {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
    gap: 1rem;
    margin-bottom: 1rem;
  }

  .top ol {
    margin: 0.75rem 0 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: 0.4rem;
  }

  .top li {
    display: grid;
    grid-template-columns: minmax(0, 9rem) 1fr auto;
    align-items: center;
    gap: 0.5rem;
    font-size: 0.9rem;
  }

  .name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* a pixel meter per row, the longest at full width */
  .bar {
    height: 8px;
    width: calc(var(--share) * 100%);
    min-width: 4px;
    background: rgb(9, 255, 0);
    box-shadow: 0 0 4px rgba(9, 255, 0, 0.6);
  }

  .count {
    font-variant-numeric: tabular-nums;
    color: #fff;
  }

  .empty {
    margin: 0.75rem 0 0;
    color: #8f9cbd;
  }

  .table-head {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 1rem;
    margin-bottom: 0.75rem;
  }

  .table-scroll {
    overflow: auto;
    max-height: 70vh;
  }

  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.9rem;
  }

  th {
    position: sticky;
    top: 0;
    background: #0b1430;
    text-align: left;
    white-space: nowrap;
  }

  th button {
    all: unset;
    cursor: pointer;
    display: block;
    padding: 0.6rem 0.75rem;
    font: 9px/1.6 'Press Start 2P', monospace;
    text-transform: uppercase;
    color: #ffcc00;
  }

  th button:hover,
  th button:focus-visible {
    color: #fff;
  }

  th button:focus-visible {
    outline: 2px solid #ffcc00;
    outline-offset: -2px;
  }

  .arrow {
    margin-left: 0.25rem;
  }

  td {
    padding: 0.45rem 0.75rem;
    border-top: 1px solid #1d2a52;
    white-space: nowrap;
  }

  tbody tr:hover {
    background: rgba(58, 74, 122, 0.35);
  }

  @media (max-width: 720px) {
    .analyze-page {
      padding-inline: 1rem;
    }

    .totals {
      gap: 0.5rem;
    }

    .total strong {
      font-size: 16px;
    }
  }
</style>
