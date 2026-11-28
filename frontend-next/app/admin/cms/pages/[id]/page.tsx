'use client';

import { useParams } from 'next/navigation';
import { CmsPageAdmin } from '../../../../../components/admin/cms/CmsAdmin';

export default function CmsPageBuilderRoute() {
  const params = useParams<{ id: string }>();
  return <CmsPageAdmin id={params.id} />;
}
