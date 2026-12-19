'use client'

import { useParams } from 'next/navigation'
import { EditListing } from '@/components/features/listings/EditListing'
import { JobForm } from '@/components/features/listings/JobForm'
import type { Job } from '@/types/database'

export default function EditJobPage() {
  const { id } = useParams<{ id: string }>()
  return (
    <EditListing<Job & Record<string, unknown>> kind="job" id={id}>
      {(record) => <JobForm existing={record} />}
    </EditListing>
  )
}
