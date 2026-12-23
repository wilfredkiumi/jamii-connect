'use client'

import { surfaces } from '@/lib/surfaces'
import { PageHeader } from '@/components/layout/PageHeader'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Mail, MessageCircle, MapPin } from 'lucide-react'
import { toast } from 'sonner'

export default function ContactPage() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [website, setWebsite] = useState('') // honeypot, hidden from people

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, subject, message, website }),
      })
      if (!res.ok) {
        const body = await res.json().catch(() => null)
        if (res.status === 400 || res.status === 429) {
          toast.error(body?.error || 'Please check the form and try again.')
          return
        }
        throw new Error('Failed to send message')
      }
      toast.success('Thanks for reaching out! We will get back to you soon.')
      setName('')
      setEmail('')
      setSubject('')
      setMessage('')
    } catch {
      toast.error('Something went wrong. Please email us directly at hello@joinjamii.com')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="container mx-auto px-4 py-12 max-w-5xl">
      <PageHeader
        tone="terracotta"
        title="Get in touch"
        description="Questions, feedback, partnership ideas, or press enquiries: we'd love to hear from you."
      />

      <div className="grid gap-8 md:grid-cols-3">
        <Card className={`border-transparent ${surfaces.brown}`}>
          <CardHeader>
            <CardTitle className="flex items-center text-base">
              <Mail className="h-5 w-5 mr-3" />
              Email
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm">
              <a href="mailto:hello@joinjamii.com" className="hover:underline">
                hello@joinjamii.com
              </a>
            </p>
          </CardContent>
        </Card>
        <Card className={`border-transparent ${surfaces.gold}`}>
          <CardHeader>
            <CardTitle className="flex items-center text-base">
              <MessageCircle className="h-5 w-5 mr-3" />
              Community
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm">
              Join the conversation in our forums or reach out to a community lead.
            </p>
          </CardContent>
        </Card>
        <Card className={`border-transparent ${surfaces.forest}`}>
          <CardHeader>
            <CardTitle className="flex items-center text-base">
              <MapPin className="h-5 w-5 mr-3" />
              Based in
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm">
              London, UK — serving the diaspora worldwide.
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-10 max-w-2xl">
        <CardHeader>
          <CardTitle>Send us a message</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div aria-hidden="true" className="absolute -left-[9999px]" tabIndex={-1}>
              <label htmlFor="website">Leave this empty</label>
              <input
                id="website"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
              />
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  placeholder="Your name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="you@example.com"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="subject">Subject</Label>
              <Input
                id="subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                required
                placeholder="What's this about?"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="message">Message</Label>
              <Textarea
                id="message"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
                rows={6}
                placeholder="Tell us more..."
              />
            </div>
            <Button
              type="submit"
              disabled={submitting}
              className="bg-[var(--terracotta)] hover:bg-[var(--terracotta-dark)] text-white"
            >
              {submitting ? 'Sending...' : 'Send message'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
