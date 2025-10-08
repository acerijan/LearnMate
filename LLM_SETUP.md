# LLM Configuration for LearnMate

## Qwen 2.5 Integration

LearnMate is configured to work with **Qwen 2.5** (or any OpenAI-compatible LLM API).

### Environment Variables

Configure the following environment variables:

```bash
# Required: API Key for your LLM provider
OPENAI_API_KEY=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

# Optional: Base URL for Qwen 2.5 or other OpenAI-compatible endpoints
# If using OpenAI directly, leave this unset
LLM_BASE_URL=https://your-qwen-endpoint.com/v1

# Optional: Model name (defaults to qwen2.5-72b-instruct)
LLM_MODEL=qwen2.5-72b-instruct
```

### Configuration Options

#### Option 1: Using Qwen 2.5 via Compatible API
```bash
OPENAI_API_KEY=your-qwen-api-key
LLM_BASE_URL=https://qwen-api-endpoint.com/v1
LLM_MODEL=qwen2.5-72b-instruct
```

#### Option 2: Using OpenAI Directly
```bash
OPENAI_API_KEY=your-openai-api-key
# Leave LLM_BASE_URL unset
LLM_MODEL=gpt-4o  # or any OpenAI model
```

#### Option 3: Using Local Qwen Deployment
```bash
OPENAI_API_KEY=dummy-key  # Some local deployments require a key
LLM_BASE_URL=http://localhost:8000/v1
LLM_MODEL=qwen2.5-72b-instruct
```

### Features Powered by LLM

1. **RAG-based Document Chat**: Ask questions about your documents and get AI-powered answers with citations
2. **Flashcard Generation**: Automatically generate study flashcards from document content
3. **Quiz Creation**: Create multiple-choice quizzes based on document material
4. **Study Guide Generation**: Automatically organize document content into structured study topics
5. **Document Summarization**: Get concise summaries of uploaded documents

### Academic Requirements

This implementation satisfies the BCA 6th Semester Project II requirements:
- **LLM Integration**: Qwen 2.5 (configurable via environment variables)
- **RAG Implementation**: Uses BST-indexed document content for context retrieval
- **Academic Algorithms**:
  - Binary Search Tree for document word indexing
  - A* Search for content navigation

### API Compatibility

The system uses the OpenAI SDK with configurable base URL, making it compatible with:
- Qwen 2.5 (recommended for academic project)
- OpenAI GPT models
- Local LLM deployments (via LM Studio, Ollama with OpenAI compatibility)
- Any OpenAI-compatible API endpoint
