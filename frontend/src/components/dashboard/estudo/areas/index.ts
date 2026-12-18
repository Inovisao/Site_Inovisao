import type { AreaDeEstudo } from '../tipos';
import { linux } from './linux';
import { git } from './git';
import { python } from './python';
import { visao } from './visao';
import { ia } from './ia';
import { latex } from './latex';

// Ordem sugerida de estudo: cada área usa o que a anterior ensinou.
export const AREAS: AreaDeEstudo[] = [linux, git, python, visao, ia, latex];

export const areaPorId = (id: string) => AREAS.find((area) => area.id === id);
