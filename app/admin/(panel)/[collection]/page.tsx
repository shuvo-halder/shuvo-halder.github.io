import { notFound } from 'next/navigation';
import ListEditor from '../../../../components/admin/ListEditor';
import SingleEditor from '../../../../components/admin/SingleEditor';
import { getCollection } from '../../../../lib/admin-config';

export default async function AdminSectionPage({ params: pendingParams }: { params: Promise<{ collection: string }> }) {
  const params = await pendingParams;
  const config = getCollection(params.collection);
  if (!config || config.hidden) notFound();
  return config.singleton ? (
    <SingleEditor key={config.key} config={config} />
  ) : (
    <ListEditor key={config.key} config={config} />
  );
}
