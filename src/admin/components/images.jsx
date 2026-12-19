import { useEffect, useState } from 'react';
import {
  ActionIcon,
  Badge,
  Box,
  Button,
  Center,
  FileButton,
  Group,
  Image,
  Input,
  Loader,
  Modal,
  ScrollArea,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Tooltip,
  UnstyledButton,
} from '@mantine/core';
import { Dropzone, IMAGE_MIME_TYPE } from '@mantine/dropzone';
import {
  IconCheck,
  IconLibraryPhoto,
  IconPhoto,
  IconPhotoPlus,
  IconPlus,
  IconSearch,
  IconUpload,
  IconX,
} from '@tabler/icons-react';
import { api, notifyError } from '../api.js';
import { useUpload } from '../data.jsx';
import { SortableList } from './Sortable.jsx';

const ACCEPT = [...IMAGE_MIME_TYPE, 'image/svg+xml', 'image/avif'];
export const fileName = (url) => (url || '').split('/').pop();

/** An image that shows a placeholder instead of a broken icon when the URL doesn't load. */
export function Thumb({ src, w = 64, h = 48, fit = 'cover', radius = 'sm', className, ...rest }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  if (!src || failed) {
    return (
      <Center w={w} h={h} bg="var(--mantine-color-default-hover)" style={{ borderRadius: 6, flexShrink: 0 }} className={className} {...rest}>
        <Tooltip label={src ? `Not found: ${src}` : 'No image'} withArrow>
          <IconPhoto size={18} color={src ? 'var(--mantine-color-red-5)' : 'var(--mantine-color-dimmed)'} />
        </Tooltip>
      </Center>
    );
  }
  return (
    <Image
      src={src}
      w={w}
      h={h}
      fit={fit}
      radius={radius}
      onError={() => setFailed(true)}
      className={className ? `checker ${className}` : 'checker'}
      style={{ flexShrink: 0 }}
      {...rest}
    />
  );
}

/**
 * Pick images from the media library (and upload new ones there).
 * `extra` adds sections above the library: [{ title, urls: [...] }].
 */
export function MediaPicker({ opened, onClose, onPick, multiple = false, extra = [] }) {
  const [media, setMedia] = useState(null);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState([]);
  const { upload, uploading } = useUpload();

  useEffect(() => {
    if (!opened) return;
    setSelected([]);
    setQuery('');
    api.get('/media').then(setMedia, (e) => notifyError(e, 'Could not load the media library'));
  }, [opened]);

  const choose = (url) => {
    if (!multiple) {
      onPick([url]);
      onClose();
      return;
    }
    setSelected((s) => (s.includes(url) ? s.filter((u) => u !== url) : [...s, url]));
  };

  const onUpload = async (files) => {
    const saved = await upload(files);
    if (!saved.length) return;
    setMedia((m) => [...saved, ...(m || [])]);
    if (!multiple) {
      onPick([saved[0].url]);
      onClose();
    } else setSelected((s) => [...s, ...saved.map((x) => x.url)]);
  };

  const q = query.trim().toLowerCase();
  const library = (media || []).filter((m) => !q || m.name.toLowerCase().includes(q));
  const sections = [
    ...extra.map((s) => ({ ...s, urls: s.urls.filter((u) => !q || u.toLowerCase().includes(q)) })),
    { title: 'Uploads', urls: library.map((m) => m.url) },
  ];

  const tile = (url) => {
    const on = selected.includes(url);
    return (
      <UnstyledButton
        key={url}
        onClick={() => choose(url)}
        className="pick-tile"
        data-selected={on || undefined}
        title={url}
      >
        <Thumb src={url} w="100%" h={96} fit="contain" />
        <Text size="xs" c="dimmed" truncate mt={4}>
          {fileName(url)}
        </Text>
        {on && (
          <Badge className="pick-tile__check" size="sm" circle>
            {selected.indexOf(url) + 1}
          </Badge>
        )}
      </UnstyledButton>
    );
  };

  return (
    <Modal opened={opened} onClose={onClose} title="Choose an image" size="xl" scrollAreaComponent={ScrollArea.Autosize}>
      <Stack>
        <Group>
          <TextInput
            flex={1}
            placeholder="Search by file name"
            leftSection={<IconSearch size={16} />}
            value={query}
            onChange={(e) => setQuery(e.currentTarget.value)}
            data-autofocus
          />
          <FileButton onChange={onUpload} accept={ACCEPT.join(',')} multiple>
            {(props) => (
              <Button {...props} leftSection={<IconUpload size={16} />} loading={uploading > 0} variant="light">
                Upload new
              </Button>
            )}
          </FileButton>
        </Group>
        {media === null ? (
          <Center h={160}>
            <Loader />
          </Center>
        ) : (
          sections.map(
            (s) =>
              s.urls.length > 0 && (
                <div key={s.title}>
                  <Text fw={600} size="sm" mb="xs">
                    {s.title}
                  </Text>
                  <SimpleGrid cols={{ base: 3, sm: 5 }} spacing="xs">
                    {s.urls.map(tile)}
                  </SimpleGrid>
                </div>
              ),
          )
        )}
        {media && !sections.some((s) => s.urls.length) && (
          <Text c="dimmed" ta="center" py="lg">
            {q ? 'Nothing matches that search.' : 'No uploads yet. Use “Upload new”.'}
          </Text>
        )}
        {multiple && (
          <Group justify="flex-end" className="sticky-footer">
            <Button variant="default" onClick={onClose}>
              Cancel
            </Button>
            <Button
              disabled={!selected.length}
              leftSection={<IconCheck size={16} />}
              onClick={() => {
                onPick(selected);
                onClose();
              }}
            >
              Add {selected.length || ''} image{selected.length === 1 ? '' : 's'}
            </Button>
          </Group>
        )}
      </Stack>
    </Modal>
  );
}

/** A single image field: preview, upload, pick from the library, or type a path. Works with form.getInputProps. */
export function ImageInput({ label, description, error, withAsterisk, value, onChange, extra, previewSize = 88 }) {
  const [picking, setPicking] = useState(false);
  const { upload, uploading } = useUpload();
  const set = (v) => onChange(v ?? '');

  const onFiles = async (files) => {
    const saved = await upload(files);
    if (saved[0]) set(saved[0].url);
  };

  return (
    <Input.Wrapper label={label} description={description} error={error} withAsterisk={withAsterisk}>
      <Group align="flex-start" wrap="nowrap" mt={4} gap="sm">
        <Dropzone
          onDrop={onFiles}
          accept={ACCEPT}
          multiple={false}
          loading={uploading > 0}
          p={0}
          radius="md"
          className="image-input__drop"
          w={previewSize}
          h={previewSize}
        >
          <Thumb src={value} w={previewSize - 2} h={previewSize - 2} fit="cover" radius="md" />
        </Dropzone>
        <Stack gap={6} flex={1}>
          <TextInput
            value={value ?? ''}
            onChange={(e) => set(e.currentTarget.value)}
            placeholder="/uploads/photo.png"
            error={!!error}
          />
          <Group gap={6}>
            <FileButton onChange={(f) => f && onFiles([f])} accept={ACCEPT.join(',')}>
              {(props) => (
                <Button {...props} size="xs" variant="light" leftSection={<IconUpload size={14} />} loading={uploading > 0}>
                  Upload
                </Button>
              )}
            </FileButton>
            <Button size="xs" variant="default" leftSection={<IconLibraryPhoto size={14} />} onClick={() => setPicking(true)}>
              Choose from library
            </Button>
            {value && (
              <Button size="xs" variant="subtle" color="gray" onClick={() => set('')}>
                Clear
              </Button>
            )}
          </Group>
        </Stack>
      </Group>
      <MediaPicker opened={picking} onClose={() => setPicking(false)} onPick={([url]) => set(url)} extra={extra} />
    </Input.Wrapper>
  );
}

/**
 * A list of images: drag to reorder (the first is the cover), drop/paste/choose to upload,
 * or pick from the library. Works with form.getInputProps.
 */
export function ImageGallery({ label, description, error, value, onChange }) {
  const images = value || [];
  const [picking, setPicking] = useState(false);
  const [url, setUrl] = useState('');
  const { upload, uploading } = useUpload();

  const add = (urls) => onChange([...images, ...urls.filter((u) => u && !images.includes(u))]);
  const onFiles = async (files) => add((await upload(files)).map((m) => m.url));

  // Paste an image from the clipboard anywhere while this field is on screen.
  useEffect(() => {
    const onPaste = (e) => {
      const files = [...(e.clipboardData?.files || [])].filter((f) => f.type.startsWith('image/'));
      if (!files.length) return;
      e.preventDefault();
      onFiles(files);
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  });

  const addUrl = () => {
    if (url.trim()) add([url.trim()]);
    setUrl('');
  };

  return (
    <Input.Wrapper label={label} description={description} error={error}>
      <Box mt={6}>
        {images.length > 0 && (
          <SimpleGrid cols={{ base: 2, xs: 3, md: 4 }} spacing="xs" mb="xs">
            <SortableList
              grid
              items={images}
              getId={(u) => u}
              onReorder={onChange}
              renderItem={(src, handle, i) => (
                <div className="gallery-tile">
                  <Thumb src={src} w="100%" h={110} fit="cover" radius="md" />
                  <div className="gallery-tile__bar">
                    {handle}
                    <Text size="xs" truncate flex={1} title={src}>
                      {fileName(src)}
                    </Text>
                    <ActionIcon
                      size="sm"
                      variant="subtle"
                      color="red"
                      aria-label="Remove from this project"
                      onClick={() => onChange(images.filter((x) => x !== src))}
                    >
                      <IconX size={14} />
                    </ActionIcon>
                  </div>
                  {i === 0 && (
                    <Badge className="gallery-tile__cover" size="xs">
                      Cover
                    </Badge>
                  )}
                </div>
              )}
            />
          </SimpleGrid>
        )}
        <Dropzone onDrop={onFiles} accept={ACCEPT} loading={uploading > 0} radius="md" p="md">
          <Group justify="center" gap="xs" style={{ pointerEvents: 'none' }}>
            <Dropzone.Accept>
              <IconUpload size={22} />
            </Dropzone.Accept>
            <Dropzone.Reject>
              <IconX size={22} color="var(--mantine-color-red-6)" />
            </Dropzone.Reject>
            <Dropzone.Idle>
              <IconPhotoPlus size={22} color="var(--mantine-color-dimmed)" />
            </Dropzone.Idle>
            <Text size="sm" c="dimmed">
              Drop images here, paste from the clipboard, or click to choose files
            </Text>
          </Group>
        </Dropzone>
        <Group mt="xs" gap="xs">
          <Button size="xs" variant="default" leftSection={<IconLibraryPhoto size={14} />} onClick={() => setPicking(true)}>
            Choose from library
          </Button>
          <TextInput
            size="xs"
            flex={1}
            placeholder="…or paste a path / URL, e.g. /projects/foo.png"
            value={url}
            onChange={(e) => setUrl(e.currentTarget.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addUrl();
              }
            }}
          />
          <Button size="xs" variant="light" leftSection={<IconPlus size={14} />} onClick={addUrl} disabled={!url.trim()}>
            Add
          </Button>
        </Group>
      </Box>
      <MediaPicker opened={picking} onClose={() => setPicking(false)} onPick={add} multiple />
    </Input.Wrapper>
  );
}
