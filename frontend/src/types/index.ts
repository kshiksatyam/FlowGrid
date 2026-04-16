export type Task = {
  id: number;
  col_id: number;
  content: string;
  pos: number;
  created_at: string;
  updated_at: string;
};

export type Column = {
  id: number;
  board_id: number;
  name: string;
  pos: number;
  tasks: Task[];
  created_at: string;
  updated_at: string;
};

export type Board = {
  id: number;
  owner_id: number;
  name: string;
  columns: Column[];
  created_at: string;
  updated_at: string;
};
