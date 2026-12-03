import { notFound } from 'next/navigation';
import ListEditor from '../../../../components/admin/ListEditor';
import SingleEditor from '../../../../components/admin/SingleEditor';
import { getCollection } from '../../../../lib/admin-config';

export default function AdminSectionPage({ params }: { params: { collection: string } }) {
  const config = getCollection(params.collection);
  if (!config || config.hidden) notFound();
  return config.singleton ? (
    <SingleEditor key={config.key} config={config} />
  ) : (
    <ListEditor key={config.key} config={config} />
  );
}
