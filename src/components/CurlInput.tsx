'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Loader2 } from 'lucide-react';

interface CurlInputProps {
  onSubmit: (curl: string) => void;
  isLoading?: boolean;
}

export function CurlInput({ onSubmit, isLoading }: CurlInputProps) {
  const [value, setValue] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (value.trim()) {
      onSubmit(value.trim());
    }
  };

  const exampleCurl = `curl https://jsonplaceholder.typicode.com/users`;

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-3xl mx-auto space-y-4">
      <div className="space-y-2">
        <label htmlFor="curl-input" className="text-sm font-medium leading-none">
          cURL Command
        </label>
        <Textarea
          id="curl-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="curl https://api.example.com/data"
          className="min-h-[120px] font-mono text-sm resize-none rounded-[1px]"
          disabled={isLoading}
        />
      </div>

      <div className="flex items-center justify-between">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setValue(exampleCurl)}
          className="text-xs"
        >
          Try example
        </Button>

        <Button
          type="submit"
          disabled={!value.trim() || isLoading}
          size="default"
        >
          {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {isLoading ? 'Executing' : 'Execute'}
        </Button>
      </div>
    </form>
  );
}