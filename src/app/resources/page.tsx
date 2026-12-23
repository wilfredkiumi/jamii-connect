import { PageHeader } from '@/components/layout/PageHeader'
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { resources } from '@/lib/resources-data';
import { FileText, Download, ExternalLink, Lock } from 'lucide-react';

export default function ResourcesPage() {
  return (
    <div className="mx-auto max-w-7xl px-6 py-8">
      <PageHeader title="Settling in the UK: official guides" tone="forest" />

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {resources.map((resource) => (
          <Card key={resource.id} className="transition-colors hover:border-[var(--clay-300)]">
            <CardHeader>
              <CardTitle className="flex items-center">
                {resource.type === 'document' && <FileText className="mr-2 h-5 w-5 text-[var(--clay-500)]" />}
                {resource.type === 'template' && <Download className="mr-2 h-5 w-5 text-[var(--clay-500)]" />}
                {resource.type === 'link' && <ExternalLink className="mr-2 h-5 w-5 text-[var(--clay-500)]" />}
                {resource.title}
                {resource.adminOnly && (
                  <Badge variant="secondary" className="ml-2 bg-red-100 text-red-600">
                    <Lock className="h-3 w-3 mr-1" /> Admin only
                  </Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-[var(--clay-600)] dark:text-[var(--clay-300)] mb-4">{resource.description}</p>
              <div className="flex justify-between items-center text-sm text-[var(--clay-500)] dark:text-[var(--clay-400)]">
                <span>Category: {resource.category}</span>
                <a href={resource.link} target="_blank" rel="noopener noreferrer" className="text-[var(--terracotta)] hover:text-[var(--terracotta-dark)] dark:text-[var(--terracotta-light)] dark:hover:text-[var(--clay-200)] flex items-center">
                    Open guide <ExternalLink className="ml-1 h-4 w-4" />
                  </a>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
