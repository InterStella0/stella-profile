import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ActionIcon, Tooltip } from '@mantine/core';
import { IconGripVertical } from '@tabler/icons-react';

/**
 * Drag-to-reorder. `renderItem(item, handle, index)` gets the drag handle to place in the row;
 * `onReorder(newItems)` is called after a drop. `grid` lays items out in rows (for thumbnails).
 * `getId` maps an item to a unique id (defaults to item.id).
 */
export function SortableList({ items, onReorder, renderItem, grid = false, disabled = false, getId = (i) => i.id }) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const ids = items.map(getId);

  const onDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id) return;
    onReorder(arrayMove(items, ids.indexOf(active.id), ids.indexOf(over.id)));
  };

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={ids} strategy={grid ? rectSortingStrategy : verticalListSortingStrategy}>
        {items.map((item, index) => (
          <SortableItem key={ids[index]} id={ids[index]} disabled={disabled}>
            {(handle) => renderItem(item, handle, index)}
          </SortableItem>
        ))}
      </SortableContext>
    </DndContext>
  );
}

function SortableItem({ id, disabled, children }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id,
    disabled,
  });
  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
    position: 'relative',
    zIndex: isDragging ? 20 : undefined,
    opacity: isDragging ? 0.9 : undefined,
  };
  const handle = disabled ? (
    <Tooltip label="Clear the search/filter to reorder" withArrow>
      <ActionIcon variant="transparent" color="gray" size="sm" style={{ cursor: 'not-allowed', opacity: 0.35 }}>
        <IconGripVertical size={16} />
      </ActionIcon>
    </Tooltip>
  ) : (
    <ActionIcon
      ref={setActivatorNodeRef}
      variant="subtle"
      color="gray"
      size="sm"
      aria-label="Drag to reorder"
      style={{ cursor: isDragging ? 'grabbing' : 'grab', touchAction: 'none' }}
      onClick={(e) => e.stopPropagation()}
      {...attributes}
      {...listeners}
    >
      <IconGripVertical size={16} />
    </ActionIcon>
  );
  return (
    <div ref={setNodeRef} style={style} data-dragging={isDragging || undefined}>
      {children(handle)}
    </div>
  );
}
