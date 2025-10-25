'use client'

import { useState, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { AlertCircle, Copy, Zap } from 'lucide-react'
import parseLLMJson from '@/utils/jsonParser'

interface PoemResponse {
  poem?: string
  title?: string
  theme?: string
  mood?: string
  stanza_count?: number
  line_count?: number
  formatted_poem?: string
  confidence?: number
  metadata?: {
    generation_time?: string
    model_used?: string
    creativity_level?: string
  }
  error?: string
}

interface CopyStatus {
  visible: boolean
  success: boolean
}

const AGENT_ID = '68fcfff5a39d463331e036dd'

export default function HomePage() {
  const [prompt, setPrompt] = useState('')
  const [loading, setLoading] = useState(false)
  const [poem, setPoem] = useState<PoemResponse | null>(null)
  const [copyStatus, setCopyStatus] = useState<CopyStatus>({ visible: false, success: false })
  const [error, setError] = useState('')
  const copyTimeoutRef = useRef<NodeJS.Timeout>()

  const generatePoem = async (e?: React.FormEvent) => {
    e?.preventDefault()

    if (!prompt.trim()) {
      setError('Please enter a theme, mood, or prompt')
      return
    }

    setLoading(true)
    setError('')

    try {
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: prompt.trim(),
          agent_id: AGENT_ID,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to generate poem')
      }

      const result = await response.json()

      if (!result.success) {
        setError(result.error || 'Failed to generate poem')
        setLoading(false)
        return
      }

      const poemData = parseLLMJson(JSON.stringify(result.response), {})

      if (!poemData.poem && !poemData.formatted_poem) {
        setError('Invalid response format from agent')
        setLoading(false)
        return
      }

      setPoem(poemData)
      setLoading(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      setLoading(false)
    }
  }

  const copyToClipboard = async () => {
    const textToCopy = poem?.formatted_poem || poem?.poem || ''

    if (!textToCopy) return

    try {
      await navigator.clipboard.writeText(textToCopy)
      setCopyStatus({ visible: true, success: true })

      if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current)
      copyTimeoutRef.current = setTimeout(() => {
        setCopyStatus({ visible: false, success: false })
      }, 2000)
    } catch (err) {
      setCopyStatus({ visible: true, success: false })
      if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current)
      copyTimeoutRef.current = setTimeout(() => {
        setCopyStatus({ visible: false, success: false })
      }, 2000)
    }
  }

  const generateAnother = () => {
    setPrompt('')
    setPoem(null)
    setError('')
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-green-50 to-blue-50 p-4 sm:p-6 lg:p-8">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 mb-2">
            Poem Generator
          </h1>
          <p className="text-gray-600 text-lg">
            Create beautiful poetry from any prompt
          </p>
        </div>

        {/* Input Card */}
        {!poem && (
          <Card className="mb-8 border-2 border-blue-200 shadow-lg">
            <CardHeader className="bg-gradient-to-r from-blue-50 to-green-50">
              <CardTitle className="text-gray-900">Your Inspiration</CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <form onSubmit={generatePoem} className="space-y-4">
                <div>
                  <label htmlFor="prompt" className="block text-sm font-medium text-gray-700 mb-2">
                    Theme, mood, or prompt
                  </label>
                  <Input
                    id="prompt"
                    value={prompt}
                    onChange={(e) => {
                      setPrompt(e.target.value)
                      setError('')
                    }}
                    placeholder="E.g., 'autumn melancholy', 'joy of discovery', 'stormy night'"
                    className="border-gray-300 focus:border-blue-500 focus:ring-blue-500 text-gray-900 placeholder:text-gray-500"
                    disabled={loading}
                  />
                </div>

                {error && (
                  <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded text-red-700 text-sm">
                    <AlertCircle size={18} className="flex-shrink-0" />
                    {error}
                  </div>
                )}

                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-gradient-to-r from-blue-500 to-green-500 hover:from-blue-600 hover:to-green-600 text-white font-semibold py-3 h-auto gap-2 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-2"
                >
                  <Zap size={20} />
                  {loading ? 'Generating...' : 'Generate Poem'}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Poem Card */}
        {poem && (
          <Card className="border-2 border-green-200 shadow-lg">
            <CardHeader className="bg-gradient-to-r from-green-50 to-blue-50 pb-4">
              <div>
                <p className="text-sm text-gray-600 mb-1">Generated Poem</p>
                <CardTitle className="text-gray-900">{poem.title || 'Untitled'}</CardTitle>
                {poem.theme || poem.mood ? (
                  <p className="text-sm text-gray-600 mt-2">
                    {poem.theme && `Theme: ${poem.theme}`}
                    {poem.theme && poem.mood ? ' • ' : ''}
                    {poem.mood && `Mood: ${poem.mood}`}
                  </p>
                ) : null}
              </div>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="mb-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
                <p className="text-gray-900 whitespace-pre-line leading-relaxed font-serif text-base">
                  {poem.formatted_poem || poem.poem}
                </p>
              </div>

              {poem.metadata && (
                <div className="mb-6 p-3 bg-gray-50 rounded text-xs text-gray-600 space-y-1">
                  {poem.metadata.model_used && (
                    <p>Model: {poem.metadata.model_used}</p>
                  )}
                  {poem.metadata.creativity_level && (
                    <p>Creativity: {poem.metadata.creativity_level}</p>
                  )}
                  {poem.confidence && (
                    <p>Confidence: {(poem.confidence * 100).toFixed(0)}%</p>
                  )}
                </div>
              )}

              <div className="space-y-2">
                <Button
                  onClick={copyToClipboard}
                  className="w-full bg-blue-500 hover:bg-blue-600 text-white font-semibold py-2 gap-2 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-2"
                >
                  <Copy size={18} />
                  {copyStatus.visible
                    ? copyStatus.success
                      ? 'Copied to Clipboard'
                      : 'Failed to Copy'
                    : 'Copy to Clipboard'}
                </Button>

                <Button
                  onClick={generateAnother}
                  className="w-full bg-green-500 hover:bg-green-600 text-white font-semibold py-2 gap-2 focus:outline-none focus:ring-2 focus:ring-green-400 focus:ring-offset-2"
                >
                  <Zap size={18} />
                  Generate Another Poem
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
