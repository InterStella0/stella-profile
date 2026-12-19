import { useState } from 'react';
import {
  ActionIcon,
  Badge,
  Card,
  CopyButton,
  Group,
  SimpleGrid,
  Text,
  TextInput,
  Tooltip,
} from '@mantine/core';
import { Dropzone, IMAGE_MIME_TYPE } from '@mantine/dropzone';
import { IconCheck, IconCopy, IconExternalLink, IconPhotoPlus, IconSearch, IconTrash, IconUpload, IconX } from '@tabler/icons-react';
import dayjs from 'dayjs';
import { api, notifyError, notifySaved } from '../api.js';
import { useFetch, useUpload } from '../data.jsx';
import { confirmDelete } from '../components/forms.jsx';
import { EmptyState, Loading, PageHeader } from '../components/lists.jsx';
import { Thumb } from '../components/images.jsx';

export default function Media() {
  const media = useFetch('/media');
  const { upload, uploading } = useUpload();
  const [query, setQuery] = useState('');

  const onDrop = async (files) => {
    const saved = await upload(files);
    if (saved.length) {
      media.setData((m) => [...saved, ...(m || [])]);
      notifySaved(`Uploaded ${saved.length} image${saved.length === 1 ? '' : 's'}`);
    }
  };

  const remove = (m) =>
    confirmDelete({
      title: `Delete ${m.name}?`,
      message: m.used_by.length
        ? `It’s still used by: ${m.used_by.join(', ')}. Those spots will show a broken image.`
        : 'The file is deleted from the server. This can’t be undone.',
      onConfirm: async () => {
        try {
          await api.del(`/media/${m.id}`);
          media.setData((list) => list.filter((x) => x.id !== m.id));
          notifySaved('Deleted');
        } catch (e) {
          notifyError(e, 'Could not delete');
        }
      },
    });

  const q = query.trim().toLowerCase();
  const items = (media.data || []).filter((m) => !q || m.name.toLowerCase().includes(q));

  return (
    <>
      <PageHeader
        title="Media library"
        description="Every uploaded image. Image fields elsewhere can upload directly or pick from here."
      />
      <Dropzone
        onDrop={onDrop}
        accept={[...IMAGE_MIME_TYPE, 'image/svg+xml', 'image/avif']}
        loading={uploading > 0}
        radius="md"
        mb="md"
      >
        <Group justify="center" gap="md" mih={90} style={{ pointerEvents: 'none' }}>
          <Dropzone.Accept>
            <IconUpload size={36} />
          </Dropzone.Accept>
          <Dropzone.Reject>
            <IconX size={36} color="var(--mantine-color-red-6)" />
          </Dropzone.Reject>
          <Dropzone.Idle>
            <IconPhotoPlus size={36} color="var(--mantine-color-dimmed)" />
          </Dropzone.Idle>
          <div>
            <Text fw={600}>Drop images here or click to choose</Text>
            <Text size="sm" c="dimmed">
              PNG, JPG, GIF, WebP, AVIF or SVG, up to 20 MB each
            </Text>
          </div>
        </Group>
      </Dropzone>

      {media.data === undefined ? (
        <Loading error={media.error} onRetry={media.reload} />
      ) : (
        <>
          <TextInput
            placeholder="Search by file name"
            leftSection={<IconSearch size={16} />}
            value={query}
            onChange={(e) => setQuery(e.currentTarget.value)}
            maw={360}
            mb="sm"
          />
          {items.length === 0 && <EmptyState>{q ? 'Nothing matches.' : 'No uploads yet.'}</EmptyState>}
          <SimpleGrid cols={{ base: 2, sm: 3, md: 4, xl: 6 }} spacing="sm">
            {items.map((m) => (
              <Card key={m.id} withBorder radius="md" padding="xs">
                <Card.Section>
                  <Thumb src={m.url} w="100%" h={140} fit="contain" radius={0} />
                </Card.Section>
                <Text size="sm" fw={600} truncate mt="xs" title={m.name}>
                  {m.name}
                </Text>
                <Group justify="space-between" gap={4} wrap="nowrap">
                  <Text size="xs" c="dimmed">
                    {dayjs(m.uploaded_at).format('D MMM YYYY')}
                  </Text>
                  {m.used_by.length > 0 ? (
                    <Tooltip label={m.used_by.join('\n')} withArrow multiline maw={260} style={{ whiteSpace: 'pre-line' }}>
                      <Badge size="xs" variant="light" color="teal">
                        In use
                      </Badge>
                    </Tooltip>
                  ) : (
                    <Badge size="xs" variant="light" color="gray">
                      Unused
                    </Badge>
                  )}
                </Group>
                <Group gap={2} mt={6}>
                  <CopyButton value={m.url}>
                    {({ copied, copy }) => (
                      <Tooltip label={copied ? 'Copied' : 'Copy URL'} withArrow>
                        <ActionIcon variant="subtle" color={copied ? 'teal' : 'gray'} onClick={copy} aria-label="Copy URL">
                          {copied ? <IconCheck size={16} /> : <IconCopy size={16} />}
                        </ActionIcon>
                      </Tooltip>
                    )}
                  </CopyButton>
                  <Tooltip label="Open" withArrow>
                    <ActionIcon component="a" href={m.url} target="_blank" variant="subtle" color="gray" aria-label="Open">
                      <IconExternalLink size={16} />
                    </ActionIcon>
                  </Tooltip>
                  <Tooltip label="Delete" withArrow>
                    <ActionIcon variant="subtle" color="red" ml="auto" onClick={() => remove(m)} aria-label="Delete">
                      <IconTrash size={16} />
                    </ActionIcon>
                  </Tooltip>
                </Group>
              </Card>
            ))}
          </SimpleGrid>
        </>
      )}
    </>
  );
}
