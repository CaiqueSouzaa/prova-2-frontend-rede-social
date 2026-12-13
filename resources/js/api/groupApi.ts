import { createCrudApi } from "./createCrudApi";
import type { Group, GroupCreate, GroupUpdate } from "../types/api";

// CRUD de grupos (V6): list (com X-Cache), get, create, update e remove
export const groupApi = createCrudApi<Group, GroupCreate, GroupUpdate>("groups");
