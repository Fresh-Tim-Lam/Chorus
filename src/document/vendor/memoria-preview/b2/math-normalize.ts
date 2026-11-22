/**
 * Memoria vendor B2 — 数学文本归一化
 * 上游：Memoria `src/memoria/ui/static/app/js/math-normalize.js`
 * commit：bcb5df957e6ca63ad938e12de4647d165dc12680
 * 原文件行数：约 140；本模块只保留 Unicode→TeX 与 legacy 行包裹的最小骨架
 * 许可：AGPL-3.0（LICENSE-MEMORIA-AGPL.txt）
 * 修改：TS 化；删除全局 window 对象，改为纯函数；未覆盖的启发式留 B3。
 */
const UNICODE_MAP: Readonly<Record<string, string>> = {
  'α': '\\alpha', 'β': '\\beta', 'γ': '\\gamma', 'δ': '\\delta', 'ε': '\\varepsilon',
  'θ': '\\theta', 'λ': '\\lambda', 'μ': '\\mu', 'π': '\\pi', 'ρ': '\\rho', 'σ': '\\sigma',
  'τ': '\\tau', 'φ': '\\phi', 'ω': '\\omega', 'Σ': '\\sum', 'Π': '\\prod',
  '∈': '\\in', '⊆': '\\subseteq', '∞': '\\infty', '·': '\\cdot', '×': '\\times',
  '√': '\\sqrt', '→': '\\to', '←': '\\leftarrow', '⇒': '\\Rightarrow',
  '≤': '\\le', '≥': '\\ge', '≠': '\\ne', '±': '\\pm',
};
const LEGACY_MATH_RE = /[=^_∈ΣΠγαβτελρσφω√·←→∞≤≥≠α-ω]|\\sum|\\prod|\\max|\\min|\\exp|\\log|\\sqrt/;

export function toLatex(raw: string): string {
  let text = String(raw ?? '');
  for (const [char, tex] of Object.entries(UNICODE_MAP)) text = text.split(char).join(tex);
  return text
    .replace(/\bsoftmax\s*\(/g, '\\mathrm{softmax}(')
    .replace(/\bexp\s*\(/g, '\\exp(')
    .replace(/\^T\b/g, '^{\\top}');
}

/** 仅处理无 $ 定界符、非标题/列表/代码/表格的 legacy 公式行；不拆已有 $$。 */
export function normalizeMathMarkdown(markdown: string): string {
  let inFence = false;
  let inDisplay = false;
  return String(markdown ?? '').split('\n').map((line) => {
    const text = line.trim();
    if (/^\s*(```|~~~)/.test(line)) { inFence = !inFence; return line; }
    if (inFence) return line;
    if (text === '$$') { inDisplay = !inDisplay; return line; }
    if (inDisplay) return line;
    if (!text || text === '$$' || /\$/.test(text)) return line;
    if (/^(#{1,6}\s|[-*+]\s|\d+\.\s|>|\||```|---)/.test(text)) return line;
    if (text.includes('<') || text.includes('>') || text.includes('![') || text.includes('[[') || text.includes('**')) return line;
    if (/javascript:|data:|https?:/i.test(text)) return line;
    if ((text.match(/[\u4e00-\u9fff]/g)?.length ?? 0) / text.length > 0.15) return line;
    if (!LEGACY_MATH_RE.test(text)) return line;
    return `$$${toLatex(text)}$$`;
  }).join('\n');
}
