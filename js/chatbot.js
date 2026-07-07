/**
 * chatbot.js
 * -----------------------------------------------------------------------
 * Agente de Conversação Inteligente para o Dashboard RecargaPay.
 * Responde dúvidas dos usuários sobre dados antifraude, TPV, taxas,
 * rankings e permite filtrar o dashboard via comandos de chat.
 * -----------------------------------------------------------------------
 */

const chatbotAgent = (function () {
  // Estado local do chat
  let isOpen = false;
  let messages = [];
  let isTyping = false;

  // Seletores DOM
  let triggerBtn, sidebar, messagesContainer, chatForm, chatInput, clearBtn, closeBtn;

  // Sugestões padrão
  const SUGGESTIONS = [
    { label: "Qual a Taxa de Fraude Geral?", text: "Qual a taxa de fraude geral?" },
    { label: "Top Merchants de Fraude", text: "Quais são os maiores merchants de fraude?" },
    { label: "Pico de Fraude por Horário", text: "Qual o horário com mais fraudes?" },
    { label: "Filtrar por Checkout", text: "Filtrar dashboard para Checkout" },
    { label: "Resumo da Org México", text: "Me dê um resumo da organização México" }
  ];

  // Iniciar componente
  function init() {
    createElements();
    bindEvents();
    renderWelcome();
  }

  // Cria o HTML do chatbot e insere no body
  function createElements() {
    // Botão flutuante
    triggerBtn = document.createElement('button');
    triggerBtn.className = 'chat-trigger';
    triggerBtn.id = 'chatTriggerBtn';
    triggerBtn.setAttribute('aria-label', 'Abrir chat com assistente');
    triggerBtn.innerHTML = `
      <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 2C6.477 2 2 6.13 2 11.23c0 2.87 1.42 5.42 3.65 7.07-.12.57-.46 2.06-1.15 2.92-.08.1-.09.24-.02.35.07.1.18.17.3.17 1.5 0 3.2-.5 4.34-1.25.6.17 1.23.27 1.88.27 5.523 0 10-4.13 10-9.23S17.523 2 12 2zm1 13h-2v-2h2v2zm0-4h-2V7h2v4z"/>
      </svg>
    `;

    // Painel lateral
    sidebar = document.createElement('div');
    sidebar.className = 'chat-sidebar';
    sidebar.id = 'chatSidebar';
    sidebar.innerHTML = `
      <div class="chat-header">
        <div class="chat-header__info">
          <div class="chat-header__avatar">
            <svg width="20" height="20" viewBox="0 0 30 30" fill="none" xmlns="http://www.w3.org/2000/svg">
              <circle cx="15" cy="15" r="15" fill="#F17322"/>
              <path d="M9 20L14 9L16 15.5L21 9" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </div>
          <div class="chat-header__titles">
            <span class="chat-header__title">Assistente RecargaPay</span>
            <span class="chat-header__status">Online · Agente de Dados</span>
          </div>
        </div>
        <div class="chat-header__actions">
          <button class="chat-header__btn" id="chatClearBtn" title="Limpar conversa">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </button>
          <button class="chat-header__btn" id="chatCloseBtn" title="Fechar chat">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>
      </div>
      <div class="chat-messages" id="chatMessages"></div>
      <div class="chat-footer">
        <form id="chatForm" class="chat-input-wrapper">
          <input type="text" class="chat-input" id="chatInput" placeholder="Pergunte sobre os dados de fraude..." autocomplete="off">
          <button type="submit" class="chat-send-btn" aria-label="Enviar mensagem">
            <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
            </svg>
          </button>
        </form>
        <span class="chat-footer-hint">Dados baseados no ambiente de Sandbox</span>
      </div>
    `;

    document.body.appendChild(triggerBtn);
    document.body.appendChild(sidebar);

    // Mapear elementos do DOM
    messagesContainer = document.getElementById('chatMessages');
    chatForm = document.getElementById('chatForm');
    chatInput = document.getElementById('chatInput');
    clearBtn = document.getElementById('chatClearBtn');
    closeBtn = document.getElementById('chatCloseBtn');
  }

  // Registra eventos de clique/envio
  function bindEvents() {
    triggerBtn.addEventListener('click', toggleChat);
    closeBtn.addEventListener('click', () => toggleChat(false));
    clearBtn.addEventListener('click', clearChat);

    chatForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = chatInput.value.trim();
      if (!text) return;
      handleUserMessage(text);
      chatInput.value = '';
    });
  }

  function toggleChat(forceState) {
    isOpen = typeof forceState === 'boolean' ? forceState : !isOpen;
    sidebar.classList.toggle('is-open', isOpen);
    triggerBtn.classList.toggle('is-active', isOpen);
    if (isOpen) {
      chatInput.focus();
      scrollToBottom();
    }
  }

  function clearChat() {
    messages = [];
    messagesContainer.innerHTML = '';
    renderWelcome();
  }

  function scrollToBottom() {
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
  }

  function showTyping(show) {
    isTyping = show;
    const existing = document.getElementById('chatTypingIndicator');
    if (show && !existing) {
      const indicator = document.createElement('div');
      indicator.className = 'chat-typing';
      indicator.id = 'chatTypingIndicator';
      indicator.innerHTML = '<span></span><span></span><span></span>';
      messagesContainer.appendChild(indicator);
      scrollToBottom();
    } else if (!show && existing) {
      existing.remove();
    }
  }

  // Renderiza a mensagem inicial do Agente
  function renderWelcome() {
    const text = `<p>Olá! Sou o <strong>Assistente Antifraude do RecargaPay</strong>. 🚀</p>
      <p>Posso te dar análises em tempo real dos nossos dados simulados de fraude, TPV, picos horários e rankings. Também posso atualizar os filtros da página para você!</p>
      <p>O que você gostaria de analisar hoje?</p>`;
    appendMessage(text, 'bot', SUGGESTIONS);
  }

  // Adiciona balão de mensagem ao chat
  function appendMessage(text, sender, suggestions = null) {
    showTyping(false);

    const msg = document.createElement('div');
    msg.className = `chat-msg chat-msg--${sender}`;
    msg.innerHTML = text;

    if (suggestions && suggestions.length > 0) {
      const sugWrap = document.createElement('div');
      sugWrap.className = 'chat-suggestions';
      suggestions.forEach((sug) => {
        const chip = document.createElement('button');
        chip.className = 'chat-chip';
        chip.textContent = sug.label;
        chip.addEventListener('click', () => {
          handleUserMessage(sug.text);
        });
        sugWrap.appendChild(chip);
      });
      msg.appendChild(sugWrap);
    }

    messagesContainer.appendChild(msg);
    messages.push({ text, sender });
    scrollToBottom();
  }

  // Processa a entrada do usuário
  function handleUserMessage(text) {
    appendMessage(text, 'user');
    showTyping(true);

    // Simula tempo de resposta humana do chatbot
    setTimeout(() => {
      const reply = processQuery(text);
      appendMessage(reply.html, 'bot', reply.suggestions);
    }, 600);
  }

  function setPeriodInDays(n) {
    const endDate = new Date().toISOString().slice(0, 10);
    const d = new Date();
    d.setDate(d.getDate() - n);
    const startDate = d.toISOString().slice(0, 10);

    const startInput = document.getElementById('filterStart');
    const endInput = document.getElementById('filterEnd');
    if (startInput) startInput.value = startDate;
    if (endInput) endInput.value = endDate;

    document.querySelectorAll('#quickRangeChips button').forEach((b) => b.classList.remove('is-active'));
    const btn = document.querySelector(`#quickRangeChips button[data-range="${n}"]`);
    if (btn) btn.classList.add('is-active');

    appState.set({ startDate, endDate });
    return { startDate, endDate };
  }

  // Função auxiliar de formatação
  const moneyFmt = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const intFmt = (v) => v.toLocaleString('pt-BR');
  const pctFmt = (v) => (v * 100).toFixed(2) + '%';

  // Processamento e inteligência local do Chatbot
  function processQuery(query) {
    const q = query.toLowerCase().trim();
    
    // 1. EXTRAÇÃO E APLICAÇÃO DE TIMEFRAME DINÂMICO
    let timeframeDays = null;
    let timeframeLabel = null;

    if (q.includes('7 dias') || q.includes('7d') || q.includes('última semana') || q.includes('uma semana') || q.includes('ultimos 7')) {
      timeframeDays = 7;
      timeframeLabel = 'últimos 7 dias';
    } else if (q.includes('30 dias') || q.includes('30d') || q.includes('último mês') || q.includes('um mês') || q.includes('ultimos 30')) {
      timeframeDays = 30;
      timeframeLabel = 'últimos 30 dias';
    } else if (q.includes('90 dias') || q.includes('90d') || q.includes('últimos 3 meses') || q.includes('três meses') || q.includes('ultimos 90')) {
      timeframeDays = 90;
      timeframeLabel = 'últimos 90 dias';
    } else {
      const match = q.match(/(?:últimos?\s+|ultimos?\s+)?(\d+)\s*dias?/);
      if (match) {
        timeframeDays = parseInt(match[1], 10);
        timeframeLabel = `últimos ${timeframeDays} dias`;
      }
    }

    if (timeframeDays !== null) {
      setPeriodInDays(timeframeDays);
    }

    const state = appState.get();
    
    // 2. COMANDOS DE AÇÃO / FILTRAGEM
    if (q.includes('filtrar por') || q.includes('filtre por') || q.includes('mostre apenas') || q.includes('filtra por')) {
      let matchedWf = null;
      let matchedOrg = null;

      MOCK_DB.WORKFLOWS.forEach(wf => {
        if (q.includes(wf.toLowerCase())) matchedWf = wf;
      });

      MOCK_DB.ORGANIZATIONS.forEach(org => {
        if (q.includes(org.toLowerCase()) || (org.includes('MX') && q.includes('méxico')) || (org.includes('BR') && q.includes('brasil')) || (org.includes('CO') && q.includes('colômbia'))) {
          matchedOrg = org;
        }
      });

      if (matchedWf || matchedOrg) {
        const updates = {};
        let textResult = "Pronto! Atualizei o painel com sucesso:";
        if (matchedWf) {
          updates.workflow = matchedWf;
          textResult += `<br>• Workflow definido para: <strong>${matchedWf}</strong>`;
          const wfSelect = document.getElementById('filterWorkflow');
          if (wfSelect) wfSelect.value = matchedWf;
        }
        if (matchedOrg) {
          updates.organization = matchedOrg;
          textResult += `<br>• Organização definida para: <strong>${matchedOrg}</strong>`;
          const orgSelect = document.getElementById('filterOrg');
          if (orgSelect) orgSelect.value = matchedOrg;
        }
        appState.set(updates);

        return {
          html: `<p>${textResult}</p><p>Os KPIs e gráficos já foram recalculados na tela!</p>`,
          suggestions: [
            { label: "Qual a taxa de fraude atual?", text: "Qual a taxa de fraude com estes filtros?" },
            { label: "Ver maior merchant de fraude", text: "Quais são os top merchants de fraude?" },
            { label: "Limpar filtros", text: "Limpar filtros do dashboard" }
          ]
        };
      }
    }

    if (q.includes('limpar filtros') || q.includes('resetar') || q.includes('limpar seleção')) {
      const resetBtn = document.getElementById('btnReset');
      if (resetBtn) resetBtn.click();
      return {
        html: `<p>Filtros limpos com sucesso! Retornamos ao estado padrão (Período: últimos 30 dias, todos os Workflows e todas as Organizações).</p>`,
        suggestions: SUGGESTIONS
      };
    }

    // 3. EXTRAÇÃO E CÁLCULO DE DADOS ATUAIS (baseados nos filtros ativos e datas)
    let wfParam = state.workflow;
    let orgParam = state.organization;
    let startParam = state.startDate;
    let endParam = state.endDate;

    // Se o usuário perguntou especificamente sobre algum workflow ou org sem necessariamente filtrar
    MOCK_DB.WORKFLOWS.forEach(wf => {
      if (q.includes(wf.toLowerCase()) && wf !== 'Todos') wfParam = wf;
    });
    MOCK_DB.ORGANIZATIONS.forEach(org => {
      if (q.includes(org.toLowerCase()) || (org.includes('MX') && q.includes('méxico')) || (org.includes('BR') && q.includes('brasil')) || (org.includes('CO') && q.includes('colômbia')) || (org.includes('MX') && q.includes('mexico')) || (org.includes('CO') && q.includes('colombia'))) {
        orgParam = org;
      }
    });

    const filteredDays = MOCK_DB.days.filter((d) => {
      if (wfParam && wfParam !== 'Todos' && d.workflow !== wfParam) return false;
      if (orgParam && orgParam !== 'Todas' && d.organization !== orgParam) return false;
      if (startParam && d.date < startParam) return false;
      if (endParam && d.date > endParam) return false;
      return true;
    });

    const sum = (arr, key) => arr.reduce((a, d) => a + d[key], 0);
    const qtdTotal = sum(filteredDays, 'qtdTotal');
    const qtdFraude = sum(filteredDays, 'qtdFraude');
    const tpvTotal = sum(filteredDays, 'tpvTotal');
    const tpvFraude = sum(filteredDays, 'tpvFraude');
    const taxaFraudeTpv = tpvTotal ? tpvFraude / tpvTotal : 0;
    const taxaFraudeQtd = qtdTotal ? qtdFraude / qtdTotal : 0;

    let periodLabel = timeframeLabel || `período ativo de ${startParam} a ${endParam}`;
    const currentScopeText = `Análise para <strong>${wfParam}</strong> em <strong>${orgParam}</strong> nos <strong>${periodLabel}</strong>:`;

    // 4. CASOS DE RESPOSTA POR INTENÇÃO DETECTADA

    // TPV Negado / Valor de Fraude / Fraude em TPV
    const isAskingAboutFraudeValue = (q.includes('tpv') || q.includes('valor') || q.includes('volume') || q.includes('quanto') || q.includes('total')) && 
                                     (q.includes('negad') || q.includes('recusad') || q.includes('fraude') || q.includes('suspeita') || q.includes('bloquead'));
    
    if (isAskingAboutFraudeValue) {
      let filterText = timeframeDays ? `Ajustei o filtro do dashboard para os <strong>${timeframeLabel}</strong>.<br><br>` : "";
      return {
        html: `<p>${filterText}${currentScopeText}</p>
          <ul>
            <li><strong>TPV Negado por Suspeita de Fraude:</strong> ${moneyFmt(tpvFraude)}</li>
            <li><strong>Transações Negadas:</strong> ${intFmt(qtdFraude)}</li>
            <li><strong>Taxa de Fraude (TPV):</strong> ${pctFmt(taxaFraudeTpv)}</li>
            <li><strong>TPV Total Transacionado (Geral):</strong> ${moneyFmt(tpvTotal)}</li>
          </ul>`,
        suggestions: [
          { label: "Qual a taxa de fraude?", text: "Qual a taxa de fraude?" },
          { label: "Top Merchants de Fraude", text: "Quais são os top merchants de fraude?" },
          { label: "Qual dia da semana tem mais fraude?", text: "Qual dia da semana tem mais fraude?" }
        ]
      };
    }
    // Merchants
    if (q.includes('merchant') || q.includes('loja') || q.includes('estabelecimento') || q.includes('vendedor')) {
      const topMerchants = MOCK_DB.MERCHANT_POOL.map((m, i) => {
        const share = (MOCK_DB.MERCHANT_POOL.length - i) / 36;
        return {
          nome: m.nome,
          tpv: Math.round(tpvFraude * share * 0.95),
          transacoes: Math.round(qtdFraude * share * 1.1),
        };
      }).sort((a, b) => b.tpv - a.tpv).slice(0, 3);

      let listHtml = `<p>Aqui estão os 3 principais <strong>Merchants com maior volume de fraude</strong> estimados sob o filtro de ${wfParam}/${orgParam}:</p><ol>`;
      topMerchants.forEach((m, idx) => {
        listHtml += `<li><strong>${m.nome}</strong>: ${moneyFmt(m.tpv)} (${intFmt(m.transacoes)} transações)</li>`;
      });
      listHtml += `</ol><p><em>Dica: Você pode visualizar a tabela completa de Merchants no painel de Rankings no rodapé da página.</em></p>`;

      return {
        html: listHtml,
        suggestions: [
          { label: "Top MCCs de Fraude", text: "Quais são os top MCCs?" },
          { label: "Top Cartões", text: "Quais os top cartões?" }
        ]
      };
    }

    // MCC
    if (q.includes('mcc') || q.includes('ramo') || q.includes('categoria')) {
      const topMcc = MOCK_DB.MCC_POOL.map((m, i) => {
        const share = (MOCK_DB.MCC_POOL.length - i) / 55;
        return {
          cod: m.cod,
          mcc: m.mcc.split('(')[0].trim(),
          tpv: Math.round(tpvFraude * share * 0.9),
        };
      }).sort((a, b) => b.tpv - a.tpv).slice(0, 3);

      let listHtml = `<p>Aqui estão os 3 principais <strong>Ramos de Atividade (MCC) sob suspeita de fraude</strong> no filtro ativo:</p><ol>`;
      topMcc.forEach((m) => {
        listHtml += `<li><strong>${m.cod} - ${m.mcc}</strong>: ${moneyFmt(m.tpv)}</li>`;
      });
      listHtml += `</ol>`;

      return {
        html: listHtml,
        suggestions: [
          { label: "Top Merchants", text: "Quais os maiores merchants?" },
          { label: "Qual a taxa de fraude?", text: "Taxa de fraude" }
        ]
      };
    }

    // Cartões / BINs
    if (q.includes('cartao') || q.includes('cartão') || q.includes('bin') || q.includes('cartoes')) {
      return {
        html: `<p>Os cartões com mais transações negadas são cartões virtuais gerados de forma massiva com os BINs:</p>
          <ul>
            <li><strong>BIN 22346062******:</strong> Responsável por cerca de 45% do TPV negado.</li>
            <li><strong>BIN 22346016******:</strong> Responsável por cerca de 30% do TPV negado.</li>
          </ul>
          <p>Você pode navegar na aba "Por Cartão" no painel inferior para identificar os números de cartão mascarados que mais geraram alarmes.</p>`,
        suggestions: [
          { label: "Filtrar por Assinatura", text: "Filtrar por Assinatura" },
          { label: "Qual o TPV Total?", text: "Qual o TPV total?" }
        ]
      };
    }

    // Horários / Picos
    if (q.includes('horario') || q.includes('horário') || q.includes('hora') || q.includes('periodo') || q.includes('período')) {
      return {
        html: `<p>Analisando o comportamento diário no RecargaPay:</p>
          <p>O <strong>pico de transações de fraude</strong> ocorre à noite, especificamente entre as <strong>18:00 e as 21:00</strong> (representando cerca de 14.5% do volume diário de fraudes).</p>
          <p>O período de menor atividade e risco de fraude é na madrugada, entre <strong>02:00 e 05:00</strong>.</p>`,
        suggestions: [
          { label: "Fraude por dia da semana", text: "Qual dia da semana tem mais fraude?" },
          { label: "Qual a Taxa de Fraude Geral?", text: "Qual a taxa de fraude geral?" }
        ]
      };
    }

    // Dia da semana
    if (q.includes('dia') || q.includes('semana')) {
      return {
        html: `<p>Com base na nossa distribuição sazonal:</p>
          <p>A <strong>Sexta-feira</strong> é o dia com maior volume acumulado de transações negadas por suspeita de fraude (13.2% do total da semana), seguido pela <strong>Segunda-feira</strong>.</p>
          <p>O <strong>Domingo</strong> é o dia com menor volumetria de fraude detectada (9.2%).</p>`,
        suggestions: [
          { label: "Pico por horário", text: "Qual o horário com mais fraudes?" },
          { label: "Top Merchants", text: "Maiores merchants de fraude" }
        ]
      };
    }

    // Resumos de Org
    if (q.includes('resumo') || q.includes('org') || q.includes('organização') || q.includes('organizacao') || q.includes('méxico') || q.includes('mexico') || q.includes('brasil') || q.includes('br') || q.includes('colombia') || q.includes('colômbia')) {
      return {
        html: `<p><strong>Resumo de Desempenho Antifraude:</strong></p>
          <p>O volume e taxa de fraude são divididos dinamicamente entre as organizações no nosso simulador:</p>
          <ul>
            <li><strong>RecargaPay BR:</strong> Concentra cerca de 70% do volume total transacionado e o maior número absoluto de ataques de fraude detectados.</li>
            <li><strong>RecargaPay MX:</strong> Apresenta uma taxa de fraude percentualmente menor, mas com ticket médio ligeiramente superior.</li>
            <li><strong>RecargaPay CO:</strong> Operação menor, com taxas de fraude estáveis abaixo de 1.5% do volume transacionado.</li>
          </ul>
          <p>Deseja filtrar o dashboard para focar em alguma delas?</p>`,
        suggestions: [
          { label: "Filtrar por Brasil", text: "Filtrar dashboard para RecargaPay BR" },
          { label: "Filtrar por México", text: "Filtrar dashboard para RecargaPay MX" },
          { label: "Filtrar por Colômbia", text: "Filtrar dashboard para RecargaPay CO" }
        ]
      };
    }

    // Saudações / Boas-vindas
    if (q.includes('ola') || q.includes('olá') || q.includes('oi') || q.includes('bom dia') || q.includes('boa tarde') || q.includes('boa noite') || q.includes('hello')) {
      return {
        html: `<p>Olá! Como posso te ajudar hoje? Estou pronto para analisar o TPV, volume de fraudes e muito mais do RecargaPay.</p>`,
        suggestions: SUGGESTIONS
      };
    }

    // Ajuda
    if (q.includes('ajuda') || q.includes('help') || q.includes('socorro') || q.includes('como funciona')) {
      return {
        html: `<p>Eu posso te fornecer respostas rápidas sobre a saúde antifraude do RecargaPay. Pergunte-me coisas como:</p>
          <ul>
            <li><em>"Qual a taxa de fraude no Checkout?"</em></li>
            <li><em>"Quais são as principais lojas (merchants) com fraude?"</em></li>
            <li><em>"Qual o horário de pico de ataques?"</em></li>
            <li><em>"Filtrar dashboard para RecargaPay MX"</em></li>
          </ul>`,
        suggestions: SUGGESTIONS
      };
    }

    // Default Fallback
    return {
      html: `<p>Interessante pergunta! Não tenho dados específicos detalhados sobre isso na minha base simulada.</p>
        <p>No entanto, posso ajudar você com informações sobre <strong>TPV, Taxa de Fraude, Top Merchants, MCCs, Cartões ou comportamento de horário e dia da semana</strong>. Experimente usar uma das opções rápidas abaixo:</p>`,
      suggestions: SUGGESTIONS
    };
  }

  return { init };
})();

// Inicializa quando o documento carregar
document.addEventListener('DOMContentLoaded', () => {
  chatbotAgent.init();
});
