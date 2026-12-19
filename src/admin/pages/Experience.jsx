import { Badge, Group, Text } from '@mantine/core';
import { useResource } from '../data.jsx';
import { DrawerList, PageHeader } from '../components/lists.jsx';

export default function Experience() {
  const jobs = useResource('experience');
  const projects = useResource('projects');
  const projectOptions = (projects.items || []).map((p) => ({ value: String(p.id), label: `${p.title} (${p.year})` }));

  const fields = [
    { section: 'On the site' },
    { name: 'role', label: 'Role', required: true },
    { name: 'company', label: 'Company', description: 'As the site shows it (e.g. “at [Redacted]”)' },
    { name: 'year', label: 'Years', required: true, placeholder: '2020 – 2021' },
    { name: 'description', label: 'Description', type: 'textarea', required: true },
    { section: 'CV only', hint: 'Private: only the admin-only /cv page uses these.' },
    { name: 'cv_company', label: 'Real employer name', description: 'Shown on /cv in place of Company' },
    { name: 'cv_points', label: 'What you did there', type: 'lines', description: 'One bullet point per line, printed under the job' },
    {
      name: 'project_ids',
      label: 'Projects made here',
      type: 'multiselect',
      numeric: true,
      options: projectOptions,
      description: 'Listed under this job on /cv (also settable from each project)',
    },
  ];

  return (
    <>
      <PageHeader title="Experience" description="Your jobs, in the order the site lists them. Drag to reorder; click to edit." />
      <DrawerList
        res={jobs}
        noun="job"
        fields={fields}
        drawerSize={620}
        renderRow={(e) => (
          <div>
            <Group gap={6}>
              <Text fw={700}>{e.role}</Text>
              <Text c="dimmed">{e.company}</Text>
            </Group>
            <Group gap={6} mt={2}>
              <Text size="sm" c="dimmed">
                {e.year}
              </Text>
              {e.cv_company && (
                <Badge size="xs" variant="light" color="gray">
                  CV: {e.cv_company}
                </Badge>
              )}
              {e.project_ids.length > 0 && (
                <Badge size="xs" variant="light">
                  {e.project_ids.length} project{e.project_ids.length === 1 ? '' : 's'}
                </Badge>
              )}
            </Group>
          </div>
        )}
        toPayload={(values) => values}
      />
    </>
  );
}
