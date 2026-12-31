/**
 * Left and right outlines of a subtree or forest, one value per level. Arrays are stored
 * deepest level first (adding a root is a `push`) with a lazy offset (moving a whole
 * subtree is O(1)), so merging costs only the height of the shorter side.
 */
export interface Contour {
  left: number[];
  right: number[];
  leftShift: number;
  rightShift: number;
}

/** Outline of a childless box of the given width, centred on 0. */
export function boxContour(width: number, levels: number): Contour {
  return {
    left: new Array<number>(levels).fill(-width / 2),
    right: new Array<number>(levels).fill(width / 2),
    leftShift: 0,
    rightShift: 0,
  };
}

/**
 * Places `next` to the right of `forest` and absorbs it. Both arguments are consumed.
 * Returns how far `next` was shifted.
 */
export function appendContour(forest: Contour, next: Contour, gap: number): number {
  const height = forest.left.length;
  const nextHeight = next.left.length;
  let shift = -Infinity;
  for (let k = 0; k < Math.min(height, nextHeight); k++) {
    const edge = forest.right[height - 1 - k]! + forest.rightShift;
    const start = next.left[nextHeight - 1 - k]! + next.leftShift;
    shift = Math.max(shift, edge + gap - start);
  }

  if (nextHeight > height) {
    const leftShift = next.leftShift + shift;
    for (let k = 0; k < height; k++) {
      next.left[nextHeight - 1 - k] = forest.left[height - 1 - k]! + forest.leftShift - leftShift;
    }
    forest.left = next.left;
    forest.leftShift = leftShift;
  }

  if (nextHeight >= height) {
    forest.right = next.right;
    forest.rightShift = next.rightShift + shift;
  } else {
    const offset = next.rightShift + shift - forest.rightShift;
    for (let k = 0; k < nextHeight; k++) {
      forest.right[height - 1 - k] = next.right[nextHeight - 1 - k]! + offset;
    }
  }
  return shift;
}

/** Re-centres the forest on `center` and adds the parent box above it. */
export function addParent(forest: Contour, center: number, width: number): void {
  forest.leftShift -= center;
  forest.rightShift -= center;
  forest.left.push(-width / 2 - forest.leftShift);
  forest.right.push(width / 2 - forest.rightShift);
}
