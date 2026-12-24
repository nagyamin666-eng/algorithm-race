// Sorting algorithms, written as generator functions.
//
// Each algorithm sorts the array in place and pauses (yields) after every
// comparison and every write. The page draws the array at each pause, and
// counting the pauses tells us how much work the algorithm did.

const compared = (i, j) => ({ type: "compare", indices: [i, j] });
const wrote = (i) => ({ type: "write", indices: [i] });

// A swap changes two positions, so it counts as two writes.
function* swap(a, i, j) {
  const old = a[i];
  a[i] = a[j];
  yield wrote(i);
  a[j] = old;
  yield wrote(j);
}

// Bubble sort: keep swapping neighbours that are in the wrong order.
// Stops early if a whole pass makes no swaps.
function* bubbleSort(a) {
  for (let end = a.length - 1; end > 0; end--) {
    let swapped = false;
    for (let i = 0; i < end; i++) {
      yield compared(i, i + 1);
      if (a[i] > a[i + 1]) {
        yield* swap(a, i, i + 1);
        swapped = true;
      }
    }
    if (!swapped) return;
  }
}

// Selection sort: find the smallest remaining value and move it to the front.
function* selectionSort(a) {
  for (let start = 0; start < a.length - 1; start++) {
    let smallest = start;
    for (let i = start + 1; i < a.length; i++) {
      yield compared(smallest, i);
      if (a[i] < a[smallest]) smallest = i;
    }
    if (smallest !== start) yield* swap(a, start, smallest);
  }
}

// Insertion sort: take the next value and slide it left into place.
function* insertionSort(a) {
  for (let i = 1; i < a.length; i++) {
    const value = a[i];
    let j = i;
    while (j > 0) {
      yield compared(j - 1, j);
      if (a[j - 1] <= value) break;
      a[j] = a[j - 1];
      yield wrote(j);
      j--;
    }
    if (j !== i) {
      a[j] = value;
      yield wrote(j);
    }
  }
}

// Merge sort: sort each half, then merge the two sorted halves.
// `end` is one past the last index.
function* mergeSort(a, start = 0, end = a.length) {
  if (end - start < 2) return;
  const middle = Math.floor((start + end) / 2);
  yield* mergeSort(a, start, middle);
  yield* mergeSort(a, middle, end);

  const left = a.slice(start, middle);
  const right = a.slice(middle, end);
  let l = 0;
  let r = 0;
  for (let i = start; i < end; i++) {
    let takeLeft;
    if (l === left.length) takeLeft = false;
    else if (r === right.length) takeLeft = true;
    else {
      yield compared(start + l, middle + r);
      takeLeft = left[l] <= right[r];
    }
    a[i] = takeLeft ? left[l++] : right[r++];
    yield wrote(i);
  }
}

// Quick sort: put values smaller than the pivot on its left, then sort each
// side. The pivot is always the last value, which is simple but makes sorted
// and reversed input slow. `end` is the last index.
function* quickSort(a, start = 0, end = a.length - 1) {
  if (start >= end) return;
  let boundary = start;
  for (let i = start; i < end; i++) {
    yield compared(i, end);
    if (a[i] < a[end]) {
      if (i !== boundary) yield* swap(a, i, boundary);
      boundary++;
    }
  }
  if (boundary !== end) yield* swap(a, boundary, end);
  yield* quickSort(a, start, boundary - 1);
  yield* quickSort(a, boundary + 1, end);
}

const SORTS = {
  bubble: { name: "Bubble sort", run: bubbleSort, average: "O(n²)" },
  selection: { name: "Selection sort", run: selectionSort, average: "O(n²)" },
  insertion: { name: "Insertion sort", run: insertionSort, average: "O(n²)" },
  merge: { name: "Merge sort", run: mergeSort, average: "O(n log n)" },
  quick: { name: "Quick sort", run: quickSort, average: "O(n log n)" },
};

// Builds the starting array: "random", "nearly", "reversed" or "few".
function makeArray(shape, size) {
  const a = Array.from({ length: size }, (_, i) => i + 1);
  const randomIndex = (n) => Math.floor(Math.random() * n);

  if (shape === "reversed") return a.reverse();
  if (shape === "few") {
    return a.map(() => Math.ceil(((randomIndex(5) + 1) * size) / 5));
  }
  if (shape === "nearly") {
    // Swap a few neighbours in an otherwise sorted array.
    for (let n = 0; n < size / 10; n++) {
      const i = randomIndex(size - 1);
      [a[i], a[i + 1]] = [a[i + 1], a[i]];
    }
    return a;
  }
  // Fisher-Yates shuffle.
  for (let i = size - 1; i > 0; i--) {
    const j = randomIndex(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Lets the tests load this file in Node. Browsers skip this line.
if (typeof module !== "undefined") module.exports = { SORTS, makeArray };
