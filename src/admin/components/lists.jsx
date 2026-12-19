import { useEffect, useState } from 'react';
import {
  ActionIcon,
  Alert,
  Box,
  Button,
  Card,
  Center,
  Group,
  Loader,
  NumberInput,
  Paper,
  Select,
  Stack,
  Text,
  TextInput,
  Title,
  Tooltip,
  UnstyledButton,
} from '@mantine/core';
import { IconAlertCircle, IconCheck, IconPlus, IconTrash } from '@tabler/icons-react';
import { notifyError } from '../api.js';
import { SortableList } from './Sortable.jsx';
import { EditDrawer } from './forms.jsx';

export function PageHeader({ title, description, children }) {
  return (
    <Group justify="space-between" align="flex-end" mb="lg" gap="sm">
      <div>
        <Title order={2}>{title}</Title>
        {description && (
          <Text c="dimmed" size="sm" mt={4} maw={720}>
            {description}
          </Text>
        )}
      </div>
      {children && <Group gap="xs">{children}</Group>}
    </Group>
  );
}

export function Loading({ error, onRetry }) {
  if (error) {
    return (
      <Alert color="red" icon={<IconAlertCircle />} title="Could not load this page">
        {error.message}{' '}
        {onRetry && (
          <Button size="compact-sm" variant="light" color="red" ml="xs" onClick={onRetry}>
            Retry
          </Button>
        )}
      </Alert>
    );
  }
  return (
    <Center h={200}>
      <Loader />
    </Center>
  );
}

export function EmptyState({ children }) {
  return (
    <Paper withBorder p="lg" radius="md" style={{ borderStyle: 'dashed' }}>
      <Text c="dimmed" ta="center" size="sm">
        {children}
      </Text>
    </Paper>
  );
}

/**
 * Rows you open in a side panel to edit; drag the handles to reorder.
 * `renderRow(item)` draws the row's content; `fields` describe the form.
 */
export function DrawerList({
  res,
  fields,
  renderRow,
  renderActions,
  title,
  noun = 'item',
  defaults,
  drawerSize,
  addLabel,
  emptyText,
  filter,
  intro,
  toPayload = (v) => v,
}) {
  const [editing, setEditing] = useState(null); // null: closed, 'new', or a row
  const items = res.items || [];
  const shown = filter ? items.filter(filter) : items;
  const row = editing && editing !== 'new' ? items.find((x) => x.id === editing.id) || editing : null;

  if (!res.items) return <Loading error={res.error} onRetry={res.reload} />;

  return (
    <>
      <Group justify="space-between" mb="sm">
        {title ? <Title order={4}>{title}</Title> : <span />}
        <Button leftSection={<IconPlus size={16} />} onClick={() => setEditing('new')}>
          {addLabel || `Add ${noun}`}
        </Button>
      </Group>
      <Stack gap={6}>
        {shown.length === 0 && <EmptyState>{emptyText || `No ${noun}s yet.`}</EmptyState>}
        <SortableList
          items={shown}
          disabled={!!filter && shown.length !== items.length}
          onReorder={res.reorder}
          renderItem={(item, handle) => (
            <Paper withBorder radius="md" className="list-row" data-clickable>
              <Group wrap="nowrap" gap="sm" px="xs" py={8}>
                {handle}
                <UnstyledButton className="list-row__main" onClick={() => setEditing(item)}>
                  {renderRow(item)}
                </UnstyledButton>
                {renderActions?.(item)}
              </Group>
            </Paper>
          )}
        />
      </Stack>
      <EditDrawer
        opened={editing !== null}
        onClose={() => setEditing(null)}
        title={row ? `Edit ${noun}` : `New ${noun}`}
        fields={fields}
        row={row}
        defaults={defaults}
        size={drawerSize}
        intro={intro}
        deleteLabel={`this ${noun}`}
        onSave={(values) => (row ? res.update(row.id, toPayload(values, row)) : res.create(toPayload(values, null)))}
        onDelete={row ? () => res.remove(row.id) : undefined}
      />
    </>
  );
}

/* ─── Inline-edited lists (skills, languages, links…) ───────────────────────
 * Each row's inputs save on their own: text when you leave the field (or press Enter),
 * dropdowns as soon as you pick. `columns`: [{ name, type: 'text'|'select'|'number', placeholder,
 * options, width, flex, suffix, min, max, renderOption, leftSection(value) }].
 */

function InlineInput({ col, value, onChange, onCommit, onEnter, error, size = 'sm', autoFocus }) {
  const common = {
    size,
    placeholder: col.placeholder,
    'aria-label': col.placeholder || col.name,
    error: error || undefined,
    w: col.width,
    flex: col.width ? undefined : (col.flex ?? 1),
    miw: 0,
    autoFocus,
  };
  if (col.type === 'select') {
    return (
      <Select
        data={col.options}
        value={value ?? null}
        allowDeselect={false}
        renderOption={col.renderOption}
        leftSection={col.leftSection?.(value)}
        onChange={(v) => {
          onChange(v);
          onCommit(v);
        }}
        comboboxProps={{ withinPortal: true }}
        {...common}
      />
    );
  }
  // Enter saves the row (by leaving the field), or adds it in the "add" row.
  const commitOnEnter = (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    if (onEnter) onEnter();
    else e.currentTarget.blur();
  };
  if (col.type === 'number') {
    return (
      <NumberInput
        value={value ?? ''}
        min={col.min}
        max={col.max}
        suffix={col.suffix}
        allowDecimal={col.decimal ?? false}
        step={col.step}
        onChange={onChange}
        onBlur={() => onCommit()}
        onKeyDown={commitOnEnter}
        {...common}
      />
    );
  }
  return (
    <TextInput
      value={value ?? ''}
      onChange={(e) => onChange(e.currentTarget.value)}
      onBlur={() => onCommit()}
      onKeyDown={commitOnEnter}
      leftSection={col.leftSection?.(value)}
      {...common}
    />
  );
}

function InlineRow({ item, columns, res, handle, siblings, label }) {
  const [draft, setDraft] = useState(item);
  const [status, setStatus] = useState(null); // 'saving' | 'saved' | null
  const [errors, setErrors] = useState({});
  useEffect(() => setDraft(item), [item]);
  useEffect(() => {
    if (status !== 'saved') return;
    const t = setTimeout(() => setStatus(null), 1200);
    return () => clearTimeout(t);
  }, [status]);

  const commit = async (name, value = draft[name]) => {
    if (value === item[name] || (value === '' && item[name] == null)) return;
    setStatus('saving');
    try {
      await res.update(item.id, { [name]: value === '' ? null : value });
      setErrors({});
      setStatus('saved');
    } catch (e) {
      setStatus(null);
      setErrors(e.fields || {});
      notifyError(e, 'Could not save');
      setDraft(item);
    }
  };

  return (
    <Group wrap="nowrap" gap={6} className="inline-row">
      {handle}
      {columns.map((col) => (
        <InlineInput
          key={col.name}
          col={col}
          value={draft[col.name]}
          error={errors[col.name]}
          onChange={(v) => setDraft((d) => ({ ...d, [col.name]: v }))}
          onCommit={(v) => commit(col.name, v)}
        />
      ))}
      <Box w={18} className="inline-row__status">
        {status === 'saving' && <Loader size={14} />}
        {status === 'saved' && <IconCheck size={16} color="var(--mantine-color-teal-6)" />}
      </Box>
      <Tooltip label="Delete" withArrow openDelay={400}>
        <ActionIcon
          variant="subtle"
          color="gray"
          aria-label="Delete"
          onClick={() => res.removeWithUndo(item, label(item), siblings, ['position', ...columns.map((c) => c.name), ...Object.keys(res.groupValues || {})].filter((f) => f in item))}
        >
          <IconTrash size={16} />
        </ActionIcon>
      </Tooltip>
    </Group>
  );
}

function AddRow({ columns, onAdd, addLabel }) {
  const blank = () => Object.fromEntries(columns.map((c) => [c.name, c.default ?? (c.type === 'select' ? c.options[0]?.value : '')]));
  const [draft, setDraft] = useState(blank);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState({});
  const [focusKey, setFocusKey] = useState(0);

  const submit = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await onAdd(draft);
      setDraft(blank());
      setErrors({});
      setFocusKey((k) => k + 1); // focus the first input again, for adding several in a row
    } catch (e) {
      setErrors(e.fields || {});
      notifyError(e, 'Could not add');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <Group wrap="nowrap" gap={6} className="inline-row inline-row--add" key={focusKey}>
        <Center w={28}>
          <IconPlus size={16} color="var(--mantine-color-dimmed)" />
        </Center>
        {columns.map((col, i) => (
          <InlineInput
            key={col.name}
            col={{ ...col, placeholder: col.placeholder }}
            value={draft[col.name]}
            error={errors[col.name]}
            autoFocus={focusKey > 0 && i === columns.findIndex((c) => c.type !== 'select')}
            onChange={(v) => setDraft((d) => ({ ...d, [col.name]: v }))}
            onCommit={() => {}}
            onEnter={submit}
          />
        ))}
        <Button type="submit" size="sm" variant="light" loading={busy} px="sm">
          {addLabel || 'Add'}
        </Button>
      </Group>
    </form>
  );
}

/**
 * A list edited in place. `group` ({ field, value }) shows only rows of one group (e.g. a skill category)
 * and adds new rows to it.
 */
export function InlineList({ res, columns, group, label = (item) => item[columns[0].name], addLabel, emptyText }) {
  if (!res.items) return <Loading error={res.error} onRetry={res.reload} />;
  const items = group ? res.items.filter((x) => x[group.field] === group.value) : res.items;
  const groupValues = group ? { [group.field]: group.value } : {};
  return (
    <Stack gap={6}>
      {items.length === 0 && (
        <Text size="sm" c="dimmed" px="xs">
          {emptyText || 'Nothing here yet.'}
        </Text>
      )}
      <SortableList
        items={items}
        onReorder={res.reorder}
        renderItem={(item, handle) => (
          <InlineRow
            item={item}
            columns={columns}
            res={{ ...res, groupValues }}
            handle={handle}
            siblings={items}
            label={label}
          />
        )}
      />
      <AddRow columns={columns} addLabel={addLabel} onAdd={(draft) => res.create({ ...draft, ...groupValues })} />
    </Stack>
  );
}

export function SectionCard({ title, description, icon, children, ...rest }) {
  return (
    <Card withBorder radius="md" padding="md" {...rest}>
      <Group gap="xs" mb={description ? 2 : 'sm'}>
        {icon}
        <Title order={4}>{title}</Title>
      </Group>
      {description && (
        <Text size="xs" c="dimmed" mb="sm">
          {description}
        </Text>
      )}
      {children}
    </Card>
  );
}
