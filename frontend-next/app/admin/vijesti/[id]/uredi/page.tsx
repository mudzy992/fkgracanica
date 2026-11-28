import { NewsEditor } from '../../../../../components/admin/news/NewsEditor';

type Props = { params: Promise<{ id: string }> };

export default async function EditNewsAdminPage({ params }: Props) {
  const { id } = await params;
  return <NewsEditor newsId={id} />;
}
