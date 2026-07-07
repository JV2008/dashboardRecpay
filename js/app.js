/**
 * app.js
 * -----------------------------------------------------------------------
 * Orquestra a aplicação: busca dados via dataService conforme o estado
 * atual de filtros e distribui para KPIs, gráficos e tabelas.
 * -----------------------------------------------------------------------
 */
(function () {
  const money = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const int = (v) => v.toLocaleString('pt-BR');
  const pct = (v) => (v * 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + '%';

  // metric -> 'higherIsBad' controla a cor do indicador de variação (delta)
  const KPI_DEFS = [
    { key: 'tpvTotal', label: APP_CONFIG.LABELS.tpvTotal, fmt: money, delta: 'deltaTpvTotal', higherIsBad: false, tone: '' },
    { key: 'tpvFraude', label: APP_CONFIG.LABELS.tpvFraude, fmt: money, delta: null, higherIsBad: true, tone: 'is-danger' },
    { key: 'taxaFraudeTpv', label: APP_CONFIG.LABELS.taxaFraudeTpv, fmt: pct, delta: 'deltaTaxaFraude', higherIsBad: true, tone: '' },
    { key: 'qtdTotal', label: APP_CONFIG.LABELS.qtdTotal, fmt: int, delta: null, higherIsBad: false, tone: '' },
    { key: 'qtdFraude', label: APP_CONFIG.LABELS.qtdFraude, fmt: int, delta: null, higherIsBad: true, tone: 'is-danger' },
    { key: 'taxaFraudeQtd', label: APP_CONFIG.LABELS.taxaFraudeQtd, fmt: pct, delta: null, higherIsBad: true, tone: '' },
  ];

  function renderKpis(kpis) {
    const grid = document.getElementById('kpiGrid');
    grid.innerHTML = KPI_DEFS.map((def) => {
      const value = kpis[def.key] ?? 0;
      let deltaHtml = '';
      if (def.delta && kpis[def.delta] != null) {
        const d = kpis[def.delta];
        const isUp = d >= 0;
        const bad = def.higherIsBad ? isUp : !isUp;
        deltaHtml = `<span class="kpi-card__delta ${bad ? 'up' : 'down'}">${isUp ? '▲' : '▼'} ${Math.abs(d * 100).toFixed(1)}% vs período anterior</span>`;
      }
      return `
        <div class="kpi-card ${def.tone}">
          <span class="kpi-card__label">${def.label}</span>
          <span class="kpi-card__value">${def.fmt(value)}</span>
          ${deltaHtml}
        </div>`;
    }).join('');
  }

  async function refresh() {
    const state = appState.get();
    document.getElementById('syncLabel').textContent =
      APP_CONFIG.MODE === 'api' ? 'Conectado à API' : 'Dados mock · atualizado agora';
    document.getElementById('modeBadge').textContent = APP_CONFIG.MODE === 'api' ? 'API' : 'MOCK';
    document.getElementById('modeBadge').classList.toggle('is-live', APP_CONFIG.MODE === 'api');

    const data = await dataService.getDashboardData({
      workflow: state.workflow,
      organization: state.organization,
      startDate: state.startDate,
      endDate: state.endDate,
    });

    renderKpis(data.kpis);
    chartsModule.renderAll(data);
    tablesModule.render(data.rankings);
  }

  // Re-renderiza tabela isoladamente quando só a aba/página muda (evita refetch completo)
  let lastTab = null, lastPage = null;
  appState.subscribe((state) => {
    if (state.activeRankingTab === lastTab && state.rankingPage === lastPage) {
      refresh();
    } else {
      tablesModule.renderPage();
    }
    lastTab = state.activeRankingTab;
    lastPage = state.rankingPage;
  });

  document.addEventListener('DOMContentLoaded', async () => {
    await filtersModule.init();
  });
})();
