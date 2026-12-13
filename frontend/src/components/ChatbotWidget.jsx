import { useState } from 'react'
import { MessageCircle, X } from 'lucide-react'
import api from '../shared/api'

function ChatbotWidget() {
  const [isOpen, setIsOpen] = useState(false)
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: "Hi! I'm your Reddit AI assistant. Ask me anything about Reddit discussions!",
      sources: [],
    },
  ])
  const [loading, setLoading] = useState(false)
  const sendMessage = async (e) => {
    e.preventDefault()

    const question = input.trim()

    if (!question || loading) return

    // Display the user's question immediately
    setMessages((prev) => [
      ...prev,
      { role: 'user', content: question, sources: [] },
    ])

    setInput('')
    setLoading(true)

    try {
      const response = await api.post('/chatbot', { question })

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: response.data.answer,
          sources: response.data.sources || [],
        },
      ])
    } catch (error) {
      console.error('Chatbot request failed:', error)

      let errorText = 'Sorry, something went wrong. Please try again.'
      if (error.response?.status === 401) {
        errorText = 'Please log in to use the assistant.'
      } else if (error.response?.status === 429) {
        errorText = error.response.data.message
      }

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: errorText,
          sources: [],
        },
      ])
    } finally {
      setLoading(false)
    }
  }
  return (
    <div className="fixed bottom-5 right-5 z-50">
      {isOpen && (
        <div className="absolute bottom-16 right-0 flex h-[450px] w-[350px] flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-xl">

          {/* Header */}
          <div className="flex items-center justify-between bg-primary px-4 py-3 text-white">
            <div>
              <h3 className="font-semibold">Reddit AI Assistant</h3>
              <p className="text-xs opacity-90">
                Ask me about Reddit discussions
              </p>
            </div>

            <button
              onClick={() => setIsOpen(false)}
              aria-label="Close chatbot"
              className="rounded-full p-1 hover:bg-white/20"
            >
              <X size={20} />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {messages.map((message, index) => (
              <div
                key={index}
                className={`max-w-[85%] rounded-xl p-3 text-sm ${message.role === 'user'
                  ? 'ml-auto bg-primary text-white'
                  : 'bg-surface-hover text-text'
                  }`}
              >
                <p className="whitespace-pre-wrap">{message.content}</p>

                {message.sources?.length > 0 && (
                  <div className="mt-3 border-t border-border pt-2">
                    <p className="mb-1 text-xs font-semibold">Sources:</p>

                    {message.sources.map((source) => (
                      <div key={source.id} className="mb-1 text-xs opacity-80">
                        • {source.title} — r/{source.community}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="max-w-[85%] rounded-xl bg-surface-hover p-3 text-sm text-muted">
                Thinking...
              </div>
            )}
          </div>

          {/* Input */}
          <form onSubmit={sendMessage} className="flex gap-2 border-t border-border p-3">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask something..."
              disabled={loading}
              className="min-w-0 flex-1 rounded-full border border-border bg-page px-4 py-2 text-sm text-text outline-none focus:border-primary"
            />

            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="rounded-full bg-primary px-4 py-2 text-sm text-white transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              Send
            </button>
          </form>
        </div>
      )}

      {/* Floating toggle button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        aria-label={isOpen ? 'Close chatbot' : 'Open chatbot'}
        className="flex h-14 w-14 items-center justify-center rounded-full bg-primary text-white shadow-lg transition hover:scale-105 hover:bg-primary-hover"
      >
        {isOpen ? <X size={24} /> : <MessageCircle size={24} />}
      </button>
    </div>
  )
}

export default ChatbotWidget
