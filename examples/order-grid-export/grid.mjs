import {
  gridFilterModelSelector,
  gridSortModelSelector,
  gridVisibleColumnDefinitionsSelector,
} from '@mui/x-data-grid';
import { putExport } from './client.mjs';

// Call from the toolbar's click handler, after saving the ID for this account.
export function requestExport(apiRef, exportId, send) {
  return putExport(exportId, {
    fields: gridVisibleColumnDefinitionsSelector(apiRef)
      .filter((column) => !column.disableExport)
      .map((column) => column.field),
    filterModel: gridFilterModelSelector(apiRef),
    sortModel: gridSortModelSelector(apiRef),
  }, send);
}
