'use client'

import { useParams } from 'next/navigation'
import { EditListing } from '@/components/features/listings/EditListing'
import { ServiceForm } from '@/components/features/listings/ServiceForm'
import type { Service } from '@/types/database'

export default function EditServicePage() {
  const { id } = useParams<{ id: string }>()
  return (
    <EditListing<Service & Record<string, unknown>> kind="service" id={id}>
      {(record) => <ServiceForm existing={record} />}
    </EditListing>
  )
}
