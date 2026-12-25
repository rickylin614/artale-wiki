import { parse } from 'acorn';
import * as cheerio from 'cheerio';

export function extractOfficialPanels(html) {
  const $ = cheerio.load(html), records = new Map();
  let stream = '';
  for (const script of $('script')) {
    const source = $(script).text();
    if (!source.includes('__next_f.push')) continue;
    const ast = parse(source, { ecmaVersion: 'latest' });
    function read(node) {
      if (!node || typeof node !== 'object') return;
      if (node.type === 'CallExpression' && node.callee.object?.property?.name === '__next_f' && node.callee.property?.name === 'push' && node.arguments[0]?.type === 'ArrayExpression') {
        const [type, text] = node.arguments[0].elements;
        if (type?.value === 1 && typeof text?.value === 'string') stream += text.value;
      }
      for (const value of Object.values(node)) if (Array.isArray(value)) value.forEach(read); else if (value && typeof value === 'object') read(value);
    }
    read(ast);
  }
  for (const line of stream.split('\n')) {
    const colon = line.indexOf(':');
    if (colon < 0) continue;
    try { records.set(line.slice(0, colon), JSON.parse(line.slice(colon + 1))); } catch { /* Non-JSON Flight records are not needed. */ }
  }
  const result = new Map(), visited = new Set();
  function walk(node, skill = null) {
    if (typeof node === 'string' && /^\$L?[a-f0-9]+$/.test(node)) {
      const id = node.replace(/^\$L?/, ''), key = `${id}|${skill}`;
      if (!visited.has(key) && records.has(id)) { visited.add(key); walk(records.get(id), skill); }
      return;
    }
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node) && node[0] === '$' && node[3]?.id?.startsWith('skill-')) skill = node[3].id;
    if (!Array.isArray(node) && skill && node.panel?.stats) {
      const panel = node.panel;
      const facts = {
        title: panel.title, axis: panel.axis, from: panel.from, to: panel.to,
        stats: panel.stats.map((s) => ({ label: s.label, unit: s.unit, before: s.before || [], after: s.after || [], beforeText: s.beforeText || [], afterText: s.afterText || [] })),
      };
      const panels = result.get(skill) || [];
      if (!panels.some((p) => JSON.stringify(p) === JSON.stringify(facts))) panels.push(facts);
      result.set(skill, panels);
    }
    for (const value of Object.values(node)) walk(value, skill);
  }
  for (const record of records.values()) walk(record);
  return result;
}
