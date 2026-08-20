import { renderTemplate } from "@/modules/demo-pr/utils/template.renderer";

describe("renderTemplate", () => {
  it("should substitute known demo variables", () => {
    const rendered = renderTemplate("Hello {{module_name}} - {{description}}");
    expect(rendered).toBe("Hello demo-pr - Generated code from template");
  });

  it("should throw on unresolved variables", () => {
    expect(() => renderTemplate("Hello {{unknown_var}}")).toThrow("unresolved variable: unknown_var");
  });

  it("should throw on unsupported block syntax", () => {
    expect(() => renderTemplate("{% if x %}{% endif %}")).toThrow("unsupported Jinja block syntax");
  });
});