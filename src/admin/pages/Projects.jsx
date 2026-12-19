import { useMemo, useState } from 'react';
import {
  ActionIcon,
  Badge,
  Button,
  Group,
  Paper,
  SegmentedControl,
  Stack,
  Switch,
  Text,
  TextInput,
  Tooltip,
  UnstyledButton,
} from '@mantine/core';
import { IconBrandGithub, IconLink, IconLock, IconPlus, IconSearch, IconStar } from '@tabler/icons-react';
import { notifyError } from '../api.js';
import { options, useResource, useSession } from '../data.jsx';
import { SortableList } from '../components/Sortable.jsx';
import { EditDrawer } from '../components/forms.jsx';
import { EmptyState, Loading, PageHeader } from '../components/lists.jsx';
import { Thumb } from '../components/images.jsx';

const STATUS_COLORS = { active: 'teal', archived: 'gray', experiment: 'grape' };
export const jobLabel = (e) => [e.role, e.cv_company || e.company, e.year].filter(Boolean).join(' · ');

function projectFields({ statuses, tags, jobs }) {
  return [
    { section: 'Basics' },
    { name: 'title', label: 'Title', required: true },
    {
      name: 'year',
      label: 'Year',
      type: 'number',
      required: true,
      min: 1900,
      max: 2200,
    },
    { name: 'status', label: 'Status', type: 'select', required: true, options: statuses },
    { name: 'blurb', label: 'Blurb', type: 'textarea', required: true, minRows: 2, description: 'The short description on the card' },
    { name: 'tags', label: 'Tags', type: 'tags', suggestions: tags, description: 'Pick one other projects use, or type a new one and press Enter' },
    { section: 'Images', hint: 'Drag to reorder. The first one is the card’s cover.' },
    { name: 'images', type: 'images' },
    { section: 'Links' },
    { name: 'link', label: 'Live site / demo', placeholder: 'https://…', description: 'The Visit button' },
    { name: 'github', label: 'GitHub repo', placeholder: 'https://github.com/owner/repo', description: 'Its own button with the star count' },
    { section: 'Visibility' },
    {
      name: 'highlight',
      label: 'Highlight on the front page',
      type: 'switch',
      description: 'Shows it in “Highlight of my work”. Every project is listed on /projects either way',
    },
    {
      name: 'secret',
      label: 'Confidential',
      type: 'switch',
      description: 'Hidden from the featured list, with no Visit or GitHub link',
    },
    { section: 'CV only', hint: 'Private: only the admin-only /cv page uses these.' },
    {
      name: 'experience_id',
      label: 'Made at (employer)',
      type: 'select',
      numeric: true,
      searchable: true,
      options: jobs,
      placeholder: 'Personal project',
      description: '/cv lists it under that job',
    },
    {
      name: 'cv_description',
      label: 'CV description',
      type: 'textarea',
      minRows: 3,
      description: 'The real description for the in-depth CV (blank lines split paragraphs). If empty, or the project is confidential, the CV uses the blurb',
    },
  ];
}

export default function Projects() {
  const session = useSession();
  const projects = useResource('projects');
  const jobs = useResource('experience');
  const [query, setQuery] = useState('');
  const [show, setShow] = useState('all');
  const [editing, setEditing] = useState(null);

  const items = projects.items || [];
  const allTags = useMemo(() => [...new Set(items.flatMap((p) => p.tags))].sort((a, b) => a.localeCompare(b)), [items]);
  const jobOptions = (jobs.items || []).map((e) => ({ value: String(e.id), label: jobLabel(e) }));
  const jobName = Object.fromEntries((jobs.items || []).map((e) => [e.id, jobLabel(e)]));
  const fields = projectFields({ statuses: options(session.enums.projectStatus), tags: allTags, jobs: jobOptions });

  const q = query.trim().toLowerCase();
  const shown = items.filter(
    (p) =>
      (show === 'all' || (show === 'highlight' ? p.highlight : !p.highlight)) &&
      (!q || p.title.toLowerCase().includes(q) || p.tags.some((t) => t.toLowerCase().includes(q))),
  );
  const filtered = shown.length !== items.length;
  const row = editing && editing !== 'new' ? items.find((p) => p.id === editing.id) : null;

  const toggle = async (p, field, value) => {
    try {
      await projects.update(p.id, { [field]: value });
    } catch (e) {
      notifyError(e, 'Could not save');
    }
  };

  return (
    <>
      <PageHeader
        title="Projects"
        description="Drag to set the order of the front page highlights. Click a project to edit it."
      >
        <Button leftSection={<IconPlus size={16} />} onClick={() => setEditing('new')}>
          New project
        </Button>
      </PageHeader>

      {!projects.items ? (
        <Loading error={projects.error} onRetry={projects.reload} />
      ) : (
        <>
          <Group mb="sm" gap="sm">
            <TextInput
              placeholder="Search titles and tags"
              leftSection={<IconSearch size={16} />}
              value={query}
              onChange={(e) => setQuery(e.currentTarget.value)}
              flex={1}
              miw={200}
              maw={360}
            />
            <SegmentedControl
              value={show}
              onChange={setShow}
              data={[
                { value: 'all', label: `All (${items.length})` },
                { value: 'highlight', label: `Highlights (${items.filter((p) => p.highlight).length})` },
                { value: 'other', label: 'Not highlighted' },
              ]}
            />
          </Group>
          <Stack gap={6}>
            {shown.length === 0 && <EmptyState>{items.length ? 'No projects match.' : 'No projects yet.'}</EmptyState>}
            <SortableList
              items={shown}
              disabled={filtered}
              onReorder={projects.reorder}
              renderItem={(p, handle) => (
                <Paper withBorder radius="md" className="list-row" data-clickable>
                  <Group wrap="nowrap" gap="sm" px="xs" py={8}>
                    {handle}
                    <UnstyledButton className="list-row__main" onClick={() => setEditing(p)}>
                      <Group wrap="nowrap" gap="md">
                        <Thumb src={p.images[0]} w={88} h={56} className="project-thumb" />
                        <div style={{ minWidth: 0 }}>
                          <Group gap={6} wrap="nowrap">
                            <Text fw={700} truncate>
                              {p.title}
                            </Text>
                            <Text c="dimmed" size="sm">
                              {p.year}
                            </Text>
                            {p.secret && (
                              <Tooltip label="Confidential" withArrow>
                                <IconLock size={15} color="var(--mantine-color-orange-6)" />
                              </Tooltip>
                            )}
                          </Group>
                          <Group gap={4} mt={4}>
                            <Badge size="xs" variant="light" color={STATUS_COLORS[p.status]}>
                              {p.status}
                            </Badge>
                            {p.tags.slice(0, 5).map((t) => (
                              <Badge key={t} size="xs" variant="outline" color="gray" visibleFrom="sm">
                                {t}
                              </Badge>
                            ))}
                            {p.tags.length > 5 && (
                              <Text size="xs" c="dimmed" visibleFrom="sm">
                                +{p.tags.length - 5}
                              </Text>
                            )}
                            {p.experience_id && jobName[p.experience_id] && (
                              <Text size="xs" c="dimmed" truncate maw={260} visibleFrom="sm">
                                · {jobName[p.experience_id]}
                              </Text>
                            )}
                          </Group>
                        </div>
                      </Group>
                    </UnstyledButton>
                    <Group gap={4} wrap="nowrap" visibleFrom="sm">
                      {p.github_stars != null && (
                        <Badge variant="light" color="yellow" leftSection={<IconStar size={11} />} size="sm">
                          {p.github_stars}
                        </Badge>
                      )}
                      {p.github && (
                        <ActionIcon component="a" href={p.github} target="_blank" variant="subtle" color="gray" aria-label="GitHub">
                          <IconBrandGithub size={16} />
                        </ActionIcon>
                      )}
                      {p.link && (
                        <ActionIcon component="a" href={p.link} target="_blank" variant="subtle" color="gray" aria-label="Live site">
                          <IconLink size={16} />
                        </ActionIcon>
                      )}
                    </Group>
                    <Tooltip label="Show on the front page" withArrow openDelay={300}>
                      <Switch
                        label="Highlight"
                        labelPosition="left"
                        size="sm"
                        checked={p.highlight}
                        onChange={(e) => toggle(p, 'highlight', e.currentTarget.checked)}
                        className="row-switch"
                      />
                    </Tooltip>
                  </Group>
                </Paper>
              )}
            />
          </Stack>
        </>
      )}

      <EditDrawer
        opened={editing !== null}
        onClose={() => setEditing(null)}
        title={row ? row.title : 'New project'}
        fields={fields}
        row={row}
        defaults={{ year: new Date().getFullYear(), status: 'active', highlight: true, images: [], tags: [] }}
        size={720}
        deleteLabel={row ? `“${row.title}”` : undefined}
        onSave={async (values) => {
          const saved = row ? await projects.update(row.id, values) : await projects.create(values);
          if ('experience_id' in values) jobs.reload(); // the job's project list changed
          return saved;
        }}
        onDelete={row ? () => projects.remove(row.id) : undefined}
      />
    </>
  );
}
