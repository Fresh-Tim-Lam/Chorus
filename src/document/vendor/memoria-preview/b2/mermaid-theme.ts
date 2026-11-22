/**
 * Memoria vendor B2 — Mermaid 主题配置
 * 上游：Memoria `src/memoria/ui/static/app/js/mermaid-theme.js`
 * commit：bcb5df957e6ca63ad938e12de4647d165dc12680
 * 原行范围：1-120
 * 许可：AGPL-3.0（LICENSE-MEMORIA-AGPL.txt）
 * 修改：TS 化；去掉全局 window 单例，改为纯 options(vars) 函数；保留 v11 配置要点。
 */
export interface MermaidThemeVars {
  background?: string;
  panel?: string;
  panel2?: string;
  nodeBorder?: string;
  nodeText?: string;
  line?: string;
  labelBg?: string;
  clusterBorder?: string;
  dark?: boolean;
}

export function mermaidThemeOptions(vars: MermaidThemeVars = {}): Record<string, unknown> {
  const bg = vars.background ?? '#1e1e1e';
  const panel = vars.panel ?? '#333333';
  const panel2 = vars.panel2 ?? '#252526';
  const nodeBorder = vars.nodeBorder ?? '#4c4c4c';
  const nodeText = vars.nodeText ?? '#cccccc';
  const line = vars.line ?? '#9a9a9a';
  const labelBg = vars.labelBg ?? bg;
  const clusterBorder = vars.clusterBorder ?? '#3c3c3c';
  return {
    startOnLoad: false,
    securityLevel: 'strict',
    suppressErrorRendering: true,
    theme: 'base',
    fontFamily: 'inherit',
    htmlLabels: false,
    themeVariables: {
      darkMode: vars.dark ?? true,
      background: bg,
      primaryColor: panel,
      primaryTextColor: nodeText,
      primaryBorderColor: nodeBorder,
      mainBkg: panel,
      nodeBorder,
      nodeTextColor: nodeText,
      textColor: nodeText,
      secondaryColor: panel2,
      secondaryTextColor: nodeText,
      secondaryBorderColor: nodeBorder,
      tertiaryColor: bg,
      tertiaryTextColor: nodeText,
      tertiaryBorderColor: clusterBorder,
      clusterBkg: 'rgba(255,255,255,0.03)',
      clusterBorder,
      lineColor: line,
      edgeLabelBackground: labelBg,
      labelBackground: labelBg,
      labelTextColor: nodeText,
      fontSize: '13px',
    },
    flowchart: { curve: 'basis', padding: 14, nodeSpacing: 42, rankSpacing: 48, diagramPadding: 6, useMaxWidth: true, htmlLabels: false },
    sequence: { useMaxWidth: true, actorMargin: 56, messageMargin: 34, mirrorActors: false },
    state: { useMaxWidth: true },
    class: { useMaxWidth: true },
    er: { useMaxWidth: true },
    gantt: { useMaxWidth: true },
  };
}
