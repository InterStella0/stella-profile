import { Badge, Group, Text } from '@mantine/core';
import { useResource } from '../data.jsx';
import { DrawerList, PageHeader } from '../components/lists.jsx';

const FIELDS = [
  { name: 'degree', label: 'Degree / certificate', required: true },
  { name: 'org', label: 'School / issuer', required: true },
  { name: 'years', label: 'Years', required: true, placeholder: '2018 – 2020' },
  {
    name: 'certification',
    label: 'This is a professional certification',
    type: 'switch',
    description: '/cv names the certificate before the issuer and titles the section “Education & Certifications”',
  },
  { section: 'CV only', hint: 'Private: only the admin-only /cv page uses this.' },
  { name: 'cv_points', label: 'Details', type: 'lines', description: 'Coursework, results, thesis… one bullet point per line' },
];

export default function Education() {
  const schools = useResource('education');
  return (
    <>
      <PageHeader title="Education" description="Schools and certifications, in the order the site lists them." />
      <DrawerList
        res={schools}
        noun="entry"
        addLabel="Add education"
        fields={FIELDS}
        renderRow={(e) => (
          <div>
            <Group gap={6}>
              <Text fw={700}>{e.degree}</Text>
              {e.certification && (
                <Badge size="xs" variant="light" color="violet">
                  Certification
                </Badge>
              )}
            </Group>
            <Text size="sm" c="dimmed">
              {e.org} · {e.years}
            </Text>
          </div>
        )}
      />
    </>
  );
}
