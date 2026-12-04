import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'

const CHAT_KEY = 'zahlouk:chat_messages'

const readMessages = () => {
  try {
    return JSON.parse(localStorage.getItem(CHAT_KEY) || '[]')
  } catch {
    return []
  }
}

const writeMessages = (messages) => {
  try {
    localStorage.setItem(CHAT_KEY, JSON.stringify(messages))
  } catch {
    /* ignore */
  }
}

export default function Chat() {
  const { user } = useAuth()
  const [messages, setMessages] = useState(() => readMessages())
  const [input, setInput] = useState('')

  useEffect(() => {
    const sync = () => setMessages(readMessages())
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  const sendMessage = () => {
    const trimmed = input.trim()
    if (!trimmed) return
    const name = user ? user.name : 'Anonyme'
    const newMessage = {
      id: Date.now(),
      name,
      text: trimmed,
      date: new Date().toLocaleTimeString(),
    }
    const updated = [...messages, newMessage]
    setMessages(updated)
    setInput('')
    writeMessages(updated)
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-6 h-96 overflow-y-auto space-y-3">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex items-start gap-3 ${user && m.name === user.name ? 'text-right' : ''}`}
          >
            <div className={`p-3 rounded-xl max-w-[80%] ${
              user && m.name === user.name
                ? 'bg-foam text-abyss'
                : 'bg-white/5 text-white/80'
            }`}
            >
              <p className="text-sm line-clamp-3">{m.text}</p>
              <p className="text-[10px] text-white/40 mt-1">{m.name} · {m.date}</p>
            </div>
          </div>
        ))}

        {messages.length === 0 && (
          <p className="text-xs text-white/40 text-center py-8">
            Aucune conversation pour le moment.
          </p>
        )}
      </div>

      <div className="p-3 border-t border-white/6 bg-white/5">
        <div className="flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Écrire un message..."
            className="flex-1 rounded-xl border border-white/15 px-3 py-2 text-sm focus:outline-none focus:border-foam"
            maxLength={200}
          />
          <button
            onClick={sendMessage}
            disabled={!input.trim()}
            className="rounded-full bg-foam px-4 py-2 text-sm disabled:opacity-50"
          >
            Envoyer
          </button>
        </div>
      </div>
    </div>
  )
}