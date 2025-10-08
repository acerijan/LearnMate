import { FlashcardViewer, type Flashcard } from '@/components/FlashcardViewer'
import { useQuery, useMutation } from '@tanstack/react-query'
import { apiRequest, queryClient } from '@/lib/queryClient'
import { useRoute } from 'wouter'

export default function Flashcards() {
  const [, params] = useRoute('/flashcards/:documentId')
  const documentId = params?.documentId || 'default'
  const { data: cards = [] } = useQuery<Flashcard[]>({
    queryKey: ['api', 'flashcards', documentId],
  })

  const rateMutation = useMutation({
    mutationFn: async ({ card, rating }: { card: Flashcard; rating: 'easy' | 'medium' | 'hard' }) => {
      await apiRequest('PATCH', `/api/flashcards/${card.id}`, { difficulty: rating })
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['api', 'flashcards', documentId] })
  })

  const generateMutation = useMutation({
    mutationFn: async () => {
      await apiRequest('POST', `/api/flashcards/${documentId}/generate`, { count: 10 })
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['api', 'flashcards', documentId] })
  })

  const handleCardUpdate = (card: Flashcard, rating: 'easy' | 'medium' | 'hard') => {
    rateMutation.mutate({ card, rating })
  }

  const handleCreateNew = () => {
    generateMutation.mutate()
  }

  return (
    <div className="space-y-6" data-testid="page-flashcards">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold">Flashcards</h1>
        <p className="text-muted-foreground">
          Study with AI-generated flashcards based on your documents. Rate your performance to optimize review scheduling.
        </p>
      </div>
      
      <FlashcardViewer 
        cards={cards}
        onCardUpdate={handleCardUpdate}
        onCreateNew={handleCreateNew}
      />
    </div>
  )
}