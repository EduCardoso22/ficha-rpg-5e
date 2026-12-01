import { Platform, Share } from 'react-native';

import { ATRIBUTO_NOMES, ATRIBUTOS, Ficha, PERICIAS } from '@/types/ficha';
import {
  bonusPericia,
  bonusProficiencia,
  bonusSalvaguarda,
  calcularCa,
  calcularPesoTotalKg,
  cdMagia,
  fmt,
  iniciativa,
  modificador,
  percepcaoPassiva,
} from '@/utils/calc';

function esc(texto: string | number | undefined | null): string {
  return String(texto ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export async function imprimirOuExportarFicha(f: Ficha) {
  const pb = bonusProficiencia(f.nivel);
  const cd = cdMagia(f);
  const caFinal = calcularCa(f);
  const pesoTotal = calcularPesoTotalKg(f.itensEquipamento);

  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const attrsHtml = ATRIBUTOS.map(
      (k) =>
        `<div class="box"><strong>${esc(ATRIBUTO_NOMES[k])}</strong><div class="big">${esc(fmt(modificador(f.atributos[k])))}</div><small>${esc(f.atributos[k])}</small></div>`,
    ).join('');

    const periciasHtml = PERICIAS.map(
      (p) =>
        `<div>${(f.pericias[p.key] ?? 0) > 0 ? '●' : '○'} <strong>${esc(fmt(bonusPericia(f, p.key)))}</strong> ${esc(p.nome)}</div>`,
    ).join('');

    const ataquesHtml = (f.ataques ?? [])
      .map(
        (a) =>
          `<tr><td><strong>${esc(a.nome)}</strong></td><td>${esc(a.bonus)}</td><td>${esc(a.dano)} ${esc(a.tipoDano)}</td><td>${esc(a.alcance || '-')}</td></tr>`,
      )
      .join('');

    const truques = f.conjurador?.truques ?? [];
    const circulosMagia = [1, 2, 3, 4, 5, 6, 7, 8, 9]
      .map((nv) => {
        const lista = f.conjurador?.magias?.[String(nv)] ?? [];
        if (!lista.length) return '';
        const sl = f.conjurador?.slots?.[String(nv)];
        return `<div><strong>${nv}o Círculo${sl?.total ? ` (${sl.total} espaços)` : ''}:</strong> ${lista.map((m) => esc(m.nome)).join(', ')}</div>`;
      })
      .filter(Boolean)
      .join('');

    const magiasSecHtml =
      truques.length > 0 || circulosMagia
        ? `<div class="sec">
            <h3>Grimório de Magias${cd ? ` (CD ${cd})` : ''}</h3>
            ${truques.length > 0 ? `<div><strong>Truques:</strong> ${truques.map((m) => esc(m.nome)).join(', ')}</div>` : ''}
            ${circulosMagia}
          </div>`
        : '';

    const html = `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>Fichas D&amp;D - ${esc(f.titulo)}</title>
  <style>
    body { font-family: Georgia, serif; color: #0F172A; margin: 24px; line-height: 1.45; }
    h1 { margin: 0 0 4px 0; color: #1E293B; }
    .sub { color: #475569; margin-bottom: 16px; }
    .grid6 { display: grid; grid-template-columns: repeat(6, 1fr); gap: 8px; margin-bottom: 14px; }
    .box { border: 1.5px solid #334155; border-radius: 10px; padding: 8px; text-align: center; }
    .big { font-size: 22px; font-weight: bold; font-family: monospace; }
    .cols { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    table { width: 100%; border-collapse: collapse; margin-top: 6px; font-size: 13px; }
    th, td { border-bottom: 1px solid #CBD5E1; padding: 5px; text-align: left; }
    .sec { border: 1px solid #CBD5E1; border-radius: 10px; padding: 12px; margin-bottom: 12px; break-inside: avoid; }
    h3 { margin: 0 0 8px 0; color: #3730A3; text-transform: uppercase; font-size: 12px; letter-spacing: 0.5px; }
    ul { margin: 6px 0 0 0; padding-left: 18px; }
  </style>
</head>
<body>
  <h1>${esc(f.titulo)}</h1>
  <div class="sub">${[f.raca, f.classe, f.subclasse, `Nível ${f.nivel}`, f.antecedente].filter(Boolean).map(esc).join(' · ')}</div>
  <div class="grid6">${attrsHtml}</div>
  <div class="grid6">
    <div class="box"><strong>PV</strong><div class="big">${esc(f.pv.atual)}/${esc(f.pv.total)}</div></div>
    <div class="box"><strong>CA</strong><div class="big">${esc(caFinal)}</div></div>
    <div class="box"><strong>Iniciativa</strong><div class="big">${esc(fmt(iniciativa(f)))}</div></div>
    <div class="box"><strong>Desloc.</strong><div class="big">${esc(f.deslocamento)}m</div></div>
    <div class="box"><strong>Proficiência</strong><div class="big">${esc(fmt(pb))}</div></div>
    <div class="box"><strong>Percep. Passiva</strong><div class="big">${esc(percepcaoPassiva(f))}</div></div>
  </div>
  <div class="cols">
    <div>
      <div class="sec">
        <h3>Testes de Resistência</h3>
        ${ATRIBUTOS.map((k) => `<div>${f.salvaguardas[k] ? '●' : '○'} <strong>${esc(fmt(bonusSalvaguarda(f, k)))}</strong> ${esc(ATRIBUTO_NOMES[k])}</div>`).join('')}
      </div>
      <div class="sec">
        <h3>Perícias</h3>
        ${periciasHtml}
      </div>
    </div>
    <div>
      <div class="sec">
        <h3>Ataques (${cd ? `CD Magia ${cd}` : 'Combate'})</h3>
        <table><thead><tr><th>Nome</th><th>Bônus</th><th>Dano</th><th>Alcance</th></tr></thead><tbody>${ataquesHtml}</tbody></table>
      </div>
      ${magiasSecHtml}
      <div class="sec">
        <h3>Equipamento e Moedas (Peso: ${esc(pesoTotal)} kg)</h3>
        <div><strong>Moedas:</strong> PC ${f.moedas?.pc ?? 0} · PP ${f.moedas?.pp ?? 0} · PE ${f.moedas?.pe ?? 0} · PO ${f.moedas?.po ?? 0} · PL ${f.moedas?.pl ?? 0}</div>
        <ul>${(f.itensEquipamento ?? []).map((i) => `<li><strong>${esc(i.nome)}</strong> (x${esc(i.qtd ?? 1)}${i.peso ? `, ${esc(i.peso)} kg` : ''}) ${i.descricao ? `- ${esc(i.descricao)}` : ''}</li>`).join('')}</ul>
      </div>
      <div class="sec">
        <h3>Habilidades, Traços e Talentos</h3>
        <ul>${(f.caracteristicas ?? []).map((c) => `<li><strong>${esc(c.nome)}</strong>${c.origem ? ` (${esc(c.origem)})` : ''}: ${esc(c.descricao ?? '')}</li>`).join('')}</ul>
      </div>
    </div>
  </div>
  <script>window.onload = () => window.print();</script>
</body>
</html>`;

    const win = window.open('', '_blank');
    if (win) {
      win.document.write(html);
      win.document.close();
    }
    return;
  }

  const resumoTexto = [
    `=== ${f.titulo} (${[f.raca, f.classe, `Nv ${f.nivel}`].filter(Boolean).join(' · ')}) ===`,
    `PV: ${f.pv.atual}/${f.pv.total} | CA: ${caFinal} | Inic: ${fmt(iniciativa(f))} | Desloc: ${f.deslocamento}m`,
    ATRIBUTOS.map((k) => `${ATRIBUTO_NOMES[k]}: ${f.atributos[k]} (${fmt(modificador(f.atributos[k]))})`).join(' | '),
  ].join('\n');

  await Share.share({ title: `Ficha - ${f.titulo}`, message: resumoTexto }).catch(() => {});
}
