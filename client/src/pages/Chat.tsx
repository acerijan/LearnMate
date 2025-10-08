import { ChatInterface } from '@/components/ChatInterface'
import { useRoute } from 'wouter'

export default function Chat() {
  const [, params] = useRoute('/chat/:documentId')
  const documentId = params?.documentId || 'default'
  const handleSendMessage = async (message: string) => {
    await fetch(`/api/chat/${documentId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: message }),
      credentials: 'include'
    })
  }

  return (
    <div className="space-y-6" data-testid="page-chat">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold">Document Chat</h1>
        <p className="text-muted-foreground">
          Ask questions about your uploaded documents and get AI-powered answers with citations.
        </p>
      </div>
      
      <ChatInterface onSendMessage={handleSendMessage} />
    </div>
  )
}