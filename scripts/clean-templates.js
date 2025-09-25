const fs = require('fs');
const path = require('path');

const templatesPath = path.join(__dirname, '..', 'data', 'templates', 'templates.json');

try {
  const templates = JSON.parse(fs.readFileSync(templatesPath, 'utf8'));

  const cleanedTemplates = templates.map(template => {
    if (template.htmlTemplate) {
      // Clean up HTML content - remove markdown code blocks if present
      const cleanedHtml = template.htmlTemplate
        .replace(/^```html\n?/, '')  // Remove starting ```html
        .replace(/\n?```$/, '')      // Remove ending ```
        .trim();

      return {
        ...template,
        htmlTemplate: cleanedHtml
      };
    }
    return template;
  });

  fs.writeFileSync(templatesPath, JSON.stringify(cleanedTemplates, null, 2));
  console.log('Templates cleaned successfully!');
  console.log(`Processed ${cleanedTemplates.length} templates`);
} catch (error) {
  console.error('Error cleaning templates:', error);
}