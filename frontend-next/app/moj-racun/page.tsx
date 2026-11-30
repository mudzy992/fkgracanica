import type { Metadata } from 'next';
import { MemberPortalClient } from '../../components/member/MemberPortalClient';

export const metadata: Metadata = {
  title: 'Moj račun — FK Gračanica',
  description: 'Članski portal FK Gračanica — digitalna članska kartica, kupljene ulaznice i postavke računa.',
  robots: { index: false, follow: false },
};

export default function MojRacunPage() {
  return <MemberPortalClient />;
}
