'use strict';
/* =========================================================
   Escala – Irmãos Operadores de Som (app separado)
   Dados salvos no navegador (localStorage) — chave própria,
   não mistura com os apps da Porta e do Estacionamento.
   ========================================================= */
const STORAGE_KEY = 'escalaSom.v1';
const LAST_KEY = 'escalaSom.ultima';
const CACHE_PREFIXO = 'escala-som-v';
const APP_ID = 'som';
const DIA_MS = 864e5;
const DIAS_CURTOS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const ID_TODOS = 'todos';

/* ---------- utilidades ---------- */
const mod = (a, n) => ((a % n) + n) % n;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const toUTC = str => { const [y, m, d] = str.split('-').map(Number); return Date.UTC(y, m - 1, d); };
const hojeUTC = () => { const t = new Date(); return Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()); };
const fmtData = ms => { const d = new Date(ms); return `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${d.getUTCFullYear()}`; };
const semanas = (baseStr, ms) => Math.round((ms - toUTC(baseStr)) / (7 * DIA_MS));
const splitNomes = txt => String(txt || '').split(/\s*[-,;]\s*|\n/).map(s => s.trim()).filter(Boolean);

/* ---------- posições ---------- */
function posicoes(vagas) {
  return [{ nome: 'Som', vagas }];
}

/* Rodízio automático: a cada culto a lista anda uma casa */
function gerarCiclo(nomes, pos) {
  const rows = [];
  for (let k = 0; k < nomes.length; k++) {
    const rot = nomes.slice(k).concat(nomes.slice(0, k));
    let i = 0;
    rows.push(pos.map(p => { const s = rot.slice(i, i + p.vagas); i += p.vagas; return s; }));
  }
  return rows;
}

/* ---------- dados padrão (planilha Operadores de Som – 2º semestre 2026) ---------- */
function dadosPadrao() {
  return {
    app: APP_ID,
    versao: 1,
    pin: '2580',
    escalas: [
      {
        id: 'quinta', nome: 'Quinta – Culto Oficial', curto: 'Quinta', rotulo: 'Quinta – Oficial', dia: 4, ordem: 1,
        posicoes: posicoes(1), dataBase: '2026-07-02',
        ciclo: [[['DENES']]]
      },
      {
        id: 'sabado', nome: 'Sábado – Culto Oficial', curto: 'Sábado', rotulo: 'Sábado – Oficial', dia: 6, ordem: 1,
        posicoes: posicoes(1), dataBase: '2026-07-04',
        ciclo: [[['ADRIEL']]]
      },
      {
        id: 'domingo', nome: 'Domingo – Culto Oficial', curto: 'Domingo', rotulo: 'Domingo – Oficial', dia: 0, ordem: 1,
        posicoes: posicoes(1), dataBase: '2026-07-05',
        ciclo: [[['WILLIAM']]]
      },
      {
        id: 'jovens', nome: 'Domingo – Culto de Jovens ', curto: 'Jovens', rotulo: 'Domingo – Jovens', dia: 0, ordem: 0,
        posicoes: posicoes(1), dataBase: '2026-07-05',
        ciclo: [[['PIETRO']], [['RAFAEL']], [['JOÃO']], [['WILLIAM']]]
      }
    ]
  };
}

/* ---------- persistência ---------- */
function carregar() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const d = JSON.parse(raw);
      if (d && Array.isArray(d.escalas) && d.escalas.length) return ajustarDados(d);
    }
  } catch (e) { console.warn('Falha ao ler dados salvos', e); }
  const d = dadosPadrao();
  salvar(d);
  return d;
}

/* Ajusta dados salvos por versões anteriores:
   nome sem "(RJM)" e ordem das abas (Domingo Oficial antes do Jovens) */
const ORDEM_ABAS = ['quinta', 'sabado', 'domingo', 'jovens'];
function ajustarDados(d) {
  d.escalas.forEach(e => { if (e.nome) e.nome = e.nome.replace(/\s*\(RJM\)/, ''); });
  d.escalas.sort((a, b) => {
    const ia = ORDEM_ABAS.indexOf(a.id), ib = ORDEM_ABAS.indexOf(b.id);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  });
  return d;
}

function salvar(d) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(d)); }
  catch (e) { alert('Não foi possível salvar no navegador: ' + e.message); }
}

/* ---------- motor da escala ---------- */
function escalaDoDia(e, ms) {
  const w = semanas(e.dataBase, ms);
  if (!e.ciclo.length) return { celulas: e.posicoes.map(() => []) };
  const row = e.ciclo[mod(w, e.ciclo.length)];
  return { celulas: e.posicoes.map((p, i) => row[i] || []) };
}

function datasDoPeriodo(e, ano, mes /* null = ano todo */) {
  const out = [];
  const ini = mes == null ? Date.UTC(ano, 0, 1) : Date.UTC(ano, mes, 1);
  const fim = mes == null ? Date.UTC(ano + 1, 0, 1) : Date.UTC(ano, mes + 1, 1);
  for (let t = ini; t < fim; t += DIA_MS) if (new Date(t).getUTCDay() === e.dia) out.push(t);
  return out;
}

/* Todos os cultos do mês em ordem de data (no domingo: Jovens antes do Oficial) */
function cultosDoMes(escalas, ano, mes) {
  const out = [];
  escalas.forEach(e => datasDoPeriodo(e, ano, mes).forEach(t => out.push({ t, e })));
  return out.sort((a, b) => a.t - b.t || (a.e.ordem || 0) - (b.e.ordem || 0));
}

const nomesDoDia = (e, t) => escalaDoDia(e, t).celulas.map(c => c.filter(Boolean).join(' - ')).filter(Boolean).join(' / ');

/* ---------- estado ---------- */
const hoje = new Date();
const state = {
  dados: carregar(),
  escId: null,
  ano: hoje.getFullYear(),
  mes: hoje.getMonth(),
  adm: false
};

(function escolherEscalaInicial() {
  const param = new URLSearchParams(location.search).get('escala');
  const ids = [ID_TODOS].concat(state.dados.escalas.map(e => e.id));
  if (param && ids.includes(param)) state.escId = param;
  else if (ids.includes(localStorage.getItem(LAST_KEY))) state.escId = localStorage.getItem(LAST_KEY);
  else state.escId = ID_TODOS;
})();

const escAtual = () => state.dados.escalas.find(e => e.id === state.escId) || null;

/* ---------- render ---------- */
const $ = id => document.getElementById(id);

function render() {
  renderAbas();
  renderNav();
  renderLista();
  renderAdm();
}

function renderAbas() {
  const abas = [{ id: ID_TODOS, nome: 'Todos os cultos' }].concat(state.dados.escalas);
  $('abas').innerHTML = abas.map(e =>
    `<button class="aba ${e.id === state.escId ? 'ativa' : ''}" data-id="${esc(e.id)}">${esc(e.nome)}</button>`
  ).join('');
}

function renderNav() {
  $('mesLabel').textContent = `${MESES[state.mes]} ${state.ano}`;
}

function cardHTML(e, t, h, proximo, rotulo) {
  const r = escalaDoDia(e, t);
  const cls = t === h ? 'hoje' : (t === proximo ? 'proximo' : (t < h ? 'passado' : ''));
  const tag = t === h ? '<span class="tag">Hoje</span>' : (t === proximo ? '<span class="tag">Próximo</span>' : '');
  return `<article class="card ${cls}">
      <div class="card-topo">
        <h3>${fmtData(t)}</h3>
        <span>${esc(rotulo)}${tag}</span>
      </div>
      <div class="postos ${e.posicoes.length === 1 ? 'um' : ''}">
        ${e.posicoes.map((p, i) => {
          const nomes = (r.celulas[i] || []).filter(Boolean);
          return `<div class="posto ${nomes.length ? '' : 'vago'}"><small>${esc(p.nome)}</small><strong>${nomes.length ? nomes.map(esc).join(' – ') : 'Vago'}</strong></div>`;
        }).join('')}
      </div>
    </article>`;
}

function renderLista() {
  const e = escAtual();
  const h = hojeUTC();
  let itens;
  if (!e) {
    $('tituloEscala').textContent = 'Todos os cultos';
    itens = cultosDoMes(state.dados.escalas, state.ano, state.mes);
  } else {
    $('tituloEscala').textContent = e.nome;
    itens = datasDoPeriodo(e, state.ano, state.mes).map(t => ({ t, e }));
  }
  const proximo = (itens.find(x => x.t >= h) || {}).t;
  $('lista').innerHTML = itens.map(x =>
    cardHTML(x.e, x.t, h, proximo, e ? DIAS_CURTOS[x.e.dia] : x.e.rotulo)
  ).join('') || '<div class="vazio">Nenhum culto neste mês.</div>';
}

/* ---------- ADM ---------- */
function dataLinha(e, r) {
  return fmtData(toUTC(e.dataBase) + r * 7 * DIA_MS).slice(0, 5);
}

function nomesUnicos(ciclo) {
  const vistos = [];
  ciclo.flat(2).forEach(n => { if (n && !vistos.includes(n)) vistos.push(n); });
  return vistos;
}

function blocoCiclo(e) {
  return `
      <div class="tabela-wrap"><table class="ciclo">
        <thead><tr><th>Semana</th>${e.posicoes.map(p => `<th>${esc(p.nome)}</th>`).join('')}<th></th></tr></thead>
        <tbody>${e.ciclo.map((row, r) => `<tr>
          <td>${r + 1}<small class="dt">${dataLinha(e, r)}</small></td>
          ${e.posicoes.map((p, i) => `<td><input data-r="${r}" data-i="${i}" class="celula" value="${esc((row[i] || []).join(' - '))}"></td>`).join('')}
          <td><button class="mini perigo" data-del="${r}" title="Remover semana">✕</button></td></tr>`).join('')}
        </tbody></table></div>
      <button class="sec" data-add="1">+ Adicionar semana</button>
      <details class="auto">
        <summary>Gerar rodízio automático</summary>
        <p class="ajuda">Um nome por linha, na ordem da Semana 1. Cada culto terá ${e.posicoes[0].vagas} irmão(s)
        e, a cada culto, a lista anda uma casa. Isso substitui o ciclo atual desta escala.</p>
        <textarea id="admNomes" rows="6">${esc(nomesUnicos(e.ciclo).join('\n'))}</textarea>
        <button class="sec" data-gerar="1">Gerar ciclo</button>
      </details>`;
}

function blocoGeral() {
  return `
    <h3>Exportar / Importar</h3>
    <div class="acoes">
      ${escAtual() ? `<button class="sec" id="admXlsx">Exportar Excel – ${esc(escAtual().curto)} ${state.ano}</button>` : ''}
      <button class="sec" id="admXlsxTodas">Exportar Excel – todos os cultos ${state.ano}</button>
      <button class="sec" id="admJson">Exportar JSON (backup)</button>
      <label class="sec arquivo">Importar JSON<input type="file" id="admImport" accept=".json,application/json" hidden></label>
    </div>
    <h3>Links diretos</h3>
    <div class="links">${[{ id: ID_TODOS, nome: 'Todos os cultos' }].concat(state.dados.escalas).map(x => {
      const url = `${location.origin}${location.pathname}?escala=${x.id}`;
      return `<div><span>${esc(x.nome)}</span><button class="mini" data-copy="${esc(url)}">Copiar link</button></div>`;
    }).join('')}</div>
    <h3>Senha do ADM</h3>
    <div class="acoes"><button class="sec" id="admPin">Trocar senha</button></div>`;
}

function renderAdm() {
  const box = $('adm');
  $('btnAdm').textContent = state.adm ? 'Sair do ADM' : 'ADM';
  if (!state.adm) { box.hidden = true; box.innerHTML = ''; return; }
  box.hidden = false;
  const e = escAtual();
  if (!e) {
    box.innerHTML = `
      <h2>Administração</h2>
      <p class="ajuda">Para editar os irmãos, abra a aba de uma escala (Quinta, Sábado, Domingo ou Jovens).</p>
      ${blocoGeral()}`;
    return;
  }
  box.innerHTML = `
    <h2>Administração — ${esc(e.nome)}</h2>
    <label class="campo">Data do 1º culto do ciclo (Semana 1)
      <input type="date" id="admBase" value="${esc(e.dataBase)}"></label>
    <p class="ajuda">Ciclo de ${e.ciclo.length} semana(s). Depois da última semana, volta para a Semana 1.
    Com 1 semana só, o mesmo irmão fica em todos os cultos.
    Dois irmãos no mesmo culto: separe com hífen (ex.: PIETRO - RAFAEL).</p>
    ${blocoCiclo(e)}
    <div class="acoes">
      <button class="pri" id="admSalvar">Salvar alterações</button>
      <button class="sec" id="admRestaurar">Restaurar original desta escala</button>
    </div>
    ${blocoGeral()}`;
}

/* lê o formulário para o objeto da escala */
function lerFormulario(e) {
  const base = $('admBase').value;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(base)) { alert('Informe uma data válida.'); return false; }
  if (new Date(toUTC(base)).getUTCDay() !== e.dia) {
    alert(`A data precisa ser uma ${['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'][e.dia]}.`);
    return false;
  }
  e.dataBase = base;
  const rows = e.ciclo.map(() => e.posicoes.map(() => []));
  document.querySelectorAll('#adm .celula').forEach(inp => {
    rows[+inp.dataset.r][+inp.dataset.i] = splitNomes(inp.value);
  });
  e.ciclo = rows;
  return true;
}

function persistir() { salvar(state.dados); render(); }

/* =========================================================
   EXPORTAÇÃO EXCEL (.xlsx gerado pelo próprio app — funciona offline)
   Cada mês começa com uma linha de cabeçalho na cor #d1fae5
   ========================================================= */
const COR_CABECALHO = 'D1FAE5';

function linhasEscala(e, ano) {
  const cab = ['Data'].concat(e.posicoes.map(p => p.nome));
  const out = [];
  for (let m = 0; m < 12; m++) {
    const datas = datasDoPeriodo(e, ano, m);
    if (!datas.length) continue;
    out.push({ cab: true, valores: cab });
    datas.forEach(t => {
      const r = escalaDoDia(e, t);
      out.push({ cab: false, valores: [fmtData(t)].concat(r.celulas.map(c => c.filter(Boolean).join(' - '))) });
    });
  }
  return out;
}

function linhasTodos(escalas, ano) {
  const out = [];
  for (let m = 0; m < 12; m++) {
    const itens = cultosDoMes(escalas, ano, m);
    if (!itens.length) continue;
    out.push({ cab: true, valores: ['Data', 'Culto', 'Som'] });
    itens.forEach(x => out.push({ cab: false, valores: [fmtData(x.t), x.e.rotulo, nomesDoDia(x.e, x.t)] }));
  }
  return out;
}

const xmlEsc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const nomeColuna = i => { let s = ''; i++; while (i) { const r = (i - 1) % 26; s = String.fromCharCode(65 + r) + s; i = Math.floor((i - 1) / 26); } return s; };

function planilhaXML(linhas, larguras) {
  const cols = larguras.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('');
  const rows = linhas.map((l, r) => `<row r="${r + 1}">${l.valores.map((v, c) =>
    `<c r="${nomeColuna(c)}${r + 1}" t="inlineStr"${l.cab ? ' s="1"' : ''}><is><t>${xmlEsc(v)}</t></is></c>`).join('')}</row>`).join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cols>${cols}</cols><sheetData>${rows}</sheetData></worksheet>`;
}

function arquivosXlsx(abas) {
  const nomesAbas = abas.map(a => a.nome.replace(/[\\/?*[\]:]/g, '').slice(0, 31));
  const f = {};
  f['[Content_Types].xml'] = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${abas.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`;
  f['_rels/.rels'] = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`;
  f['xl/workbook.xml'] = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${nomesAbas.map((n, i) => `<sheet name="${xmlEsc(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`;
  f['xl/_rels/workbook.xml.rels'] = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${abas.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${abas.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`;
  f['xl/styles.xml'] = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF${COR_CABECALHO}"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="0" fillId="2" borderId="0" xfId="0" applyFill="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  abas.forEach((a, i) => { f[`xl/worksheets/sheet${i + 1}.xml`] = planilhaXML(a.linhas, a.larguras); });
  return f;
}

const CRC_TAB = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
  return t;
})();
function crc32(b) { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC_TAB[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }

function zipar(arquivos) {
  const enc = new TextEncoder();
  const partes = [], central = [];
  let pos = 0;
  Object.keys(arquivos).forEach(nome => {
    const nb = enc.encode(nome), dados = enc.encode(arquivos[nome]), crc = crc32(dados);
    const lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true);
    lh.setUint16(12, 0x21, true);
    lh.setUint32(14, crc, true); lh.setUint32(18, dados.length, true); lh.setUint32(22, dados.length, true);
    lh.setUint16(26, nb.length, true);
    partes.push(new Uint8Array(lh.buffer), nb, dados);
    const ch = new DataView(new ArrayBuffer(46));
    ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true);
    ch.setUint16(14, 0x21, true);
    ch.setUint32(16, crc, true); ch.setUint32(20, dados.length, true); ch.setUint32(24, dados.length, true);
    ch.setUint16(28, nb.length, true); ch.setUint32(42, pos, true);
    central.push(new Uint8Array(ch.buffer), nb);
    pos += 30 + nb.length + dados.length;
  });
  const tamCentral = central.reduce((a, p) => a + p.length, 0);
  const fim = new DataView(new ArrayBuffer(22));
  const n = Object.keys(arquivos).length;
  fim.setUint32(0, 0x06054b50, true); fim.setUint16(8, n, true); fim.setUint16(10, n, true);
  fim.setUint32(12, tamCentral, true); fim.setUint32(16, pos, true);
  return new Blob(partes.concat(central, [new Uint8Array(fim.buffer)]),
    { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

function baixar(nome, blob) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = nome;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

function exportarExcel(abas, nomeArq) {
  try {
    baixar(nomeArq + '.xlsx', zipar(arquivosXlsx(abas)));
  } catch (err) {
    alert('Não foi possível gerar o Excel: ' + err.message);
  }
}

/* ---------- eventos ---------- */
document.addEventListener('click', ev => {
  const b = ev.target.closest('button');
  if (!b) return;
  const e = escAtual();

  if (b.classList.contains('aba')) {
    state.escId = b.dataset.id;
    localStorage.setItem(LAST_KEY, state.escId);
    history.replaceState(null, '', `?escala=${state.escId}`);
    render(); return;
  }
  if (b.dataset.copy) {
    navigator.clipboard?.writeText(b.dataset.copy).then(() => alert('Link copiado!'), () => prompt('Copie o link:', b.dataset.copy));
    return;
  }
  if (b.dataset.del !== undefined && e) {
    if (e.ciclo.length <= 1) return alert('O ciclo precisa ter pelo menos 1 semana.');
    if (!lerFormulario(e)) return;
    e.ciclo.splice(+b.dataset.del, 1); persistir(); return;
  }
  if (b.dataset.add !== undefined && e) {
    if (!lerFormulario(e)) return;
    e.ciclo.push(e.posicoes.map(() => [])); persistir(); return;
  }
  if (b.dataset.gerar !== undefined && e) {
    const nomes = $('admNomes').value.split('\n').map(x => x.trim()).filter(Boolean);
    if (!nomes.length) return alert('Informe os nomes.');
    if (!confirm(`Substituir o ciclo atual por um rodízio de ${nomes.length} irmão(s)?`)) return;
    if (!lerFormulario(e)) return;
    e.ciclo = gerarCiclo(nomes, e.posicoes); persistir(); return;
  }

  switch (b.id) {
    case 'btnPrev': if (--state.mes < 0) { state.mes = 11; state.ano--; } render(); break;
    case 'btnNext': if (++state.mes > 11) { state.mes = 0; state.ano++; } render(); break;
    case 'btnHoje': state.ano = new Date().getFullYear(); state.mes = new Date().getMonth(); render(); break;
    case 'btnAdm':
      if (state.adm) { state.adm = false; render(); break; }
      if (prompt('Senha do ADM:') === state.dados.pin) { state.adm = true; render(); $('adm').scrollIntoView({ behavior: 'smooth' }); }
      else alert('Senha incorreta.');
      break;
    case 'admSalvar': if (e && lerFormulario(e)) { persistir(); alert('Alterações salvas.'); } break;
    case 'admRestaurar': {
      if (!e) break;
      if (!confirm(`Restaurar "${e.nome}" para os dados originais? As alterações desta escala serão perdidas.`)) return;
      const orig = dadosPadrao().escalas.find(x => x.id === e.id);
      const i = state.dados.escalas.findIndex(x => x.id === e.id);
      state.dados.escalas[i] = orig; persistir(); break;
    }
    case 'admXlsx':
      if (e) exportarExcel([{ nome: e.curto, linhas: linhasEscala(e, state.ano), larguras: [12, 30] }],
        `Som_${e.curto}_${state.ano}`);
      break;
    case 'admXlsxTodas':
      exportarExcel([{ nome: 'Todos os cultos', linhas: linhasTodos(state.dados.escalas, state.ano), larguras: [12, 20, 30] }]
        .concat(state.dados.escalas.map(x => ({ nome: x.curto, linhas: linhasEscala(x, state.ano), larguras: [12, 30] }))),
        `Operadores_Som_${state.ano}`);
      break;
    case 'admJson':
      baixar(`som_backup_${fmtData(hojeUTC()).replace(/\//g, '-')}.json`,
        new Blob([JSON.stringify(state.dados, null, 2)], { type: 'application/json' }));
      break;
    case 'admPin': {
      const novo = prompt('Nova senha do ADM:');
      if (novo && novo.trim()) { state.dados.pin = novo.trim(); salvar(state.dados); alert('Senha alterada.'); }
      break;
    }
  }
});

document.addEventListener('change', ev => {
  if (ev.target.id !== 'admImport') return;
  const f = ev.target.files[0];
  if (!f) return;
  const rd = new FileReader();
  rd.onload = () => {
    try {
      const d = JSON.parse(rd.result);
      if (!d || !Array.isArray(d.escalas)) throw new Error('formato inválido');
      if (d.app !== APP_ID) throw new Error('este arquivo não é do app dos Operadores de Som');
      if (!confirm('Substituir todos os dados do app por este arquivo?')) return;
      state.dados = ajustarDados(d);
      if (state.escId !== ID_TODOS && !d.escalas.some(x => x.id === state.escId)) state.escId = ID_TODOS;
      persistir(); alert('Dados importados.');
    } catch (err) { alert('Arquivo JSON inválido: ' + err.message); }
  };
  rd.readAsText(f);
});

/* ---------- início ---------- */
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
render();
window.scrollTo(0, 0);

/* ---------- funcionamento offline e atualização (service-worker.js) ---------- */
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  let recarregando = false;
  const tinhaControle = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!tinhaControle || recarregando) return;
    recarregando = true;
    location.reload();
  });
  navigator.serviceWorker.register('service-worker.js', { updateViaCache: 'none' })
    .then(reg => {
      reg.update();
      document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update(); });
      setInterval(() => reg.update(), 30 * 60 * 1000);
    })
    .catch(err => console.warn('Service worker não registrado', err));
}

/* mostra a versão instalada (lida do nome do cache: escala-som-vN) */
if ('caches' in window) {
  caches.keys().then(ks => {
    const k = ks.filter(x => x.startsWith(CACHE_PREFIXO))
      .sort((a, b) => parseInt(a.slice(CACHE_PREFIXO.length)) - parseInt(b.slice(CACHE_PREFIXO.length))).pop();
    if (k && $('versao')) $('versao').textContent = 'Versão ' + k.replace(CACHE_PREFIXO, '');
  }).catch(() => {});
}

/* ---------- botão Instalar app ---------- */
(function instalarApp() {
  const btn = $('btnInstalar');
  if (!btn) return;
  const instalado = () => window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: window-controls-overlay)').matches || navigator.standalone === true;
  const ehIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const ehCelular = ehIOS || /android/i.test(navigator.userAgent);
  let pedido = null;

  if (instalado()) { btn.hidden = true; return; }
  btn.hidden = false;

  window.addEventListener('beforeinstallprompt', ev => {
    ev.preventDefault();
    pedido = ev;
  });

  btn.addEventListener('click', async () => {
    if (pedido) {
      pedido.prompt();
      const r = await pedido.userChoice;
      pedido = null;
      if (r.outcome === 'accepted') btn.hidden = true;
      return;
    }
    if (location.protocol === 'file:') {
      alert('Para instalar, abra o app pelo link do GitHub Pages (https://...).\n\nAberto direto do computador (arquivo local), o navegador não permite instalar.');
    } else if (ehIOS) {
      alert('Para instalar no iPhone/iPad:\n\n1. Toque no botão Compartilhar (quadrado com seta para cima) do Safari.\n2. Toque em "Adicionar à Tela de Início".\n3. Toque em "Adicionar".');
    } else if (ehCelular) {
      alert('Para instalar no Android:\n\nChrome: menu ⋮ → "Instalar app" ou "Adicionar à tela inicial".');
    } else {
      alert('Para instalar no PC:\n\n• Chrome: menu ⋮ → "Transmitir, salvar e compartilhar" → "Instalar página como app".\n• Edge: menu ⋯ → "Aplicativos" → "Instalar este site como um aplicativo".\n\nTambém aparece um ícone de instalar na barra de endereço.\nSe já estiver instalado, abra pelo atalho da Área de Trabalho ou do Menu Iniciar.');
    }
  });

  window.addEventListener('appinstalled', () => { btn.hidden = true; pedido = null; });
})();
