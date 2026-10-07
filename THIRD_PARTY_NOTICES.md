# Third-party notices

## munder-difflin

The office floor on `/panel/agents` (`src/components/panel/office/`) adapts code from
[HarnessMD/munder-difflin](https://github.com/HarnessMD/munder-difflin):

- `mascot-art.ts`: the buffer-and-outline pixel portrait technique of `src/renderer/src/scene/office/portraitArt.ts`
- `scene.ts`: the floor structure of `OfficeFloor.tsx`, the screen animation of `DeskScreen.ts` and the status bubble idea of `ThoughtBubble.ts`

None of that project's art assets are included. Its LimeZu tilesets and Tiled maps are licensed separately and
may not be redistributed, so the floor and furniture here are drawn in code, and the characters are new.

```
MIT License

Copyright (c) 2026 Chaitanya Giri

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## graphify

The graph on `/panel/graphify` (`src/components/panel/graphify/`, `src/lib/graphify/view.ts`) reproduces the
layout of the `graph.html` report that [Graphify-Labs/graphify](https://github.com/Graphify-Labs/graphify)
generates: its vis-network options, colour palette, node sizing, sidebar and hyperedge shading.
graphify is licensed under the Apache License 2.0 (https://www.apache.org/licenses/LICENSE-2.0).

## vis-network and vis-data

[visjs/vis-network](https://github.com/visjs/vis-network) and [visjs/vis-data](https://github.com/visjs/vis-data)
draw that graph. They are dual licensed under the Apache License 2.0 and the MIT License; this project uses them under the MIT License.
