import { GalleryEditor } from '../../../../../components/admin/gallery/GalleryEditor';

type Props = { params: Promise<{ id: string }> };

export default async function EditGalleryAdminPage({ params }: Props) {
  const { id } = await params;
  return <GalleryEditor galleryId={id} />;
}
