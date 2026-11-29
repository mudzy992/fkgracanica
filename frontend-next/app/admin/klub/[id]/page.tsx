'use client';

import { useParams } from 'next/navigation';
import { ClubAdminHub } from '../../../../components/admin/clubs/ClubHub';

export default function ClubHubPage() {
  const params = useParams<{ id: string }>();
  return <ClubAdminHub clubId={params.id} />;
}
