import { DocumentList, type Document } from '@/components/DocumentList'
import { useQuery, useMutation } from '@tanstack/react-query'
import { apiRequest, queryClient } from '@/lib/queryClient'
import { DocumentUpload } from '@/components/DocumentUpload'
import { useLocation } from 'wouter'

export default function Documents() {
  const [, setLocation] = useLocation()
  const { data: documents = [], isLoading } = useQuery<Document[]>({
    queryKey: ['api', 'documents'],
  })

  const deleteMutation = useMutation({
    mutationFn: async (doc: Document) => {
      await apiRequest('DELETE', `/api/documents/${doc.id}`)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['api', 'documents'] })
    }
  })

  const handleDocumentView = (_document: Document) => {}

  const handleDocumentChat = (document: Document) => {
    setLocation(`/chat/${document.id}`)
  }

  const handleDocumentDownload = (_document: Document) => {}

  const handleDocumentDelete = (document: Document) => {
    deleteMutation.mutate(document)
  }

  const handleUpload = async (files: File[]) => {
    for (const file of files) {
      const form = new FormData()
      form.append('file', file)
      const res = await fetch('/api/documents/upload', {
        method: 'POST',
        body: form,
        credentials: 'include',
      })
      if (!res.ok) {
        const t = await res.text()
        throw new Error(t || 'Upload failed')
      }
    }
    queryClient.invalidateQueries({ queryKey: ['api', 'documents'] })
  }

  return (
    <div data-testid="page-documents" className="space-y-6">
      <DocumentUpload onFileUpload={handleUpload} />

      <DocumentList 
        documents={isLoading ? [] : documents}
        onDocumentView={handleDocumentView}
        onDocumentChat={handleDocumentChat}
        onDocumentDownload={handleDocumentDownload}
        onDocumentDelete={handleDocumentDelete}
      />
    </div>
  )
}