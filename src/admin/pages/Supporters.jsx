import { useState } from 'react';
import {
  ActionIcon,
  Badge,
  Button,
  Group,
  Paper,
  SegmentedControl,
  Switch,
  Table,
  Text,
  TextInput,
  Tooltip,
} from '@mantine/core';
import { IconPencil, IconPlus, IconSearch } from '@tabler/icons-react';
import dayjs from 'dayjs';
import { notifyError } from '../api.js';
import { useResource } from '../data.jsx';
import { EditDrawer } from '../components/forms.jsx';
import { Loading, PageHeader } from '../components/lists.jsx';

const PAGE = 100;

function fields(row) {
  const kofi = row?.source === 'kofi';
  return [
    { name: 'name', label: 'Name', required: true },
    {
      name: 'amount',
      label: 'Amount (USD)',
      type: 'number',
      decimal: true,
      min: 0,
      prefix: '$',
      disabled: kofi,
      description: kofi ? 'Comes from Ko-fi' : 'Leave empty to only list the name (it then won’t count in top/recent)',
    },
    {
      name: 'created_at',
      label: 'Donated at',
      type: 'datetime',
      disabled: kofi,
      description: kofi ? 'Comes from Ko-fi' : 'Your local time. Empty: now',
    },
    { name: 'message', label: 'Message', type: 'textarea', minRows: 2 },
    { name: 'hidden', label: 'Hide from the site', type: 'switch', description: 'Also hidden from the public supporter endpoints' },
  ];
}

export default function Supporters() {
  const supporters = useResource('supporters', { prepend: true });
  const [query, setQuery] = useState('');
  const [show, setShow] = useState('all');
  const [limit, setLimit] = useState(PAGE);
  const [editing, setEditing] = useState(null);

  const items = supporters.items || [];
  const q = query.trim().toLowerCase();
  const shown = items.filter(
    (s) =>
      (show === 'all' || (show === 'hidden' ? s.hidden : s.source === show)) &&
      (!q || s.name.toLowerCase().includes(q) || (s.message || '').toLowerCase().includes(q)),
  );
  const row = editing && editing !== 'new' ? items.find((s) => s.id === editing.id) : null;
  const total = items.filter((s) => !s.hidden && s.amount && s.currency === 'USD').reduce((n, s) => n + s.amount, 0);

  const setHidden = async (s, hidden) => {
    try {
      await supporters.update(s.id, { hidden });
    } catch (e) {
      notifyError(e, 'Could not save');
    }
  };

  return (
    <>
      <PageHeader
        title="Supporters"
        description="Ko-fi donations arrive automatically; add anyone else by hand. Hidden supporters are counted but never named."
      >
        <Button leftSection={<IconPlus size={16} />} onClick={() => setEditing('new')}>
          Add supporter
        </Button>
      </PageHeader>
      {!supporters.items ? (
        <Loading error={supporters.error} onRetry={supporters.reload} />
      ) : (
        <>
          <Group mb="sm" gap="sm">
            <TextInput
              placeholder="Search names and messages"
              leftSection={<IconSearch size={16} />}
              value={query}
              onChange={(e) => (setQuery(e.currentTarget.value), setLimit(PAGE))}
              flex={1}
              miw={200}
              maw={360}
            />
            <SegmentedControl
              value={show}
              onChange={(v) => (setShow(v), setLimit(PAGE))}
              data={[
                { value: 'all', label: `All (${items.length})` },
                { value: 'kofi', label: 'Ko-fi' },
                { value: 'manual', label: 'Manual' },
                { value: 'hidden', label: `Hidden (${items.filter((s) => s.hidden).length})` },
              ]}
            />
            <Text size="sm" c="dimmed" ml="auto">
              ${total.toFixed(2)} USD from visible supporters
            </Text>
          </Group>
          <Paper withBorder radius="md">
            <Table.ScrollContainer minWidth={720}>
              <Table highlightOnHover verticalSpacing="xs">
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Name</Table.Th>
                    <Table.Th>Source</Table.Th>
                    <Table.Th ta="right">Amount</Table.Th>
                    <Table.Th>Date</Table.Th>
                    <Table.Th>Message</Table.Th>
                    <Table.Th>Hidden</Table.Th>
                    <Table.Th w={40} />
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {shown.slice(0, limit).map((s) => (
                    <Table.Tr key={s.id} style={{ cursor: 'pointer', opacity: s.hidden ? 0.55 : 1 }} onClick={() => setEditing(s)}>
                      <Table.Td fw={600}>
                        {s.name}
                        {!s.is_public && (
                          <Tooltip label="Chose to donate privately on Ko-fi: counted, never named" withArrow>
                            <Badge size="xs" variant="light" color="gray" ml={6}>
                              private
                            </Badge>
                          </Tooltip>
                        )}
                      </Table.Td>
                      <Table.Td>
                        <Badge size="sm" variant="light" color={s.source === 'kofi' ? 'blue' : 'gray'}>
                          {s.source === 'kofi' ? 'Ko-fi' : 'Manual'}
                        </Badge>
                      </Table.Td>
                      <Table.Td ta="right" ff="monospace">
                        {s.amount != null ? `${s.amount.toFixed(2)} ${s.currency || ''}` : '—'}
                      </Table.Td>
                      <Table.Td c="dimmed" style={{ whiteSpace: 'nowrap' }}>
                        {dayjs(s.created_at).format('D MMM YYYY')}
                      </Table.Td>
                      <Table.Td maw={320}>
                        <Text size="sm" truncate c={s.message ? undefined : 'dimmed'}>
                          {s.message || '—'}
                        </Text>
                      </Table.Td>
                      <Table.Td onClick={(e) => e.stopPropagation()}>
                        <Switch size="sm" checked={s.hidden} onChange={(e) => setHidden(s, e.currentTarget.checked)} aria-label="Hidden" />
                      </Table.Td>
                      <Table.Td>
                        <ActionIcon variant="subtle" color="gray" aria-label="Edit">
                          <IconPencil size={16} />
                        </ActionIcon>
                      </Table.Td>
                    </Table.Tr>
                  ))}
                  {shown.length === 0 && (
                    <Table.Tr>
                      <Table.Td colSpan={7}>
                        <Text c="dimmed" ta="center" py="md" size="sm">
                          No supporters match.
                        </Text>
                      </Table.Td>
                    </Table.Tr>
                  )}
                </Table.Tbody>
              </Table>
            </Table.ScrollContainer>
          </Paper>
          {shown.length > limit && (
            <Group justify="center" mt="sm">
              <Button variant="default" onClick={() => setLimit((n) => n + PAGE)}>
                Show more ({shown.length - limit} left)
              </Button>
            </Group>
          )}
        </>
      )}
      <EditDrawer
        opened={editing !== null}
        onClose={() => setEditing(null)}
        title={row ? row.name : 'New supporter'}
        fields={fields(row)}
        row={row}
        intro={row?.source === 'kofi' ? 'This supporter came from Ko-fi: the amount and time are Ko-fi’s.' : undefined}
        deleteLabel={row ? `“${row.name}”` : undefined}
        onSave={(values) => (row ? supporters.update(row.id, values) : supporters.create(values))}
        onDelete={row ? () => supporters.remove(row.id) : undefined}
      />
    </>
  );
}
