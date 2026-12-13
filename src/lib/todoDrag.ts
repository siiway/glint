let draggedTodoId: string | null = null;

export function setDraggedTodo(id: string | null) {
  draggedTodoId = id;
}

export function getDraggedTodo(): string | null {
  return draggedTodoId;
}

export const TODO_DND_MIME = "application/x-glint-todo";
