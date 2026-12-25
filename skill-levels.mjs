const unavailable = (value) => value == null || value === '' || ['—', '-', '無', '未公開', '刪除'].includes(String(value).trim());

export function levelFacts(skill, level) {
  const current = Number(level);
  if (!Number.isInteger(current) || current < 1 || current > skill.max) return { level: current, fields: [], reference: null, status: 'missing' };
  const fields = [];
  for (const panel of skill.officialPanels || []) {
    if (!['레벨', 'level', '等級'].includes(panel.axis)) continue;
    const index = current - (panel.from || 1);
    if (index < 0 || current > panel.to) continue;
    for (const stat of panel.stats) {
      const number = stat.after?.[index];
      const after = !unavailable(stat.afterText?.[index]) ? stat.afterText[index] : !unavailable(number) ? String(number) + (stat.unit || '') : null;
      if (after === null) continue;
      const before = stat.beforeText?.[index] ?? (stat.before?.[index] == null ? '未記載' : String(stat.before[index]) + (stat.unit || ''));
      if (!fields.some((f) => f.label === stat.label && f.after === after)) fields.push({ label: stat.label, before, after });
    }
  }
  const reference = skill.levels?.[current] || null;
  return { level: current, fields, reference, status: fields.length ? 'official' : reference ? 'reference' : 'missing' };
}

export function levelCoverage(skill) {
  const levels = Array.from({ length: skill.max }, (_, i) => levelFacts(skill, i + 1));
  return { total: skill.max, available: levels.filter((l) => l.status !== 'missing').length, official: levels.filter((l) => l.status === 'official').length, missing: levels.filter((l) => l.status === 'missing').map((l) => l.level) };
}
