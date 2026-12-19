'use client'

import { useParams } from 'next/navigation'
import { EditListing } from '@/components/features/listings/EditListing'
import { EventForm } from '@/components/features/listings/EventForm'
import type { Event } from '@/types/database'

export default function EditEventPage() {
  const { id } = useParams<{ id: string }>()
  return (
    <EditListing<Event & Record<string, unknown>> kind="event" id={id}>
      {(record) => <EventForm existing={record} />}
    </EditListing>
  )
}
