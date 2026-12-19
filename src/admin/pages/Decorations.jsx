import { useEffect, useRef, useState } from 'react';
import {
  ActionIcon,
  Badge,
  Box,
  Button,
  Grid,
  Group,
  NumberInput,
  Paper,
  Stack,
  Tabs,
  Text,
  Tooltip,
  UnstyledButton,
} from '@mantine/core';
import { IconPlus, IconTrash } from '@tabler/icons-react';
import { notifyError } from '../api.js';
import { useResource, useSession } from '../data.jsx';
import { SortableList } from '../components/Sortable.jsx';
import { EmptyState, Loading, PageHeader } from '../components/lists.jsx';
import { MediaPicker, Thumb, fileName } from '../components/images.jsx';

// The book's page size and sticker width (src/components/Book.jsx, src/styles/book.css .sticker).
const PAGE_W = 620;
const PAGE_H = 800;
const STICKER_W = 58;
const BUILT_IN = ['arrow', 'butterfly', 'flower', 'heart', 'smiley', 'star', 'washi'].map(
  (n) => `/placeholder/stickers/${n}.svg`,
);
const PAGE_LABELS = { cover: 'Cover', about: 'About', projects: 'Projects', work: 'Work & contact' };
const round1 = (n) => Math.round(n * 10) / 10;

/** The page with its stickers where the site puts them; drag one to move it. */
function Canvas({ items, selected, onSelect, onMove }) {
  const ref = useRef(null);
  const [drag, setDrag] = useState(null); // { id, x, y }

  const pointToPercent = (e) => {
    const r = ref.current.getBoundingClientRect();
    return {
      x: round1(Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100))),
      y: round1(Math.min(100, Math.max(0, ((e.clientY - r.top) / r.height) * 100))),
    };
  };

  return (
    <div
      ref={ref}
      className="deco-canvas"
      style={{ aspectRatio: `${PAGE_W} / ${PAGE_H}`, '--sticker-w': `${(STICKER_W / PAGE_W) * 100}%` }}
      onPointerDown={(e) => e.target === ref.current && onSelect(null)}
    >
      {items.map((d) => {
        const pos = drag?.id === d.id ? drag : d;
        return (
          <img
            key={d.id}
            src={d.src}
            alt=""
            draggable={false}
            className="deco-canvas__sticker"
            data-selected={selected === d.id || undefined}
            style={{
              left: `${pos.x}%`,
              top: `${pos.y}%`,
              transform: `translate(-50%, -50%) rotate(${d.rotate}deg) scale(${d.scale})`,
            }}
            onPointerDown={(e) => {
              e.preventDefault();
              e.currentTarget.setPointerCapture(e.pointerId);
              onSelect(d.id);
              setDrag({ id: d.id, x: d.x, y: d.y, moved: false });
            }}
            onPointerMove={(e) => drag?.id === d.id && setDrag({ id: d.id, ...pointToPercent(e), moved: true })}
            onPointerUp={() => {
              if (drag?.id === d.id && drag.moved && (drag.x !== d.x || drag.y !== d.y)) onMove(d, drag.x, drag.y);
              setDrag(null);
            }}
          />
        );
      })}
      {drag?.moved && (
        <Badge className="deco-canvas__coords" variant="filled" color="dark" size="sm">
          {drag.x}%, {drag.y}%
        </Badge>
      )}
    </div>
  );
}

function NumberCell({ label, value, onCommit, ...rest }) {
  const [v, setV] = useState(value);
  useEffect(() => setV(value), [value]);
  return (
    <NumberInput
      size="xs"
      label={label}
      value={v}
      onChange={setV}
      onBlur={() => v !== '' && Number(v) !== value && onCommit(Number(v))}
      onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      allowDecimal
      w={78}
      {...rest}
    />
  );
}

export default function Decorations() {
  const { enums } = useSession();
  const decos = useResource('decorations');
  const [page, setPage] = useState(enums.decorationPage[0]);
  const [selected, setSelected] = useState(null);
  const [picking, setPicking] = useState(false);

  const all = decos.items || [];
  const items = all.filter((d) => d.page === page);
  const used = [...new Set(all.map((d) => d.src))].filter((s) => !BUILT_IN.includes(s));

  const save = async (d, patch) => {
    try {
      await decos.update(d.id, patch);
    } catch (e) {
      notifyError(e, 'Could not save');
    }
  };
  const add = async ([src]) => {
    try {
      const row = await decos.create({ page, src, x: 50, y: 50, rotate: 0, scale: 1 });
      setSelected(row.id);
    } catch (e) {
      notifyError(e, 'Could not add the sticker');
    }
  };

  return (
    <>
      <PageHeader
        title="Stickers"
        description="The decorations on each page of the book. Drag a sticker on the page to move it; fine-tune or rotate it in the list. Later stickers sit on top."
      >
        <Button leftSection={<IconPlus size={16} />} onClick={() => setPicking(true)}>
          Add sticker
        </Button>
      </PageHeader>
      <Tabs value={page} onChange={(v) => (setPage(v), setSelected(null))} mb="md">
        <Tabs.List>
          {enums.decorationPage.map((p) => (
            <Tabs.Tab key={p} value={p} rightSection={<Badge size="xs" variant="light" circle>{all.filter((d) => d.page === p).length}</Badge>}>
              {PAGE_LABELS[p] || p}
            </Tabs.Tab>
          ))}
        </Tabs.List>
      </Tabs>

      {!decos.items ? (
        <Loading error={decos.error} onRetry={decos.reload} />
      ) : (
        <Grid gutter="lg">
          <Grid.Col span={{ base: 12, md: 5 }}>
            <Box maw={460} mx="auto">
              <Canvas items={items} selected={selected} onSelect={setSelected} onMove={(d, x, y) => save(d, { x, y })} />
              <Text size="xs" c="dimmed" ta="center" mt={6}>
                Preview of the {PAGE_LABELS[page] || page} page ({PAGE_W}×{PAGE_H})
              </Text>
            </Box>
          </Grid.Col>
          <Grid.Col span={{ base: 12, md: 7 }}>
            <Stack gap={6}>
              {items.length === 0 && <EmptyState>No stickers on this page. Use “Add sticker”.</EmptyState>}
              <SortableList
                items={items}
                onReorder={decos.reorder}
                renderItem={(d, handle) => (
                  <Paper
                    withBorder
                    radius="md"
                    className="list-row"
                    data-active={selected === d.id || undefined}
                    onClick={() => setSelected(d.id)}
                  >
                    <Group wrap="nowrap" gap="sm" px="xs" py={6} align="flex-end">
                      <Box pb={6}>{handle}</Box>
                      <UnstyledButton onClick={() => setPicking(d)} title="Change image">
                        <Thumb src={d.src} w={44} h={44} fit="contain" />
                      </UnstyledButton>
                      <Text size="xs" c="dimmed" truncate w={90} pb={8} visibleFrom="lg" title={d.src}>
                        {fileName(d.src)}
                      </Text>
                      <NumberCell label="X %" value={d.x} min={0} max={100} onCommit={(x) => save(d, { x })} />
                      <NumberCell label="Y %" value={d.y} min={0} max={100} onCommit={(y) => save(d, { y })} />
                      <NumberCell label="Rotate °" value={d.rotate} min={-360} max={360} onCommit={(rotate) => save(d, { rotate })} />
                      <NumberCell label="Scale" value={d.scale} min={0.1} max={10} step={0.1} onCommit={(scale) => save(d, { scale })} />
                      <Tooltip label="Delete" withArrow>
                        <ActionIcon
                          variant="subtle"
                          color="gray"
                          mb={4}
                          ml="auto"
                          aria-label="Delete"
                          onClick={(e) => {
                            e.stopPropagation();
                            decos.removeWithUndo(d, fileName(d.src), items, ['page', 'src', 'x', 'y', 'rotate', 'scale']);
                          }}
                        >
                          <IconTrash size={16} />
                        </ActionIcon>
                      </Tooltip>
                    </Group>
                  </Paper>
                )}
              />
            </Stack>
          </Grid.Col>
        </Grid>
      )}

      <MediaPicker
        opened={!!picking}
        onClose={() => setPicking(false)}
        onPick={(urls) => (picking === true ? add(urls) : save(picking, { src: urls[0] }))}
        extra={[
          { title: 'Built-in stickers', urls: BUILT_IN },
          { title: 'Used on other pages', urls: used },
        ]}
      />
    </>
  );
}
