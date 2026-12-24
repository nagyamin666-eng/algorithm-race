# Algorithm Race

Pick two algorithms, give them the same input, and watch which one does less work.

![A* and Dijkstra exploring the same map](docs/pathfinding.png)

## What it does

- **Sorting:** bubble, selection, insertion, merge and quick sort, on random, nearly sorted, reversed or repetitive input.
- **Pathfinding:** breadth-first search, Dijkstra, A* and greedy search, on a map you can draw yourself. Mud costs 5 to enter and open ground costs 1.
- Both lanes take one step at a time. In sorting, a step is one comparison or one write. In pathfinding, a step is one explored cell.

![Merge sort racing insertion sort](docs/sorting.png)

## Run it

Download the repository and open `index.html` in a browser. There is nothing to install.

To run the tests you need [Node.js](https://nodejs.org) 22 or newer:

```
npm test
```

## What the races show

Average steps to sort 48 values, over 500 inputs of each kind:

| Input | Bubble | Selection | Insertion | Merge | Quick |
| --- | ---: | ---: | ---: | ---: | ---: |
| Random | 2,224 | 1,215 | 1,213 | 482 | **452** |
| Nearly sorted | 111 | 1,137 | **61** | 403 | 1,036 |
| Reversed | 3,384 | 1,176 | 2,303 | **416** | 1,176 |
| Few unique values | 1,944 | 1,201 | 978 | **474** | 533 |

Quick sort wins on random input but does badly on nearly sorted and reversed input. This version always uses the last value as the pivot, so on those inputs it splits the array very unevenly. Insertion sort is the opposite: slow in general, but the best choice when the data is almost in order.

Averages over 500 random maps:

| Algorithm | Cells explored | Path cost |
| --- | ---: | ---: |
| Breadth-first | 248 | 53.1 |
| Dijkstra | 241 | **41.6** |
| A* | 163 | **41.6** |
| Greedy | **42** | 56.6 |

A* finds paths as cheap as Dijkstra's while exploring about a third fewer cells. Greedy search explores the least but pays for it with worse paths.

## How it works

| File | What is in it |
| --- | --- |
| `js/sorting.js` | The sorting algorithms and the input generator |
| `js/pathfinding.js` | The pathfinding algorithms and a binary heap |
| `js/app.js` | The race loop, drawing and controls |

Each algorithm is a [generator function](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/function*), which can pause with `yield` and continue later. The algorithms pause after every step, so the page can draw them and count their work without the algorithms knowing about the page.

Dijkstra, A* and greedy search share one function. They differ only in how they rank the next cell to explore: cost so far, cost plus estimated distance left, or estimated distance alone.

## License

[MIT](LICENSE)
