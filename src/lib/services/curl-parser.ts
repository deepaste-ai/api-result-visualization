import { ParsedRequest } from '@/types';

export class CurlParser {
  parse(curlCommand: string): ParsedRequest {
    if (!curlCommand || !curlCommand.trim()) {
      throw new Error('Empty curl command');
    }

    const cleanCommand = curlCommand.trim()
      .replace(/\\\s*\n\s*/g, ' ')  // Handle line continuations
      .replace(/\s+/g, ' ');
    if (!cleanCommand.toLowerCase().startsWith('curl')) {
      throw new Error('Invalid curl command');
    }

    const tokens = this.tokenize(cleanCommand);
    const result: ParsedRequest = {
      url: '',
      method: 'GET',
      headers: {},
      body: undefined,
      queryParams: {}
    };

    let i = 1;
    while (i < tokens.length) {
      const token = tokens[i];

      if (token === '-X' || token === '--request') {
        result.method = tokens[++i];
      } else if (token === '-H' || token === '--header') {
        const header = tokens[++i];
        const colonIndex = header.indexOf(':');
        if (colonIndex > 0) {
          const key = header.substring(0, colonIndex).trim();
          const value = header.substring(colonIndex + 1).trim();
          result.headers[key] = value;
        }
      } else if (token === '-d' || token === '--data' || token === '--data-raw') {
        result.body = tokens[++i];
        try {
          result.body = JSON.parse(result.body);
        } catch {
        }
      } else if (token === '--data-binary') {
        result.body = tokens[++i];
      } else if (token === '-u' || token === '--user') {
        const auth = tokens[++i];
        result.headers['Authorization'] = `Basic ${Buffer.from(auth).toString('base64')}`;
      } else if (!token.startsWith('-') && !result.url) {
        result.url = token.replace(/['"]/g, '');
      }
      i++;
    }

    if (!result.url) {
      throw new Error('URL not found in curl command');
    }

    const urlObj = new URL(result.url);
    urlObj.searchParams.forEach((value, key) => {
      result.queryParams![key] = value;
    });

    return result;
  }

  private tokenize(command: string): string[] {
    const tokens: string[] = [];
    let current = '';
    let inQuotes = false;
    let quoteChar = '';
    let escaped = false;

    for (let i = 0; i < command.length; i++) {
      const char = command[i];

      if (escaped) {
        current += char;
        escaped = false;
        continue;
      }

      if (char === '\\') {
        escaped = true;
        continue;
      }

      if ((char === '"' || char === "'") && (!inQuotes || char === quoteChar)) {
        if (inQuotes) {
          inQuotes = false;
          quoteChar = '';
        } else {
          inQuotes = true;
          quoteChar = char;
        }
        continue;
      }

      if (char === ' ' && !inQuotes) {
        if (current) {
          tokens.push(current);
          current = '';
        }
        continue;
      }

      current += char;
    }

    if (current) {
      tokens.push(current);
    }

    return tokens;
  }
}