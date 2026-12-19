import { useResource } from '../data.jsx';
import { InlineList, PageHeader, SectionCard } from '../components/lists.jsx';

export default function Activities() {
  const activities = useResource('activities');
  return (
    <>
      <PageHeader
        title="Activities"
        description="Events and volunteering. Edit right in the list; changes save when you leave a field. Drag to reorder."
      />
      <SectionCard title="Activities">
        <InlineList
          res={activities}
          label={(a) => a.event}
          columns={[
            { name: 'year', placeholder: 'Year', width: 120 },
            { name: 'event', placeholder: 'Event', flex: 2 },
            { name: 'role', placeholder: 'Your role', flex: 1.5 },
          ]}
          addLabel="Add"
        />
      </SectionCard>
    </>
  );
}
