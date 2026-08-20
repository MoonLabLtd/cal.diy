const DEMO_VARIABLES: Record<string, string> = {
  module_name: "demo-pr",
  description: "Generated code from template",
  branch: "demo-pr",
};

const BLOCK_TAG_REGEX = /\{%[^%]*%\}/g;
const VARIABLE_REGEX = /\{\{\s*[\w.]+\s*\}\}/g;
const PLACEHOLDER_REGEX = /\{\{\s*([\w.]+)\s*\}\}/g;

export function renderTemplate(templateContent: string): string {
  if (BLOCK_TAG_REGEX.test(templateContent)) {
    throw new Error("Template contains unsupported Jinja block syntax.");
  }

  const variables = [...(templateContent.match(VARIABLE_REGEX) ?? [])].map((match) =>
    match.replace(/\{\{|\}\}/g, "").trim()
  );

  for (const variable of variables) {
    if (!(variable in DEMO_VARIABLES)) {
      throw new Error(`Template contains unresolved variable: ${variable}`);
    }
  }

  let rendered = templateContent;
  rendered = rendered.replace(PLACEHOLDER_REGEX, (_match, name: string) => {
    if (!(name in DEMO_VARIABLES)) {
      throw new Error(`Template contains unresolved variable: ${name}`);
    }
    return DEMO_VARIABLES[name];
  });

  if (/\{\{/.test(rendered)) {
    throw new Error("Template contains unresolved variables.");
  }

  return rendered;
}