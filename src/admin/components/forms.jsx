import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Button,
  Drawer,
  Group,
  MultiSelect,
  NumberInput,
  Select,
  Stack,
  Switch,
  TagsInput,
  Text,
  TextInput,
  Textarea,
  Title,
} from '@mantine/core';
import { DateTimePicker } from '@mantine/dates';
import { useForm } from '@mantine/form';
import { getHotkeyHandler } from '@mantine/hooks';
import { modals } from '@mantine/modals';
import { IconDeviceFloppy, IconTrash } from '@tabler/icons-react';
import dayjs from 'dayjs';
import { notifyError, notifySaved } from '../api.js';
import { ImageGallery, ImageInput } from './images.jsx';

/*
 * Fields are described as plain objects, e.g.
 *   { name: 'title', label: 'Title', required: true }
 *   { name: 'blurb', type: 'textarea', description: '…' }
 *   { name: 'status', type: 'select', options: [{ value, label }] }
 *   { section: 'CV only' }  ← a heading between fields
 * Types: text (default), textarea, lines, number, select, switch, tags, multiselect, image, images, datetime.
 */

const TEXTY = new Set([undefined, 'text', 'textarea', 'lines', 'image']);

/** Form values from a row: nulls become '' so text inputs stay controlled. */
export function toFormValues(fields, row = {}) {
  const out = {};
  for (const f of fields) {
    if (!f.name) continue;
    let v = row[f.name];
    if (v === undefined) v = f.default;
    if (TEXTY.has(f.type)) v = v ?? '';
    if (f.type === 'switch') v = !!v;
    if ((f.type === 'tags' || f.type === 'images' || f.type === 'multiselect') && !Array.isArray(v)) v = [];
    if (f.type === 'select' && f.numeric) v = v == null ? null : String(v);
    if (f.type === 'multiselect' && f.numeric) v = v.map(String);
    if (f.type === 'datetime') v = v ? dayjs(v).format('YYYY-MM-DD HH:mm:ss') : null;
    out[f.name] = v;
  }
  return out;
}

/** The API body from form values (undoes toFormValues). */
export function fromFormValues(fields, values) {
  const out = {};
  for (const f of fields) {
    if (!f.name || f.readOnly) continue;
    let v = values[f.name];
    if (f.type === 'select' && f.numeric) v = v == null || v === '' ? null : Number(v);
    if (f.type === 'multiselect' && f.numeric) v = v.map(Number);
    if (f.type === 'number' && v === '') v = null;
    if (f.type === 'datetime') v = v ? dayjs(v).toISOString() : null;
    out[f.name] = v;
  }
  return out;
}

export function FormField({ field: f, form }) {
  const common = {
    label: f.label,
    description: f.description,
    withAsterisk: f.required,
    placeholder: f.placeholder,
    disabled: f.disabled,
    ...form.getInputProps(f.name, f.type === 'switch' ? { type: 'checkbox' } : undefined),
  };
  switch (f.type) {
    case 'textarea':
      return <Textarea autosize minRows={f.minRows ?? 3} maxRows={18} {...common} />;
    case 'lines':
      return <Textarea autosize minRows={f.minRows ?? 3} maxRows={18} placeholder="One bullet point per line" {...common} />;
    case 'number':
      return <NumberInput min={f.min} max={f.max} step={f.step} prefix={f.prefix} suffix={f.suffix} allowDecimal={f.decimal ?? false} {...common} />;
    case 'select':
      return (
        <Select
          data={f.options}
          allowDeselect={!f.required}
          clearable={!f.required}
          searchable={f.searchable}
          nothingFoundMessage="Nothing found"
          renderOption={f.renderOption}
          {...common}
        />
      );
    case 'switch':
      return <Switch {...common} mt={4} />;
    case 'tags':
      return <TagsInput data={f.suggestions} clearable acceptValueOnBlur splitChars={[',']} {...common} />;
    case 'multiselect':
      return <MultiSelect data={f.options} searchable clearable hidePickedOptions nothingFoundMessage="Nothing found" {...common} />;
    case 'image':
      return <ImageInput {...common} extra={f.extra} />;
    case 'images':
      return <ImageGallery {...common} />;
    case 'datetime':
      return <DateTimePicker clearable valueFormat="D MMM YYYY, HH:mm" {...common} />;
    default:
      return <TextInput {...common} />;
  }
}

export function FormFields({ fields, form }) {
  return fields.map((f, i) =>
    f.section ? (
      <div key={`s${i}`} className="form-section">
        <Title order={5}>{f.section}</Title>
        {f.hint && (
          <Text size="xs" c="dimmed">
            {f.hint}
          </Text>
        )}
      </div>
    ) : f.render ? (
      <div key={f.name || i}>{f.render(form)}</div>
    ) : f.hidden?.(form.values) ? null : (
      <FormField key={f.name} field={f} form={form} />
    ),
  );
}

/** Shows server-side field errors on the form, or a notification for anything else. */
export function showErrors(form, error) {
  const fields = error?.fields || {};
  const known = Object.keys(fields).filter((k) => k in form.values);
  if (known.length) form.setErrors(Object.fromEntries(known.map((k) => [k, fields[k]])));
  notifyError(error, known.length ? 'Please fix the highlighted fields' : 'Could not save');
}

function confirmDiscard(onConfirm) {
  modals.openConfirmModal({
    title: 'Discard your changes?',
    children: <Text size="sm">You have unsaved changes in this form.</Text>,
    labels: { confirm: 'Discard', cancel: 'Keep editing' },
    confirmProps: { color: 'red' },
    onConfirm,
  });
}

export function confirmDelete({ title, message, onConfirm }) {
  modals.openConfirmModal({
    title,
    children: <Text size="sm">{message}</Text>,
    labels: { confirm: 'Delete', cancel: 'Cancel' },
    confirmProps: { color: 'red', leftSection: <IconTrash size={16} /> },
    onConfirm,
  });
}

/**
 * A side panel with a form for one row. `row` is null when creating.
 * Save with the button or Ctrl/⌘+S / Ctrl/⌘+Enter; closing with unsaved changes asks first.
 */
export function EditDrawer({ opened, onClose, title, fields, row, defaults, onSave, onDelete, deleteLabel, size = 'lg', intro }) {
  const creating = !row;
  const initial = useMemo(() => toFormValues(fields, row || defaults || {}), [fields, row, defaults]);
  const form = useForm({ initialValues: initial });
  const [saving, setSaving] = useState(false);
  const formRef = useRef(null);

  // Load the row each time the drawer opens on a (different) row.
  useEffect(() => {
    if (opened) {
      form.setInitialValues(initial);
      form.setValues(initial);
      form.clearErrors();
    }
  }, [opened, row?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const dirty = form.isDirty();
  const close = () => (dirty && !saving ? confirmDiscard(onClose) : onClose());

  const submit = async () => {
    if (saving) return;
    setSaving(true);
    try {
      await onSave(fromFormValues(fields, form.values));
      form.resetDirty();
      notifySaved(creating ? 'Created' : 'Saved');
      onClose();
    } catch (e) {
      showErrors(form, e);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer
      opened={opened}
      onClose={close}
      position="right"
      size={size}
      title={<Text fw={700} size="lg">{title}</Text>}
      padding="lg"
      closeButtonProps={{ 'aria-label': 'Close' }}
    >
      <form
        ref={formRef}
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        onKeyDown={getHotkeyHandler([
          ['mod+S', submit],
          ['mod+Enter', submit],
        ])}
      >
        <Stack gap="md" pb={80}>
          {intro && (
            <Alert variant="light" color="gray" p="xs">
              {intro}
            </Alert>
          )}
          <FormFields fields={fields} form={form} />
        </Stack>
        <Group justify="space-between" className="drawer-footer">
          <Group gap="xs">
            <Button type="submit" loading={saving} leftSection={<IconDeviceFloppy size={16} />}>
              {creating ? 'Create' : 'Save'}
            </Button>
            <Button variant="default" onClick={close}>
              Cancel
            </Button>
            <Text size="xs" c="dimmed" visibleFrom="sm">
              Ctrl/⌘ + S
            </Text>
          </Group>
          {!creating && onDelete && (
            <Button
              variant="subtle"
              color="red"
              leftSection={<IconTrash size={16} />}
              onClick={() =>
                confirmDelete({
                  title: `Delete ${deleteLabel || 'this'}?`,
                  message: 'This can’t be undone.',
                  onConfirm: async () => {
                    try {
                      await onDelete();
                      notifySaved('Deleted');
                      onClose();
                    } catch (e) {
                      notifyError(e, 'Could not delete');
                    }
                  },
                })
              }
            >
              Delete
            </Button>
          )}
        </Group>
      </form>
    </Drawer>
  );
}
