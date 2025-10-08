import { StudyGuide, type StudyTopic, type StudyGoal } from '@/components/StudyGuide'
import { useQuery, useMutation } from '@tanstack/react-query'
import { apiRequest, queryClient } from '@/lib/queryClient'
import { useRoute } from 'wouter'

export default function StudyGuidePage() {
  const [, params] = useRoute('/study-guide/:documentId')
  const documentId = params?.documentId || 'default'
  const { data: topics = [] } = useQuery<StudyTopic[]>({
    queryKey: ['api', 'study-topics', documentId],
  })

  const generateMutation = useMutation({
    mutationFn: async () => {
      await apiRequest('POST', `/api/study-topics/${documentId}/generate`, {})
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['api', 'study-topics', documentId] })
  })

  const updateMutation = useMutation({
    mutationFn: async ({ id, completed }: { id: string; completed: boolean }) => {
      await apiRequest('PATCH', `/api/study-topics/${id}`, { completed })
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['api', 'study-topics', documentId] })
  })

  const handleTopicClick = (topic: StudyTopic) => {
    updateMutation.mutate({ id: topic.id, completed: !topic.completed })
  }

  const handleCreateQuiz = (_topic: StudyTopic) => {}

  const handleCreateFlashcards = (_topic: StudyTopic) => {
    generateMutation.mutate()
  }

  const goals: StudyGoal[] = []

  return (
    <div data-testid="page-study-guide">
      <StudyGuide 
        topics={topics}
        goals={goals}
        onTopicClick={handleTopicClick}
        onCreateQuiz={handleCreateQuiz}
        onCreateFlashcards={handleCreateFlashcards}
      />
    </div>
  )
}