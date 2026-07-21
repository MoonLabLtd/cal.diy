export function interpolateTemplate(template: string, variables: Record<string, string>): string {
  if (!template) return '';
  return template.replace(/\{(\w+)\}/g, (match, key) => {
    if (variables && Object.prototype.hasOwnProperty.call(variables, key)) {
      const val = variables[key] ?? '';
      return escapeHtml(val);
    }
    return '';
  });
}

function escapeHtml(unsafe: string): string {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
