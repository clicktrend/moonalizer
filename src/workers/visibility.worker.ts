import { computeVisibilityGrid } from '../core/grid';
import { GridComputationRequest, GridComputationResult } from '../core/types';

self.onmessage = (event: MessageEvent<GridComputationRequest>) => {
  const result: GridComputationResult = computeVisibilityGrid(event.data);
  self.postMessage(result, {
    transfer: [result.zoneIndices.buffer, result.scores.buffer],
  });
};
